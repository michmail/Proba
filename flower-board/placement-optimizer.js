// placement-optimizer.js — с полным перебором комбинаций и yield-паузами

const ROWS = 5;
const COLS = 7;
const TOTAL_CELLS = ROWS * COLS;

const PRIORITY_LADDER = [
    'army|attack', 'target|attack', 'army|health', 'target|health',
    'army|defense', 'target|defense', 'fighter|health', 'fighter|defense',
    'scout|health', 'scout|defense', 'shooter|health', 'shooter|defense',
    'shooter|attack', 'scout|attack', 'fighter|attack'
];

const TOP_BLOCK = 1000000;
const FRESH_BONUS = 500000;

// ===== YIELD-СЧЁТЧИК =====
// Каждые N операций отдаём управление браузеру через setTimeout(0).
// Логика не меняется, только «дышим».
let __opsSinceYield = 0;
const __YIELD_EVERY = 2000; // 2000 операций ≈ 1-5 мс

function arraysEqual(arr1, arr2) {
    if (arr1.length !== arr2.length) return false;
    for (let i = 0; i < arr1.length; i++) {
        if (arr1[i] !== arr2[i]) return false;
    }
    return true;
}

function shuffleArray(array) {
    const result = [...array];
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}

function countFlowersOnBoard(board) {
    const counts = { white: 0, blue: 0, purple: 0, yellow: 0, red: 0 };
    board.forEach(color => {
        if (color && counts.hasOwnProperty(color)) counts[color]++;
    });
    return counts;
}

function getSelectedTypes() {
    const state = window.appState?.getState();
    if (state && state.selectedSoldierTypes && state.selectedSoldierTypes.length > 0) {
        return state.selectedSoldierTypes;
    }
    return ['scout'];
}

function isTypeSelected(unitType) {
    const types = getSelectedTypes();
    if (unitType === 'army') return true;
    return types.includes(unitType);
}

function findCombinationsOnBoard(board, rows = ROWS, cols = COLS) {
    const found = [];
    const lengths = [...new Set(config.combinations.map(c => c.colors.length))].sort((a, b) => b - a);

    for (let row = 0; row < rows; row++) {
        for (let startCol = 0; startCol < cols; startCol++) {
            for (const length of lengths) {
                if (startCol + length > cols) continue;
                const pattern = [];
                const colors = [];
                for (let i = 0; i < length; i++) {
                    const index = row * cols + (startCol + i);
                    pattern.push(index);
                    colors.push(board[index]);
                }
                if (colors.every(color => color !== null)) {
                    const combo = findMatchingCombination(colors, 'horizontal');
                    if (combo) found.push({ combo, pattern, colors, row, startCol, length });
                }
            }
        }
    }

    for (let col = 0; col < cols; col++) {
        for (let startRow = 0; startRow < rows; startRow++) {
            for (const length of lengths) {
                if (startRow + length > rows) continue;
                const pattern = [];
                const colors = [];
                for (let i = 0; i < length; i++) {
                    const index = (startRow + i) * cols + col;
                    pattern.push(index);
                    colors.push(board[index]);
                }
                if (colors.every(color => color !== null)) {
                    const combo = findMatchingCombination(colors, 'vertical');
                    if (combo) found.push({ combo, pattern, colors, col, startRow, length });
                }
            }
        }
    }

    return found;
}

function findMatchingCombination(colors, type) {
    return config.combinations.find(combo =>
        combo.type === type &&
        combo.colors.length === colors.length &&
        arraysEqual(combo.colors, colors)
    );
}

function calculateCombinationPriority(combo) {
    const selectedTypes = getSelectedTypes();
    const isTarget = selectedTypes.includes(combo.unit);
    const unit = (isTarget || combo.unit === 'army') ? 'target' : combo.unit;
    const key = unit + '|' + combo.bonusType;
    const idx = PRIORITY_LADDER.indexOf(key);
    const rank = idx === -1 ? PRIORITY_LADDER.length : idx;
    let priority = (PRIORITY_LADDER.length - rank) * 10000;
    if (rank <= 5) priority += TOP_BLOCK;
    if (combo.rarity === 'rare') priority += 5000;
    priority += combo.colors.length * 10;
    priority += (combo.power || config.getPowerByLength(combo.colors.length)) / 10;
    return priority;
}

function selectionValue(placement, coveredBonuses) {
    const key = placement.combo.unit + '|' + placement.combo.bonusType;
    const fresh = !coveredBonuses.has(key);
    return calculateCombinationPriority(placement.combo) + (fresh ? FRESH_BONUS : 0);
}

