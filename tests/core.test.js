'use strict';
const assert = require('node:assert/strict');
const Sort = require('../sortirovka/sort-core.js');
const Hex = require('../hex/hex-core.js');
const Amber = require('../amber-forge/amber-core.js');
const Scorpion = require('../buff-calculator/scorpion-core.js');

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

(function scorpionPlanning() {
  const conversion = { 1: 1, 2: 3, 3: 9, 4: 27, 5: 81, 6: 243, 7: 729, 8: 2187, 9: 6561 };
  const short = Scorpion.plan(1, 2, { 1: 2 }, conversion);
  assert.equal(short.totalRequired, 3, 'one scorpion level requires three current-level components');
  assert.equal(short.missing, 1, 'short inventory must report exact missing green equivalent');
  assert.equal(short.usedGreen, 2);
  const exact = Scorpion.plan(1, 3, { 1: 3, 2: 3 }, conversion);
  assert.equal(exact.totalRequired, 12, 'multi-level cost must add each upgrade step');
  assert.equal(exact.enough, true);
  assert.equal(exact.usedGreen, 12);
  assert.deepEqual(exact.usedComponents, { 2: 3, 1: 3 });
  const spare = Scorpion.plan(1, 2, { 1: 5 }, conversion);
  assert.deepEqual(spare.usedComponents, { 1: 3 }, 'planner must leave unused inventory untouched');
  assert.equal(spare.usedGreen, 3);
  const bestFit = Scorpion.plan(1, 4, { 3: 5, 2: 13 }, conversion);
  assert.equal(bestFit.usedGreen, 39, 'planner must prefer an exact combination over a wasteful high-tier selection');
  assert.deepEqual(bestFit.usedComponents, { 3: 4, 2: 1 }, 'planner must minimize the number of components when green-equivalent totals match');
  const cannotDowngrade = Scorpion.plan(1, 2, { 2: 50 }, conversion);
  assert.equal(cannotDowngrade.totalAvailable, 0, 'components above target range must not be counted');
})();

console.log('MIVIX core smoke tests: OK');
