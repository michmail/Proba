// tetramino.js — ровно 61 фигура строго по скриншотам + центрирование превью

const SIZE = 9;
const BOX = 3;
const MAX_DRAW = 5;

/* ---------- Ровно 61 фигура строго в порядке скриншотов ---------- */
const RAW_SHAPES = [
  // === СКРИНШОТ 1 (30 фигур: 5 рядов по 6) ===
  // Ряд 1
  [[0,0]],                                  // 1. Точка (1)
  [[0,0],[0,1]],                            // 2. Горизонтальная двойка (2)
  [[0,0],[1,0]],                            // 3. Вертикальная двойка (2)
  [[0,0],[1,1]],                            // 4. Диагональ 2 вниз-вправо
  [[1,0],[0,1]],                            // 5. Диагональ 2 вверх-вправо
  [[0,0],[0,1],[0,2]],                      // 6. Горизонтальная тройка (3)

  // Ряд 2
  [[0,0],[1,0],[2,0]],                      // 7. Вертикальная тройка (3)
  [[0,0],[1,1],[2,2]],                      // 8. Диагональ 3 вниз-вправо
  [[2,0],[1,1],[0,2]],                      // 9. Диагональ 3 вверх-вправо
  [[0,0],[0,1],[1,0]],                      // 10. Уголок малый верх-лево
  [[0,0],[1,0],[1,1]],                      // 11. Уголок малый низ-лево
  [[0,1],[1,0],[1,1]],                      // 12. Уголок малый низ-право

  // Ряд 3
  [[0,0],[0,1],[1,1]],                      // 13. Уголок малый верх-право
  [[0,0],[0,1],[0,2],[0,3]],                // 14. Горизонтальная четверка (4)
  [[0,0],[1,0],[2,0],[3,0]],                // 15. Вертикальная четверка (4)
  [[0,0],[0,1],[1,0],[1,1]],                // 16. Квадрат 2x2
  [[0,0],[1,0],[2,0],[2,1]],                // 17. L-фигура (вертикаль, хвост вправо-вниз)
  [[0,2],[1,0],[1,1],[1,2]],                // 18. J-фигура лежачая (горизонталь, хвост вверх-право)

  // Ряд 4
  [[0,0],[0,1],[1,1],[2,1]],                // 19. 7-фигура (вертикаль, хвост влево-вниз)
  [[0,0],[0,1],[0,2],[1,0]],                // 20. Г-фигура лежачая (горизонталь, хвост вниз-лево)
  [[0,0],[0,1],[1,0],[2,0]],                // 21. Г-фигура (вертикаль, хвост вправо-вверх)
  [[0,0],[0,1],[0,2],[1,2]],                // 22. 7-фигура лежачая (горизонталь, хвост вниз-право)
  [[0,1],[1,1],[2,0],[2,1]],                // 23. J-фигура (вертикаль, хвост влево-вниз)
  [[0,0],[1,0],[1,1],[1,2]],                // 24. L-фигура лежачая (горизонталь, хвост вверх-лево)

  // Ряд 5
  [[0,1],[1,0],[1,1],[1,2]],                // 25. T-фигура вверх
  [[0,0],[1,0],[1,1],[2,0]],                // 26. T-фигура вправо
  [[0,1],[1,0],[1,1],[2,1]],                // 27. T-фигура влево
  [[0,0],[0,1],[0,2],[1,1]],                // 28. T-фигура вниз
  [[0,0],[0,1],[1,1],[1,2]],                // 29. Z-фигура
  [[0,1],[1,0],[1,1],[2,0]],                // 30. S-фигура вертикальная

  // === СКРИНШОТ 2 (24 фигуры: 4 ряда по 6) ===
  // Ряд 1
  [[0,0],[1,0],[1,1],[2,1]],                // 31. Z-фигура вертикальная
  [[0,1],[0,2],[1,0],[1,1]],                // 32. S-фигура горизонтальная
  [[0,0],[0,1],[0,2],[0,3],[0,4]],          // 33. Горизонтальная пятерка (5)
  [[0,0],[1,0],[2,0],[3,0],[4,0]],          // 34. Вертикальная пятерка (5)
  [[0,0],[1,0],[1,1],[1,2],[2,0]],          // 35. Длинная T-фигура вправо
  [[0,0],[0,1],[0,2],[1,1],[2,1]],          // 36. Длинная T-фигура вниз

  // Ряд 2
  [[0,1],[1,1],[2,0],[2,1],[2,2]],          // 37. Длинная T-фигура вверх
  [[0,2],[1,0],[1,1],[1,2],[2,2]],          // 38. Длинная T-фигура влево
  [[0,0],[0,1],[0,2],[1,0],[1,2]],          // 39. U-фигура вниз (скоба)
  [[0,0],[0,1],[1,1],[2,0],[2,1]],          // 40. U-фигура влево (скоба)
  [[0,0],[0,1],[1,0],[2,0],[2,1]],          // 41. U-фигура вправо (скоба)
  [[0,0],[0,2],[1,0],[1,1],[1,2]],          // 42. U-фигура вверх (скоба)

  // Ряд 3
  [[0,0],[0,1],[0,2],[1,0],[2,0]],          // 43. Большой уголок 3x3 (верх-лево)
  [[0,0],[0,1],[0,2],[1,2],[2,2]],          // 44. Большой уголок 3x3 (верх-право)
  [[0,2],[1,2],[2,0],[2,1],[2,2]],          // 45. Большой уголок 3x3 (низ-право)
  [[0,0],[1,0],[2,0],[2,1],[2,2]],          // 46. Большой уголок 3x3 (низ-лево)
  [[0,1],[1,0],[1,1],[1,2],[2,1]],          // 47. Крест (+)
  [[0,0],[1,1],[2,2],[3,3]],                // 48. Диагональ 4 вниз-вправо

  // Ряд 4
  [[3,0],[2,1],[1,2],[0,3]],                // 49. Диагональ 4 вверх-вправо
  [[0,0],[0,1],[1,1],[2,1],[3,1]],          // 50. Длинная 7 (4 вниз, хвост влево-вверх)
  [[0,0],[0,1],[1,0],[2,0],[3,0]],          // 51. Длинная Г (4 вниз, хвост вправо-вверх)
  [[0,0],[0,1],[0,2],[0,3],[1,0]],          // 52. Длинная Г лежачая (4 вправо, хвост вниз-лево)
  [[0,3],[1,0],[1,1],[1,2],[1,3]],          // 53. Длинная J лежачая (4 вправо, хвост вверх-право)
  [[0,0],[0,1],[0,2],[0,3],[1,3]],          // 54. Длинная 7 лежачая (4 вправо, хвост вниз-право)

  // === СКРИНШОТ 3 (7 фигур: 6 + 1) ===
  // Ряд 1
  [[0,0],[1,0],[1,1],[1,2],[1,3]],          // 55. Длинная L лежачая (4 вправо, хвост вверх-лево)
  [[0,1],[1,1],[2,1],[3,0],[3,1]],          // 56. Длинная J (4 вниз, хвост влево-вниз)
  [[0,0],[1,0],[2,0],[3,0],[3,1]],          // 57. Длинная L (4 вниз, хвост вправо-вниз)
  [[0,0],[0,1],[1,1],[2,1],[2,2]],          // 58. Z-лестница 5 (вертикальная)
  [[0,1],[0,2],[1,1],[2,0],[2,1]],          // 59. S-лестница 5 (вертикальная)
  [[0,0],[1,0],[1,1],[1,2],[2,2]],          // 60. Z-лестница 5 (горизонтальная)

  // Ряд 2
  [[0,2],[1,0],[1,1],[1,2],[2,0]]           // 61. S-лестница 5 (горизонтальная)
];

