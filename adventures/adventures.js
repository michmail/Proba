/* Помощник Приключений — интерфейс. Расчёты лежат в adventures-core.js, данные — в adventures-data.js */
(function () {
  'use strict';
  var D = window.ADV_DATA, A = window.AdvCore, $ = function (id) { return document.getElementById(id); };
  var LS = 'alh_adv';
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var TCLS = { 'Боец': 'b', 'Стрелок': 's', 'Разведчик': 'r', 'Мирный': 'm' }, TLET = { 'Боец': 'Б', 'Стрелок': 'С', 'Разведчик': 'Р' };
  var CYCLE = ['', 'Боец', 'Стрелок', 'Разведчик'];

  var S = lsGet(LS) || {};
  S = { boss: S.boss !== false, form: S.form && S.form.length === 9 ? S.form : ['Боец', 'Стрелок', 'Боец', 'Стрелок', 'Боец', 'Стрелок', 'Разведчик', 'Стрелок', 'Разведчик'], owned: S.owned || {}, planOn: !!S.planOn };
  var byId = {}; D.ants.forEach(function (a) { byId[a.id] = a; });
  function save() { lsSet(LS, S); }
  function rankPill(r) { return '<span class="pill q' + (3 - r) + '">' + D.ranks[r] + '</span>'; }
  function troopPill(t) { return '<span class="pill">' + esc(t) + '</span>'; }
  function stars(n) { return '<span class="star">' + '★'.repeat(n) + '</span>'; }

  function renderForm() {
    $('form').innerHTML = S.form.map(function (t, i) {
      var boss = i === 4;
      return '<button type="button" class="ad-cell' + (t ? ' t-' + TCLS[t] : '') + (boss ? ' boss' : '') + '" data-i="' + i + '" aria-label="' + (boss ? 'Босс: ' : 'Враг ' + (i + 1) + ': ') + (t || 'пусто') + '">' + (t ? TLET[t] : '+') + (t ? '<small>7★</small>' : '') + '</button>';
    }).join('');
    $('bossChk').checked = S.boss;
  }
  function renderSquad() {
    var owned = Object.keys(S.owned).filter(function (k) { return !S.owned[k].excl; }).length;
    $('antCnt').textContent = Object.keys(S.owned).length;
    if (!S.planOn) {
      $('squad').innerHTML = [0, 1, 2, 3, 4].map(function () { return '<div class="ad-slot empty-slot">пусто</div>'; }).join('');
      $('sqCnt').textContent = '0/5'; $('sqInfo').innerHTML = owned ? '<p class="hint" style="margin-top:12px">Нажмите «AI подбор», чтобы собрать отряд из ' + owned + ' доступных муравьёв.</p>' : '<div class="empty" style="margin-top:12px">Сначала отметьте своих муравьёв в «Мои муравьи».</div>'; $('whyBox').hidden = true; return;
    }
    var r = A.plan(S.owned, S.form, S.boss, D), h = '';
    r.squad.forEach(function (c, i) {
      h += '<div class="ad-slot ad-t' + TCLS[c.ant.troop] + '"><span class="n">' + (i + 1) + '</span><div class="grow"><div class="item-title">' + esc(c.ant.name) + '</div><div class="item-sub">' + troopPill(c.ant.troop) + ' ' + rankPill(c.ant.rank) + ' ' + stars(c.stars) + '</div></div><b style="font-family:var(--font-head)" title="Оценка">' + c.score.toFixed(1) + '</b></div>';
    });
    for (var k = r.squad.length; k < 5; k++) h += '<div class="ad-slot empty-slot">пусто — не хватает муравьёв</div>';
    $('squad').innerHTML = h; $('sqCnt').textContent = r.squad.length + '/5'; $('sqCnt').className = 'pill' + (r.squad.length === 5 ? ' ok' : ' warn');
    var info = '<div class="stats" style="margin-top:14px"><div class="stat"><span class="stat-label">Оценка отряда</span><span class="stat-value good">' + r.total.toFixed(1) + '</span></div><div class="stat"><span class="stat-label">Синергий</span><span class="stat-value">' + r.active.length + '</span></div></div>';
    if (r.active.length) info += '<div class="row">' + r.active.map(function (s) { return '<span class="pill ok">' + esc(s.name) + ' +' + s.bonus + '</span>'; }).join('') + '</div>';
    if (!r.squad.length) info = '<div class="empty" style="margin-top:12px">Нет доступных муравьёв — отметьте их в «Мои муравьи».</div>';
    $('sqInfo').innerHTML = info;
    $('whyBox').hidden = !r.squad.length;
    $('whyList').innerHTML = '<div class="ad-why">' + r.squad.map(function (c) { return '<div><b>' + esc(c.ant.name) + '</b><ul>' + c.why.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul></div>'; }).join('') + '</div>';
  }
  function renderAll() { renderForm(); renderSquad(); }

  // ---------- Мои муравьи ----------
  var tmp = null, tmpBoss = true, mf = { troop: '', rank: -1 };
  function chipsInit() {
    $('mfTroop').innerHTML = '<button type="button" class="chip active" data-v="">Все</button>' + D.troops.map(function (t) { return '<button type="button" class="chip" data-v="' + esc(t) + '">' + esc(t) + '</button>'; }).join('');
    $('mfRank').innerHTML = '<button type="button" class="chip active" data-v="-1">Все</button>' + D.ranks.map(function (r, i) { return '<button type="button" class="chip" data-v="' + i + '">' + r + '</button>'; }).join('');
  }
  function antRows() {
    var list = D.ants.filter(function (a) { return (!mf.troop || a.troop === mf.troop) && (mf.rank < 0 || a.rank === mf.rank); });
    $('antList').innerHTML = list.map(function (a) {
      var o = tmp[a.id];
      return '<div class="item" data-id="' + a.id + '"><label class="check" style="min-height:0"><input type="checkbox" data-own' + (o ? ' checked' : '') + '></label><div class="grow"><div class="item-title">' + esc(a.name) + '</div><div class="item-sub">' + troopPill(a.troop) + ' ' + rankPill(a.rank) + '</div></div>' +
        (o ? '<div class="ad-stars"><button class="step-btn" type="button" data-st="-1" aria-label="Меньше звёзд">−</button><b>' + (o.stars || 1) + '★</b><button class="step-btn" type="button" data-st="1" aria-label="Больше звёзд">+</button></div><label class="check" style="min-height:0" title="Не использовать"><input type="checkbox" data-ex' + (o.excl ? ' checked' : '') + '><span style="font-size:.8rem">Не исп.</span></label>' : '') + '</div>';
    }).join('') || '<div class="empty">Нет муравьёв по этим фильтрам.</div>';
    $('antSel').textContent = 'Выбрано: ' + Object.keys(tmp).length;
  }
  function openAnts() { tmp = JSON.parse(JSON.stringify(S.owned)); tmpBoss = S.boss; $('bossChk2').checked = tmpBoss; mf = { troop: '', rank: -1 }; chipsInit(); antRows(); bootstrap.Modal.getOrCreateInstance($('antsModal')).show(); }

  // ---------- Справочник синергий / логика ----------
  function openSyn() {
    var h = '';
    D.synergies.forEach(function (s) {
      var st = A.synergyState(s, S.owned, byId), pill = st.state === 'ready' ? '<span class="pill ok">Готов</span>' : (st.state === 'upgrade' ? '<span class="pill warn">Требует прокачки</span>' : '<span class="pill bad">Не хватает муравьёв</span>');
      var det = st.state === 'upgrade' ? st.low.join('; ') : (st.state === 'missing' ? 'Нет: ' + st.missing.join(', ') : 'Все на месте, звёзд достаточно');
      h += '<div class="item"><div class="grow"><div class="item-title">' + esc(s.name) + ' <span class="item-sub">+' + s.bonus + ' к отряду</span></div><div class="item-sub">' + esc(s.desc) + '</div><div class="item-sub">Состав: ' + s.need.map(function (id) { return esc((byId[id] || {}).name || '#' + id); }).join(', ') + ' · от ' + s.minStars + '★</div><div class="item-sub" style="color:var(--ink-2)">' + esc(det) + '</div></div>' + pill + '</div>';
    });
    $('synList').innerHTML = h || '<div class="empty">Синергий нет.</div>';
    bootstrap.Modal.getOrCreateInstance($('synModal')).show();
  }
  function openLogic() {
    var rows = D.troops.filter(function (t) { return t !== 'Мирный'; }).map(function (a) { return '<tr><td><b>' + a + '</b></td>' + D.troops.filter(function (t) { return t !== 'Мирный'; }).map(function (b) { return '<td>×' + ((D.counters[a] || {})[b] || 1) + '</td>'; }).join('') + '</tr>'; }).join('');
    $('logicBody').innerHTML = '<p>Подбор идёт по понятным правилам, без нейросети: каждый шаг можно проверить руками.</p>' +
      '<h3>1. Оценка муравья</h3><p>База по рангу: ' + D.ranks.map(function (r, i) { return r + ' — ' + A.RANK_BASE[i]; }).join(', ') + '. Каждая звезда сверх первой даёт +' + Math.round(A.STAR_STEP * 100) + '% к базе. Мирные муравьи в бою слабее (×' + A.PEACE_MULT + ').</p>' +
      '<h3>2. Преимущество над врагами</h3><p>Оценка умножается на средний множитель против типов врагов в строю. Босс в центре при включённом «Режиме Босса» считается за ' + A.BOSS_W + ' врага. Атакующий (строка) против врага (столбец):</p>' +
      '<div class="table-wrap"><table class="table"><thead><tr><th></th>' + D.troops.filter(function (t) { return t !== 'Мирный'; }).map(function (t) { return '<th>' + t + '</th>'; }).join('') + '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<h3>3. Синергии</h3><p>Если в отряде собрана вся связка и у каждого достаточно звёзд, к оценке отряда добавляется бонус синергии. Связки, которым не хватает звёзд, помечены «Требует прокачки» — в расчёте они не участвуют.</p>' +
      '<h3>4. Выбор пятёрки</h3><p>Перебираются сочетания из лучших муравьёв и участников готовых синергий; побеждает отряд с наибольшей суммой. Если в отряде есть Боец, добавляется +' + A.FRONT_BONUS + ' за «передовую».</p>' +
      (D.demo ? '<p class="hint">Сейчас используются примерные числа (демонстрационные данные).</p>' : '');
    bootstrap.Modal.getOrCreateInstance($('logicModal')).show();
  }

  // ---------- события ----------
  $('form').addEventListener('click', function (e) {
    var b = e.target.closest('.ad-cell'); if (!b) return; var i = +b.getAttribute('data-i'), cur = CYCLE.indexOf(S.form[i]), nx = CYCLE[(cur + 1) % CYCLE.length];
    if (i === 4 && !nx) nx = CYCLE[1];
    S.form[i] = nx; save(); renderAll();
  });
  $('bossChk').addEventListener('change', function () { S.boss = this.checked; save(); renderAll(); });
  $('fRand').addEventListener('click', function () { var tr = ['Боец', 'Стрелок', 'Разведчик']; S.form = S.form.map(function (_, i) { return Math.random() < 0.12 && i !== 4 ? '' : tr[Math.floor(Math.random() * 3)]; }); save(); renderAll(); });
  $('fClear').addEventListener('click', function () { S.form = Array(9).fill(''); S.form[4] = 'Боец'; save(); renderAll(); });
  $('btnPlan').addEventListener('click', function () { S.planOn = true; save(); renderSquad(); });
  $('btnAnts').addEventListener('click', openAnts);
  $('btnSyn').addEventListener('click', openSyn);
  $('btnLogic').addEventListener('click', openLogic);
  $('btnHelp').addEventListener('click', function () { bootstrap.Modal.getOrCreateInstance($('helpModal')).show(); });
  $('bossChk2').addEventListener('change', function () { tmpBoss = this.checked; });
  $('mfTroop').addEventListener('click', function (e) { var b = e.target.closest('.chip'); if (!b) return; mf.troop = b.getAttribute('data-v'); $('mfTroop').querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('active', c === b); }); antRows(); });
  $('mfRank').addEventListener('click', function (e) { var b = e.target.closest('.chip'); if (!b) return; mf.rank = +b.getAttribute('data-v'); $('mfRank').querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('active', c === b); }); antRows(); });
  $('antList').addEventListener('click', function (e) {
    var row = e.target.closest('[data-id]'); if (!row) return; var id = row.getAttribute('data-id'), st = e.target.closest('[data-st]');
    if (st && tmp[id]) { tmp[id].stars = Math.max(1, Math.min(5, (tmp[id].stars || 1) + (+st.getAttribute('data-st')))); antRows(); }
  });
  $('antList').addEventListener('change', function (e) {
    var row = e.target.closest('[data-id]'); if (!row) return; var id = row.getAttribute('data-id');
    if (e.target.hasAttribute('data-own')) { if (e.target.checked) tmp[id] = { stars: 1, excl: false }; else delete tmp[id]; antRows(); }
    else if (e.target.hasAttribute('data-ex') && tmp[id]) { tmp[id].excl = e.target.checked; }
  });
  $('antsClear').addEventListener('click', function () { tmp = {}; antRows(); });
  $('antsApply').addEventListener('click', function () { S.owned = tmp; S.boss = tmpBoss; save(); bootstrap.Modal.getInstance($('antsModal')).hide(); renderAll(); });

  // ИИ-заготовка: когда сервер подключат, сюда придёт { enemies: [9 типов], boss: true }
  window.ALH_AI_APPLY = function (r) {
    if (!r || !Array.isArray(r.enemies)) return { ok: false, text: 'ИИ не прислал строй врагов.' };
    var map = { fighter: 'Боец', shooter: 'Стрелок', scout: 'Разведчик', 'боец': 'Боец', 'стрелок': 'Стрелок', 'разведчик': 'Разведчик' };
    S.form = Array(9).fill('').map(function (_, i) { return map[String(r.enemies[i] || '').toLowerCase()] || ''; }); if (!S.form[4]) S.form[4] = 'Боец';
    if (typeof r.boss === 'boolean') S.boss = r.boss; save(); renderAll();
    return { ok: true, text: 'Строй врагов заполнен. Проверьте клетки.' };
  };

  $('demoBanner').hidden = !D.demo; renderAll();
})();
