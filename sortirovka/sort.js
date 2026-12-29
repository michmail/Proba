/* Сортировка колб — интерфейс. Логика решателя лежит в sort-core.js */
(function () {
  'use strict';
  var C = window.SortCore;
  var $ = function (id) { return document.getElementById(id); };
  var LS = { auto: 'alh_sort_auto', save: 'alh_sort_save', hist: 'alh_sort_hist', set: 'alh_sort_set' };
  var ICON = function (n) { return '<svg class="i" aria-hidden="true"><use href="../icons.svg#' + n + '"/></svg>'; };

  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function colorOf(k) { for (var i = 0; i < C.COLORS.length; i++) if (C.COLORS[i].k === k) return C.COLORS[i]; return null; }

  var S = {
    cap: 4, flasks: [], tool: 'paint', color: 'a', plan: null, k: 0, timer: null, playing: false, search: null, searching: false,
    delay: 900, autosave: true, limit: 200000
  };
  var set = lsGet(LS.set) || {};
  if (set.cap >= 3 && set.cap <= 8) S.cap = set.cap;
  if (set.limit) S.limit = set.limit;
  if (set.autosave === false) S.autosave = false;
  if (set.delay) S.delay = set.delay;

  function emptyFlasks(n) { var a = []; for (var i = 0; i < n; i++) a.push([]); return a; }
  function normalize(fl) {
    return fl.map(function (f) { return f.slice(0, S.cap); });
  }
  function saveSettings() { lsSet(LS.set, { cap: S.cap, limit: S.limit, autosave: S.autosave, delay: S.delay }); }
  function autosave() { if (S.autosave && !S.plan) lsSet(LS.auto, { t: Date.now(), cap: S.cap, flasks: S.flasks }); }

  function view() { return S.plan ? C.applyAll(S.plan.start, S.plan.moves, S.k) : S.flasks; }
  function say(t) { $('status').textContent = t; }

  // ---------- рисование ----------
  function renderSwatches() {
    var h = '';
    C.COLORS.forEach(function (c) {
      h += '<button type="button" class="sw' + (S.color === c.k ? ' active' : '') + '" data-c="' + c.k + '" style="--c:' + c.hex + '" title="' + c.name + '" aria-label="' + c.name + '" role="radio" aria-checked="' + (S.color === c.k) + '"></button>';
    });
    h += '<button type="button" class="sw sw-unk' + (S.color === '?' ? ' active' : '') + '" data-c="?" title="Неизвестный цвет" aria-label="Неизвестный цвет" role="radio" aria-checked="' + (S.color === '?') + '">?</button>';
    $('swatches').innerHTML = h;
  }

  function renderFlasks() {
    var v = view(), nxt = S.plan && S.k < S.plan.moves.length ? S.plan.moves[S.k] : null, h = '';
    var box = $('flasks'); box.style.setProperty('--cap', S.cap);
    v.forEach(function (f, i) {
      var cls = 'fl';
      if (nxt && nxt[0] === i) cls += ' is-from';
      if (nxt && nxt[1] === i) cls += ' is-to';
      var full = f.length === S.cap && f.every(function (c) { return c === f[0] && c !== '?'; });
      if (full) cls += ' is-full';
      h += '<button type="button" class="' + cls + '" data-i="' + i + '" aria-label="Колба ' + (i + 1) + ': ' + (f.length ? f.map(function (c) { var o = colorOf(c); return o ? o.name : 'неизвестно'; }).reverse().join(', ') + ' (сверху вниз)' : 'пусто') + '"' + (S.plan ? ' tabindex="-1"' : '') + '><span class="fl-glass">';
      for (var s = 0; s < S.cap; s++) {
        var c = f[s];
        if (c === undefined) h += '<span class="fl-cell"></span>';
        else if (c === '?') h += '<span class="fl-cell unk">?</span>';
        else h += '<span class="fl-cell on" style="--c:' + colorOf(c).hex + '"></span>';
      }
      h += '</span><span class="fl-n">' + (i + 1) + '</span></button>';
    });
    box.innerHTML = h;
    box.classList.toggle('locked', !!S.plan);
    $('nVal').textContent = S.flasks.length;
  }

  function renderAnalysis() {
    var v = view(), a = C.analyze(v, S.cap), h = '';
    h += '<div class="stats s3"><div class="stat"><span class="stat-label">Колб</span><span class="stat-value">' + a.flasks + '</span></div>' +
      '<div class="stat"><span class="stat-label">Пустых</span><span class="stat-value">' + a.empty + '</span></div>' +
      '<div class="stat"><span class="stat-label">Готовых колб</span><span class="stat-value good">' + a.solved + '</span></div>' +
      '<div class="stat"><span class="stat-label">Возможных ходов</span><span class="stat-value">' + a.moves + '</span></div>' +
      '<div class="stat"><span class="stat-label">Неизвестных</span><span class="stat-value' + (a.unknown ? ' warn' : '') + '">' + a.unknown + '</span></div>' +
      '<div class="stat"><span class="stat-label">Заполнено</span><span class="stat-value">' + a.total + '/' + (a.flasks * S.cap) + '</span></div></div>';
    if (a.errors.length) h += '<div class="banner bad">' + ICON('i-warning') + '<div>' + a.errors.map(esc).join('<br>') + '</div></div>';
    var rows = '';
    C.COLORS.forEach(function (c) {
      var n = a.counts[c.k]; if (!n) return;
      rows += '<div class="bar-row"><span class="dot" style="--c:' + c.hex + '" title="' + c.name + '"></span><div class="bar"><i style="width:' + Math.min(100, Math.round(n / S.cap * 100)) + '%;--c:' + c.hex + '"></i></div><b>' + n + '/' + S.cap + '</b></div>';
    });
    if (rows) h += '<div class="res-block"><div class="res-title">Распределение цветов</div>' + rows + '</div>';
    if (a.unknown) {
      var pr = a.predicted.map(function (p) { return '<span class="pill"><span class="dot" style="--c:' + colorOf(p.k).hex + ';width:12px;height:12px"></span>' + colorOf(p.k).name + ' ×' + p.missing + '</span>'; }).join(' ');
      h += '<div class="res-block"><div class="res-title">Предположительно скрыто</div>' + (pr ? '<div class="row" style="padding:6px 0 10px">' + pr + '</div>' : '') +
        '<div class="res-item"><span class="res-label">Скрытых клеток</span><span class="res-value">' + a.unknown + '</span></div>' +
        '<div class="res-item"><span class="res-label">Не хватает до полных цветов</span><span class="res-value">' + a.missingSum + '</span></div>' +
        (a.newColors ? '<div class="res-item"><span class="res-label">Ещё новых цветов</span><span class="res-value">≈ ' + a.newColors + '</span></div>' : '') + '</div>';
    }
    if (!rows && !a.unknown) h += '<div class="empty">Поле пока пустое.</div>';
    $('analysis').innerHTML = h;
  }

  function moveText(m, st) {
    var f = st[m[0]], c = colorOf(f[f.length - 1]);
    return { t: 'Колба ' + (m[0] + 1) + ' → колба ' + (m[1] + 1), s: (c ? c.name : '?') + (m[2] > 1 ? ' ×' + m[2] : ''), dot: c ? c.hex : '#999' };
  }

  function renderSolution() {
    var has = !!S.plan; $('solEmpty').hidden = has; $('solBox').hidden = !has;
    $('modePill').textContent = has ? 'Просмотр решения' : 'Редактирование';
    $('editTools').style.display = has ? 'none' : '';
    $('btnSolve').disabled = has || S.searching; $('btnClear').disabled = has || S.searching;
    $('btnSolve').style.display = has ? 'none' : '';
    if (!has) return;
    var n = S.plan.moves.length;
    $('stStep').textContent = S.k + ' / ' + n; $('stTotal').textContent = n;
    $('stGoal').textContent = S.plan.reveal ? 'Открыть цвет' : 'Всё по цветам';
    var cm = $('curMoveTxt'), cs = $('curMoveSub');
    if (S.k < n) {
      var st = C.applyAll(S.plan.start, S.plan.moves, S.k), mt = moveText(S.plan.moves[S.k], st);
      cm.innerHTML = '<span class="dot" style="--c:' + mt.dot + ';vertical-align:-2px;margin-right:8px"></span>Ход ' + (S.k + 1) + ': ' + mt.t; cs.textContent = mt.s;
    } else {
      cm.textContent = n ? (S.plan.reveal ? 'Готово: верхняя клетка открыта' : 'Готово: все колбы отсортированы') : 'Ходов не нужно';
      cs.textContent = S.plan.reveal ? 'Впишите открывшийся цвет и нажмите «Решить» ещё раз.' : '';
    }
    $('bPrev').disabled = S.k === 0; $('bFirst').disabled = S.k === 0; $('bNext').disabled = S.k >= n;
    $('bPlay').textContent = S.playing ? '⏸ Пауза' : '▶ Пуск'; $('bPlay').disabled = S.k >= n && !S.playing;
  }

  function renderHistory() {
    var h = lsGet(LS.hist) || [], box = $('history');
    if (!h.length) { box.innerHTML = '<div class="empty">Пока пусто. Каждое найденное решение попадёт сюда.</div>'; return; }
    box.innerHTML = h.map(function (e, i) {
      var d = new Date(e.t), tm = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) + ' · ' + ('0' + d.getDate()).slice(-2) + '.' + ('0' + (d.getMonth() + 1)).slice(-2);
      return '<div class="item"><div class="grow"><div class="item-title">' + e.start.length + ' колб · ' + e.moves.length + ' ходов' + (e.reveal ? ' · до раскрытия' : '') + '</div><div class="item-sub">' + tm + '</div></div><button class="btn btn-sm btn-ghost" type="button" data-h="' + i + '">Показать</button></div>';
    }).join('');
  }

  function renderAll() { renderFlasks(); renderAnalysis(); renderSolution(); }

  // ---------- действия ----------
  function stopPlay() { S.playing = false; clearTimeout(S.timer); }
  function tick() {
    if (!S.playing) return;
    if (S.k >= S.plan.moves.length) { stopPlay(); renderSolution(); return; }
    S.k++; renderAll();
    if (S.k >= S.plan.moves.length) { stopPlay(); renderSolution(); return; }
    S.timer = setTimeout(tick, S.delay);
  }
  function togglePlay() {
    if (S.playing) { stopPlay(); renderSolution(); return; }
    if (S.k >= S.plan.moves.length) return;
    S.playing = true; renderSolution(); S.timer = setTimeout(tick, Math.min(S.delay, 500));
  }

  function setFlasks(fl) { stopPlay(); S.plan = null; S.k = 0; S.flasks = normalize(fl); renderAll(); autosave(); }

  function cancelSearch() { S.search = null; S.searching = false; $('solveTxt').textContent = 'Решить'; }
  function solve() {
    if (S.searching) { cancelSearch(); say('Поиск остановлен.'); renderSolution(); return; }
    var a = C.analyze(S.flasks, S.cap);
    if (a.errors.length) { say('Исправьте ошибки: ' + a.errors[0]); return; }
    if (!a.total) { say('Поле пустое — добавьте цвета.'); return; }
    if (C.isSolved(S.flasks, S.cap) && !a.unknown) { say('Колбы уже отсортированы — ходов не нужно.'); return; }
    var reveal = a.unknown > 0;
    S.search = C.createSearch(S.flasks, S.cap, { reveal: reveal, maxNodes: S.limit }); S.searching = true;
    var start = C.clone(S.flasks);
    $('solveTxt').textContent = 'Стоп'; $('btnSolve').disabled = false;
    say(reveal ? 'Ищу ходы до раскрытия скрытого цвета…' : 'Ищу решение…');
    (function loop() {
      var sr = S.search; if (!sr) return;
      var st = sr.run(350);
      if (st === 'running') { say((reveal ? 'Ищу ходы до раскрытия… ' : 'Ищу решение… ') + sr.expanded + ' позиций'); (window.requestAnimationFrame || function (fn) { setTimeout(fn, 0); })(loop); return; }
      cancelSearch();
      if (st === 'found') {
        var mv = sr.result.moves;
        S.plan = { start: start, moves: mv, reveal: reveal }; S.k = 0;
        var h = lsGet(LS.hist) || []; h.unshift({ t: Date.now(), cap: S.cap, start: start, moves: mv, reveal: reveal }); lsSet(LS.hist, h.slice(0, 30));
        say(mv.length ? 'Найдено: ' + mv.length + ' ходов.' : 'Ходов не нужно.');
        renderAll(); renderHistory();
      } else if (st === 'limit') {
        say('За лимит поиска решения не найдено. Увеличьте лимит в «Настройках» или проверьте цвета.'); renderSolution();
      } else {
        var emptyN = a.empty;
        say(emptyN === 0 ? 'Решения нет: нет ни одной пустой колбы, переливать некуда.' : (reveal ? 'Не нашёл ходов, открывающих скрытый цвет — проверьте поле.' : 'Решения нет. Проверьте цвета: возможно, где-то ошибка.')); renderSolution();
      }
    })();
  }

  function showMoves() {
    if (!S.plan) return;
    var st = C.clone(S.plan.start), h = '';
    S.plan.moves.forEach(function (m, i) {
      var mt = moveText(m, st); st = C.applyMove(st, m);
      h += '<div class="item clickable' + (i === S.k ? ' is-active' : '') + (i < S.k ? ' is-done' : '') + '" data-k="' + i + '"><span class="dot" style="--c:' + mt.dot + '"></span><div class="grow"><div class="item-title">' + (i + 1) + '. ' + mt.t + '</div><div class="item-sub">' + mt.s + '</div></div></div>';
    });
    $('movesList').innerHTML = h || '<div class="empty">Ходов нет.</div>';
    bootstrap.Modal.getOrCreateInstance($('movesModal')).show();
  }

  function openLoad() {
    var sv = lsGet(LS.save), au = lsGet(LS.auto), h = '';
    function row(t, name, e, k) {
      var d = e ? new Date(e.t) : null;
      return '<div class="item"><div class="grow"><div class="item-title">' + name + '</div><div class="item-sub">' + (e ? e.flasks.length + ' колб · вместимость ' + e.cap + ' · ' + d.toLocaleString('ru-RU') : 'Нет данных') + '</div></div>' +
        '<button class="btn btn-sm btn-ghost" type="button" data-l="' + k + '"' + (e ? '' : ' disabled') + '>Загрузить</button></div>';
    }
    h += row(0, 'Сохранённое', sv, 'save') + row(0, 'Автосохранённое', au, 'auto');
    $('loadList').innerHTML = h;
    bootstrap.Modal.getOrCreateInstance($('loadModal')).show();
  }

  function applyCap(cap) { S.cap = cap; saveSettings(); }
  function preset(nc, ne, hidden) {
    var p = C.randomPuzzle(nc, ne, S.cap, Date.now() & 0xffffff);
    if (!p) { say('Не удалось собрать поле — попробуйте ещё раз.'); return; }
    if (hidden) p = C.hideUnder(p, 0.6, Date.now() & 0xffff);
    setFlasks(p);
    say(hidden ? 'Поле на ' + p.length + ' колб: часть цветов скрыта. Нажмите «Решить» — решатель найдёт ходы до раскрытия.' : 'Случайное решаемое поле на ' + p.length + ' колб. Нажмите «Решить».');
  }

  // ---------- события ----------
  $('swatches').addEventListener('click', function (e) { var b = e.target.closest('.sw'); if (!b) return; S.color = b.getAttribute('data-c'); S.tool = 'paint'; syncTool(); renderSwatches(); });
  function syncTool() { document.querySelectorAll('[data-tool]').forEach(function (b) { var on = b.getAttribute('data-tool') === S.tool; b.classList.toggle('active', on); b.setAttribute('aria-checked', on); }); }
  document.querySelectorAll('[data-tool]').forEach(function (b) { b.addEventListener('click', function () { S.tool = b.getAttribute('data-tool'); syncTool(); }); });

  $('flasks').addEventListener('click', function (e) {
    if (S.plan) return;
    var b = e.target.closest('.fl'); if (!b) return;
    var i = +b.getAttribute('data-i'), f = S.flasks[i];
    if (S.tool === 'erase') { if (f.length) f.pop(); }
    else { if (f.length >= S.cap) { say('Колба ' + (i + 1) + ' уже полная.'); return; } f.push(S.color); }
    renderAll(); autosave();
  });
  $('nMinus').addEventListener('click', function () { if (S.plan || S.flasks.length <= 3) return; S.flasks.pop(); renderAll(); autosave(); });
  $('nPlus').addEventListener('click', function () { if (S.plan || S.flasks.length >= 18) return; S.flasks.push([]); renderAll(); autosave(); });
  $('btnClear').addEventListener('click', function () { setFlasks(emptyFlasks(S.flasks.length)); say('Поле очищено.'); });
  $('btnSolve').addEventListener('click', solve);
  $('btnStd').addEventListener('click', function () { preset(7, 2, false); });
  $('btnUnk').addEventListener('click', function () { preset(10, 2, true); });
  $('btnSave').addEventListener('click', function () { lsSet(LS.save, { t: Date.now(), cap: S.cap, flasks: S.plan ? S.plan.start : S.flasks }); say('Поле сохранено.'); });
  $('btnLoad').addEventListener('click', openLoad);
  $('btnSet').addEventListener('click', function () { $('capSel').value = S.cap; $('limSel').value = S.limit; $('autoSave').checked = S.autosave; bootstrap.Modal.getOrCreateInstance($('setModal')).show(); });
  $('btnHelp').addEventListener('click', function () { bootstrap.Modal.getOrCreateInstance($('helpModal')).show(); });
  $('btnShot').addEventListener('click', function () { var f = document.querySelector('.alh-ai-fab'); if (f) f.click(); });
  $('bEdit').addEventListener('click', function () { stopPlay(); var st = S.plan.start; S.plan = null; S.k = 0; S.flasks = C.clone(st); renderAll(); autosave(); say('Можно менять поле.'); });
  $('bFirst').addEventListener('click', function () { stopPlay(); S.k = 0; renderAll(); });
  $('bPrev').addEventListener('click', function () { stopPlay(); if (S.k > 0) S.k--; renderAll(); });
  $('bNext').addEventListener('click', function () { stopPlay(); if (S.k < S.plan.moves.length) S.k++; renderAll(); });
  $('bPlay').addEventListener('click', togglePlay);
  $('bList').addEventListener('click', showMoves);
  $('delaySel').addEventListener('change', function () { S.delay = +this.value; saveSettings(); });
  $('movesList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-k]'); if (!b) return; stopPlay(); S.k = +b.getAttribute('data-k'); renderAll();
    bootstrap.Modal.getInstance($('movesModal')).hide();
  });
  $('loadList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-l]'); if (!b) return;
    var d = lsGet(b.getAttribute('data-l') === 'save' ? LS.save : LS.auto); if (!d) return;
    S.cap = d.cap || 4; saveSettings(); setFlasks(d.flasks); say('Поле загружено.');
    bootstrap.Modal.getInstance($('loadModal')).hide();
  });
  $('history').addEventListener('click', function (e) {
    var b = e.target.closest('[data-h]'); if (!b) return; var h = lsGet(LS.hist) || [], it = h[+b.getAttribute('data-h')]; if (!it) return;
    stopPlay(); S.cap = it.cap || 4; S.flasks = C.clone(it.start); S.plan = { start: C.clone(it.start), moves: it.moves, reveal: it.reveal }; S.k = 0;
    renderAll(); say('Показано сохранённое решение.'); window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  $('hisClear').addEventListener('click', function () { lsSet(LS.hist, []); renderHistory(); });
  $('capSel').addEventListener('change', function () { applyCap(+this.value); S.flasks = normalize(S.flasks); renderAll(); autosave(); });
  $('limSel').addEventListener('change', function () { S.limit = +this.value; saveSettings(); });
  $('autoSave').addEventListener('change', function () { S.autosave = this.checked; saveSettings(); });

  // ИИ-заготовка: когда сервер подключат, сюда придёт { flasks: [["red","blue",...снизу вверх], ...] }
  window.ALH_AI_APPLY = function (r) {
    if (!r || !Array.isArray(r.flasks) || !r.flasks.length) return { ok: false, text: 'ИИ не прислал колбы.' };
    if (r.flasks.length > 18) return { ok: false, text: 'Слишком много колб: ' + r.flasks.length };
    var fl = [], bad = 0, cap = Math.max(S.cap, 3);
    r.flasks.forEach(function (f) { var a = []; (f || []).forEach(function (n) { var k = C.colorByEn(n); if (k) a.push(k); else bad++; }); cap = Math.max(cap, Math.min(a.length, 8)); fl.push(a); });
    if (cap !== S.cap) applyCap(cap);
    while (fl.length < 3) fl.push([]);
    setFlasks(fl);
    return { ok: true, text: 'Распознано колб: ' + fl.length + (bad ? ' (не опознано клеток: ' + bad + ')' : '') + '. Проверьте цвета.' };
  };

  // ---------- старт ----------
  (function init() {
    $('delaySel').value = String(S.delay);
    var au = lsGet(LS.auto);
    if (au && au.flasks && au.flasks.length >= 3 && au.flasks.some(function (f) { return f.length; })) { S.cap = au.cap || S.cap; S.flasks = normalize(au.flasks); say('Восстановлено автосохранённое поле.'); }
    else S.flasks = emptyFlasks(9);
    renderSwatches(); syncTool(); renderAll(); renderHistory();
  })();
})();