function selectTopCombos(allPlacements) {
    const byId = new Map();
    for (const placement of allPlacements) {
        const id = placement.combo.id;
        if (!byId.has(id)) byId.set(id, placement);
    }
    const pool = [...byId.values()];
    const selected = [];
    const coveredBonuses = new Set();
    while (pool.length) {
        let bestIdx = 0;
        let bestValue = -Infinity;
        for (let i = 0; i < pool.length; i++) {
            const value = selectionValue(pool[i], coveredBonuses);
            if (value > bestValue) { bestValue = value; bestIdx = i; }
        }
        const picked = pool.splice(bestIdx, 1)[0];
        selected.push(picked);
        coveredBonuses.add(picked.combo.unit + '|' + picked.combo.bonusType);
    }
    return selected;
}

function findIntersectingCombinations(board) {
    const all = findCombinationsOnBoard(board);
    if (all.length === 0) return [];
    return selectTopCombos(all);
}

function evaluateBoardScore(board, rows = ROWS, cols = COLS) {
    const combinations = findIntersectingCombinations(board);
    let score = 0;
    let totalPower = 0;
    const uniqueComboIds = new Set();
    const coveredBonuses = new Set();
    const cellsInCombinations = new Set();
    combinations.forEach(placement => {
        const combo = placement.combo;
        if (!uniqueComboIds.has(combo.id)) {
            uniqueComboIds.add(combo.id);
            const power = combo.power || config.getPowerByLength(combo.colors.length);
            totalPower += power;
            score += selectionValue(placement, coveredBonuses);
            coveredBonuses.add(combo.unit + '|' + combo.bonusType);
            if (combo.rarity === 'rare') score += 200;
            score += combo.colors.length * 50;
        }
        placement.pattern.forEach(cell => cellsInCombinations.add(cell));
    });
    score += uniqueComboIds.size * 1000;
    score += cellsInCombinations.size * 100;
    score += totalPower;
    const totalSpecialties = board.filter(color => color !== null).length;
    score -= (totalSpecialties - cellsInCombinations.size) * 50;
    if (window.flowerSearchMode === 'power') return totalPower * 10000 + score / 10;
    return score;
}

let allPlacementsCache = null;

function enumerateAllPlacements(rows = ROWS, cols = COLS) {
    if (allPlacementsCache) return allPlacementsCache;
    const placements = [];
    for (const combo of config.combinations) {
        const len = combo.colors.length;
        if (combo.type === 'horizontal') {
            for (let row = 0; row < rows; row++) {
                for (let startCol = 0; startCol + len <= cols; startCol++) {
                    const pattern = [];
                    for (let i = 0; i < len; i++) pattern.push(row * cols + startCol + i);
                    placements.push({ combo, pattern, colors: combo.colors, row, startCol, length: len });
                }
            }
        } else {
            for (let col = 0; col < cols; col++) {
                for (let startRow = 0; startRow + len <= rows; startRow++) {
                    const pattern = [];
                    for (let i = 0; i < len; i++) pattern.push((startRow + i) * cols + col);
                    placements.push({ combo, pattern, colors: combo.colors, col, startRow, length: len });
                }
            }
        }
    }
    allPlacementsCache = placements;
    return placements;
}

function placementCost(placement, board) {
    const need = {};
    let newCells = 0;
    for (let i = 0; i < placement.pattern.length; i++) {
        const cell = placement.pattern[i];
        const color = placement.colors[i];
        if (board[cell] === null) {
            need[color] = (need[color] || 0) + 1;
            newCells++;
        } else if (board[cell] !== color) {
            return null;
        }
    }
    return { need, newCells };
}

function canAfford(need, remaining) {
    for (const color in need) {
        if ((remaining[color] || 0) < need[color]) return false;
    }
    return true;
}

