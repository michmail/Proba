// ============================================================
// TRAP — Муравьи в ловушке
// Игровая логика. Тема, navbar, footer, tip-modal, PWA —
// зона корневого script.js и корневых модулей.
// ============================================================

(function () {
    'use strict';

    // ============================================================
    // КОНСТАНТЫ
    // ============================================================
    var BOARD_SIZE = 5;
    var MAX_MOVES = 16;
    var WIN_LINE_LENGTH = 5;
    var TARGET_LINES_FOR_CREATE_MODE = 5;

    var GAME_MODES = {
        AVOID: 'avoid',
        CREATE: 'create'
    };

    var STORAGE_KEYS = {
        GAME_STATE: 'ants_trap_game_state',
        GAME_MODE: 'ants_trap_game_mode',
        WINNING_SCHEME: 'ants_trap_winning_scheme'
    };

    var WINNING_SCHEMES = {
        SCHEME_1: {
            id: 1, name: 'Крест с диагоналями',
            lines: [
                { type: 'horizontal', index: 0 }, { type: 'horizontal', index: 4 },
                { type: 'vertical', index: 0 }, { type: 'vertical', index: 4 },
                { type: 'diagonal', index: 1 }
            ],
            keyCells: [[0, 0], [0, 4], [4, 0], [4, 4], [2, 2]]
        },
        SCHEME_2: {
            id: 2, name: 'Угловой крест',
            lines: [
                { type: 'horizontal', index: 2 }, { type: 'vertical', index: 2 },
                { type: 'diagonal', index: 1 }, { type: 'diagonal', index: 2 },
                { type: 'horizontal', index: 1 }
            ],
            keyCells: [[2, 2], [0, 0], [4, 4], [0, 4], [4, 0]]
        },
        SCHEME_3: {
            id: 3, name: 'Буква X с обрамлением',
            lines: [
                { type: 'diagonal', index: 1 }, { type: 'diagonal', index: 2 },
                { type: 'horizontal', index: 0 }, { type: 'horizontal', index: 4 },
                { type: 'vertical', index: 2 }
            ],
            keyCells: [[2, 2], [0, 0], [4, 4], [0, 4], [4, 0]]
        },
        SCHEME_4: {
            id: 4, name: 'Звезда',
            lines: [
                { type: 'horizontal', index: 2 }, { type: 'vertical', index: 2 },
                { type: 'diagonal', index: 1 }, { type: 'diagonal', index: 2 },
                { type: 'horizontal', index: 1 }
            ],
            keyCells: [[2, 2], [1, 1], [3, 3], [1, 3], [3, 1]]
        },
        SCHEME_5: {
            id: 5, name: 'Квадрат с диагоналями',
            lines: [
                { type: 'horizontal', index: 0 }, { type: 'horizontal', index: 4 },
                { type: 'vertical', index: 0 }, { type: 'vertical', index: 4 },
                { type: 'diagonal', index: 1 }
            ],
            keyCells: [[0, 0], [0, 4], [4, 0], [4, 4], [2, 2]]
        },
        SCHEME_6: {
            id: 6, name: 'Треугольные паттерны',
            lines: [
                { type: 'horizontal', index: 0 }, { type: 'horizontal', index: 2 },
                { type: 'horizontal', index: 4 }, { type: 'diagonal', index: 1 },
                { type: 'diagonal', index: 2 }
            ],
            keyCells: [[0, 0], [0, 4], [4, 0], [4, 4], [2, 2]]
        },
        SCHEME_7: {
            id: 7, name: 'Шахматный порядок',
            lines: [
                { type: 'horizontal', index: 0 }, { type: 'horizontal', index: 2 },
                { type: 'horizontal', index: 4 }, { type: 'vertical', index: 1 },
                { type: 'vertical', index: 3 }
            ],
            keyCells: [[0, 1], [0, 3], [4, 1], [4, 3], [2, 2]]
        },
        SCHEME_8: {
            id: 8, name: 'Симметричный узор',
            lines: [
                { type: 'horizontal', index: 0 }, { type: 'horizontal', index: 4 },
                { type: 'vertical', index: 0 }, { type: 'vertical', index: 4 },
                { type: 'horizontal', index: 2 }
            ],
            keyCells: [[0, 0], [0, 4], [4, 0], [4, 4], [2, 2]]
        }
    };

    // ============================================================
    // СОСТОЯНИЕ
    // ============================================================
    var gameState = {
        board: [],
        openedCells: 0,
        moves: 0,
        gameOver: false,
        gameWon: false,
        aiHintCell: null,
        gameMode: GAME_MODES.AVOID,
        completedLines: [],
        completedLinesCount: 0,
        currentWinningScheme: null,
        schemeProgress: 0
    };

    var boardEl, moveCounter, linesCounter, linesCounterStat, openedCounter, gameStatus;

    // ============================================================
    // ХРАНИЛИЩЕ
    // ============================================================
    function saveGameState() {
        try {
            var stateToSave = {
                board: gameState.board.map(function (row) {
                    return row.map(function (cell) {
                        return {
                            row: cell.row, col: cell.col,
                            type: cell.type, opened: cell.opened, id: cell.id
                        };
                    });
                }),
                openedCells: gameState.openedCells,
                moves: gameState.moves,
                gameOver: gameState.gameOver,
                gameWon: gameState.gameWon,
                completedLines: gameState.completedLines,
                completedLinesCount: gameState.completedLinesCount,
                gameMode: gameState.gameMode,
                currentWinningScheme: gameState.currentWinningScheme ? gameState.currentWinningScheme.id : null,
                schemeProgress: gameState.schemeProgress
            };
            localStorage.setItem(STORAGE_KEYS.GAME_STATE, JSON.stringify(stateToSave));
            localStorage.setItem(STORAGE_KEYS.GAME_MODE, gameState.gameMode);
            if (gameState.currentWinningScheme) {
                localStorage.setItem(STORAGE_KEYS.WINNING_SCHEME, gameState.currentWinningScheme.id);
            }
        } catch (error) {
            console.error('Ошибка сохранения:', error);
        }
    }

    function loadGameState() {
        try {
            var savedState = localStorage.getItem(STORAGE_KEYS.GAME_STATE);
            var savedMode = localStorage.getItem(STORAGE_KEYS.GAME_MODE);
            var savedSchemeId = localStorage.getItem(STORAGE_KEYS.WINNING_SCHEME);

            if (savedState) {
                var parsedState = JSON.parse(savedState);
                var gameMode = parsedState.gameMode || savedMode || GAME_MODES.AVOID;
                var currentWinningScheme = null;
                if (gameMode === GAME_MODES.CREATE && savedSchemeId) {
                    currentWinningScheme = Object.values(WINNING_SCHEMES).find(function (scheme) {
                        return scheme.id === parseInt(savedSchemeId, 10);
                    }) || getRandomWinningScheme();
                }
                return {
                    board: parsedState.board.map(function (row) {
                        return row.map(function (cellData) {
                            return Object.assign({}, cellData);
                        });
                    }),
                    openedCells: parsedState.openedCells || 0,
                    moves: parsedState.moves || 0,
                    gameOver: parsedState.gameOver || false,
                    gameWon: parsedState.gameWon || false,
                    aiHintCell: null,
                    gameMode: gameMode,
                    completedLines: parsedState.completedLines || [],
                    completedLinesCount: parsedState.completedLinesCount || 0,
                    currentWinningScheme: currentWinningScheme,
                    schemeProgress: parsedState.schemeProgress || 0
                };
            }
        } catch (error) {
            console.error('Ошибка загрузки:', error);
        }
        return null;
    }

    function getRandomWinningScheme() {
        var keys = Object.keys(WINNING_SCHEMES);
        return WINNING_SCHEMES[keys[Math.floor(Math.random() * keys.length)]];
    }

    // ============================================================
    // ИНИЦИАЛИЗАЦИЯ
    // ============================================================
    function initGame() {
        boardEl = document.getElementById('gameBoard');
        moveCounter = document.getElementById('moveCounter');
        linesCounter = document.getElementById('linesCounter');
        linesCounterStat = document.getElementById('linesCounterStat');
        openedCounter = document.getElementById('openedCounter');
        gameStatus = document.getElementById('gameStatus');

        if (!boardEl) return;

        var savedState = loadGameState();
        var savedMode = localStorage.getItem(STORAGE_KEYS.GAME_MODE) || GAME_MODES.AVOID;

        gameState.gameMode = savedMode;

        if (savedState && savedState.moves > 0 && savedState.moves < MAX_MOVES && !savedState.gameOver) {
            gameState = Object.assign({}, savedState, { aiHintCell: null });
        } else {
            gameState = {
                board: createNewBoard(),
                openedCells: 0,
                moves: 0,
                gameOver: false,
                gameWon: false,
                aiHintCell: null,
                gameMode: savedMode,
                completedLines: [],
                completedLinesCount: 0,
                currentWinningScheme: savedMode === GAME_MODES.CREATE ? getRandomWinningScheme() : null,
                schemeProgress: 0
            };
        }

        updateActiveMode();
        document.body.classList.remove('mode-avoid', 'mode-create');
        document.body.classList.add('mode-' + gameState.gameMode);
        updateModeDescription();
        renderBoard();
        updateUI();
        setTimeout(provideAIHint, 300);
        saveGameState();
    }

    function createNewBoard() {
        var board = [];
        var isCreateMode = gameState.gameMode === GAME_MODES.CREATE;
        var strategicPositions = [
            [2, 2], [1, 2], [2, 1], [2, 3], [3, 2],
            [0, 0], [0, 4], [4, 0], [4, 4],
            [0, 2], [2, 0], [2, 4], [4, 2]
        ];
        var priorityMap = {};
        for (var i = 0; i < strategicPositions.length; i++) {
            var pos = strategicPositions[i];
            priorityMap[pos[0] + ',' + pos[1]] = true;
        }

        for (var row = 0; row < BOARD_SIZE; row++) {
            board[row] = [];
            for (var col = 0; col < BOARD_SIZE; col++) {
                var type = 'empty';
                var random = Math.random();
                var isStrategic = priorityMap[row + ',' + col];

                if (isCreateMode) {
                    if (isStrategic) {
                        if (random < 0.8) type = 'ant';
                        else if (random < 0.95) type = 'trap';
                    } else {
                        if (random < 0.5) type = 'ant';
                        else if (random < 0.8) type = 'trap';
                    }
                } else {
                    if (random < 0.3) type = 'ant';
                    else if (random < 0.5) type = 'trap';
                }

                board[row][col] = {
                    row: row, col: col, type: type,
                    opened: false, id: row * BOARD_SIZE + col
                };
            }
        }
        return board;
    }

    // ============================================================
    // ОТРИСОВКА
    // ============================================================
    function renderBoard() {
        if (!boardEl) return;
        boardEl.innerHTML = '';

        for (var r = 0; r < BOARD_SIZE; r++) {
            for (var c = 0; c < BOARD_SIZE; c++) {
                var cell = document.createElement('div');
                cell.className = 'game-cell';
                cell.dataset.row = r;
                cell.dataset.col = c;
                cell.setAttribute('role', 'gridcell');
                cell.setAttribute('tabindex', '0');
                cell.setAttribute('aria-label', 'Клетка ' + (r + 1) + ',' + (c + 1));

                var inner = document.createElement('div');
                inner.className = 'game-cell-inner';

                var front = document.createElement('div');
                front.className = 'game-cell-front';
                var frontImg = document.createElement('img');
                frontImg.src = 'plita.png';
                frontImg.alt = '';
                frontImg.setAttribute('aria-hidden', 'true');
                front.appendChild(frontImg);

                var back = document.createElement('div');
                back.className = 'game-cell-back';
                var backImg = document.createElement('img');
                backImg.src = 'orden.png';
                backImg.alt = '';
                backImg.setAttribute('aria-hidden', 'true');
                back.appendChild(backImg);

                inner.appendChild(front);
                inner.appendChild(back);
                cell.appendChild(inner);

                if (gameState.board[r][c].opened) {
                    cell.classList.add('opened');
                }

                (function (rr, cc) {
                    cell.addEventListener('click', function () { handleCellClick(rr, cc); });
                    cell.addEventListener('keydown', function (e) {
                        if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleCellClick(rr, cc);
                        }
                    });
                })(r, c);

                boardEl.appendChild(cell);
            }
        }

        for (var i = 0; i < gameState.completedLines.length; i++) {
            highlightCompletedLine(gameState.completedLines[i]);
        }
    }

    // ============================================================
    // КЛИКИ
    // ============================================================
    function handleCellClick(row, col) {
        if (gameState.gameOver || gameState.moves >= MAX_MOVES) return;

        clearAIHint();
        var cell = gameState.board[row][col];

        if (cell.opened) {
            cell.opened = false;
            gameState.openedCells--;
            gameState.moves--;
            gameState.completedLines = [];
            gameState.completedLinesCount = 0;
            renderBoard();
            updateUI();
            saveGameState();
            if (!gameState.gameOver) provideAIHint();
            return;
        }

        cell.opened = true;
        gameState.openedCells++;
        gameState.moves++;

        checkLinesForCurrentMode();

        if (gameState.gameMode === GAME_MODES.CREATE && gameState.currentWinningScheme) {
            evaluateSchemeProgress(gameState.currentWinningScheme);
        }

        renderBoard();
        updateUI();
        saveGameState();

        if (gameState.moves >= MAX_MOVES) {
            gameState.gameOver = true;
            if (gameState.gameMode === GAME_MODES.CREATE && gameState.completedLinesCount >= TARGET_LINES_FOR_CREATE_MODE) {
                gameState.gameWon = true;
            }
            updateUI();
            saveGameState();
            return;
        }

        if (!gameState.gameOver) provideAIHint();
    }

    // ============================================================
    // ЛИНИИ
    // ============================================================
    function getAllLines() {
        var lines = [];
        for (var row = 0; row < BOARD_SIZE; row++) {
            var hCells = [];
            for (var c = 0; c < BOARD_SIZE; c++) hCells.push({ row: row, col: c });
            lines.push({ type: 'horizontal', index: row, cells: hCells });
        }
        for (var col = 0; col < BOARD_SIZE; col++) {
            var vCells = [];
            for (var r = 0; r < BOARD_SIZE; r++) vCells.push({ row: r, col: col });
            lines.push({ type: 'vertical', index: col, cells: vCells });
        }
        var diag1 = [];
        for (var i = 0; i < BOARD_SIZE; i++) diag1.push({ row: i, col: i });
        lines.push({ type: 'diagonal', index: 1, cells: diag1 });
        var diag2 = [];
        for (var j = 0; j < BOARD_SIZE; j++) diag2.push({ row: j, col: BOARD_SIZE - 1 - j });
        lines.push({ type: 'diagonal', index: 2, cells: diag2 });
        return lines;
    }

    function checkLinesForCurrentMode() {
        var lines = getAllLines();
        var newCompletedLines = [];
        var newCount = 0;

        for (var i = 0; i < lines.length; i++) {
            var line = lines[i];
            var alreadyDone = false;
            for (var j = 0; j < gameState.completedLines.length; j++) {
                var l = gameState.completedLines[j];
                if (l.type === line.type && l.index === line.index) { alreadyDone = true; break; }
            }
            if (alreadyDone) continue;

            var openedCount = 0;
            for (var k = 0; k < line.cells.length; k++) {
                var cell = line.cells[k];
                if (gameState.board[cell.row][cell.col].opened) openedCount++;
            }
            if (openedCount >= WIN_LINE_LENGTH) {
                newCompletedLines.push(line);
                newCount++;
            }
        }

        if (newCount > 0) {
            for (var m = 0; m < newCompletedLines.length; m++) {
                var nl = newCompletedLines[m];
                var exists = false;
                for (var n = 0; n < gameState.completedLines.length; n++) {
                    var cl = gameState.completedLines[n];
                    if (cl.type === nl.type && cl.index === nl.index) { exists = true; break; }
                }
                if (!exists) {
                    gameState.completedLines.push(nl);
                    gameState.completedLinesCount++;
                }
            }
            if (gameState.gameMode === GAME_MODES.AVOID && newCount > 0) {
                gameState.gameOver = true;
            }
        }
    }

    function highlightCompletedLine(line) {
        for (var i = 0; i < line.cells.length; i++) {
            var cell = line.cells[i];
            var idx = cell.row * BOARD_SIZE + cell.col;
            var el = boardEl.children[idx];
            if (el) {
                var back = el.querySelector('.game-cell-back');
                if (back) back.classList.add('line-' + line.type);
            }
        }
    }

    function evaluateSchemeProgress(scheme) {
        if (!scheme) return 0;
        var completedInScheme = 0;
        for (var i = 0; i < scheme.lines.length; i++) {
            var schemeLine = scheme.lines[i];
            var isCompleted = false;
            for (var j = 0; j < gameState.completedLines.length; j++) {
                var line = gameState.completedLines[j];
                if (line.type === schemeLine.type && line.index === schemeLine.index) {
                    isCompleted = true; break;
                }
            }
            if (isCompleted) completedInScheme++;
        }
        gameState.schemeProgress = (completedInScheme / scheme.lines.length) * 100;
        return gameState.schemeProgress;
    }

    // ============================================================
    // AI
    // ============================================================
    function clearAIHint() {
        if (gameState.aiHintCell) {
            var idx = gameState.aiHintCell.row * BOARD_SIZE + gameState.aiHintCell.col;
            var el = boardEl.children[idx];
            if (el) el.classList.remove('ai-hint');
            gameState.aiHintCell = null;
        }
    }

    function provideAIHint() {
        clearAIHint();
        if (gameState.gameOver || gameState.moves >= MAX_MOVES) return;

        var bestCell = gameState.gameMode === GAME_MODES.AVOID
            ? findBestCellForAvoidMode()
            : findBestCellForCreateMode();

        if (bestCell) {
            var idx = bestCell.row * BOARD_SIZE + bestCell.col;
            var el = boardEl.children[idx];
            if (el && !el.classList.contains('opened')) {
                el.classList.add('ai-hint');
                gameState.aiHintCell = { row: bestCell.row, col: bestCell.col };
            }
        }
    }

    function findBestCellForAvoidMode() {
        var unopened = [];
        for (var r = 0; r < BOARD_SIZE; r++) {
            for (var c = 0; c < BOARD_SIZE; c++) {
                if (!gameState.board[r][c].opened) unopened.push(gameState.board[r][c]);
            }
        }
        if (unopened.length === 0) return null;

        var cellScores = evaluateCellsForAvoidMode(unopened);
        cellScores.sort(function (a, b) { return a.score - b.score; });
        return cellScores[0].cell;
    }

    function evaluateCellsForAvoidMode(cells) {
        var lines = getAllLines();
        var cellScores = [];

        for (var i = 0; i < cells.length; i++) {
            var cell = cells[i];
            var score = 0;
            for (var j = 0; j < lines.length; j++) {
                var line = lines[j];
                var inLine = false;
                for (var k = 0; k < line.cells.length; k++) {
                    var lc = line.cells[k];
                    if (lc.row === cell.row && lc.col === cell.col) { inLine = true; break; }
                }
                if (inLine) {
                    var openedInLine = 0;
                    for (var k2 = 0; k2 < line.cells.length; k2++) {
                        var lc2 = line.cells[k2];
                        if (gameState.board[lc2.row][lc2.col].opened) openedInLine++;
                    }
                    if (openedInLine >= 2) score += openedInLine * 10;
                    if (openedInLine >= 4) score += 100;
                    for (var m = 0; m < gameState.completedLines.length; m++) {
                        var cl = gameState.completedLines[m];
                        if (cl.type === line.type && cl.index === line.index) { score += 1000; break; }
                    }
                }
            }
            var distanceFromCenter = Math.abs(cell.row - 2) + Math.abs(cell.col - 2);
            score -= distanceFromCenter * 2;
            var isCorner = (cell.row === 0 || cell.row === 4) && (cell.col === 0 || cell.col === 4);
            if (isCorner) score -= 15;
            var isEdge = (cell.row === 0 || cell.row === 4 || cell.col === 0 || cell.col === 4) && !isCorner;
            if (isEdge) score -= 5;
            cellScores.push({ cell: cell, score: score });
        }
        return cellScores;
    }

    function findBestCellForCreateMode() {
        var unopened = [];
        for (var r = 0; r < BOARD_SIZE; r++) {
            for (var c = 0; c < BOARD_SIZE; c++) {
                if (!gameState.board[r][c].opened) unopened.push(gameState.board[r][c]);
            }
        }
        if (unopened.length === 0) return null;

        var immediateCompleters = [];
        for (var i = 0; i < unopened.length; i++) {
            var cell = unopened[i];
            if (wouldCompleteLine(cell.row, cell.col)) immediateCompleters.push(cell);
        }
        if (immediateCompleters.length > 0) {
            return immediateCompleters[Math.floor(Math.random() * immediateCompleters.length)];
        }

        var cellScores = evaluateCellsForCurrentScheme(unopened);
        cellScores.sort(function (a, b) { return b.score - a.score; });
        var maxScore = cellScores[0].score;
        var bestCells = cellScores.filter(function (c) { return c.score === maxScore; });
        return bestCells[Math.floor(Math.random() * bestCells.length)].cell;
    }

    function wouldCompleteLine(row, col) {
        var lines = getAllLines();
        for (var i = 0; i < lines.length; i++) {
            var line = lines[i];
            var alreadyDone = false;
            for (var j = 0; j < gameState.completedLines.length; j++) {
                var l = gameState.completedLines[j];
                if (l.type === line.type && l.index === line.index) { alreadyDone = true; break; }
            }
            if (alreadyDone) continue;

            var inLine = false;
            for (var k = 0; k < line.cells.length; k++) {
                var c = line.cells[k];
                if (c.row === row && c.col === col) { inLine = true; break; }
            }
            if (!inLine) continue;

            var openedCount = 0;
            for (var k2 = 0; k2 < line.cells.length; k2++) {
                var c2 = line.cells[k2];
                if (gameState.board[c2.row][c2.col].opened) openedCount++;
            }
            if (openedCount === WIN_LINE_LENGTH - 1) return true;
        }
        return false;
    }

    function evaluateCellsForCurrentScheme(cells) {
        var lines = getAllLines();
        var cellScores = [];
        var scheme = gameState.currentWinningScheme;
        var movesLeft = MAX_MOVES - gameState.moves;
        var linesNeeded = TARGET_LINES_FOR_CREATE_MODE - gameState.completedLinesCount;
        var urgency = Math.max(1, linesNeeded / Math.max(movesLeft, 1)) * 10;

        for (var i = 0; i < cells.length; i++) {
            var cell = cells[i];
            var score = 0;

            if (wouldCompleteLine(cell.row, cell.col)) score += 10000000;

            if (scheme) {
                var isKeyCell = false;
                for (var k = 0; k < scheme.keyCells.length; k++) {
                    var kc = scheme.keyCells[k];
                    if (kc[0] === cell.row && kc[1] === cell.col) { isKeyCell = true; break; }
                }
                if (isKeyCell) score += 5000 * urgency;

                for (var s = 0; s < scheme.lines.length; s++) {
                    var schemeLine = scheme.lines[s];
                    var fieldLine = null;
                    for (var l = 0; l < lines.length; l++) {
                        if (lines[l].type === schemeLine.type && lines[l].index === schemeLine.index) {
                            fieldLine = lines[l]; break;
                        }
                    }
                    if (!fieldLine) continue;

                    var inLine = false;
                    for (var k2 = 0; k2 < fieldLine.cells.length; k2++) {
                        var c = fieldLine.cells[k2];
                        if (c.row === cell.row && c.col === cell.col) { inLine = true; break; }
                    }
                    if (!inLine) continue;

                    var isCompleted = false;
                    for (var l2 = 0; l2 < gameState.completedLines.length; l2++) {
                        var cl = gameState.completedLines[l2];
                        if (cl.type === schemeLine.type && cl.index === schemeLine.index) { isCompleted = true; break; }
                    }
                    if (isCompleted) continue;

                    var openedInLine = 0;
                    for (var k3 = 0; k3 < fieldLine.cells.length; k3++) {
                        var c3 = fieldLine.cells[k3];
                        if (gameState.board[c3.row][c3.col].opened) openedInLine++;
                    }
                    if (openedInLine === 4) score += 100000 * urgency;
                    else if (openedInLine === 3) score += 10000 * urgency;
                    else if (openedInLine === 2) score += 1000 * urgency;
                    else if (openedInLine === 1) score += 100 * urgency;
                    else score += 10;
                }
            }

            for (var li = 0; li < lines.length; li++) {
                var line = lines[li];
                var inLine2 = false;
                for (var k4 = 0; k4 < line.cells.length; k4++) {
                    var c4 = line.cells[k4];
                    if (c4.row === cell.row && c4.col === cell.col) { inLine2 = true; break; }
                }
                if (!inLine2) continue;

                var isCompleted2 = false;
                for (var m = 0; m < gameState.completedLines.length; m++) {
                    var cl2 = gameState.completedLines[m];
                    if (cl2.type === line.type && cl2.index === line.index) { isCompleted2 = true; break; }
                }
                if (isCompleted2) continue;

                var openedCount = 0;
                for (var k5 = 0; k5 < line.cells.length; k5++) {
                    var c5 = line.cells[k5];
                    if (gameState.board[c5.row][c5.col].opened) openedCount++;
                }
                if (openedCount === 4) score += 500000 * urgency;
                else if (openedCount === 3) score += 50000 * urgency;
                else if (openedCount === 2) score += 5000 * urgency;
                else if (openedCount === 1) score += 500;
            }

            var row = cell.row, col = cell.col;
            var isEarlyGame = gameState.moves < 5;
            if (row === 2 && col === 2) score += isEarlyGame ? 50000 : 1000;
            else if ((row === 2 && (col === 1 || col === 3)) || (col === 2 && (row === 1 || row === 3))) {
                score += isEarlyGame ? 20000 : 500;
            } else if ((row === 0 || row === 4) && (col === 0 || col === 4)) {
                score += isEarlyGame ? 15000 : 400;
            } else if (row === 0 || row === 4 || col === 0 || col === 4) {
                score += isEarlyGame ? 10000 : 300;
            } else {
                score += isEarlyGame ? 5000 : 100;
            }

            if (cell.type === 'ant') score += isEarlyGame ? 10000 : 200;
            else if (cell.type === 'trap') score += isEarlyGame ? 5000 : 50;

            score += Math.random() * 100;
            cellScores.push({ cell: cell, score: score });
        }
        return cellScores;
    }

    // ============================================================
    // UI
    // ============================================================
    function updateUI() {
        var openedCount = 0;
        for (var r = 0; r < BOARD_SIZE; r++) {
            for (var c = 0; c < BOARD_SIZE; c++) {
                if (gameState.board[r][c].opened) openedCount++;
            }
        }
        if (moveCounter) moveCounter.textContent = 'Ходы: ' + gameState.moves + '/' + MAX_MOVES;
        if (linesCounter) linesCounter.textContent = 'Линии: ' + gameState.completedLinesCount + '/5';
        if (linesCounterStat) linesCounterStat.textContent = gameState.completedLinesCount + '/5';
        if (openedCounter) openedCounter.textContent = openedCount + '/25';

        var statusText = 'Играем';
        var statusIcon = 'fa-play-circle';
        var statusColor = 'var(--status-ready)';

        if (gameState.gameOver) {
            if (gameState.gameMode === GAME_MODES.AVOID) {
                if (gameState.completedLinesCount > 0) {
                    statusText = 'Проигрыш! Создана линия';
                    statusIcon = 'fa-circle-xmark';
                    statusColor = 'var(--rust)';
                } else {
                    statusText = 'Победа! Ни одной линии';
                    statusIcon = 'fa-circle-check';
                    statusColor = 'var(--status-ready)';
                }
            } else if (gameState.gameMode === GAME_MODES.CREATE) {
                if (gameState.completedLinesCount >= TARGET_LINES_FOR_CREATE_MODE) {
                    statusText = 'Победа! ' + gameState.completedLinesCount + ' линий';
                    if (gameState.currentWinningScheme) statusText += ' (' + gameState.currentWinningScheme.name + ')';
                    statusIcon = 'fa-circle-check';
                    statusColor = 'var(--status-ready)';
                } else {
                    statusText = 'Окончено. ' + gameState.completedLinesCount + '/5 линий';
                    statusIcon = 'fa-flag';
                    statusColor = 'var(--brass)';
                }
            }
        }

        if (gameStatus) {
            gameStatus.innerHTML = '<i class="fas ' + statusIcon + '" style="color:' + statusColor + '"></i> <span>' + statusText + '</span>';
        }
    }

    function updateModeDescription() {
        var desc = document.getElementById('modeDescription');
        if (!desc) return;
        if (gameState.gameMode === GAME_MODES.AVOID) {
            desc.innerHTML =
                '<p><strong>Цель:</strong> Не создать ни одной линии из 5 клеток.</p>' +
                '<p><strong>AI:</strong> Подсвечивает безопасные клетки.</p>' +
                '<p><strong>Проигрыш:</strong> При создании любой линии.</p>';
        } else {
            var schemeInfo = '';
            if (gameState.currentWinningScheme) {
                schemeInfo = '<p><strong>Схема:</strong> ' + gameState.currentWinningScheme.name +
                    ' (' + gameState.schemeProgress.toFixed(1) + '%)</p>';
            }
            desc.innerHTML =
                '<p><strong>Цель:</strong> Собрать 5 линий по одной из 8 схем.</p>' +
                schemeInfo +
                '<p><strong>AI:</strong> Подсвечивает клетки для схемы.</p>';
        }
    }

    function updateActiveMode() {
        var avoidBtn = document.getElementById('modeAvoid');
        var createBtn = document.getElementById('modeCreate');
        if (avoidBtn) {
            avoidBtn.classList.toggle('active', gameState.gameMode === GAME_MODES.AVOID);
            avoidBtn.setAttribute('aria-checked', gameState.gameMode === GAME_MODES.AVOID ? 'true' : 'false');
        }
        if (createBtn) {
            createBtn.classList.toggle('active', gameState.gameMode === GAME_MODES.CREATE);
            createBtn.setAttribute('aria-checked', gameState.gameMode === GAME_MODES.CREATE ? 'true' : 'false');
        }
    }

    // ============================================================
    // РЕЖИМЫ
    // ============================================================
    function switchGameMode(mode) {
        if (gameState.moves > 0 && !confirm('Сменить режим? Прогресс будет потерян.')) return;
        gameState.gameMode = mode;
        localStorage.setItem(STORAGE_KEYS.GAME_MODE, mode);
        if (mode === GAME_MODES.CREATE) {
            gameState.currentWinningScheme = getRandomWinningScheme();
            localStorage.setItem(STORAGE_KEYS.WINNING_SCHEME, gameState.currentWinningScheme.id);
        } else {
            gameState.currentWinningScheme = null;
        }
        resetGame();
    }

    function resetGame() {
        gameState = {
            board: createNewBoard(),
            openedCells: 0,
            moves: 0,
            gameOver: false,
            gameWon: false,
            aiHintCell: null,
            gameMode: gameState.gameMode,
            completedLines: [],
            completedLinesCount: 0,
            currentWinningScheme: gameState.gameMode === GAME_MODES.CREATE ? getRandomWinningScheme() : null,
            schemeProgress: 0
        };
        document.body.classList.remove('mode-avoid', 'mode-create');
        document.body.classList.add('mode-' + gameState.gameMode);
        updateModeDescription();
        renderBoard();
        updateUI();
        setTimeout(provideAIHint, 300);
        saveGameState();
    }

    // ============================================================
    // ГОРЯЧИЕ КЛАВИШИ
    // ============================================================
    document.addEventListener('keydown', function (e) {
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;

        if (e.key === 'r' || e.key === 'к') { e.preventDefault(); resetGame(); }
        if (e.key === '1') { e.preventDefault(); var b1 = document.getElementById('modeAvoid'); if (b1) b1.click(); }
        if (e.key === '2') { e.preventDefault(); var b2 = document.getElementById('modeCreate'); if (b2) b2.click(); }
        if (e.key === ' ') { e.preventDefault(); provideAIHint(); }
        if ((e.key === 's' || e.key === 'ы') && gameState.gameMode === GAME_MODES.CREATE) {
            e.preventDefault();
            if (gameState.currentWinningScheme) {
                alert('Схема: ' + gameState.currentWinningScheme.name +
                    '\nПрогресс: ' + gameState.schemeProgress.toFixed(1) + '%' +
                    '\nЛинии: ' + gameState.completedLinesCount + '/5');
            }
        }
    });

    // ============================================================
    // СТАРТ
    // ============================================================
    function boot() {
        initGame();

        var restartBtn = document.getElementById('restartBtn');
        var restartBtn2 = document.getElementById('restartBtn2');
        var aiHintBtn = document.getElementById('aiHintBtn');
        var aiHintBtn2 = document.getElementById('aiHintBtn2');
        var modeAvoid = document.getElementById('modeAvoid');
        var modeCreate = document.getElementById('modeCreate');

        if (restartBtn) restartBtn.addEventListener('click', resetGame);
        if (restartBtn2) restartBtn2.addEventListener('click', resetGame);
        if (aiHintBtn) aiHintBtn.addEventListener('click', provideAIHint);
        if (aiHintBtn2) aiHintBtn2.addEventListener('click', provideAIHint);
        if (modeAvoid) modeAvoid.addEventListener('click', function () { switchGameMode(GAME_MODES.AVOID); });
        if (modeCreate) modeCreate.addEventListener('click', function () { switchGameMode(GAME_MODES.CREATE); });

        try {
            var instructionsModalEl = document.getElementById('instructionsModal');
            if (instructionsModalEl && typeof bootstrap !== 'undefined' && bootstrap.Modal) {
                var instructionsModal = new bootstrap.Modal(instructionsModalEl);
                var instructionsBtn = document.getElementById('instructionsBtn');
                var instructionsBtn2 = document.getElementById('instructionsBtn2');
                if (instructionsBtn) instructionsBtn.addEventListener('click', function () { instructionsModal.show(); });
                if (instructionsBtn2) instructionsBtn2.addEventListener('click', function () { instructionsModal.show(); });
            }
        } catch (err) {
            console.warn('Bootstrap modal init failed:', err);
        }

        window.addEventListener('beforeunload', saveGameState);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }

    // Экспорт для отладки
    window.trapGame = {
        reset: resetGame,
        hint: provideAIHint,
        getState: function () { return gameState; }
    };
})();