// tetramino.js — восстановленная логика под разметку ant.foxsash.com/tetramino
// Поле 9x9, 3 слота фигур, AI-размещение, очки +9 за строку/столбец/квадрат 3x3.

const SIZE = 9;
const BOX = 3;

// ---------- Фигуры (тетрамино + вариации) ----------
// Каждая фигура — массив координат [r,c] в рамке 5x5 (как слоты на странице).
const SHAPES = {
  I: [[0,0],[0,1],[0,2],[0,3]],
  O: [[0,0],[0,1],[1,0],[1,1]],
  T: [[0,0],[0,1],[0,2],[1,1]],
  L: [[0,0],[1,0],[2,0],[2,1]],
  J: [[0,1],[1,1],[2,1],[2,0]],
  S: [[0,1],[0,2],[1,0],[1,1]],
  Z: [[0,0],[0,1],[1,1],[1,2]],
};
const SHAPE_KEYS = Object.keys(SHAPES);

// ---------- Состояние ----------
let board = Array.from({length: SIZE}, () => Array(SIZE).fill(0)); // 0 пусто, >0 занято
let score = 0;
let moves = 0;
let totalMoves = 0;
let deck = [null, null, null];        // выбранные фигуры в 3 слотах
let running = false;
let paused = false;
let history = [];                     // для «Повтор»
let autoPause = false;
let speed = 3;                        // 1..10
let zoom = 1;

// ---------- DOM ----------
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
const settingsModal = $('tetrSettingsModal');
const autoPauseSwitch = $('tetrAutoPauseSwitch');
const speedInput = $('tetrModalSpeed');
const speedValue = $('tetrModalSpeedValue');
const colsSelect = $('tetrGridColumnsSelect');
const layoutEl = document.querySelector('.tetr-layout');

// ---------- Утилиты ----------
function rotate(shape) {
  // поворот на 90° вокруг (0,0) с нормализацией
  const pts = shape.map(([r, c]) => [c, -r]);
  const minR = Math.min(...pts.map(p => p[0]));
  const minC = Math.min(...pts.map(p => p[1]));
  return pts.map(([r, c]) => [r - minR, c - minC]);
}
function normalize(shape) {
  const minR = Math.min(...shape.map(p => p[0]));
  const minC = Math.min(...shape.map(p => p[1]));
  return shape.map(([r, c]) => [r - minR, c - minC]);
}
function variants(shape) {
  const out = [];
  let cur = normalize(shape);
  for (let i = 0; i < 4; i++) {
    const key = JSON.stringify(cur);
    if (!out.some(v => JSON.stringify(v) === key)) out.push(cur);
    cur = rotate(cur);
  }
  return out;
}
function canPlace(shape, r0, c0) {
  return shape.every(([r, c]) => {
    const rr = r0 + r, cc = c0 + c;
    return rr >= 0 && rr < SIZE && cc >= 0 && cc < SIZE && board[rr][cc] === 0;
  });
}
function place(shape, r0, c0, val = 1) {
  shape.forEach(([r, c]) => { board[r0 + r][c0 + c] = val; });
}

// ---------- Отрисовка ----------
function renderBoard() {
  if (!boardEl) return;
  const cells = boardEl.querySelectorAll('td');
  let i = 0;
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const td = cells[i++];
      if (!td) continue;
      td.className = board[r][c] ? 'filled' : '';
    }
  }
  if (scoreEl) scoreEl.textContent = score;
  if (moveEl) moveEl.textContent = `Ход: ${moves} / ${totalMoves}`;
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
    // кладём в левый верхний угол 5x5
    shape.forEach(([r, c]) => {
      const idx = r * 5 + c;
      if (tds[idx]) tds[idx].className = 'filled';
    });
  }
}

// ---------- Очки ----------
function countScore() {
  let pts = 0;
  // строки
  for (let r = 0; r < SIZE; r++) if (board[r].every(v => v)) pts += 9;
  // столбцы
  for (let c = 0; c < SIZE; c++) {
    let full = true;
    for (let r = 0; r < SIZE; r++) if (!board[r][c]) { full = false; break; }
    if (full) pts += 9;
  }
  // квадраты 3x3
  for (let br = 0; br < SIZE; br += BOX) {
    for (let bc = 0; bc < SIZE; bc += BOX) {
      let full = true;
      for (let r = 0; r < BOX; r++) for (let c = 0; c < BOX; c++) if (!board[br + r][bc + c]) { full = false; break; }
      if (full) pts += 9;
    }
  }
  return pts;
}

// эвристика «почти собранных» линий для AI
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