// ============================================================
// ПОЛНЫЙ ПЕРЕБОР — теперь через async/await и yield
// Логика не меняется, только отдаём управление браузеру
// ============================================================
async function exhaustiveSearch(flowerCounts, rows = ROWS, cols = COLS) {
    const placements = enumerateAllPlacements(rows, cols);
    const total = Object.values(flowerCounts).reduce((sum, count) => sum + count, 0);
    if (total <= 0) return null;

    const sorted = [...placements].sort((a, b) => {
        return calculateCombinationPriority(b.combo) - calculateCombinationPriority(a.combo);
    });

    let bestBoard = null;
    let bestScore = -Infinity;
    let bestCombos = [];

    // Префикс-сумма: сколько осталось возможных вариантов от startIdx.
    // Используем для ограничения глубины при большом N.
    const MAX_DEPTH = 16;

    // Защита от экспоненциального взрыва:
    // если цветков слишком много, ограничиваем глубину пропорционально.
    const softDepthLimit = total <= 15 ? MAX_DEPTH : Math.max(4, Math.floor(MAX_DEPTH * 15 / total));

    async function tryCombinations(startIdx, currentBoard, currentRemaining, usedIds, coveredBonuses, comboList) {
        __opsSinceYield++;
        if (__opsSinceYield >= __YIELD_EVERY) {
            __opsSinceYield = 0;
            await new Promise(resolve => setTimeout(resolve, 0));
        }

        const score = evaluateBoardScore(currentBoard, rows, cols);
        if (score > bestScore) {
            bestScore = score;
            bestBoard = [...currentBoard];
            bestCombos = [...comboList];
        }

        if (comboList.length >= softDepthLimit) return;
        if (startIdx >= sorted.length) return;

        for (let i = startIdx; i < sorted.length; i++) {
            const p = sorted[i];
            if (usedIds.has(p.combo.id)) continue;

            const cost = placementCost(p, currentBoard);
            if (!cost || !canAfford(cost.need, currentRemaining)) continue;

            const newBoard = [...currentBoard];
            const newRemaining = { ...currentRemaining };
            for (let j = 0; j < p.pattern.length; j++) {
                const cell = p.pattern[j];
                if (newBoard[cell] === null) {
                    newBoard[cell] = p.colors[j];
                    newRemaining[p.colors[j]]--;
                }
            }
            const newUsedIds = new Set(usedIds);
            newUsedIds.add(p.combo.id);
            const newCoveredBonuses = new Set(coveredBonuses);
            newCoveredBonuses.add(p.combo.unit + '|' + p.combo.bonusType);
            const newComboList = [...comboList, p];

            await tryCombinations(i + 1, newBoard, newRemaining, newUsedIds, newCoveredBonuses, newComboList);
        }
    }

    const initialBoard = Array(rows * cols).fill(null);
    await tryCombinations(0, initialBoard, { ...flowerCounts }, new Set(), new Set(), []);

    if (!bestBoard) return null;

    const allCombos = findIntersectingCombinations(bestBoard);
    const usedCellsSet = new Set();
    for (const combo of allCombos) {
        for (const cell of combo.pattern) {
            usedCellsSet.add(cell);
        }
    }

    const finalBoard = Array(TOTAL_CELLS).fill(null);
    const finalUsedFlowers = { white: 0, blue: 0, purple: 0, yellow: 0, red: 0 };
    for (const cellIndex of usedCellsSet) {
        const color = bestBoard[cellIndex];
        if (color) {
            finalBoard[cellIndex] = color;
            if (finalUsedFlowers[color] !== undefined) finalUsedFlowers[color]++;
        }
    }

    return { board: finalBoard, usedFlowers: finalUsedFlowers, combos: allCombos };
}

