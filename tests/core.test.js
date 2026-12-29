'use strict';
const assert = require('node:assert/strict');
const Sort = require('../sortirovka/sort-core.js');
const Hex = require('../hex/hex-core.js');
const Amber = require('../amber-forge/amber-core.js');
const Scorpion = require('../buff-calculator/scorpion-core.js');
const Tetra = require('../tetramino/tetramino-core.js');
const Flower = require('../flower-board/flower-core.js');
const Adv = require('../adventures/adventures-core.js');

(function sortSolver() {
  const state = [['a', 'b'], ['b', 'a'], [], []];
  const result = Sort.solve(state, 2, { maxNodes: 50000, w: 1 });
  assert.equal(result.ok, true, 'simple sort puzzle must be solvable');
  assert.equal(Sort.verify(state, result.moves, 2, false), true, 'returned moves must reach a solved state');
  assert.deepEqual(state, [['a', 'b'], ['b', 'a'], [], []], 'solver must not mutate input');
  const analysis = Sort.analyze([['a', 'a', 'a'], ['b'], []], 2);
  assert.ok(analysis.errors.length > 0, 'tube analysis must report over-capacity colors');
  const incremental = Sort.createSearch(state, 2, { maxNodes: 50000, w: 1 });
  let status = incremental.run(1);
  while (status === 'running') status = incremental.run(1000);
  assert.equal(status, 'found', 'incremental tube search must finish with a valid solution');
  assert.equal(Sort.verify(state, incremental.result.moves, 2, false), true);
  const invalid = Sort.solve([['a', 'z'], []], 4);
  assert.equal(invalid.status, 'invalid', 'invalid colour input must be rejected before search');
  assert.equal(Sort.verify(state, [[99, 0, 1]], 2, false), false, 'route verifier must reject out-of-range tube indexes');
  assert.equal(Sort.solve([['a'], [], []], 2).status, 'invalid', 'incomplete known colour sets must not be reported as solved');
  assert.equal(Sort.isSolved([['a'], [], []], 2), false, 'a partial single-colour tube is not a completed tube');

  // Deterministic generated states: every returned plan must replay legally.
  for (let seed = 1; seed <= 4; seed++) {
    const base = [['a', 'a', 'b', 'b'], ['b', 'b', 'a', 'a'], [], []];
    const generated = base.slice(seed % base.length).concat(base.slice(0, seed % base.length));
    const solved = Sort.solve(generated, 4, { maxNodes: 100000 });
    assert.equal(solved.ok, true, 'A* must solve deterministic reachable tube state #' + seed);
    assert.equal(Sort.verify(generated, solved.moves, 4, false), true, 'generated solution must pass independent replay #' + seed);
  }
})();

(function hexResolution() {
  const board = Hex.makeBoard(1);
  board.cells[0].stack = [2];
  board.cells[1].stack = [2];
  const result = Hex.resolve(board, 2);
  assert.equal(result.points, 2, 'matching adjacent top layers must burn at threshold');
  assert.equal(Hex.totalTiles(board), 0, 'burned tiles must be removed');
  const openBoard = Hex.makeBoard(1);
  openBoard.cells.forEach(cell => { cell.st = 'open'; cell.stack = []; });
  const tray = [[1, 1], [2, 2], [3, 3]];
  const before = openBoard.cells.map(cell => cell.stack.slice());
  const move = Hex.bestMove(openBoard, tray, 3);
  assert.ok(move && move.g >= 0 && move.g < 3, 'hex lookahead must return a valid tray slot');
  assert.ok(Hex.canPlace(openBoard, move.cell), 'hex lookahead must return a free cell');
  assert.deepEqual(openBoard.cells.map(cell => cell.stack), before, 'hex search must not mutate the source board');
  const inventoryBefore = Hex.totalTiles(openBoard);
  const hexTrial = Hex.cloneBoard(openBoard);
  const placed = Hex.place(hexTrial, move.cell, tray[move.g], 3);
  assert.ok(placed && placed.points >= 0, 'legal hex placement must resolve');
  assert.equal(inventoryBefore + tray[move.g].length, Hex.totalTiles(hexTrial) + placed.points, 'hex resolution must conserve tiles except those scored by burning');
  assert.throws(() => Hex.makeBoard(0), RangeError, 'invalid hex board radii must be rejected');
  assert.throws(() => Hex.place(openBoard, 0, [99], 3), TypeError, 'invalid tile colours must be rejected');
})();