function normalize(shape) {
  const minR = Math.min(...shape.map(p => p[0]));
  const minC = Math.min(...shape.map(p => p[1]));
  return shape.map(([r, c]) => [r - minR, c - minC])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}
function rotate90(shape) {
  return normalize(shape.map(([r, c]) => [c, -r]));
}
function keyOf(shape) {
  return shape.map(p => p.join(',')).join(';');
}
function isConnected(shape) {
  if (!shape.length) return false;
  const set = new Set(shape.map(([r, c]) => `${r},${c}`));
  const stack = [shape[0]];
  const seen = new Set([`${shape[0][0]},${shape[0][1]}`]);
  while (stack.length) {
    const [r, c] = stack.pop();
    for (const [dr, dc] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const k = `${r+dr},${c+dc}`;
      if (set.has(k) && !seen.has(k)) { seen.add(k); stack.push([r+dr, c+dc]); }
    }
  }
  return seen.size === shape.length;
}

// Берём ровно 61 фигуру строго в заданном порядке (включая диагонали)
const BASE_SHAPES = RAW_SHAPES.slice(0, 61).map(normalize);
const SHAPE_KEYS = BASE_SHAPES.map((_, i) => `P${i}`);
const SHAPES = {};
BASE_SHAPES.forEach((s, i) => { SHAPES[`P${i}`] = s; });

