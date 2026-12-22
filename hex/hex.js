/* Уничтожение блоков — интерфейс. Логика и ИИ-алгоритм лежат в hex-core.js */
(function () {
  'use strict';
  var H = window.HexCore, NS = 'http://www.w3.org/2000/svg';
  var $ = function (id) { return document.getElementById(id); };
  var LS = { game: 'alh_hex_game', set: 'alh_hex_set' };
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var SQ3 = Math.sqrt(3);

  var G = { board: null, tray: [], points: 0, turns: 0, sel: null, hint: null, goal: H.GOAL, burn: H.BURN, edit: false, tool: 'cell', color: 0, hist: [], log: [], chest: false };
  var set = lsGet(LS.set); if (set) { G.goal = set.goal || G.goal; G.burn = set.burn || G.burn; }

  // ---------- состояние ----------
  function newTray() { return H.randomTray(H.rng((Date.now() ^ (G.turns * 7919)) & 0xffffff)); }
  function newGame() {
    G.board = H.makeBoard(3); G.tray = newTray(); G.points = 0; G.turns = 0; G.sel = null; G.hint = null; G.hist = []; G.log = []; G.chest = false;
    logLine('=== Новая игра · цель ' + G.goal + ' · сгорание от ' + G.burn + ' ===');
  }
  function snap() { return JSON.stringify({ c: G.board.cells.map(function (c) { return [c.st, c.stack]; }), t: G.tray, p: G.points, n: G.turns, l: G.log.length, ch: G.chest }); }
  function restore(s) {
    var o = JSON.parse(s); o.c.forEach(function (c, i) { G.board.cells[i].st = c[0]; G.board.cells[i].stack = c[1]; });
    G.tray = o.t; G.points = o.p; G.turns = o.n; G.log.length = o.l; G.chest = o.ch; G.sel = null; G.hint = null;
  }
  function save() { lsSet(LS.game, JSON.parse(snap())); lsSet(LS.game + '_log', G.log.slice(-400)); }
  function load() {
    var o = lsGet(LS.game); if (!o || !o.c || o.c.length !== 37) return false;
    G.board = H.makeBoard(3); G.hist = []; G.log = lsGet(LS.game + '_log') || [];
    o.c.forEach(function (c, i) { G.board.cells[i].st = c[0]; G.board.cells[i].stack = c[1]; });
    G.tray = o.t; G.points = o.p; G.turns = o.n; G.chest = !!o.ch; return true;
  }
  function logLine(t) { G.log.push(t); }

  // ---------- рисование ----------
  function el(name, attrs, parent) { var e = document.createElementNS(NS, name); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  function hexPts(cx, cy, s) { var p = []; for (var i = 0; i < 6; i++) { var a = Math.PI / 180 * (60 * i - 30); p.push((cx + s * Math.cos(a)).toFixed(1) + ',' + (cy + s * Math.sin(a)).toFixed(1)); } return p.join(' '); }
  function lum(hex) { var n = parseInt(hex.slice(1), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000; }
  function drawStack(g, cx, cy, stack, s, dy) {
    stack.forEach(function (c, i) {
      var y = cy - i * dy, col = H.COLORS[c].hex;
      el('polygon', { points: hexPts(cx, y + dy * 0.6, s), fill: 'rgba(0,0,0,.28)' }, g);
      el('polygon', { points: hexPts(cx, y, s), fill: col, stroke: 'rgba(0,0,0,.4)', 'stroke-width': 1.2 }, g);
    });
    if (stack.length) {
      var tr = H.topRun(stack), y = cy - (stack.length - 1) * dy;
      el('polygon', { points: hexPts(cx, y - 1, s * 0.62), fill: 'rgba(255,255,255,.22)' }, g);
      if (tr.n >= 2 || stack.length >= 2) {
        var t = el('text', { x: cx, y: y + 4.5, 'text-anchor': 'middle', 'font-size': s * 0.62, 'font-weight': 800, 'font-family': 'Rubik, sans-serif', fill: lum(H.COLORS[tr.c].hex) > 150 ? '#2b1b05' : '#fff' }, g);
        t.textContent = tr.n;
      }
    }
  }
  function renderBoard() {
    var svg = $('board'), S = 30, b = G.board, minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    svg.innerHTML = '';
    b.cells.forEach(function (c) { var x = S * SQ3 * (c.q + c.r / 2), y = S * 1.5 * c.r; c._x = x; c._y = y; minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); });
    var padT = 70;
    svg.setAttribute('viewBox', (minX - S * 1.1).toFixed(0) + ' ' + (minY - S - padT).toFixed(0) + ' ' + (maxX - minX + S * 2.2).toFixed(0) + ' ' + (maxY - minY + S * 2 + padT + 8).toFixed(0));
    b.cells.forEach(function (c, i) {
      var g = el('g', { class: 'hc' + (G.hint && G.hint.cell === i ? ' hint' : ''), 'data-i': i }, svg);
      var base = el('polygon', { points: hexPts(c._x, c._y, S * 0.96), class: 'hc-base st-' + c.st }, g);
      if (c.st === 'hidden') { var t = el('text', { x: c._x, y: c._y + 6, 'text-anchor': 'middle', 'font-size': 18, 'font-weight': 800, class: 'hc-q' }, g); t.textContent = '?'; }
      else if (c.st === 'locked') {
        el('rect', { x: c._x - 7, y: c._y - 1, width: 14, height: 11, rx: 2, class: 'hc-lock' }, g);
        el('path', { d: 'M' + (c._x - 4) + ' ' + (c._y - 1) + 'v-4a4 4 0 0 1 8 0v4', fill: 'none', 'stroke-width': 2.4, class: 'hc-lock-s' }, g);
      } else drawStack(g, c._x, c._y, c.stack, S * 0.84, 4.2);
    });
  }
  function groupName(g) {
    var out = [], i = 0;
    while (i < g.length) { var j = i; while (j < g.length && g[j] === g[i]) j++; out.push(H.COLORS[g[i]].name + '×' + (j - i)); i = j; }
    return out.join(', ');
  }
  function renderTray() {
    var h = '';
    G.tray.forEach(function (g, i) {
      var cls = 'hx-g' + (G.sel === i ? ' sel' : '') + (G.hint && G.hint.g === i ? ' hint' : '') + (g ? '' : ' used');
      h += '<button type="button" class="' + cls + '" data-g="' + i + '" aria-label="Группа ' + (i + 1) + (g ? ': ' + groupName(g) : ': пусто') + '"><svg viewBox="-20 -52 40 68" aria-hidden="true"></svg><span class="hx-gl">' + (g ? g.length + ' плиток' : 'пусто') + '</span></button>';
    });
    $('tray').innerHTML = h;
    var svgs = $('tray').querySelectorAll('svg');
    G.tray.forEach(function (g, i) { if (g) drawStack(el('g', {}, svgs[i]), 0, 0, g, 13, 5); });
  }
  function renderSide() {
    var pct = Math.min(100, Math.round(G.points / G.goal * 100)), won = G.points >= G.goal;
    $('scoreTxt').textContent = G.points + ' / ' + G.goal; $('scoreBar').style.width = pct + '%';
    var cp = $('chestPill'); cp.textContent = won ? 'Сундук открыт' : 'Сундук закрыт'; cp.className = 'pill ' + (won ? 'ok' : '');
    $('stPts').textContent = G.points; $('stTurns').textContent = G.turns; $('stFree').textContent = H.freeCells(G.board).length;
    var counts = [0, 0, 0, 0, 0, 0], total = 0; G.board.cells.forEach(function (c) { c.stack.forEach(function (x) { counts[x]++; total++; }); });
    var h = ''; counts.forEach(function (n, i) { if (n) h += '<div class="bar-row"><span class="dot" style="--c:' + H.COLORS[i].hex + '" title="' + H.COLORS[i].name + '"></span><div class="bar"><i style="width:' + Math.min(100, Math.round(n / Math.max(total, 1) * 100)) + '%;--c:' + H.COLORS[i].hex + '"></i></div><b>' + n + '</b></div>'; });
    $('tilesInfo').innerHTML = h || '<div class="hint" style="padding:6px 0 8px">Плиток на поле пока нет.</div>';
    $('log').textContent = G.log.length ? G.log.join('\n') : 'Журнал пуст.';
    $('log').scrollTop = 1e9;
    $('btnUndo').disabled = !G.hist.length;
    $('modePill').textContent = G.edit ? 'Редактор' : 'Игра';
  }
  function renderAll() { renderBoard(); renderTray(); renderSide(); }
  function say(t) { $('status').textContent = t; }
  function cellName(i) { var c = G.board.cells[i]; return '(' + c.q + ', ' + c.r + ')'; }

  // ---------- ход ----------
  function doPlace(ci, gi) {
    var g = G.tray[gi]; if (!g || !H.canPlace(G.board, ci)) return false;
    G.hist.push(snap()); if (G.hist.length > 60) G.hist.shift();
    var r = H.place(G.board, ci, g, G.burn), mv = 0, bn = 0;
    r.steps.forEach(function (s) { if (s.t === 'move') mv++; else if (s.t === 'burn') bn++; });
    G.tray[gi] = null; G.points += r.points; G.turns++; G.sel = null; G.hint = null;
    logLine('Ход ' + G.turns + ': группа ' + (gi + 1) + ' [' + groupName(g) + '] → клетка ' + cellName(ci) + '; слияний ' + mv + (bn ? '; сгорело слоёв ' + bn : '') + '; ' + (r.points ? '+' + r.points + ' очков' : 'без очков') + ' (всего ' + G.points + ')');
    if (G.tray.every(function (x) { return !x; })) { G.tray = newTray(); logLine('— новый лоток —'); }
    renderAll(); save();
    var free = H.freeCells(G.board).length;
    if (G.points >= G.goal && !G.chest) {
      G.chest = true; save(); $('chestTxt').textContent = 'Набрано ' + G.points + ' очков за ' + G.turns + ' ходов. Цель ' + G.goal + ' достигнута — сундук ваш!';
      bootstrap.Modal.getOrCreateInstance($('chestModal')).show();
    } else if (!free) say('Свободных клеток не осталось — партия окончена. Можно отменить ход.');
    else say(r.points ? 'Сгорело! +' + r.points + ' очков.' : (mv ? 'Слияний: ' + mv + '.' : 'Группа поставлена.'));
    return true;
  }
  function hint(apply) {
    var m = H.bestMove(G.board, G.tray, G.burn);
    if (!m) { say('Ходов нет: свободных клеток не осталось.'); return; }
    if (apply) { G.sel = m.g; doPlace(m.cell, m.g); return; }
    G.hint = { g: m.g, cell: m.cell }; G.sel = m.g; renderAll();
    say('Лучший ход: группа ' + (m.g + 1) + ' → клетка ' + cellName(m.cell) + (m.points ? ', сгорит слой: +' + m.points : (m.moves ? ', слияний: ' + m.moves : '')) + '.');
  }
  function undo() { if (!G.hist.length) return; restore(G.hist.pop()); renderAll(); save(); say('Ход отменён.'); }

  // ---------- симуляция ----------
  function simulate() {
    var turns = +$('simTurns').value, tray = G.tray.map(function (g) { return g && g.slice(); });
    var t0 = Date.now(), res = H.simulate(G.board, tray, { goal: G.goal, burn: G.burn, maxTurns: turns, seed: Date.now() & 0xffffff, points: G.points });
    logLine('=== Симуляция из текущей позиции (до ' + turns + ' ходов) ===');
    res.log.forEach(function (l) { logLine('  ' + l.turn + '. группа ' + (l.g + 1) + ' [' + groupName(l.group) + '] → (' + l.q + ', ' + l.r + '); слияний ' + l.moves + (l.burned ? '; сгорело ' + l.burned : '') + '; ' + (l.points ? '+' + l.points : '0') + ' (всего ' + l.total + ')'); });
    logLine('=== Итог: ' + res.points + ' очков за ' + res.turns + ' ходов — ' + (res.won ? 'цель достигнута' : (res.stuck ? 'нет ходов' : 'лимит ходов')) + ' ===');
    $('simResult').innerHTML = '<div class="stats s3"><div class="stat"><span class="stat-label">Очки</span><span class="stat-value good">' + res.points + '</span></div><div class="stat"><span class="stat-label">Ходов</span><span class="stat-value">' + res.turns + '</span></div><div class="stat"><span class="stat-label">Итог</span><span class="stat-value ' + (res.won ? 'good' : 'warn') + '" style="font-size:1rem">' + (res.won ? 'Цель взята' : (res.stuck ? 'Нет ходов' : 'Лимит')) + '</span></div></div><p class="hint">Расчёт занял ' + (Date.now() - t0) + ' мс. Текущая партия не изменена; подробности — в журнале.</p>';
    renderSide(); save();
  }

  // ---------- редактор ----------
  var NEXT = { open: 'hidden', hidden: 'locked', locked: 'open' };
  function editCell(i) {
    var c = G.board.cells[i];
    if (G.tool === 'cell') { c.st = NEXT[c.st]; if (c.st !== 'open') c.stack = []; }
    else if (G.tool === 'add') { if (c.st !== 'open') c.st = 'open'; if (c.stack.length < H.MAXH) c.stack.push(G.color); }
    else if (c.stack.length) c.stack.pop();
    G.hint = null; renderAll(); save();
  }
  function editGroup(i) {
    if (G.tool === 'add') { if (!G.tray[i]) G.tray[i] = []; if (G.tray[i].length < 8) G.tray[i].push(G.color); }
    else if (G.tool === 'del') { if (G.tray[i]) { G.tray[i].pop(); if (!G.tray[i].length) G.tray[i] = null; } }
    else say('Для лотка выберите «+ Плитка» или «− Плитка».');
    G.hint = null; renderAll(); save();
  }

  // ---------- события ----------
  $('board').addEventListener('click', function (e) {
    var g = e.target.closest('.hc'); if (!g) return; var i = +g.getAttribute('data-i'), c = G.board.cells[i];
    if (G.edit) { editCell(i); return; }
    if (G.sel === null) { say('Сначала выберите группу в лотке.'); return; }
    if (c.st !== 'open') { say(c.st === 'hidden' ? 'Клетка скрыта туманом — пока недоступна.' : 'Клетка закрыта.'); return; }
    if (c.stack.length) { say('Клетка занята — выберите пустую.'); return; }
    doPlace(i, G.sel);
  });
  $('tray').addEventListener('click', function (e) {
    var b = e.target.closest('.hx-g'); if (!b) return; var i = +b.getAttribute('data-g');
    if (G.edit) { editGroup(i); return; }
    if (!G.tray[i]) return; G.sel = G.sel === i ? null : i; G.hint = null; renderTray(); say(G.sel === null ? 'Выбор снят.' : 'Группа ' + (i + 1) + ' выбрана — нажмите на пустую клетку.');
  });
  function sw() {
    var h = ''; H.COLORS.forEach(function (c, i) { h += '<button type="button" class="sw' + (G.color === i ? ' active' : '') + '" data-c="' + i + '" style="--c:' + c.hex + '" title="' + c.name + '" aria-label="' + c.name + '" role="radio" aria-checked="' + (G.color === i) + '"></button>'; });
    $('swatches').innerHTML = h;
  }
  $('swatches').addEventListener('click', function (e) { var b = e.target.closest('.sw'); if (!b) return; G.color = +b.getAttribute('data-c'); if (G.tool === 'cell' || G.tool === 'del') G.tool = 'add'; syncTool(); sw(); });
  function syncTool() { document.querySelectorAll('[data-tool]').forEach(function (b) { var on = b.getAttribute('data-tool') === G.tool; b.classList.toggle('active', on); b.setAttribute('aria-checked', on); }); }
  document.querySelectorAll('[data-tool]').forEach(function (b) { b.addEventListener('click', function () { G.tool = b.getAttribute('data-tool'); syncTool(); }); });
  $('btnEdit').addEventListener('click', function () {
    G.edit = !G.edit; G.sel = null; G.hint = null; $('editTools').hidden = !G.edit;
    $('btnEdit').classList.toggle('btn-leaf', G.edit); $('btnEdit').classList.toggle('btn-ghost', !G.edit);
    say(G.edit ? 'Редактор: отметьте на поле то, что видите в игре.' : 'Режим игры.'); renderSide();
  });
  $('btnWipe').addEventListener('click', function () { G.board.cells.forEach(function (c) { c.stack = []; }); G.points = 0; G.turns = 0; G.hint = null; renderAll(); save(); say('Плитки с поля убраны.'); });
  $('btnTray').addEventListener('click', function () { G.tray = newTray(); G.hint = null; renderAll(); save(); });
  $('btnNew').addEventListener('click', function () { newGame(); renderAll(); save(); say('Новая игра. Выберите группу в лотке.'); });
  $('chestNew').addEventListener('click', function () { bootstrap.Modal.getInstance($('chestModal')).hide(); $('btnNew').click(); });
  $('btnUndo').addEventListener('click', undo);
  $('btnHint').addEventListener('click', function () { hint(false); });
  $('btnAi').addEventListener('click', function () { hint(true); });
  $('btnSim').addEventListener('click', simulate);
  $('btnHelp').addEventListener('click', function () { bootstrap.Modal.getOrCreateInstance($('helpModal')).show(); });
  $('btnSet').addEventListener('click', function () { $('goalIn').value = G.goal; $('burnIn').value = G.burn; bootstrap.Modal.getOrCreateInstance($('setModal')).show(); });
  $('setOk').addEventListener('click', function () {
    var g = Math.max(10, Math.min(500, parseInt($('goalIn').value, 10) || H.GOAL)), b = Math.max(4, Math.min(20, parseInt($('burnIn').value, 10) || H.BURN));
    G.goal = g; G.burn = b; lsSet(LS.set, { goal: g, burn: b }); bootstrap.Modal.getInstance($('setModal')).hide(); renderSide(); say('Правила обновлены: цель ' + g + ', сгорание от ' + b + '.');
  });
  $('logClear').addEventListener('click', function () { G.log = []; renderSide(); save(); });
  $('logCopy').addEventListener('click', function () {
    var txt = G.log.join('\n');
    function fallback() { var ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); say('Журнал скопирован.'); } catch (e) { say('Не удалось скопировать.'); } ta.remove(); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { say('Журнал скопирован.'); }, fallback); else fallback();
  });
  $('logSave').addEventListener('click', function () {
    var a = document.createElement('a'), u = URL.createObjectURL(new Blob([G.log.join('\n')], { type: 'text/plain;charset=utf-8' }));
    a.href = u; a.download = 'hex-log.txt'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 1000);
  });

  // ---------- старт ----------
  if (!load()) newGame();
  sw(); syncTool(); renderAll(); save();
})();
