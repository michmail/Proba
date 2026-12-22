/* Помощник Приключений — расчёты (без интерфейса; работает и в браузере, и в Node).
   Подбор по правилам, без нейросети: оценка каждого муравья × выигрыш против врагов + бонусы синергий. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.AdvCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var RANK_BASE = [10, 8, 6, 4], STAR_STEP = 0.12, PEACE_MULT = 0.7, FRONT_BONUS = 1.5, BOSS_W = 3, SIZE = 5;

  function enemyMix(formation, boss) {
    var mix = {}, tot = 0;
    formation.forEach(function (t, i) { if (!t) return; var w = (i === 4 && boss) ? BOSS_W : 1; mix[t] = (mix[t] || 0) + w; tot += w; });
    return { mix: mix, total: tot };
  }
  function matchup(troop, em, data) {
    if (!em.total) return 1;
    var s = 0, c = data.counters[troop] || {};
    for (var t in em.mix) s += em.mix[t] * (c[t] == null ? 1 : c[t]);
    return s / em.total;
  }
  function antScore(ant, stars, em, data) {
    var base = (RANK_BASE[ant.rank] || 4) * (1 + STAR_STEP * (stars - 1));
    return base * (ant.troop === 'Мирный' ? PEACE_MULT : matchup(ant.troop, em, data));
  }
  // owned: {id:{stars,excl}}; Возвращает состояние синергии
  function synergyState(syn, owned, byId) {
    var missing = [], low = [];
    syn.need.forEach(function (id) {
      var o = owned[id], a = byId[id], nm = a ? a.name : '#' + id;
      if (!o) missing.push(nm); else if ((o.stars || 1) < syn.minStars) low.push(nm + ' (нужно ' + syn.minStars + '★, сейчас ' + (o.stars || 1) + '★)');
    });
    return { state: missing.length ? 'missing' : (low.length ? 'upgrade' : 'ready'), missing: missing, low: low };
  }
  function byIdMap(data) { var m = {}; data.ants.forEach(function (a) { m[a.id] = a; }); return m; }

  function plan(owned, formation, boss, data, size) {
    size = size || SIZE;
    var byId = byIdMap(data), em = enemyMix(formation, boss), cand = [];
    data.ants.forEach(function (a) { var o = owned[a.id]; if (o && !o.excl) cand.push({ ant: a, stars: o.stars || 1, score: antScore(a, o.stars || 1, em, data) }); });
    var syns = data.synergies.map(function (s) { return { s: s, st: synergyState(s, owned, byId) }; });
    var ready = syns.filter(function (x) { return x.st.state === 'ready' && x.s.need.every(function (id) { return !owned[id].excl; }); });
    if (cand.length <= size) return finish(cand, ready, em, data, syns, owned, byId);
    cand.sort(function (a, b) { return b.score - a.score; });
    var pool = cand.slice(0, 16), inPool = {}; pool.forEach(function (c) { inPool[c.ant.id] = 1; });
    ready.forEach(function (x) { x.s.need.forEach(function (id) { if (!inPool[id] && pool.length < 26) { var c = cand.filter(function (q) { return q.ant.id === id; })[0]; if (c) { pool.push(c); inPool[id] = 1; } } }); });
    var best = null, bestV = -1, n = pool.length, idx = [];
    function value(sel) {
      var v = 0, ids = {}, front = false;
      sel.forEach(function (c) { v += c.score; ids[c.ant.id] = 1; if (c.ant.troop === 'Боец') front = true; });
      ready.forEach(function (x) { if (x.s.need.every(function (id) { return ids[id]; })) v += x.s.bonus; });
      return v + (front ? FRONT_BONUS : 0);
    }
    (function rec(start, left) {
      if (!left) { var sel = idx.map(function (i) { return pool[i]; }), v = value(sel); if (v > bestV) { bestV = v; best = sel.slice(); } return; }
      for (var i = start; i <= n - left; i++) { idx.push(i); rec(i + 1, left - 1); idx.pop(); }
    })(0, size);
    return finish(best, ready, em, data, syns, owned, byId);
  }
  function finish(sel, ready, em, data, syns, owned, byId) {
    sel = sel.slice().sort(function (a, b) { return b.score - a.score; });
    var ids = {}; sel.forEach(function (c) { ids[c.ant.id] = 1; });
    var total = 0, active = [];
    sel.forEach(function (c) { total += c.score; });
    ready.forEach(function (x) { if (x.s.need.every(function (id) { return ids[id]; })) { total += x.s.bonus; active.push(x.s); } });
    if (sel.some(function (c) { return c.ant.troop === 'Боец'; })) total += FRONT_BONUS;
    var squad = sel.map(function (c) {
      var why = [data.rankNames[c.ant.rank] + ' · ' + c.stars + '★'], m = c.ant.troop === 'Мирный' ? 1 : matchup(c.ant.troop, em, data), cn = data.counters[c.ant.troop] || {};
      if (c.ant.troop === 'Мирный') why.push('мирный: в бою слабее, берём ради синергии');
      else if (em.total) {
        var good = [], bad = [];
        for (var t in em.mix) { if ((cn[t] || 1) > 1.05) good.push(t); else if ((cn[t] || 1) < 0.95) bad.push(t); }
        if (good.length) why.push('сильна против: ' + good.join(', '));
        if (bad.length) why.push('слабее против: ' + bad.join(', '));
        if (!good.length && !bad.length) why.push('нейтральна против врагов');
      } else why.push('строй врагов не задан');
      active.forEach(function (s) { if (s.need.indexOf(c.ant.id) >= 0) why.push('в синергии «' + s.name + '» (+' + s.bonus + ')'); });
      return { ant: c.ant, stars: c.stars, score: c.score, matchup: m, why: why };
    });
    return { squad: squad, total: total, active: active, synergies: syns.map(function (x) { return { syn: x.s, st: x.st }; }), enemy: em };
  }
  return { plan: plan, synergyState: synergyState, antScore: antScore, matchup: matchup, enemyMix: enemyMix, RANK_BASE: RANK_BASE, STAR_STEP: STAR_STEP, PEACE_MULT: PEACE_MULT, FRONT_BONUS: FRONT_BONUS, BOSS_W: BOSS_W };
});
