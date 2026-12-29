/* =====================================================================
   Уничтожение блоков — логика (без интерфейса; работает и в браузере, и в Node).
   Поле — шестиугольные клетки. В клетке стопка плиток (цвета снизу вверх).
   Правила: группу из лотка ставят на пустую открытую клетку. Если сверху у соседних стопок
   одинаковый цвет, плитки этого цвета переходят в стопку, где их больше. Когда сверху набирается
   10 и более плиток одного цвета — они сгорают и дают очки. Цель — набрать очки (по умолчанию 80).
   ===================================================================== */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.HexCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var COLORS = [
    { name: 'Красный', hex: '#e53935' }, { name: 'Синий', hex: '#2962ff' }, { name: 'Зелёный', hex: '#2e9e4f' },
    { name: 'Жёлтый', hex: '#fdd835' }, { name: 'Фиолетовый', hex: '#7e3ff2' }, { name: 'Оранжевый', hex: '#fb8c00' }
  ];
  var DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  var BURN = 10, GOAL = 80, MAXH = 30;

  function rng(seed) { var s = (seed >>> 0) || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  function makeBoard(R) {
    R = R == null ? 3 : Math.floor(Number(R));
    if (!Number.isFinite(R) || R < 1 || R > 8) throw new RangeError('Радиус поля должен быть от 1 до 8');
    var cells = [], idx = {}, q, r;
    for (q = -R; q <= R; q++) for (r = Math.max(-R, -q - R); r <= Math.min(R, -q + R); r++) {
      var d = Math.max(Math.abs(q), Math.abs(r), Math.abs(-q - r));
      var st = 'open';
      if (d === R && R >= 2) st = (q === 0 || r === 0 || q + r === 0) ? 'locked' : 'hidden';
      idx[q + ',' + r] = cells.length; cells.push({ q: q, r: r, st: st, stack: [] });
    }
    var nb = cells.map(function (c) {
      var out = []; DIRS.forEach(function (d) { var k = idx[(c.q + d[0]) + ',' + (c.r + d[1])]; if (k !== undefined) out.push(k); });
      return out;
    });
    return { R: R, cells: cells, nb: nb, idx: idx };
  }
  function cloneBoard(b) {
    return { R: b.R, nb: b.nb, idx: b.idx, cells: b.cells.map(function (c) { return { q: c.q, r: c.r, st: c.st, stack: c.stack.slice() }; }) };
  }

  function topRun(stack) {
    if (!stack.length) return { c: -1, n: 0 };
    var c = stack[stack.length - 1], n = 1;
    while (n < stack.length && stack[stack.length - 1 - n] === c) n++;
    return { c: c, n: n };
  }

  // Доводит поле до устойчивого состояния. Возвращает {points, steps:[{t:'move'|'burn',...}]}
  function resolve(b, burn) {
    if (!b || !Array.isArray(b.cells) || !Array.isArray(b.nb) || b.cells.length !== b.nb.length) throw new TypeError('Некорректное игровое поле');
    burn = burn == null ? BURN : Math.floor(Number(burn));
    if (!Number.isFinite(burn) || burn < 1 || burn > MAXH) throw new RangeError('Порог сгорания должен быть от 1 до ' + MAXH);
    var points = 0, steps = [], guard = 0, changed = true;
    while (changed && guard++ < 2000) {
      changed = false;
      for (var i = 0; i < b.cells.length && !changed; i++) {
        var A = b.cells[i]; if (!A.stack.length) continue;
        var ra = topRun(A.stack);
        for (var k = 0; k < b.nb[i].length; k++) {
          var j = b.nb[i][k], B = b.cells[j]; if (!B.stack.length) continue;
          var rb = topRun(B.stack); if (rb.c !== ra.c) continue;
          // источник — тот, у кого верхний слой короче (при равенстве — стопка ниже, затем меньший индекс)
          var src = i, dst = j;
          if (ra.n > rb.n || (ra.n === rb.n && (A.stack.length > B.stack.length || (A.stack.length === B.stack.length && i > j)))) { src = j; dst = i; }
          var S = b.cells[src], D = b.cells[dst], run = topRun(S.stack);
          if (D.stack.length + run.n > MAXH) continue;
          S.stack.length -= run.n;
          for (var t = 0; t < run.n; t++) D.stack.push(run.c);
          steps.push({ t: 'move', from: src, to: dst, c: run.c, n: run.n });
          var tr = topRun(D.stack);
          if (tr.n >= burn) {
            D.stack.length -= tr.n; points += tr.n;
            steps.push({ t: 'burn', at: dst, c: tr.c, n: tr.n });
            b.nb[dst].forEach(function (x) { if (b.cells[x].st === 'hidden') { b.cells[x].st = 'open'; steps.push({ t: 'reveal', at: x }); } });
          }
          changed = true; break;
        }
      }
    }
    if (changed) throw new RangeError('Разрешение поля превысило безопасный лимит шагов');
    return { points: points, steps: steps };
  }

  function canPlace(b, i) { var c = b.cells[i]; return !!c && c.st === 'open' && c.stack.length === 0; }
  function place(b, i, group, burn) {
    if (!canPlace(b, i)) return null;
    if (!Array.isArray(group) || !group.length || group.length > MAXH || group.some(function (color) { return !Number.isInteger(color) || color < 0 || color >= COLORS.length; })) throw new TypeError('Некорректная группа плиток');
    b.cells[i].stack = group.slice();
    var r = resolve(b, burn); r.placed = i; return r;
  }
  function freeCells(b) { var o = []; b.cells.forEach(function (c, i) { if (c.st === 'open' && !c.stack.length) o.push(i); }); return o; }

  function randomGroup(rnd, ncol) {
    ncol = ncol == null ? COLORS.length : Math.max(1, Math.min(COLORS.length, Math.floor(Number(ncol))));
    rnd = typeof rnd === 'function' ? rnd : Math.random;
    var h = 2 + Math.floor(rnd() * 3), c1 = Math.floor(rnd() * ncol), g = [], i;
    var split = rnd() < 0.45 ? 1 + Math.floor(rnd() * (h - 1)) : h, c2 = (c1 + 1 + Math.floor(rnd() * (ncol - 1))) % ncol;
    for (i = 0; i < h; i++) g.push(i < split ? c1 : c2);
    return g;
  }
  function randomTray(rnd, ncol) { return [randomGroup(rnd, ncol), randomGroup(rnd, ncol), randomGroup(rnd, ncol)]; }

  // ---------- оценка и подсказка ----------
  function evaluate(b, points, burn) {
    var filled = 0, hsum = 0, hmax = 0, free = 0, adj = 0;
    b.cells.forEach(function (c, i) {
      if (c.st !== 'open') return;
      if (c.stack.length) {
        filled++; hsum += c.stack.length; if (c.stack.length > hmax) hmax = c.stack.length;
        var tr = topRun(c.stack); adj += tr.n * tr.n * 0.15;       // длинные верхние слои — к сгоранию
      } else free++;
    });
    return points * 100 + free * 12 - hsum * 0.8 - hmax * 1.5 + adj;
  }
  // Лучший ход: {g, cell, score, points, moves, burned}
  function bestMove(b, tray, burn) {
    if (!b || !Array.isArray(b.cells) || !Array.isArray(tray)) throw new TypeError('Некорректное поле или лоток');
    var first = [], free = freeCells(b);
    tray.forEach(function (g, gi) {
      if (!g) return;
      free.forEach(function (ci) {
        var nb = cloneBoard(b), r = place(nb, ci, g, burn);
        if (!r) return;
        var moved = r.steps.filter(function (step) { return step.t === 'move'; }).length;
        var burned = r.steps.filter(function (step) { return step.t === 'burn'; }).length;
        var base = evaluate(nb, r.points, burn) + moved * 2 + 35;
        if (!freeCells(nb).length) base -= 500;
        first.push({ g: gi, cell: ci, board: nb, points: r.points, moves: moved, burned: burned, base: base });
      });
    });
    if (!first.length) return null;
    first.sort(function (a, b) { return b.base - a.base; });
    // Two-ply search over the remaining tray: avoid locally attractive moves
    // that leave the other available groups unusable.
    var best = null;
    for (var fi = 0; fi < first.length; fi++) {
      var candidate = first[fi], secondBest = evaluate(candidate.board, candidate.points, burn) + candidate.moves * 2 + 35;
      for (var gi = 0; gi < tray.length; gi++) {
        if (gi === candidate.g || !tray[gi]) continue;
        var cells = freeCells(candidate.board);
        for (var ci = 0; ci < cells.length; ci++) {
          var nextBoard = cloneBoard(candidate.board);
          var next = place(nextBoard, cells[ci], tray[gi], burn);
          if (!next) continue;
          var nextMoves = next.steps.filter(function (step) { return step.t === 'move'; }).length;
          var value = evaluate(nextBoard, candidate.points + next.points, burn) +
            (candidate.moves + nextMoves) * 2 + 70;
          if (!freeCells(nextBoard).length) value -= 500;
          if (value > secondBest) secondBest = value;
        }
      }
      var result = {
        g: candidate.g, cell: candidate.cell, score: secondBest,
        points: candidate.points, moves: candidate.moves, burned: candidate.burned
      };
      if (!best || result.score > best.score) best = result;
    }
    return best;
  }

  // Симуляция партии: возвращает { points, turns, log:[...], won, board }
  function simulate(b0, tray0, opt) {
    opt = opt || {};
    if (!b0 || !Array.isArray(b0.cells) || !Array.isArray(tray0)) throw new TypeError('Некорректное поле или лоток для симуляции');
    var b = cloneBoard(b0), tray = tray0.map(function (g) { return g && g.slice(); }), rnd = rng(opt.seed == null ? 1 : opt.seed), points = Math.max(0, Number(opt.points) || 0);
    var goal = Math.max(1, Number(opt.goal) || GOAL), maxTurns = Math.max(1, Math.min(10000, Math.floor(Number(opt.maxTurns) || 80))), log = [], turn = 0, burn = opt.burn == null ? BURN : opt.burn, stuck = false;
    while (points < goal && turn < maxTurns) {
      if (tray.every(function (g) { return !g; })) tray = randomTray(rnd);
      var m = bestMove(b, tray, burn);
      if (!m) { stuck = true; break; }
      var g = tray[m.g], r = place(b, m.cell, g, burn); tray[m.g] = null; points += r.points; turn++;
      log.push({ turn: turn, g: m.g, group: g, cell: m.cell, q: b.cells[m.cell].q, r: b.cells[m.cell].r, points: r.points, total: points, moves: m.moves, burned: m.burned });
    }
    return { points: points, turns: turn, log: log, won: points >= goal, stuck: stuck, board: b };
  }

  function totalTiles(b) { return b.cells.reduce(function (s, c) { return s + c.stack.length; }, 0); }

  return {
    COLORS: COLORS, BURN: BURN, GOAL: GOAL, MAXH: MAXH, makeBoard: makeBoard, cloneBoard: cloneBoard, resolve: resolve, place: place, canPlace: canPlace,
    freeCells: freeCells, randomTray: randomTray, randomGroup: randomGroup, bestMove: bestMove, simulate: simulate, evaluate: evaluate, topRun: topRun, rng: rng, totalTiles: totalTiles
  };
});