// ---------- AI ----------
function bestMove(shape) {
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

// ---------- Игровой цикл ----------
function sleep(ms) { return new Promise(res => setTimeout(res, ms)); }

async function runAI() {
  if (running) return;
  running = true;
  paused = false;
  if (pauseBtn) pauseBtn.innerHTML = '<i class="fas fa-pause"></i>';

  // если в колоде не хватает фигур — добираем случайные
  for (let i = 0; i < 3; i++) if (!deck[i]) deck[i] = SHAPE_KEYS[Math.floor(Math.random() * SHAPE_KEYS.length)];
  renderDeck();

  totalMoves = moves + 3;
  renderBoard();

  while (running && deck.some(Boolean)) {
    if (paused) { await sleep(100); continue; }
    // берём первую доступную фигуру
    let idx = deck.findIndex(Boolean);
    const shape = SHAPES[deck[idx]];
    const mv = bestMove(shape);
    if (!mv) { // некуда поставить — сбрасываем слот
      deck[idx] = null; renderDeck(); continue;
    }
    // сохраняем для отката
    history.push({ board: board.map(row => row.slice()), score, moves, deck: deck.slice() });

    place(mv.v, mv.r, mv.c, 1);
    deck[idx] = null;
    moves++;
    score = countScore();
    renderBoard();
    renderDeck();

    if (autoPause) {
      paused = true;
      if (pauseBtn) pauseBtn.innerHTML = '<i class="fas fa-play"></i>';
      while (paused && running) await sleep(100);
      if (pauseBtn) pauseBtn.innerHTML = '<i class="fas fa-pause"></i>';
    }
    const delay = Math.max(60, 700 - speed * 60);
    await sleep(delay);
  }

  running = false;
  if (pauseBtn) pauseBtn.innerHTML = '<i class="fas fa-play"></i>';
}

// ---------- Управление ----------
function newGame() {
  board = Array.from({length: SIZE}, () => Array(SIZE).fill(0));
  score = 0; moves = 0; totalMoves = 0;
  deck = [null, null, null];
  history = [];
  running = false; paused = false;
  if (pauseBtn) pauseBtn.innerHTML = '<i class="fas fa-play"></i>';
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
    if (pauseBtn) pauseBtn.innerHTML = paused ? '<i class="fas fa-play"></i>' : '<i class="fas fa-pause"></i>';
  } else {
    runAI();
  }
}

// ---------- Модалка выбора фигур ----------
let selectedSlot = null;
let selectedShapes = [];

function openPiecesModal(slot) {
  selectedSlot = slot;
  selectedShapes = [];
  renderPiecesGrid();
  updatePlaceBtn();
  if (modalEl) {
    // используем alh-modal, если подключён, иначе bootstrap
    if (window.bootstrap && window.bootstrap.Modal) window.bootstrap.Modal.getOrCreateInstance(modalEl).show();
    else modalEl.classList.add('is-open', 'is-in');
  }
}

function renderPiecesGrid() {
  if (!gridEl) return;
  gridEl.innerHTML = '';
  const cols = parseInt(colsSelect?.value || '6', 10);
  gridEl.className = `row row-cols-${cols} g-2`;
  SHAPE_KEYS.forEach(key => {
    const col = document.createElement('div');
    col.className = 'col';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tool-action tool-action-ghost';
    btn.style.width = '100%';
    btn.style.minHeight = '60px';
    btn.textContent = key;
    btn.dataset.shape = key;
    btn.addEventListener('click', () => {
      if (selectedShapes.includes(key)) {
        selectedShapes = selectedShapes.filter(s => s !== key);
      } else {
        if (selectedShapes.length >= 3) return;
        selectedShapes.push(key);
      }
      updatePlaceBtn();
      btn.classList.toggle('active', selectedShapes.includes(key));
    });
    col.appendChild(btn);
    gridEl.appendChild(col);
  });
}

function updatePlaceBtn() {
  if (counterEl) {
    counterEl.style.display = selectedShapes.length ? '' : 'none';
    counterEl.textContent = `${selectedShapes.length}/3`;
  }
  if (placeBtn) placeBtn.disabled = selectedShapes.length === 0;
}

function confirmPieces() {
  if (selectedSlot == null) return;
  if (selectedShapes.length === 0) return;
  // распределяем выбранные фигуры по слотам (начиная с выбранного)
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
}

// ---------- Инициализация ----------
function init() {
  // клики по слотам
  for (let i = 0; i < 3; i++) {
    const tbl = $('tetrPieceOnDeck' + i);
    if (!tbl) continue;
    tbl.addEventListener('click', () => openPiecesModal(i));
  }
  // клики по клеткам поля (ручной режим — переключает занятость)
  if (boardEl) {
    boardEl.addEventListener('click', (e) => {
      const td = e.target.closest('td');
      if (!td) return;
      const tds = Array.from(boardEl.querySelectorAll('td'));
      const idx = tds.indexOf(td);
      if (idx < 0) return;
      const r = Math.floor(idx / SIZE), c = idx % SIZE;
      board[r][c] = board[r][c] ? 0 : 1;
      score = countScore();
      renderBoard();
    });
  }
  // кнопки
  if (pauseBtn) pauseBtn.addEventListener('click', togglePause);
  if (repeatBtn) repeatBtn.addEventListener('click', undo);
  if (clearBtn) clearBtn.addEventListener('click', newGame);
  if (placeBtn) placeBtn.addEventListener('click', confirmPieces);

  // зум
  function applyZoom() {
    if (layoutEl) layoutEl.style.transform = `scale(${zoom})`;
    if (zoomLevel) zoomLevel.textContent = Math.round(zoom * 100) + '%';
  }
  if (zoomIn) zoomIn.addEventListener('click', () => { zoom = Math.min(2, zoom + 0.1); applyZoom(); });
  if (zoomOut) zoomOut.addEventListener('click', () => { zoom = Math.max(0.5, zoom - 0.1); applyZoom(); });
  applyZoom();

  // настройки
  if (autoPauseSwitch) autoPauseSwitch.addEventListener('change', () => { autoPause = autoPauseSwitch.checked; });
  if (speedInput) {
    speed = parseInt(speedInput.value, 10) || 3;
    speedInput.addEventListener('input', () => { speed = parseInt(speedInput.value, 10) || 3; if (speedValue) speedValue.textContent = speed; });
  }
  if (colsSelect) colsSelect.addEventListener('change', renderPiecesGrid);

  // пробел — стоп
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Space') { e.preventDefault(); running = false; paused = true; if (pauseBtn) pauseBtn.innerHTML = '<i class="fas fa-play"></i>'; }
  });

  // начальная отрисовка
  renderBoard();
  renderDeck();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
