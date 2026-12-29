'use strict';
const assert = require('node:assert/strict');
const Sort = require('../sortirovka/sort-core.js');
const Hex = require('../hex/hex-core.js');
const Amber = require('../amber-forge/amber-core.js');

(function sortSolver() {
  const state = [['a', 'b'], ['b'], []];
  const result = Sort.solve(state, 2, { maxNodes: 50000, w: 1 });
  assert.equal(result.ok, true, 'simple sort puzzle must be solvable');
  assert.equal(Sort.verify(state, result.moves, 2, false), true, 'returned moves must reach a solved state');
  assert.deepEqual(state, [['a', 'b'], ['b'], []], 'solver must not mutate input');
})();

(function hexResolution() {
  const board = Hex.makeBoard(1);
  board.cells[0].stack = [2];
  board.cells[1].stack = [2];
  const result = Hex.resolve(board, 2);
  assert.equal(result.points, 2, 'matching adjacent top layers must burn at threshold');
  assert.equal(Hex.totalTiles(board), 0, 'burned tiles must be removed');
})();

(function amberMath() {
  const normalized = Amber.normalize([10, 20, 30, 40, 0]);
  assert.ok(Math.abs(normalized.reduce((a, b) => a + b, 0) - 100) < 1e-8);
  assert.equal(Amber.roll([100, 0, 0, 0, 0], () => 0.5), 0);
  const data = { types: [{ id: 'x', pity: 100 }], rates: { x: [100, 0, 0, 0, 0] } };
  const state = { progress: 0 };
  const pulled = Amber.pull(state, 'x', data, () => 0.5);
  assert.deepEqual(pulled, { q: 4, pity: true });
})();

console.log('MIVIX core smoke tests: OK');