function buildBoardAttempt(placements, flowerCounts, rows, cols, jitter, rng) {
    const board = Array(rows * cols).fill(null);
    let totalAvailable = 0;
    for (const color in flowerCounts) totalAvailable += flowerCounts[color] || 0;
    let adjustedCounts = { ...flowerCounts };
    if (totalAvailable > 35) {
        const ratio = 35 / totalAvailable;
        adjustedCounts = {};
        let adjustedTotal = 0;
        for (const color in flowerCounts) {
            const count = Math.floor((flowerCounts[color] || 0) * ratio);
            adjustedCounts[color] = count;
            adjustedTotal += count;
        }
        const remaining = 35 - adjustedTotal;
        if (remaining > 0) {
            const colors = Object.keys(adjustedCounts);
            for (let i = 0; i < remaining && i < colors.length; i++) {
                adjustedCounts[colors[i]] = (adjustedCounts[colors[i]] || 0) + 1;
            }
        }
    }
    const remaining = { ...adjustedCounts };
    const usedIds = new Set();
    const coveredBonuses = new Set();
    while (true) {
        let best = null;
        let bestValue = -Infinity;
        for (const p of placements) {
            if (usedIds.has(p.combo.id)) continue;
            const cost = placementCost(p, board);
            if (!cost || !canAfford(cost.need, remaining)) continue;
            const power = p.combo.power || config.getPowerByLength(p.combo.colors.length);
            let value;
            if (window.flowerSearchMode === 'power') {
                value = power / Math.max(cost.newCells, 0.5) * 100 + selectionValue(p, coveredBonuses) / 2000 + (jitter ? rng() * jitter * 60 : 0);
            } else {
                value = selectionValue(p, coveredBonuses) + power / Math.max(cost.newCells, 0.5) / 10 + (jitter ? rng() * jitter : 0);
            }
            if (value > bestValue) {
                bestValue = value;
                best = { placement: p, cost: cost };
            }
        }
        if (!best) break;
        const { placement } = best;
        for (let i = 0; i < placement.pattern.length; i++) {
            const cell = placement.pattern[i];
            if (board[cell] === null) {
                board[cell] = placement.colors[i];
                remaining[placement.colors[i]]--;
            }
        }
        usedIds.add(placement.combo.id);
        coveredBonuses.add(placement.combo.unit + '|' + placement.combo.bonusType);
    }
    const leftovers = [];
    for (const color in remaining) {
        for (let i = 0; i < remaining[color]; i++) leftovers.push(color);
    }
    if (leftovers.length) {
        const freeCells = [];
        for (let i = 0; i < board.length; i++) {
            if (board[i] === null) freeCells.push(i);
        }
        for (let i = freeCells.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            [freeCells[i], freeCells[j]] = [freeCells[j], freeCells[i]];
        }
        for (const color of leftovers) {
            if (!freeCells.length) break;
            const k = Math.floor(rng() * freeCells.length);
            board[freeCells[k]] = color;
            freeCells.splice(k, 1);
        }
    }
    return board;
}

function validateCounts(flowerCounts) {
    let total = 0;
    for (const color in flowerCounts) total += flowerCounts[color] || 0;
    if (total > TOTAL_CELLS) {
        if (window.uiHandler?.showNotification) {
            window.uiHandler.showNotification('Слишком много цветков! Максимум 35.', 'warning');
        }
        return -1;
    }
    return total;
}

async function searchTopBoards(flowerCounts, opts = {}) {
    const rows = ROWS, cols = COLS;
    const timeBudgetMs = opts.timeBudgetMs || 5000;
    const topK = opts.topK || 5;
    const onProgress = opts.onProgress || null;
    const total = validateCounts(flowerCounts);
    if (total <= 0) return [];

    // Сначала пробуем полный перебор для максимального результата
    const exhaustiveResult = await exhaustiveSearch(flowerCounts, rows, cols);
    if (exhaustiveResult && exhaustiveResult.board) {
        const score = evaluateBoardScore(exhaustiveResult.board, rows, cols);
        const sig = exhaustiveResult.board.join(',');
        const combos = findIntersectingCombinations(exhaustiveResult.board);
        let power = 0;
        const ids = new Set();
        combos.forEach(pl => {
            if (!ids.has(pl.combo.id)) {
                ids.add(pl.combo.id);
                power += pl.combo.power || config.getPowerByLength(pl.combo.colors.length);
            }
        });
        if (onProgress) {
            onProgress(1, 1, { combos: ids.size, power: power }, 1);
        }
        return [{ board: exhaustiveResult.board, score: score, sig: sig }];
    }

    const placements = enumerateAllPlacements(rows, cols);
    const rng = Math.random;
    const top = [];
    const foundBoards = [];
    const start = Date.now();
    let attempt = 0;
    let lastProgressUpdate = 0;

    while (Date.now() - start < timeBudgetMs) {
        const chunkEnd = Date.now() + 40;
        while (Date.now() < chunkEnd) {
            const jitter = attempt === 0 ? 0 : 200 + (attempt % 11) * 130;
            const board = buildBoardAttempt(placements, flowerCounts, rows, cols, jitter, rng);
            const score = evaluateBoardScore(board, rows, cols);
            const sig = board.join(',');
            const combos = findIntersectingCombinations(board);
            const hasCombos = combos.length > 0;
            if (hasCombos && !top.some(t => t.sig === sig)) {
                let lo = 0;
                while (lo < top.length && top[lo].score >= score) lo++;
                top.splice(lo, 0, { board, score, sig });
                if (top.length > topK) top.pop();
                if (!foundBoards.some(t => t.sig === sig)) foundBoards.push({ board, score, sig });
            }
            attempt++;
        }
        const now = Date.now();
        if (now - lastProgressUpdate > 100 && onProgress) {
            lastProgressUpdate = now;
            let bestStats = null;
            let foundCount = foundBoards.length;
            if (top[0]) {
                const bestCombos = findIntersectingCombinations(top[0].board);
                let power = 0;
                const ids = new Set();
                bestCombos.forEach(pl => {
                    if (!ids.has(pl.combo.id)) {
                        ids.add(pl.combo.id);
                        power += pl.combo.power || config.getPowerByLength(pl.combo.colors.length);
                    }
                });
                bestStats = { combos: ids.size, power: power };
            }
            onProgress(Math.min(1, (now - start) / timeBudgetMs), attempt, bestStats, foundCount);
        }
        await new Promise(resolve => setTimeout(resolve, 0));
    }

    if (onProgress) {
        let bestStats = null;
        if (top[0]) {
            const bestCombos = findIntersectingCombinations(top[0].board);
            let power = 0;
            const ids = new Set();
            bestCombos.forEach(pl => {
                if (!ids.has(pl.combo.id)) {
                    ids.add(pl.combo.id);
                    power += pl.combo.power || config.getPowerByLength(pl.combo.colors.length);
                }
            });
            bestStats = { combos: ids.size, power: power };
        }
        onProgress(1, attempt, bestStats, foundBoards.length);
    }
    return top;
}

