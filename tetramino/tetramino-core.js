(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TetraminoCore = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  var SIZE = 9, BOX = 3;

  function normalize(shape) {
    if (!Array.isArray(shape) || !shape.length) throw new TypeError('Фигура должна содержать клетки');
    var minR = Infinity, minC = Infinity;
    shape.forEach(function (p) { minR = Math.min(minR, p[0]); minC = Math.min(minC, p[1]); });
    return shape.map(function (p) { return [p[0] - minR, p[1] - minC]; })
      .sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
  }
  function key(shape) { return shape.map(function (p) { return p[0] + ',' + p[1]; }).join(';'); }
  function variants(shape) {
    var out = [], seen = {}, cur = normalize(shape);
    for (var i = 0; i < 4; i++) {
      var k = key(cur);
      if (!seen[k]) { seen[k] = true; out.push(cur); }
      cur = normalize(cur.map(function (p) { return [p[1], -p[0]]; }));
    }
    return out;
  }
  function validBoard(board) {
    return Array.isArray(board) && board.length === SIZE &&
      board.every(function (row) { return Array.isArray(row) && row.length === SIZE; });
  }
  function clearCompleted(board) {
    var rows = [], cols = [], boxes = [], clear = new Set();
    for (var r = 0; r < SIZE; r++) if (board[r].every(Boolean)) rows.push(r);
    for (var c = 0; c < SIZE; c++) {
      var full = true;
      for (var rr = 0; rr < SIZE; rr++) if (!board[rr][c]) { full = false; break; }
      if (full) cols.push(c);
    }
    for (var br = 0; br < SIZE; br += BOX) for (var bc = 0; bc < SIZE; bc += BOX) {
      var complete = true;
      for (var y = 0; y < BOX && complete; y++) for (var x = 0; x < BOX; x++) {
        if (!board[br + y][bc + x]) { complete = false; break; }
      }
      if (complete) boxes.push([br, bc]);
    }
    rows.forEach(function (r) { for (var c = 0; c < SIZE; c++) clear.add(r * SIZE + c); });
    cols.forEach(function (c) { for (var r = 0; r < SIZE; r++) clear.add(r * SIZE + c); });
    boxes.forEach(function (p) { for (var r = 0; r < BOX; r++) for (var c = 0; c < BOX; c++) clear.add((p[0] + r) * SIZE + p[1] + c); });
    clear.forEach(function (idx) { board[Math.floor(idx / SIZE)][idx % SIZE] = 0; });
    return { points: (rows.length + cols.length + boxes.length) * 9, rows: rows, cols: cols, boxes: boxes, cleared: clear.size };
  }
  function heuristic(board) {
    var value = 0, occupied = 0, empty = 0;
    for (var r = 0; r < SIZE; r++) {
      var row = 0;
      for (var c = 0; c < SIZE; c++) { if (board[r][c]) { row++; occupied++; } else empty++; }
      if (row === 8) value += 18; else if (row === 7) value += 5; else if (row >= 5) value += 1;
    }
    for (var c = 0; c < SIZE; c++) {
      var col = 0;
      for (var r = 0; r < SIZE; r++) if (board[r][c]) col++;
      if (col === 8) value += 18; else if (col === 7) value += 5; else if (col >= 5) value += 1;
    }
    for (var br = 0; br < SIZE; br += BOX) for (var bc = 0; bc < SIZE; bc += BOX) {
      var n = 0;
      for (var y = 0; y < BOX; y++) for (var x = 0; x < BOX; x++) if (board[br + y][bc + x]) n++;
      if (n === 8) value += 18; else if (n === 7) value += 5; else if (n >= 5) value += 1;
    }
    // Small preference for open space and avoiding isolated single-cell pockets.
    var isolated = 0;
    for (var y = 1; y < SIZE - 1; y++) for (var x = 1; x < SIZE - 1; x++) {
      if (!board[y][x] && board[y-1][x] && board[y+1][x] && board[y][x-1] && board[y][x+1]) isolated++;
    }
    return value - isolated * 3 - occupied * 0.015 + empty * 0.002;
  }
  function boardKey(board) {
    return board.map(function (row) { return row.map(function (v) { return v ? '1' : '0'; }).join(''); }).join('');
  }
  function enumerate(board, shape) {
    var out = [], seen = {};
    variants(shape).forEach(function (v) {
      var maxR = 0, maxC = 0;
      v.forEach(function (p) { maxR = Math.max(maxR, p[0]); maxC = Math.max(maxC, p[1]); });
      for (var r = 0; r + maxR < SIZE; r++) for (var c = 0; c + maxC < SIZE; c++) {
        var ok = true;
        for (var i = 0; i < v.length; i++) if (board[r + v[i][0]][c + v[i][1]]) { ok = false; break; }
        if (!ok) continue;
        var next = board.map(function (row) { return row.slice(); });
        v.forEach(function (p) { next[r + p[0]][c + p[1]] = 1; });
        var cleared = clearCompleted(next);
        var k = boardKey(next);
        if (!seen[k]) {
          seen[k] = true;
          out.push({ board: next, r: r, c: c, shape: v, points: cleared.points, cleared: cleared });
        }
      }
    });
    return out;
  }
  function plan(board, pieces, options) {
    options = options || {};
    if (!validBoard(board)) throw new TypeError('Поле должно быть массивом 9×9');
    if (!Array.isArray(pieces)) throw new TypeError('Фигуры должны быть массивом');
    pieces.forEach(function (shape, index) {
      if (shape == null) return;
      if (!Array.isArray(shape) || !shape.length) throw new TypeError('Фигура ' + (index + 1) + ' пуста или имеет неверный формат');
      var cells = Object.create(null);
      shape.forEach(function (point) {
        if (!Array.isArray(point) || point.length !== 2 || !Number.isInteger(point[0]) || !Number.isInteger(point[1])) throw new TypeError('Некорректная клетка фигуры ' + (index + 1));
        var k = point[0] + ',' + point[1];
        if (cells[k]) throw new TypeError('Фигура ' + (index + 1) + ' содержит повторяющуюся клетку');
        cells[k] = true;
      });
    });
    var slots = pieces.map(function (shape, index) { return shape && shape.length ? { shape: normalize(shape), index: index } : null; })
      .filter(Boolean);
    var width = Math.max(20, Math.min(500, Number(options.beamWidth) || 180));
    var states = [{ board: board.map(function (row) { return row.map(function (v) { return v ? 1 : 0; }); }), remaining: slots, moves: [], points: 0, value: heuristic(board) }];
    var best = states[0];
    for (var depth = 0; depth < slots.length; depth++) {
      var nextStates = [], seen = {};
      states.forEach(function (state) {
        state.remaining.forEach(function (piece, at) {
          enumerate(state.board, piece.shape).forEach(function (candidate) {
            var rest = state.remaining.filter(function (_, i) { return i !== at; });
            var moves = state.moves.concat([{ pieceIndex: piece.index, r: candidate.r, c: candidate.c, shape: candidate.shape, points: candidate.points }]);
            var totalPoints = state.points + candidate.points;
            var val = moves.length * 100000000 + totalPoints * 100000 + heuristic(candidate.board);
            var signature = boardKey(candidate.board) + '|' + rest.map(function (p) { return p.index; }).sort().join(',');
            var old = seen[signature];
            if (old !== undefined && nextStates[old].value >= val) return;
            var entry = { board: candidate.board, remaining: rest, moves: moves, points: totalPoints, value: val };
            if (old !== undefined) nextStates[old] = entry;
            else { seen[signature] = nextStates.length; nextStates.push(entry); }
          });
        });
      });
      if (!nextStates.length) break;
      nextStates.sort(function (a, b) { return b.value - a.value; });
      states = nextStates.slice(0, width);
      if (states[0].moves.length > best.moves.length ||
          (states[0].moves.length === best.moves.length && states[0].value > best.value)) best = states[0];
    }
    states.forEach(function (s) {
      if (s.moves.length > best.moves.length || (s.moves.length === best.moves.length && s.value > best.value)) best = s;
    });
    return { moves: best.moves, points: best.points, board: best.board, placed: best.moves.length, total: slots.length, complete: best.moves.length === slots.length };
  }
  return { SIZE: SIZE, normalize: normalize, variants: variants, clearCompleted: clearCompleted, heuristic: heuristic, plan: plan };
});
