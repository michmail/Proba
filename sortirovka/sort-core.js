/* =====================================================================
   Сортировка колб — логика (без интерфейса, работает и в браузере, и в Node).
   Колба = массив цветов снизу вверх. Цвет = одна буква 'a'..'n'. '?' = неизвестный цвет.
   ===================================================================== */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SortCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var COLORS = [
    { k: 'a', name: 'Красный', hex: '#e53935', en: 'red' },
    { k: 'b', name: 'Оранжевый', hex: '#fb8c00', en: 'orange' },
    { k: 'c', name: 'Жёлтый', hex: '#fdd835', en: 'yellow' },
    { k: 'd', name: 'Салатовый', hex: '#9ccc3c', en: 'lime' },
    { k: 'e', name: 'Зелёный', hex: '#2e9e4f', en: 'green' },
    { k: 'f', name: 'Бирюзовый', hex: '#14b8a6', en: 'teal' },
    { k: 'g', name: 'Голубой', hex: '#4fc3f7', en: 'lightblue' },
    { k: 'h', name: 'Синий', hex: '#2962ff', en: 'blue' },
    { k: 'i', name: 'Фиолетовый', hex: '#7e3ff2', en: 'purple' },
    { k: 'j', name: 'Розовый', hex: '#f06292', en: 'pink' },
    { k: 'k', name: 'Коричневый', hex: '#8d5a3b', en: 'brown' },
    { k: 'l', name: 'Серый', hex: '#9e9e9e', en: 'gray' },
    { k: 'm', name: 'Белый', hex: '#f5f5f5', en: 'white' },
    { k: 'n', name: 'Чёрный', hex: '#3a3a3f', en: 'black' }
  ];
  var UNKNOWN = '?';

  // ---------- вспомогательные ----------
  function pack(s) { return s.map(function (f) { return f.join(''); }); }          // массивы → строки
  function unpack(p) { return p.map(function (f) { return f.split(''); }); }       // строки → массивы
  function clone(s) { return s.map(function (f) { return f.slice(); }); }
  function key(p) { return p.slice().sort().join('|'); }

  function topRun(f) {            // f — строка
    if (!f.length) return { c: '', n: 0 };
    var c = f.charAt(f.length - 1), n = 1;
    while (n < f.length && f.charAt(f.length - 1 - n) === c) n++;
    return { c: c, n: n };
  }
  function uniform(f) { return f.length > 0 && topRun(f).n === f.length; }

  // ---------- ходы ----------
  // Возвращает список [из, в, сколько].
  function movesP(p, cap) {
    var out = [], i, j;
    for (i = 0; i < p.length; i++) {
      var a = p[i]; if (!a.length) continue;
      var ra = topRun(a); if (ra.c === UNKNOWN) continue;
      var uni = ra.n === a.length;
      for (j = 0; j < p.length; j++) {
        if (i === j) continue;
        var d = p[j], free = cap - d.length; if (free <= 0) continue;
        if (d.length) {
          var dc = d.charAt(d.length - 1);
          if (dc !== ra.c) continue;
          if (uni && uniform(d) && (a.length > d.length || (a.length === d.length && i > j))) continue; // зеркальные ходы одинаковых колб
        } else if (uni) continue;            // переливать целую однотонную колбу в пустую бессмысленно
        out.push([i, j, Math.min(ra.n, free)]);
      }
    }
    return out;
  }
  function movesList(state, cap) { return movesP(pack(state), cap); }

  function applyP(p, m) {
    var q = p.slice(), a = q[m[0]], n = m[2];
    q[m[1]] = q[m[1]] + a.substr(a.length - n);
    q[m[0]] = a.substr(0, a.length - n);
    return q;
  }
  function applyMove(state, m) {
    var s = clone(state), c = s[m[0]].splice(s[m[0]].length - m[2], m[2]);
    s[m[1]] = s[m[1]].concat(c);
    return s;
  }
  function applyAll(state, moves, upTo) {
    var s = clone(state), n = upTo == null ? moves.length : upTo;
    for (var i = 0; i < n; i++) s = applyMove(s, moves[i]);
    return s;
  }

  // ---------- цель ----------
  function isSolvedP(p, cap) {
    var seen = {};
    for (var i = 0; i < p.length; i++) {
      var f = p[i]; if (!f.length) continue;
      if (f.length !== cap || !uniform(f) || f.charAt(0) === UNKNOWN) return false;
      if (seen[f.charAt(0)]) return false;
      seen[f.charAt(0)] = 1;
    }
    return true;
  }
  function hasRevealP(p) {
    for (var i = 0; i < p.length; i++) { var f = p[i]; if (f.length && f.charAt(f.length - 1) === UNKNOWN) return true; }
    return false;
  }
  function isSolved(state, cap) { return isSolvedP(pack(state), cap); }

  // Admissible lower bound for A*: one pour removes at most one colour boundary
  // and at most one separated fragment of a colour.
  function heur(p) {
    var boundaries = 0, where = {}, i, k;
    for (i = 0; i < p.length; i++) {
      var f = p[i], runs = 0, prev = '', here = {};
      for (k = 0; k < f.length; k++) {
        var c = f.charAt(k);
        if (c !== prev) { runs++; prev = c; }
        if (!here[c]) { here[c] = 1; where[c] = (where[c] || 0) + 1; }
      }
      boundaries += Math.max(0, runs - 1);
    }
    var fragments = 0;
    for (k in where) fragments += Math.max(0, where[k] - 1);
    return Math.max(boundaries, fragments);
  }

  // ---------- проверка поля ----------
  function analyze(state, cap) {
    var counts = {}, unknown = 0, total = 0, i, errors = [], solvedFlasks = 0, empty = 0;
    if (!Array.isArray(state)) return { flasks: 0, empty: 0, unknown: 0, total: 0, counts: {}, solved: 0, moves: 0, predicted: [], missingSum: 0, newColors: 0, extra: 0, errors: ['Поле должно быть массивом колб'] };
    if (!Number.isInteger(cap) || cap < 1) return { flasks: state.length, empty: 0, unknown: 0, total: 0, counts: {}, solved: 0, moves: 0, predicted: [], missingSum: 0, newColors: 0, extra: 0, errors: ['Некорректная вместимость колбы'] };
    state.forEach(function (f, idx) {
      if (!f.length) empty++;
      if (f.length > cap) errors.push('В колбе ' + (idx + 1) + ' больше ' + cap + ' клеток');
      f.forEach(function (c) { total++; if (c === UNKNOWN) unknown++; else counts[c] = (counts[c] || 0) + 1; });
      if (f.length === cap && uniform(f.join('')) && f[0] !== UNKNOWN) solvedFlasks++;
    });
    var predicted = [], missingSum = 0;
    COLORS.forEach(function (c) {
      var n = counts[c.k] || 0;
      if (n > cap) errors.push(c.name + ': ' + n + ' клеток, а колба вмещает ' + cap);
      if (n > 0 && n < cap) { predicted.push({ k: c.k, have: n, missing: cap - n }); missingSum += cap - n; }
    });
    var extra = unknown - missingSum;
    var validation = validateState(state, cap);
    if (validation && errors.indexOf(validation) < 0) errors.push(validation);
    return {
      flasks: state.length, empty: empty, unknown: unknown, total: total, counts: counts, solved: solvedFlasks,
      moves: movesList(state, cap).length, predicted: predicted, missingSum: missingSum,
      newColors: extra > 0 ? Math.ceil(extra / cap) : 0, extra: extra, errors: errors
    };
  }

  // ---------- поиск решения ----------
  function Heap() { this.a = []; }
  Heap.prototype.push = function (f, v) {
    var a = this.a, i = a.length; a.push([f, v]);
    while (i > 0) { var p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; var t = a[p]; a[p] = a[i]; a[i] = t; i = p; }
  };
  Heap.prototype.pop = function () {
    var a = this.a, top = a[0], last = a.pop();
    if (a.length) {
      a[0] = last; var i = 0, n = a.length;
      for (;;) {
        var l = 2 * i + 1, r = l + 1, m = i;
        if (l < n && a[l][0] < a[m][0]) m = l;
        if (r < n && a[r][0] < a[m][0]) m = r;
        if (m === i) break;
        var t = a[m]; a[m] = a[i]; a[i] = t; i = m;
      }
    }
    return top[1];
  };
  Object.defineProperty(Heap.prototype, 'size', { get: function () { return this.a.length; } });

  // createSearch(state, cap, {reveal, w, maxNodes}) → { run(budget) → 'running'|'found'|'fail'|'limit', result }
  function validateState(state, cap) {
    if (!Array.isArray(state) || state.length < 2) return 'Нужно минимум две колбы';
    if (!Number.isInteger(cap) || cap < 1) return 'Некорректная вместимость колбы';
    var allowed = Object.create(null);
    COLORS.forEach(function (color) { allowed[color.k] = true; });
    allowed[UNKNOWN] = true;
    var counts = {}, unknown = 0;
    for (var i = 0; i < state.length; i++) {
      if (!Array.isArray(state[i])) return 'Колба ' + (i + 1) + ' имеет неверный формат';
      if (state[i].length > cap) return 'Колба ' + (i + 1) + ' переполнена';
      for (var j = 0; j < state[i].length; j++) {
        var color = state[i][j];
        if (!allowed[color]) return 'Неизвестный цвет в колбе ' + (i + 1);
        if (color === UNKNOWN) unknown++;
        else counts[color] = (counts[color] || 0) + 1;
      }
    }
    var missing = 0;
    for (var colorKey in counts) {
      if (counts[colorKey] > cap) return 'Цвет ' + colorKey + ' встречается чаще вместимости колбы';
      if (counts[colorKey] < cap) missing += cap - counts[colorKey];
    }
    if (missing > unknown) return 'Не хватает скрытых клеток, чтобы собрать все цвета';
    if ((unknown - missing) % cap !== 0) return 'Количество скрытых клеток не соответствует полным наборам цветов';
    if (!unknown) {
      for (var known in counts) if (counts[known] !== cap) return 'Цвет ' + known + ' должен занимать ровно ' + cap + ' клеток';
    }
    return '';
  }

  function createSearch(state, cap, opt) {
    opt = opt || {};
    var error = validateState(state, cap);
    var reveal = !!opt.reveal, w = Math.max(1, Number(opt.w) || 1);
    var maxNodes = Math.max(1000, Math.min(2000000, Number(opt.maxNodes) || 200000));
    var self = { status: error ? 'invalid' : 'running', result: null, expanded: 0, error: error };
    if (error) return self;
    var start = pack(state), goal = reveal ? hasRevealP : function (p) { return isSolvedP(p, cap); };
    var nodes = [{ s: start, g: 0, p: -1, m: null }], seen = {}, heap = new Heap(), expanded = 0;
    seen[key(start)] = 0;
    heap.push((reveal ? 0 : heur(start)) * w, 0);
    self.run = function (budget) {
      if (self.status !== 'running') return self.status;
      var n = 0;
      budget = Math.max(1, Math.floor(Number(budget) || 1));
      while (heap.size && n < budget) {
        var idx = heap.pop(), nd = nodes[idx], stateKey = key(nd.s);
        if (seen[stateKey] !== nd.g) continue;
        if (goal(nd.s)) {
          var mv = [], t = idx;
          while (nodes[t].p >= 0) { mv.push(nodes[t].m); t = nodes[t].p; }
          mv.reverse();
          if (!verify(state, mv, cap, reveal)) { self.status = 'fail'; self.error = 'Внутренняя проверка отклонила маршрут'; return self.status; }
          self.result = { moves: mv, nodes: expanded };
          self.status = 'found'; self.expanded = expanded; return self.status;
        }
        expanded++; n++;
        if (expanded > maxNodes) { self.status = 'limit'; self.expanded = expanded; return self.status; }
        var list = movesP(nd.s, cap);
        for (var q = 0; q < list.length; q++) {
          var ns = applyP(nd.s, list[q]), k = key(ns), g = nd.g + 1, pr = seen[k];
          if (pr !== undefined && pr <= g) continue;
          seen[k] = g; nodes.push({ s: ns, g: g, p: idx, m: list[q] });
          heap.push(g + w * (reveal ? 0 : heur(ns)), nodes.length - 1);
        }
      }
      self.expanded = expanded;
      if (!heap.size) self.status = 'fail';
      return self.status;
    };
    return self;
  }

  function solve(state, cap, opt) {
    opt = opt || {};
    var error = validateState(state, cap);
    if (error) return { ok: false, moves: [], status: 'invalid', nodes: 0, error: error };
    var p = pack(state);
    if (opt.reveal ? hasRevealP(p) : isSolvedP(p, cap)) return { ok: true, moves: [], status: 'found', nodes: 0 };
    var s = createSearch(state, cap, opt), st;
    while ((st = s.run(20000)) === 'running') { /* synchronous test helper */ }
    return { ok: st === 'found', moves: st === 'found' ? s.result.moves : [], status: st, nodes: s.expanded, error: s.error || '' };
  }

  // Проверка плана:  // Проверка плана: идёт ли он по правилам и приводит ли к цели
  function verify(state, moves, cap, reveal) {
    if (validateState(state, cap) || !Array.isArray(moves)) return false;
    var p = pack(state);
    for (var i = 0; i < moves.length; i++) {
      var m = moves[i];
      if (!Array.isArray(m) || m.length < 3 || !Number.isInteger(m[0]) || !Number.isInteger(m[1]) || !Number.isInteger(m[2])) return false;
      if (m[0] < 0 || m[0] >= p.length || m[1] < 0 || m[1] >= p.length || m[0] === m[1]) return false;
      var a = p[m[0]], d = p[m[1]];
      if (!a.length) return false;
      var r = topRun(a);
      if (r.c === UNKNOWN || m[2] < 1 || m[2] > r.n) return false;
      if (d.length && d.charAt(d.length - 1) !== r.c) return false;
      if (d.length + m[2] > cap) return false;
      p = applyP(p, m);
    }
    return reveal ? hasRevealP(p) : isSolvedP(p, cap);
  }

  // ---------- случайные поля ----------
  function rng(seed) { var s = (seed >>> 0) || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function randomPuzzle(nColors, nEmpty, cap, seed) {
    var rnd = rng(seed == null ? (Date.now() & 0xffffffff) : seed);
    for (var tries = 0; tries < 40; tries++) {
      var cells = [], i;
      for (i = 0; i < nColors; i++) for (var k = 0; k < cap; k++) cells.push(COLORS[i % COLORS.length].k);
      for (i = cells.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = cells[i]; cells[i] = cells[j]; cells[j] = t; }
      var s = [];
      for (i = 0; i < nColors; i++) s.push(cells.slice(i * cap, (i + 1) * cap));
      for (i = 0; i < nEmpty; i++) s.push([]);
      if (solve(s, cap, { maxNodes: 60000 }).ok) return s;
    }
    return null;
  }
  // скрыть все клетки, кроме верхней, в части колб (как в игре с неизвестными цветами)
  function hideUnder(state, share, seed) {
    var rnd = rng(seed == null ? 7 : seed);
    return state.map(function (f) {
      if (f.length < 2 || rnd() > share) return f.slice();
      return f.map(function (c, i) { return i < f.length - 1 ? UNKNOWN : c; });
    });
  }

  function colorByEn(name) {
    name = String(name || '').toLowerCase().trim();
    if (name === '?' || name === 'unknown' || name === 'hidden') return UNKNOWN;
    for (var i = 0; i < COLORS.length; i++) if (COLORS[i].en === name || COLORS[i].k === name || COLORS[i].name.toLowerCase() === name) return COLORS[i].k;
    return null;
  }

  return {
    COLORS: COLORS, UNKNOWN: UNKNOWN, clone: clone, pack: pack, unpack: unpack, legalMoves: movesList, applyMove: applyMove, applyAll: applyAll,
    isSolved: isSolved, analyze: analyze, createSearch: createSearch, solve: solve, verify: verify, randomPuzzle: randomPuzzle, hideUnder: hideUnder,
    colorByEn: colorByEn, topRun: topRun
  };
});