// Пользовательские фигуры (рисование) — отдельно, не ломают 61
const CUSTOM_KEYS = [];

/* ---------- Состояние ---------- */
let board = Array.from({length: SIZE}, () => Array(SIZE).fill(0));
let score = 0;
let moves = 0;
let totalMoves = 0;
let deck = [null, null, null];
let running = false;
let paused = false;
let history = [];
let autoPause = false;
let speed = 3;
let zoom = 1;

const $ = (id) => document.getElementById(id);
const boardEl = $('tetrGameBoard');
const scoreEl = $('tetrScore');
const moveEl = $('tetrMoveCounter');
const pauseBtn = $('tetrPauseButton');
const repeatBtn = $('tetrRepeatButton');
const clearBtn = $('tetrClearButton');
const zoomIn = $('tetrZoomIn');
const zoomOut = $('tetrZoomOut');
const zoomLevel = $('tetrZoomLevel');
const modalEl = $('tetrPiecesModal');
const gridEl = $('tetrPiecesGrid');
const placeBtn = $('tetrPlaceButton');
const counterEl = $('tetrSelectedCounter');
const autoPauseSwitch = $('tetrAutoPauseSwitch');
const speedInput = $('tetrModalSpeed');
const speedValue = $('tetrModalSpeedValue');
const colsSelect = $('tetrGridColumnsSelect');
const layoutEl = document.querySelector('.tetr-layout');

/* ---------- Поле ---------- */
function canPlace(shape, r0, c0) {
  return shape.every(([r, c]) => {
    const rr = r0 + r, cc = c0 + c;
    return rr >= 0 && rr < SIZE && cc >= 0 && cc < SIZE && board[rr][cc] === 0;
  });
}
function place(shape, r0, c0, val = 1) {
  shape.forEach(([r, c]) => { board[r0 + r][c0 + c] = val; });
}
function variants(shape) {
  const out = [];
  const seen = new Set();
  let cur = normalize(shape);
  for (let i = 0; i < 4; i++) {
    const k = keyOf(cur);
    if (!seen.has(k)) { seen.add(k); out.push(cur); }
    cur = rotate90(cur);
  }
  return out;
}

/* ---------- Автоочистка ---------- */
function clearCompletedLines() {
  const toClear = new Set();
  for (let r = 0; r < SIZE; r++)
    if (board[r].every(v => v)) for (let c = 0; c < SIZE; c++) toClear.add(r * SIZE + c);
  for (let c = 0; c < SIZE; c++) {
    let full = true;
    for (let r = 0; r < SIZE; r++) if (!board[r][c]) { full = false; break; }
    if (full) for (let r = 0; r < SIZE; r++) toClear.add(r * SIZE + c);
  }
  for (let br = 0; br < SIZE; br += BOX) {
    for (let bc = 0; bc < SIZE; bc += BOX) {
      let full = true;
      for (let r = 0; r < BOX && full; r++)
        for (let c = 0; c < BOX; c++) if (!board[br + r][bc + c]) { full = false; break; }
      if (full) for (let r = 0; r < BOX; r++) for (let c = 0; c < BOX; c++) toClear.add((br + r) * SIZE + (bc + c));
    }
  }
  if (!toClear.size) return 0;

  let lines = 0;
  for (let r = 0; r < SIZE; r++) if (board[r].every(v => v)) lines++;
  for (let c = 0; c < SIZE; c++) {
    let full = true;
    for (let r = 0; r < SIZE; r++) if (!board[r][c]) { full = false; break; }
    if (full) lines++;
  }
  for (let br = 0; br < SIZE; br += BOX) {
    for (let bc = 0; bc < SIZE; bc += BOX) {
      let full = true;
      for (let r = 0; r < BOX; r++) for (let c = 0; c < BOX; c++) if (!board[br + r][bc + c]) { full = false; break; }
      if (full) lines++;
    }
  }
  toClear.forEach(idx => board[Math.floor(idx / SIZE)][idx % SIZE] = 0);
  return lines * 9;
}