async function generateOptimalPlacement(flowerCounts) {
    const rows = ROWS, cols = COLS;
    const total = validateCounts(flowerCounts);
    if (total <= 0) return { board: Array(TOTAL_CELLS).fill(null), usedFlowers: {} };

    const exhaustiveResult = await exhaustiveSearch(flowerCounts, rows, cols);
    if (exhaustiveResult && exhaustiveResult.board) {
        const usedCount = exhaustiveResult.board.filter(c => c !== null).length;
        console.log(`✅ Полный перебор: ${exhaustiveResult.combos?.length || 0} комбинаций, использовано ${usedCount} цветков`);
        return { board: exhaustiveResult.board, usedFlowers: exhaustiveResult.usedFlowers };
    }

    const placements = enumerateAllPlacements(rows, cols);
    const rng = Math.random;
    let bestBoard = null;
    let bestScore = -Infinity;
    const start = Date.now();
    let attempt = 0;
    while (attempt < 400 && (attempt < 2 || Date.now() - start < 300)) {
        const jitter = attempt === 0 ? 0 : 200 + (attempt % 11) * 130;
        const board = buildBoardAttempt(placements, flowerCounts, rows, cols, jitter, rng);
        const score = evaluateBoardScore(board, rows, cols);
        if (score > bestScore) {
            bestScore = score;
            bestBoard = board;
        }
        attempt++;
    }
    if (bestBoard === null) {
        return { board: Array(TOTAL_CELLS).fill(null), usedFlowers: {} };
    }
    const allCombos = findIntersectingCombinations(bestBoard);
    const usedCellsSet = new Set();
    for (const combo of allCombos) {
        for (const cell of combo.pattern) {
            usedCellsSet.add(cell);
        }
    }
    const finalBoard = Array(TOTAL_CELLS).fill(null);
    const finalUsedFlowers = { white: 0, blue: 0, purple: 0, yellow: 0, red: 0 };
    for (const cellIndex of usedCellsSet) {
        const color = bestBoard[cellIndex];
        if (color) {
            finalBoard[cellIndex] = color;
            if (finalUsedFlowers[color] !== undefined) finalUsedFlowers[color]++;
        }
    }
    return { board: finalBoard, usedFlowers: finalUsedFlowers };
}

window.placementOptimizer = {
    findCombinationsOnBoard,
    findIntersectingCombinations,
    generateOptimalPlacement,
    searchTopBoards,
    evaluateBoardScore,
    calculateCombinationPriority,
    countFlowersOnBoard,
    shuffleArray,
    enumerateAllPlacements,
    buildBoardAttempt,
    placementCost,
    canAfford,
    validateCounts,
    selectTopCombos,
    selectionValue,
    getSelectedTypes,
    isTypeSelected,
    exhaustiveSearch,
    ROWS,
    COLS,
    TOTAL_CELLS,
    PRIORITY_LADDER,
    TOP_BLOCK,
    FRESH_BONUS
};

console.log('✅ placement-optimizer.js загружен (с полным перебором и yield-паузами)');