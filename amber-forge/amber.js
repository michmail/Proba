/* Симулятор наследий — интерфейс. Расчёты лежат в amber-core.js, данные — в amber-data.js */
(function () {
  'use strict';
  var A = window.AmberCore, BASE = window.AMBER_DATA, $ = function (id) { return document.getElementById(id); };
  var LS = { st: 'alh_amber_state', data: 'alh_amber_data' };
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var D = JSON.parse(JSON.stringify(BASE)), saved = lsGet(LS.data);
  if (saved) { if (saved.rates) D.rates = saved.rates; if (saved.types) D.types = saved.types; if (saved.ants && saved.ants.length) D.ants = saved.ants; D.demo = saved.demo !== false ? BASE.demo : false; D.edited = true; }
  var Q = D.qualities;
  var S = lsGet(LS.st) || {};
  S = Object.assign({ ant: 0, type: 'common', progress: 0, goal: null, att: 0, total: 0, last: [], counts: [0, 0, 0, 0, 0], byType: {}, mythic: 0, since: 0, dry: 0, goals: [], pityHits: 0 }, S);
  if (S.ant >= D.ants.length) S.ant = 0;
  function save() { lsSet(LS.st, S); }
  function say(t) { $('status').textContent = t; }
  function typeName(id) { var t = D.types.filter(function (x) { return x.id === id; })[0]; return t ? t.name : id; }
  function pill(q) { return '<span class="pill q' + q + '">' + Q[q] + '</span>'; }

  function render() {
    $('demoBanner').hidden = !(BASE.demo && !D.edited);
    $('antSel').innerHTML = D.ants.map(function (a, i) { return '<option value="' + i + '"' + (i === S.ant ? ' selected' : '') + '>' + esc(a) + '</option>'; }).join('');
    $('typeSeg').innerHTML = D.types.map(function (t) { return '<button class="seg-btn' + (t.id === S.type ? ' active' : '') + '" type="button" data-t="' + t.id + '" role="radio" aria-checked="' + (t.id === S.type) + '">' + esc(t.name) + '</button>'; }).join('');
    $('pgBar').style.width = S.progress + '%'; $('pgTxt').textContent = Math.round(S.progress) + '%';
    $('attTxt').textContent = S.goal === null ? '—' : S.att; $('totTxt').textContent = S.total;
    var gp = $('goalPill'); gp.textContent = S.goal === null ? 'Цель не задана' : 'Цель: ' + Q[S.goal] + (S.goal < 4 ? ' и выше' : ''); gp.className = 'pill' + (S.goal === null ? '' : ' q' + S.goal);
    $('lastList').innerHTML = S.last.length ? S.last.map(function (r) { return '<div class="item"><div class="grow"><div class="item-title">' + esc(r.ant) + '</div><div class="item-sub">' + typeName(r.type) + ' янтарь · попытка ' + r.n + (r.pity ? ' · гарантия' : '') + '</div></div>' + pill(r.q) + '</div>'; }).join('') : '<div class="empty">Пока ничего не открыто.</div>';
    var rr = A.normalize(D.rates[S.type]), t = D.types.filter(function (x) { return x.id === S.type; })[0];
    $('rateBox').innerHTML = rr.map(function (p, i) { return '<div class="res-item"><span class="res-label">' + pill(i) + '</span><span class="res-value">' + (Math.round(p * 10) / 10) + '%</span></div>'; }).join('') +
      '<div class="res-item"><span class="res-label">Прогресс за попытку</span><span class="res-value">+' + (t ? t.pity : 0) + '%</span></div>';
  }

  function record(r) {
    var res = A.pull(S, S.type, D, Math.random); S.total++; S.counts[res.q]++; S.byType[S.type] = (S.byType[S.type] || 0) + 1;
    if (res.pity) S.pityHits++;
    if (res.q === 4) { S.mythic++; S.dry = Math.max(S.dry, S.since + 1); S.since = 0; } else S.since++;
    if (S.goal !== null) S.att++;
    var row = { ant: D.ants[S.ant], type: S.type, q: res.q, n: S.total, pity: res.pity };
    S.last.unshift(row); S.last = S.last.slice(0, 12);
    return res;
  }
  function checkGoal(res) {
    if (S.goal === null || res.q < S.goal) return false;
    S.goals.push({ q: S.goal, att: S.att, type: S.type, got: res.q }); if (S.goals.length > 50) S.goals.shift();
    $('winBody').innerHTML = '<div class="stats"><div class="stat"><span class="stat-label">Попыток</span><span class="stat-value good">' + S.att + '</span></div><div class="stat"><span class="stat-label">Выпало</span><span class="stat-value">' + pill(res.q) + '</span></div></div><p class="panel-lede">Цель «' + Q[S.goal] + (S.goal < 4 ? ' и выше' : '') + '» достигнута на ' + typeName(S.type).toLowerCase() + ' янтаре у муравья «' + esc(D.ants[S.ant]) + '».</p>';
    var g = S.goal; S.goal = null; S.att = 0; S.lastGoal = g;
    bootstrap.Modal.getOrCreateInstance($('winModal')).show();
    return true;
  }
  function pullOne() { var res = record(); var hit = checkGoal(res); render(); save(); say('Выпало: ' + Q[res.q] + (res.pity ? ' (сработала гарантия)' : '') + '.'); return hit; }
  function auto() {
    if (S.goal === null) { say('Сначала установите цель.'); openGoal(); return; }
    var n = 0, hit = false, lastRes = null;
    while (n < 20000 && !hit) { n++; var res = record(); lastRes = res; if (res.q >= S.goal) hit = true; }
    if (!hit) { render(); save(); say('Цель не достигнута за 20 000 попыток — проверьте шансы.'); return; }
    var att = S.att; checkGoal(lastRes); render(); save(); say('Цель достигнута за ' + att + ' попыток.');
  }

  function openGoal() {
    var sel = S.goal !== null ? S.goal : (S.lastGoal !== undefined ? S.lastGoal : 3), h = '';
    Q.forEach(function (q, i) { h += '<button type="button" class="chip' + (i === sel ? ' active' : '') + '" data-q="' + i + '" role="radio" aria-checked="' + (i === sel) + '">' + q + '</button>'; });
    $('goalChips').innerHTML = h; $('goalChips').setAttribute('data-sel', sel); estimate(sel);
    bootstrap.Modal.getOrCreateInstance($('goalModal')).show();
  }
  function estimate(q) {
    $('goalEst').textContent = 'Считаю…';
    setTimeout(function () {
      var e = A.estimate(S.progress, S.type, q, D, Math.random, 1500);
      $('goalEst').innerHTML = e.avg > 0 ? 'В среднем около <b>' + Math.round(e.avg) + '</b> попыток (самая долгая из 1500 проб — ' + e.max + '). Прогресс ' + Math.round(S.progress) + '%.' : 'Цель недостижима при текущих шансах.';
    }, 20);
  }

  function openStats() {
    var tot = S.total, h = '';
    h += '<div class="stats s3"><div class="stat"><span class="stat-label">Попыток</span><span class="stat-value">' + tot + '</span></div><div class="stat"><span class="stat-label">Мифических</span><span class="stat-value good">' + S.mythic + '</span></div><div class="stat"><span class="stat-label">По гарантии</span><span class="stat-value">' + S.pityHits + '</span></div>' +
      '<div class="stat"><span class="stat-label">В среднем до мифического</span><span class="stat-value" style="font-size:1.1rem">' + (S.mythic ? (tot / S.mythic).toFixed(1) : '—') + '</span></div><div class="stat"><span class="stat-label">Дольше всего без мифического</span><span class="stat-value" style="font-size:1.1rem">' + Math.max(S.dry, S.since) + '</span></div><div class="stat"><span class="stat-label">Целей достигнуто</span><span class="stat-value">' + S.goals.length + '</span></div></div>';
    h += '<div class="res-block"><div class="res-title">По качеству</div>';
    Q.forEach(function (q, i) { var n = S.counts[i], p = tot ? n / tot * 100 : 0; h += '<div class="bar-row" style="grid-template-columns:96px minmax(0,1fr) 112px"><span>' + pill(i) + '</span><div class="bar"><i style="width:' + p + '%;background:var(--q' + i + ')"></i></div><b style="white-space:nowrap">' + n + ' · ' + p.toFixed(1) + '%</b></div>'; });
    h += '</div><div class="res-block"><div class="res-title">По типу янтаря</div>';
    D.types.forEach(function (t) { h += '<div class="res-item"><span class="res-label">' + esc(t.name) + '</span><span class="res-value">' + (S.byType[t.id] || 0) + '</span></div>'; });
    h += '</div><div class="res-block"><div class="res-title">Достигнутые цели</div>';
    if (S.goals.length) S.goals.slice().reverse().slice(0, 10).forEach(function (g) { h += '<div class="res-item"><span class="res-label">' + pill(g.q) + ' · ' + typeName(g.type) + '</span><span class="res-value">' + g.att + ' поп.</span></div>'; });
    else h += '<div class="hint" style="padding:6px 0 10px">Пока нет достигнутых целей.</div>';
    $('statsBody').innerHTML = h + '</div>';
    bootstrap.Modal.getOrCreateInstance($('statsModal')).show();
  }

  function openRates() {
    var h = '<thead><tr><th>Янтарь</th>' + Q.map(function (q) { return '<th>' + q + '</th>'; }).join('') + '<th>Прогресс</th></tr></thead><tbody>';
    D.types.forEach(function (t) {
      h += '<tr><td><b>' + esc(t.name) + '</b></td>' + D.rates[t.id].map(function (v, i) { return '<td><input class="input" type="number" min="0" max="100" step="0.1" inputmode="decimal" data-r="' + t.id + ':' + i + '" value="' + v + '" style="min-width:72px;padding:.4em .5em"></td>'; }).join('') +
        '<td><input class="input" type="number" min="0" max="100" step="0.5" inputmode="decimal" data-p="' + t.id + '" value="' + t.pity + '" style="min-width:72px;padding:.4em .5em"></td></tr>';
    });
    $('ratesTable').innerHTML = h + '</tbody>'; $('antsText').value = D.ants.join('\n');
    bootstrap.Modal.getOrCreateInstance($('ratesModal')).show();
  }

  // ---------- события ----------
  $('antSel').addEventListener('change', function () { S.ant = +this.value; save(); });
  $('typeSeg').addEventListener('click', function (e) { var b = e.target.closest('[data-t]'); if (!b) return; S.type = b.getAttribute('data-t'); save(); render(); });
  $('pgMinus').addEventListener('click', function () { S.progress = Math.max(0, S.progress - 5); save(); render(); });
  $('pgPlus').addEventListener('click', function () { S.progress = Math.min(99, S.progress + 5); save(); render(); });
  $('btnPull').addEventListener('click', pullOne);
  $('btnAuto').addEventListener('click', auto);
  $('btnGoal').addEventListener('click', openGoal);
  $('goalChips').addEventListener('click', function (e) {
    var b = e.target.closest('[data-q]'); if (!b) return; var q = +b.getAttribute('data-q'); $('goalChips').setAttribute('data-sel', q);
    $('goalChips').querySelectorAll('.chip').forEach(function (c) { var on = c === b; c.classList.toggle('active', on); c.setAttribute('aria-checked', on); }); estimate(q);
  });
  $('goalOk').addEventListener('click', function () { S.goal = +$('goalChips').getAttribute('data-sel'); S.att = 0; save(); render(); bootstrap.Modal.getInstance($('goalModal')).hide(); say('Цель установлена: ' + Q[S.goal] + (S.goal < 4 ? ' и выше' : '') + '. Нажмите «Авто» или «Получить».'); });
  $('goalOff').addEventListener('click', function () { S.goal = null; S.att = 0; save(); render(); bootstrap.Modal.getInstance($('goalModal')).hide(); say('Цель убрана.'); });
  $('btnStats').addEventListener('click', openStats);
  $('statsClear').addEventListener('click', function () { S.total = 0; S.counts = [0, 0, 0, 0, 0]; S.byType = {}; S.mythic = 0; S.since = 0; S.dry = 0; S.goals = []; S.pityHits = 0; S.last = []; S.att = 0; save(); render(); openStats(); });
  $('btnHelp').addEventListener('click', function () { bootstrap.Modal.getOrCreateInstance($('helpModal')).show(); });
  $('btnRates').addEventListener('click', openRates);
  $('btnReset').addEventListener('click', function () { try { localStorage.removeItem(LS.st); } catch (e) {} S = { ant: S.ant, type: 'common', progress: 0, goal: null, att: 0, total: 0, last: [], counts: [0, 0, 0, 0, 0], byType: {}, mythic: 0, since: 0, dry: 0, goals: [], pityHits: 0 }; save(); render(); say('Всё сброшено.'); });
  $('ratesDef').addEventListener('click', function () { try { localStorage.removeItem(LS.data); } catch (e) {} location.reload(); });
  $('ratesOk').addEventListener('click', function () {
    var rates = {}, types = D.types.map(function (t) { return { id: t.id, name: t.name, pity: t.pity }; });
    D.types.forEach(function (t) { rates[t.id] = [0, 0, 0, 0, 0]; });
    $('ratesTable').querySelectorAll('[data-r]').forEach(function (i) { var p = i.getAttribute('data-r').split(':'); rates[p[0]][+p[1]] = Math.max(0, parseFloat(i.value) || 0); });
    $('ratesTable').querySelectorAll('[data-p]').forEach(function (i) { var id = i.getAttribute('data-p'); types.forEach(function (t) { if (t.id === id) t.pity = Math.max(0, Math.min(100, parseFloat(i.value) || 0)); }); });
    var ants = $('antsText').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
    if (!ants.length) ants = BASE.ants.slice();
    lsSet(LS.data, { rates: rates, types: types, ants: ants, demo: false }); location.reload();
  });
  render();
})();