/* ---------- Рендер ---------- */
function renderBoard() {
  if (!boardEl) return;
  const cells = boardEl.querySelectorAll('td');
  let i = 0;
  for (let r = 0; r < SIZE; r++)
    for (let c = 0; c < SIZE; c++) {
      const td = cells[i++];
      if (td) td.className = board[r][c] ? 'filled' : '';
    }
  if (scoreEl) scoreEl.textContent = score;
if (moveEl) moveEl.textContent = Ход: ${moves} / ${totalMoves};
if (repeatBtn) repeatBtn.disabled = history.length === 0;
}
function renderDeck() {
for (let i = 0; i < 3; i++) {
const tbl = $('tetrPieceOnDeck' + i);
if (!tbl) continue;
const tds = tbl.querySelectorAll('td');
tds.forEach(td => td.className = '');
const sh = deck[i];
if (!sh) continue;
const shape = SHAPES[sh];
if (!shape) continue;
// Центрирование фигуры в сетке 5x5 на колоде
const norm = normalize(shape);
const maxR = Math.max(...norm.map(p => p[0]));
const maxC = Math.max(...norm.map(p => p[1]));
const offsetR = Math.floor((5 - (maxR + 1)) / 2);
const offsetC = Math.floor((5 - (maxC + 1)) / 2);
norm.forEach(([r, c]) => {
const idx = (r + offsetR) * 5 + (c + offsetC);
if (tds[idx]) tds[idx].className = 'filled';
});
}
}
function countScore() {
let pts = 0;
for (let r = 0; r < SIZE; r++) if (board[r].every(v => v)) pts += 9;
for (let c = 0; c < SIZE; c++) {
let full = true;
for (let r = 0; r < SIZE; r++) if (!board[r][c]) { full = false; break; }
if (full) pts += 9;
}
for (let br = 0; br < SIZE; br += BOX) {
for (let bc = 0; bc < SIZE; bc += BOX) {
let full = true;
for (let r = 0; r < BOX; r++) for (let c = 0; c < BOX; c++) if (!board[br + r][bc + c]) { full = false; break; }
if (full) pts += 9;
}
}
return pts;
}
function heuristic() {
let h = 0;
for (let r = 0; r < SIZE; r++) {
const n = board[r].filter(v => v).length;
if (n === SIZE) h += 100; else if (n === SIZE - 1) h += 8; else if (n === SIZE - 2) h += 2;
}
for (let c = 0; c < SIZE; c++) {
let n = 0;
for (let r = 0; r < SIZE; r++) if (board[r][c]) n++;
if (n === SIZE) h += 100; else if (n === SIZE - 1) h += 8; else if (n === SIZE - 2) h += 2;
}
for (let br = 0; br < SIZE; br += BOX) {
for (let bc = 0; bc < SIZE; bc += BOX) {
let n = 0;
for (let r = 0; r < BOX; r++) for (let c = 0; c < BOX; c++) if (board[br + r][bc + c]) n++;
if (n === 9) h += 100; else if (n === 8) h += 8; else if (n === 7) h += 2;
}
}
return h;
}
function findBestPlacement(shape) {
let best = null;
for (const v of variants(shape)) {
for (let r = 0; r <= SIZE; r++) {
for (let c = 0; c <= SIZE; c++) {
if (!canPlace(v, r, c)) continue;
place(v, r, c, 1);
const sc = countScore();
const h = heuristic();
place(v, r, c, 0);
const total = sc * 1000 + h;
if (!best || total > best.total) best = { total, r, c, v };
}
}
}
return best;
}
function sleep(ms) { return new Promise(res => setTimeout(res, ms)); }
async function runAutoPlace() {
if (running) return;
running = true;
paused = false;
if (pauseBtn) pauseBtn.innerHTML = '';
for (let i = 0; i < 3; i++) if (!deck[i]) deck[i] = SHAPE_KEYS[Math.floor(Math.random() * SHAPE_KEYS.length)];
renderDeck();
totalMoves = moves + 3;
renderBoard();
while (running && deck.some(Boolean)) {
if (paused) { await sleep(100); continue; }
let idx = deck.findIndex(Boolean);
const shape = SHAPES[deck[idx]];
const mv = findBestPlacement(shape);
if (!mv) { deck[idx] = null; renderDeck(); continue; }
history.push({ board: board.map(row => row.slice()), score, moves, deck: deck.slice() });
place(mv.v, mv.r, mv.c, 1);
score += clearCompletedLines();
deck[idx] = null;
moves++;
renderBoard();
renderDeck();
if (autoPause) {
paused = true;
if (pauseBtn) pauseBtn.innerHTML = '';
while (paused && running) await sleep(100);
if (pauseBtn) pauseBtn.innerHTML = '';
}
const delay = Math.max(60, 700 - speed * 60);
await sleep(delay);
}
running = false;
if (pauseBtn) pauseBtn.innerHTML = '';
}
function newGame() {
board = Array.from({length: SIZE}, () => Array(SIZE).fill(0));
score = 0; moves = 0; totalMoves = 0;
deck = [null, null, null];
history = [];
running = false; paused = false;
if (pauseBtn) pauseBtn.innerHTML = '';
if (repeatBtn) repeatBtn.disabled = true;
renderBoard(); renderDeck();
}
function undo() {
const last = history.pop();
if (!last) return;
board = last.board; score = last.score; moves = last.moves; deck = last.deck;
renderBoard(); renderDeck();
if (repeatBtn) repeatBtn.disabled = history.length === 0;
}
function togglePause() {
if (running) {
paused = !paused;
if (pauseBtn) pauseBtn.innerHTML = paused ? '' : '';
} else {
runAutoPlace();
}
}
/* ---------- Модалка ---------- */
let selectedSlot = null;
let selectedShapes = [];
let modalMode = 'pick';
let drawGrid = Array.from({length: MAX_DRAW}, () => Array(MAX_DRAW).fill(0));
let tabsWrap = null, pickTab = null, drawTab = null, pickPane = null, drawPane = null;
let modalStructureReady = false;
function ensureModalStructure() {
if (modalStructureReady || !gridEl) return;
gridEl.innerHTML = '';
tabsWrap = document.createElement('div');
tabsWrap.className = 'tetr-mode-tabs';
pickTab = document.createElement('button');
pickTab.type = 'button';
pickTab.className = 'tool-action tool-action-ghost';
pickTab.textContent = 'Выбор фигур';
pickTab.addEventListener('click', () => switchModalMode('pick'));
drawTab = document.createElement('button');
drawTab.type = 'button';
drawTab.className = 'tool-action tool-action-ghost';
drawTab.textContent = 'Нарисовать свою';
drawTab.addEventListener('click', () => switchModalMode('draw'));
tabsWrap.append(pickTab, drawTab);
gridEl.appendChild(tabsWrap);
pickPane = document.createElement('div');
pickPane.id = 'tetrPickPane';
gridEl.appendChild(pickPane);
drawPane = document.createElement('div');
drawPane.id = 'tetrDrawPane';
drawPane.className = 'tetr-draw-wrap';
gridEl.appendChild(drawPane);
modalStructureReady = true;
}
function switchModalMode(mode) {
modalMode = mode;
renderPiecesModal();
}
function makeShapePreview(shape) {
const norm = normalize(shape);
const maxR = Math.max(...norm.map(p => p[0]));
const maxC = Math.max(...norm.map(p => p[1]));
const size = Math.max(5, maxR + 1, maxC + 1);
const grid = Array.from({length: size}, () => Array(size).fill(0));
// Вычисляем смещение для точного центрирования фигуры внутри превью
const offsetR = Math.floor((size - (maxR + 1)) / 2);
const offsetC = Math.floor((size - (maxC + 1)) / 2);
norm.forEach(([r, c]) => {
grid[r + offsetR][c + offsetC] = 1;
});
const tbl = document.createElement('table');
tbl.className = 'tetr-shape-preview';
const tbody = document.createElement('tbody');
for (let r = 0; r < size; r++) {
const tr = document.createElement('tr');
for (let c = 0; c < size; c++) {
const td = document.createElement('td');
if (grid[r][c]) td.className = 'filled';
tr.appendChild(td);
}
tbody.appendChild(tr);
}
tbl.appendChild(tbody);
return tbl;
}
function renderPickPane() {
if (!pickPane) return;
pickPane.innerHTML = '';
const cols = parseInt(colsSelect?.value || '6', 10);
pickPane.style.display = 'grid';
pickPane.style.gridTemplateColumns = repeat(${cols}, minmax(0, 1fr));
// Ровно 61 базовая + пользовательские (если есть)
const keys = [...SHAPE_KEYS.slice(0, 61), ...CUSTOM_KEYS];
keys.forEach(key => {
const btn = document.createElement('button');
btn.type = 'button';
btn.className = 'tool-action tool-action-ghost tetr-shape-btn' + (selectedShapes.includes(key) ? ' active' : '');
btn.dataset.shape = key;
btn.appendChild(makeShapePreview(SHAPES[key]));
btn.addEventListener('click', () => {
if (selectedShapes.includes(key)) selectedShapes = selectedShapes.filter(s => s !== key);
else if (selectedShapes.length < 3) selectedShapes.push(key);
btn.classList.toggle('active', selectedShapes.includes(key));
updatePlaceBtn();
});
pickPane.appendChild(btn);
});
}
function renderDrawPane() {
if (!drawPane) return;
drawPane.innerHTML = '';
const drawTable = document.createElement('table');
drawTable.className = 'tetr-draw-grid';
const tbody = document.createElement('tbody');
for (let r = 0; r < MAX_DRAW; r++) {
const tr = document.createElement('tr');
for (let c = 0; c < MAX_DRAW; c++) {
const td = document.createElement('td');
if (drawGrid[r][c]) td.className = 'filled';
td.addEventListener('click', () => {
if (drawGrid[r][c]) drawGrid[r][c] = 0;
else {
const count = drawGrid.flat().filter(Boolean).length;
if (count >= MAX_DRAW) return;
drawGrid[r][c] = 1;
}
renderDrawPane();
});
tr.appendChild(td);
}
tbody.appendChild(tr);
}
drawTable.appendChild(tbody);
drawPane.appendChild(drawTable);
const controls = document.createElement('div');
controls.className = 'tetr-draw-controls';
const clearBtn2 = document.createElement('button');
clearBtn2.type = 'button';
clearBtn2.className = 'tool-action tool-action-ghost';
clearBtn2.textContent = 'Очистить';
clearBtn2.addEventListener('click', () => {
drawGrid = Array.from({length: MAX_DRAW}, () => Array(MAX_DRAW).fill(0));
renderDrawPane();
});
const addBtn = document.createElement('button');
addBtn.type = 'button';
addBtn.className = 'tool-action tool-action-primary';
addBtn.textContent = 'Добавить фигуру';
addBtn.addEventListener('click', () => {
const cells = [];
for (let r = 0; r < MAX_DRAW; r++)
for (let c = 0; c < MAX_DRAW; c++) if (drawGrid[r][c]) cells.push([r, c]);
if (!cells.length) return;
const norm = normalize(cells);
const key = 'C' + keyOf(norm);
SHAPES[key] = norm;
if (!CUSTOM_KEYS.includes(key) && !SHAPE_KEYS.includes(key)) CUSTOM_KEYS.push(key);
if (selectedShapes.length < 3 && !selectedShapes.includes(key)) selectedShapes.push(key);
drawGrid = Array.from({length: MAX_DRAW}, () => Array(MAX_DRAW).fill(0));
switchModalMode('pick');
updatePlaceBtn();
});
controls.append(clearBtn2, addBtn);
drawPane.appendChild(controls);
}
function renderPiecesModal() {
ensureModalStructure();
if (!modalStructureReady) return;
pickTab.classList.toggle('active', modalMode === 'pick');
drawTab.classList.toggle('active', modalMode === 'draw');
if (modalMode === 'pick') {
pickPane.style.display = 'grid';
drawPane.style.display = 'none';
renderPickPane();
} else {
pickPane.style.display = 'none';
drawPane.style.display = 'flex';
renderDrawPane();
}
}
function openPiecesModal(slot) {
selectedSlot = slot;
selectedShapes = [];
modalMode = 'pick';
drawGrid = Array.from({length: MAX_DRAW}, () => Array(MAX_DRAW).fill(0));
ensureModalStructure();
renderPiecesModal();
updatePlaceBtn();
if (modalEl) {
if (window.bootstrap && window.bootstrap.Modal) window.bootstrap.Modal.getOrCreateInstance(modalEl).show();
else modalEl.classList.add('is-open', 'is-in');
}
}
function updatePlaceBtn() {
if (counterEl) {
counterEl.style.display = selectedShapes.length ? '' : 'none';
counterEl.textContent = ${selectedShapes.length}/3;
}
if (placeBtn) placeBtn.disabled = selectedShapes.length === 0;
}
function confirmPieces() {
if (selectedSlot == null) return;
if (selectedShapes.length === 0) return;
let k = 0;
for (let i = 0; i < 3 && k < selectedShapes.length; i++) {
const slot = (selectedSlot + i) % 3;
if (!deck[slot]) { deck[slot] = selectedShapes[k++]; }
}
renderDeck();
if (modalEl) {
if (window.bootstrap && window.bootstrap.Modal) window.bootstrap.Modal.getOrCreateInstance(modalEl).hide();
else modalEl.classList.remove('is-in', 'is-open');
}
selectedSlot = null;
selectedShapes = [];
updatePlaceBtn();
}
/* ---------- Инициализация ---------- */
function init() {
for (let i = 0; i < 3; i++) {
const tbl = $('tetrPieceOnDeck' + i);
if (!tbl) continue;
tbl.addEventListener('click', () => openPiecesModal(i));
}
if (boardEl) {
boardEl.addEventListener('click', (e) => {
const td = e.target.closest('td');
if (!td) return;
const tds = Array.from(boardEl.querySelectorAll('td'));
const idx = tds.indexOf(td);
if (idx < 0) return;
const r = Math.floor(idx / SIZE), c = idx % SIZE;
board[r][c] = board[r][c] ? 0 : 1;
clearCompletedLines();
renderBoard();
});
}
if (pauseBtn) pauseBtn.addEventListener('click', togglePause);
if (repeatBtn) repeatBtn.addEventListener('click', undo);
if (clearBtn) clearBtn.addEventListener('click', newGame);
if (placeBtn) placeBtn.addEventListener('click', confirmPieces);
function applyZoom() {
if (layoutEl) layoutEl.style.transform = scale(${zoom});
if (zoomLevel) zoomLevel.textContent = Math.round(zoom * 100) + '%';
}
if (zoomIn) zoomIn.addEventListener('click', () => { zoom = Math.min(2, zoom + 0.1); applyZoom(); });
if (zoomOut) zoomOut.addEventListener('click', () => { zoom = Math.max(0.5, zoom - 0.1); applyZoom(); });
applyZoom();
if (autoPauseSwitch) autoPauseSwitch.addEventListener('change', () => { autoPause = autoPauseSwitch.checked; });
if (speedInput) {
speed = parseInt(speedInput.value, 10) || 3;
speedInput.addEventListener('input', () => { speed = parseInt(speedInput.value, 10) || 3; if (speedValue) speedValue.textContent = speed; });
}
if (colsSelect) colsSelect.addEventListener('change', () => { if (modalMode === 'pick') renderPiecesModal(); });
document.addEventListener('keydown', (e) => {
if (e.code === 'Space') { e.preventDefault(); running = false; paused = true; if (pauseBtn) pauseBtn.innerHTML = ''; }
});
renderBoard();
renderDeck();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
