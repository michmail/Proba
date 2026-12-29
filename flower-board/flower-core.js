(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FlowerCore = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  function buildBoardFromCounts(counts, combinations, selectedUnits, options) {
    options = options || {};
    selectedUnits = selectedUnits || [];
    if (!Array.isArray(combinations) || !Array.isArray(selectedUnits)) throw new TypeError('Некорректный список комбинаций или типов войск');
    var rows = options.rows == null ? 5 : Math.floor(Number(options.rows));
    var cols = options.cols == null ? 7 : Math.floor(Number(options.cols));
    if (!Number.isFinite(rows) || !Number.isFinite(cols) || rows < 1 || cols < 1 || rows > 20 || cols > 20) throw new RangeError('Размер доски должен быть от 1 до 20 клеток по каждой стороне');
    var total = rows * cols;
    var width = Math.max(40, Math.min(800, Math.floor(Number(options.beamWidth) || 320)));
    if (counts == null || typeof counts !== 'object' || Array.isArray(counts)) throw new TypeError('Количество цветков должно быть объектом');
    var colors = Object.keys(counts).sort();
    var initial = {};
    colors.forEach(function (c) {
      var amount = Number(counts[c]);
      if (!Number.isFinite(amount) || amount < 0) throw new RangeError('Некорректное количество цветков: ' + c);
      initial[c] = Math.floor(amount);
    });
    var ids = {};
    combinations.forEach(function (combo) {
      if (!combo || combo.id == null || ids[combo.id]) throw new TypeError('У каждой комбинации должен быть уникальный ID');
      ids[combo.id] = true;
      if ((combo.type !== 'horizontal' && combo.type !== 'vertical') || !Array.isArray(combo.colors) || !combo.colors.length) throw new TypeError('Некорректная комбинация ' + combo.id);
      if (combo.colors.length > (combo.type === 'horizontal' ? cols : rows)) throw new RangeError('Комбинация ' + combo.id + ' не помещается на доске');
      if (combo.colors.some(function (color) { return typeof color !== 'string' || !color; })) throw new TypeError('Некорректный цвет в комбинации ' + combo.id);
      if (combo.power != null && (!Number.isFinite(Number(combo.power)) || Number(combo.power) < 0)) throw new RangeError('Некорректная мощь комбинации ' + combo.id);
    });
    var candidates = combinations.map(function (combo, comboIndex) {
      var out = [], len = combo.colors.length;
      var directions = combo.type === 'horizontal' ? ['horizontal'] : ['vertical'];
      directions.forEach(function (dir) {
        if (dir === 'horizontal') {
          for (var r = 0; r < rows; r++) for (var c = 0; c + len <= cols; c++) {
            var cells = []; for (var i = 0; i < len; i++) cells.push(r * cols + c + i);
            out.push({ combo: combo, comboIndex: comboIndex, cells: cells });
          }
        } else {
          for (var c = 0; c < cols; c++) for (var r = 0; r + len <= rows; r++) {
            var cells = []; for (var i = 0; i < len; i++) cells.push((r + i) * cols + c);
            out.push({ combo: combo, comboIndex: comboIndex, cells: cells });
          }
        }
      });
      return out;
    });
    var states = [{ board: Array(total).fill(null), remaining: initial, chosen: [], power: 0, selected: 0, rare: 0, count: 0, value: 0 }];
    function score(s) { return s.power * 1000 + s.selected * 500 + s.rare * 100 + s.count * 10; }
    for (var ci = 0; ci < combinations.length; ci++) {
      var next = [], seen = {};
      function add(entry) {
        var key = entry.board.map(function (v) { return v || '-'; }).join(',') + '|' + colors.map(function (c) { return entry.remaining[c] || 0; }).join(',');
        var old = seen[key];
        if (old !== undefined) {
          if (next[old].value < entry.value) next[old] = entry;
        } else { seen[key] = next.length; next.push(entry); }
      }
      states.forEach(function (state) {
        var skip = { board: state.board, remaining: state.remaining, chosen: state.chosen, power: state.power, selected: state.selected, rare: state.rare, count: state.count };
        skip.value = score(skip);
        add(skip);
        candidates[ci].forEach(function (p) {
          var need = {}, valid = true;
          for (var k = 0; k < p.cells.length; k++) {
            var idx = p.cells[k], color = p.combo.colors[k], existing = state.board[idx];
            if (existing !== null && existing !== color) { valid = false; break; }
            if (existing === null) need[color] = (need[color] || 0) + 1;
          }
          if (!valid) return;
          for (var colorKey in need) if ((state.remaining[colorKey] || 0) < need[colorKey]) { valid = false; break; }
          if (!valid) return;
          var board = state.board.slice(), remaining = Object.assign({}, state.remaining);
          for (var k2 = 0; k2 < p.cells.length; k2++) {
            var idx2 = p.cells[k2], color2 = p.combo.colors[k2];
            if (board[idx2] === null) { board[idx2] = color2; remaining[color2] = (remaining[color2] || 0) - 1; }
          }
          var selected = selectedUnits.indexOf(p.combo.unit) >= 0 ? 1 : 0;
          var entry = {
            board: board, remaining: remaining, chosen: state.chosen.concat([p.combo.id]),
            power: state.power + (Number(p.combo.power) || (p.combo.colors.length === 4 ? 5000 : 2000)),
            selected: state.selected + selected,
            rare: state.rare + (p.combo.rarity === 'rare' ? 1 : 0),
            count: state.count + 1
          };
          entry.value = score(entry);
          add(entry);
        });
      });
      next.sort(function (a, b) { return b.value - a.value; });
      states = next.slice(0, width);
    }
    states.sort(function (a, b) { return b.value - a.value; });
    var best = states[0] || { board: Array(total).fill(null), remaining: initial, chosen: [], power: 0 };
    return { board: best.board.slice(), chosen: best.chosen.slice(), power: best.power, remaining: Object.assign({}, best.remaining), score: best.value };
  }
  return { buildBoardFromCounts: buildBoardFromCounts };
});