(function amberMath() {
  const normalized = Amber.normalize([10, 20, 30, 40, 0]);
  assert.ok(Math.abs(normalized.reduce((a, b) => a + b, 0) - 100) < 1e-8);
  assert.equal(Amber.roll([100, 0, 0, 0, 0], () => 0.5), 0);
  const data = { types: [{ id: 'x', pity: 100 }], rates: { x: [100, 0, 0, 0, 0] } };
  const state = { progress: 0 };
  const pulled = Amber.pull(state, 'x', data, () => 0.5);
  assert.deepEqual(pulled, { q: 4, pity: true });
  const halfRate = { types: [{ id: 'x', pity: 0 }], rates: { x: [50, 0, 0, 0, 50] } };
  assert.ok(Math.abs(Amber.expectedAttempts(0, 'x', 4, halfRate) - 2) < 1e-10, '50% independent success chance has an exact mean of two attempts');
  const pityOnly = { types: [{ id: 'x', pity: 50 }], rates: { x: [100, 0, 0, 0, 0] } };
  assert.equal(Amber.expectedAttempts(0, 'x', 4, pityOnly), 2, 'pity progress must be included in the exact expectation');
  const impossible = { types: [{ id: 'x', pity: 0 }], rates: { x: [100, 0, 0, 0, 0] } };
  assert.equal(Amber.expectedAttempts(0, 'x', 4, impossible), Infinity, 'unreachable target must be reported as impossible');
  const sanitized = Amber.normalize([Infinity, 10, -5, 0, 0]);
  assert.ok(sanitized.every(Number.isFinite), 'probability normalization must discard non-finite values');
  assert.ok(Math.abs(sanitized.reduce((a, b) => a + b, 0) - 100) < 1e-8);
  const longPity = { types: [{ id: 'x', pity: 0.0001 }], rates: { x: [100, 0, 0, 0, 0] } };
  assert.equal(Amber.expectedAttempts(0, 'x', 4, longPity), 1000000, 'long fractional pity cycles must be calculated exactly');
  assert.throws(() => Amber.pull({ progress: 0 }, 'missing', longPity, () => 0.5), RangeError);
  assert.throws(() => Amber.roll([0, 0, 0, 0, 0], () => 0.5), RangeError, 'zero-sum probability tables must not silently return a quality');
  assert.equal(Amber.expectedAttempts(0, 'x', 4, { types: [{ id: 'x', pity: 0 }], rates: { x: [] } }), Infinity, 'malformed probability tables must not produce a fake estimate');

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

(function tetraminoLookahead() {
  const board = Array.from({ length: 9 }, () => Array(9).fill(0));
  board[0].fill(1, 0, 8);
  const original = board.map(row => row.slice());
  const pieces = [[[0, 0]], [[0, 0]], [[0, 0]]];
  const result = Tetra.plan(board, pieces, { beamWidth: 80 });
  assert.equal(result.placed, 3, 'planner must use all three available pieces when legal');
  assert.equal(result.complete, true);
  assert.ok(result.points >= 9, 'planner must recognize and score a completed row');
  assert.deepEqual(board, original, 'Tetramino planner must not mutate the input board');
  let simulated = board.map(row => row.slice());
  result.moves.forEach(move => {
    move.shape.forEach(([r, c]) => {
      assert.equal(simulated[move.r + r][move.c + c], 0, 'planned placement must be collision-free');
      simulated[move.r + r][move.c + c] = 1;
    });
    const clear = Tetra.clearCompleted(simulated);
    assert.equal(clear.points, move.points, 'reported points must match the actual board transition');
  });
  assert.deepEqual(simulated, result.board, 'reported final board must match replayed moves');
  assert.throws(() => Tetra.plan(board, [[[0, 0], [0, 0]]]), TypeError, 'duplicate cells in a piece must be rejected');
  assert.throws(() => Tetra.plan(board, [[['x', 0]]]), TypeError, 'non-integer piece coordinates must be rejected');
})();

(function adventureSelection() {
  const data = {
    ants: [
      { id: 1, name: 'A', troop: 'Боец', rank: 3 },
      { id: 2, name: 'B', troop: 'Стрелок', rank: 3 },
      { id: 3, name: 'C', troop: 'Разведчик', rank: 0 },
      { id: 4, name: 'D', troop: 'Боец', rank: 1 }
    ],
    troops: ['Боец', 'Стрелок', 'Разведчик', 'Мирный'],
    rankNames: ['Мифический', 'Эпический', 'Фиолетовый', 'Синий'],
    counters: { 'Боец': {}, 'Стрелок': {}, 'Разведчик': {}, 'Мирный': {} },
    synergies: [{ id: 1, name: 'Связка', need: [1, 2], minStars: 2, bonus: 100, desc: 'Тест' }]
  };
  const owned = { 1: { stars: 2 }, 2: { stars: 2 }, 3: { stars: 2 }, 4: { stars: 2 } };
  const plan = Adv.plan(owned, [], false, data, 2);
  assert.equal(plan.squad.length, 2);
  assert.deepEqual(plan.squad.map(x => x.ant.id).sort(), [1, 2], 'selection must account for complete synergy value, not just individual rank');
  assert.equal(plan.active.length, 1);
  assert.equal(new Set(plan.squad.map(x => x.ant.id)).size, plan.squad.length, 'an ant cannot appear twice in a squad');
})();

(function flowerOptimization() {
  const combos = [
    { id: 1, type: 'horizontal', colors: ['red', 'red', 'red'], unit: 'shooter', rarity: 'common', power: 2000 },
    { id: 2, type: 'horizontal', colors: ['blue', 'blue', 'blue'], unit: 'scout', rarity: 'common', power: 2000 }
  ];
  const result = Flower.buildBoardFromCounts(
    { red: 3, blue: 3 }, combos, ['scout'], { rows: 2, cols: 3, beamWidth: 80 }
  );
  assert.equal(result.power, 4000, 'flower optimizer should fit both non-conflicting combinations');
  assert.deepEqual(result.chosen.sort(), [1, 2]);
  assert.equal(result.board.filter(Boolean).length, 6);
  const counts = result.board.reduce((acc, color) => {
    if (color) acc[color] = (acc[color] || 0) + 1;
    return acc;
  }, {});
  assert.ok(counts.red <= 3 && counts.blue <= 3, 'flower solver must never spend more flowers than available');
  const conflict = Flower.buildBoardFromCounts(
    { red: 3, blue: 3 }, [
      { id: 3, type: 'horizontal', colors: ['red', 'red', 'red'], unit: 'shooter', rarity: 'common', power: 2000 },
      { id: 4, type: 'horizontal', colors: ['blue', 'blue', 'blue'], unit: 'scout', rarity: 'common', power: 2000 }
    ], [], { rows: 1, cols: 3, beamWidth: 80 }
  );
  assert.equal(conflict.power, 2000, 'overlapping incompatible patterns cannot both be selected');
  assert.throws(() => Flower.buildBoardFromCounts({ red: -1 }, combos, [], {}), RangeError, 'negative flower inventory must be rejected');
  assert.throws(() => Flower.buildBoardFromCounts({ red: 3 }, [{ id: 1, type: 'diagonal', colors: ['red'] }], [], {}), TypeError, 'unsupported combination directions must be rejected');
})();

console.log('MIVIX core smoke tests: OK');
