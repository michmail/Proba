(function () {
    'use strict';

    // ============ КОНФИГ (из config.js) ============
    const ROWS = 5, COLS = 7, TOTAL_CELLS = ROWS * COLS;

    const flowerColors = [
        { id: 'white', name: 'Белый', letter: 'Б', hex: '#f5f5f5' },
        { id: 'blue', name: 'Синий', letter: 'С', hex: '#3b82f6' },
        { id: 'purple', name: 'Фиолетовый', letter: 'Ф', hex: '#8b5cf6' },
        { id: 'yellow', name: 'Желтый', letter: 'Ж', hex: '#f59e0b' },
        { id: 'red', name: 'Красный', letter: 'К', hex: '#ef4444' }
    ];
    const colorMap = { white: '#f5f5f5', blue: '#3b82f6', purple: '#8b5cf6', yellow: '#f59e0b', red: '#ef4444' };\n    let flowerSvgSequence = 0;

    const combinations = [
        // Горизонтальные 3 цвета
        { id: 1, type: "horizontal", colors: ['red','yellow','purple'], length: 3, unit: 'shooter', bonusType: 'health', bonusId: 7, rarity: 'common', name: "Г - К Ж Ф", description: "Здоровье солдата-стрелка +10%", power: 2000 },
        { id: 2, type: "horizontal", colors: ['white','yellow','purple'], length: 3, unit: 'fighter', bonusType: 'health', bonusId: 4, rarity: 'common', name: "Г - Б Ж Ф", description: "Здоровье солдата-бойца +10%", power: 2000 },
        { id: 3, type: "horizontal", colors: ['blue','yellow','purple'], length: 3, unit: 'scout', bonusType: 'health', bonusId: 1, rarity: 'common', name: "Г - С Ж Ф", description: "Здоровье солдата-разведчика +10%", power: 2000 },
        { id: 4, type: "horizontal", colors: ['red','white','blue'], length: 3, unit: 'army', bonusType: 'defense', bonusId: 10, rarity: 'common', name: "Г - К Б С", description: "Защита армии +5%", power: 2000 },
        { id: 5, type: "horizontal", colors: ['blue','white','red'], length: 3, unit: 'army', bonusType: 'health', bonusId: 11, rarity: 'common', name: "Г - С Б К", description: "Здоровье армии +5%", power: 2000 },
        // Вертикальные 3 цвета
        { id: 6, type: "vertical", colors: ['red','yellow','purple'], length: 3, unit: 'shooter', bonusType: 'defense', bonusId: 8, rarity: 'common', name: "В - К Ж Ф", description: "Защита солдата-стрелка +10%", power: 2000 },
        { id: 7, type: "vertical", colors: ['white','yellow','purple'], length: 3, unit: 'fighter', bonusType: 'defense', bonusId: 5, rarity: 'common', name: "В - Б Ж Ф", description: "Защита солдата-бойца +10%", power: 2000 },
        { id: 8, type: "vertical", colors: ['blue','yellow','purple'], length: 3, unit: 'scout', bonusType: 'defense', bonusId: 2, rarity: 'common', name: "В - С Ж Ф", description: "Защита солдата-разведчика +10%", power: 2000 },
        { id: 9, type: "vertical", colors: ['red','white','blue'], length: 3, unit: 'army', bonusType: 'defense', bonusId: 10, rarity: 'common', name: "В - К Б С", description: "Защита армии +5%", power: 2000 },
        { id: 10, type: "vertical", colors: ['blue','white','red'], length: 3, unit: 'army', bonusType: 'health', bonusId: 11, rarity: 'common', name: "В - С Б К", description: "Здоровье армии +5%", power: 2000 },
        // Горизонтальные 4 цвета
        { id: 11, type: "horizontal", colors: ['red','red','red','red'], length: 4, unit: 'shooter', bonusType: 'attack', bonusId: 9, rarity: 'rare', name: "Г - К К К К", description: "Атака солдата-стрелка +20%", power: 5000 },
        { id: 12, type: "horizontal", colors: ['white','white','white','white'], length: 4, unit: 'fighter', bonusType: 'attack', bonusId: 6, rarity: 'rare', name: "Г - Б Б Б Б", description: "Атака солдата-бойца +20%", power: 5000 },
        { id: 13, type: "horizontal", colors: ['blue','blue','blue','blue'], length: 4, unit: 'scout', bonusType: 'attack', bonusId: 3, rarity: 'rare', name: "Г - С С С С", description: "Атака солдата-разведчика +20%", power: 5000 },
        { id: 14, type: "horizontal", colors: ['purple','purple','purple','purple'], length: 4, unit: 'army', bonusType: 'defense', bonusId: 12, rarity: 'rare', name: "Г - Ф Ф Ф Ф", description: "Защита армии +20%", power: 5000 },
        { id: 15, type: "horizontal", colors: ['yellow','yellow','yellow','yellow'], length: 4, unit: 'army', bonusType: 'health', bonusId: 13, rarity: 'rare', name: "Г - Ж Ж Ж Ж", description: "Здоровье армии +20%", power: 5000 },
        // Вертикальные 4 цвета
        { id: 16, type: "vertical", colors: ['red','red','red','red'], length: 4, unit: 'shooter', bonusType: 'attack', bonusId: 9, rarity: 'rare', name: "В - К К К К", description: "Атака солдата-стрелка +20%", power: 5000 },
        { id: 17, type: "vertical", colors: ['white','white','white','white'], length: 4, unit: 'fighter', bonusType: 'attack', bonusId: 6, rarity: 'rare', name: "В - Б Б Б Б", description: "Атака солдата-бойца +20%", power: 5000 },
        { id: 18, type: "vertical", colors: ['blue','blue','blue','blue'], length: 4, unit: 'scout', bonusType: 'attack', bonusId: 3, rarity: 'rare', name: "В - С С С С", description: "Атака солдата-разведчика +20%", power: 5000 },
        { id: 19, type: "vertical", colors: ['purple','purple','purple','purple'], length: 4, unit: 'army', bonusType: 'defense', bonusId: 12, rarity: 'rare', name: "В - Ф Ф Ф Ф", description: "Защита армии +20%", power: 5000 },
        { id: 20, type: "vertical", colors: ['yellow','yellow','yellow','yellow'], length: 4, unit: 'army', bonusType: 'health', bonusId: 13, rarity: 'rare', name: "В - Ж Ж Ж Ж", description: "Здоровье армии +20%", power: 5000 }
    ];

    const presetCombinations = {
        shooter: [
            ['red','red','red','red','blue','white','red'],
            ['red','yellow','yellow','yellow','yellow','purple','white'],
            ['red','yellow','purple','purple','purple','purple','blue'],
            ['red','yellow','red','white','blue','purple','white'],
            ['blue','yellow','purple','white','yellow','purple','red']
        ],
        scout: [
            ['blue','blue','blue','blue','yellow','purple','blue'],
            ['blue','yellow','yellow','yellow','yellow','purple','white'],
            ['blue','white','red','purple','yellow','purple','red'],
            ['blue','yellow','yellow','white','yellow','purple','white'],
            ['purple','purple','purple','purple','red','white','blue']
        ],
        fighter: [
            ['white','white','white','white','red','white','blue'],
            ['white','yellow','yellow','yellow','yellow','purple','white'],
            ['white','yellow','purple','purple','purple','purple','red'],
            ['white','yellow','blue','white','red','purple','white'],
            ['red','yellow','purple','blue','yellow','purple','blue']
        ]
    };

    // ============ СОСТОЯНИЕ ============
    let state = {
        board: Array(TOTAL_CELLS).fill(null),
        selectedSoldierTypes: ['scout'],
        mode: 'combos',
        flowerCounts: { white: 0, blue: 0, purple: 0, yellow: 0, red: 0 },
        usedCombinations: [],
        combinationPlacements: {},
        activeBonuses: []
    };

    // ============ УТИЛИТЫ ============
    function arraysEqual(a, b) { if (a.length !== b.length) return false; for (let i=0;i<a.length;i++) if (a[i]!==b[i]) return false; return true; }
    function getPowerByLength(len) { return len === 3 ? 2000 : len === 4 ? 5000 : 1000; }
    function fmt(n) { return n >= 1000000 ? (n/1000000).toFixed(1)+'M' : n >= 1000 ? (n/1000).toFixed(1)+'K' : String(n); }

    // Цветок с лепестками: цвет изображения всегда соответствует выбранному цвету.
    function flowerSvg(color) {
        const fill = colorMap[color] || '#888';
        const outline = color === 'white' ? '#c8c0ad' : 'rgba(45,28,12,.32)';
        const center = color === 'white' ? '#e7a93e' : (color === 'yellow' ? '#9a5b16' : '#f6c65b');
        const petalLight = color === 'white' ? '#ffffff' : fill;
        const gradientId = 'fb-petal-' + (++flowerSvgSequence);
        return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${flowerColors.find(f => f.id === color)?.name || 'Цветок'} цветок">
            <defs>
                <linearGradient id="${gradientId}" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stop-color="${petalLight}" stop-opacity="1"/>
                    <stop offset="1" stop-color="${fill}" stop-opacity=".82"/>
                </linearGradient>
            </defs>
            <path d="M50 62 C48 72 51 82 48 94" fill="none" stroke="#43834b" stroke-width="5" stroke-linecap="round"/>
            <path d="M49 81 C35 69 26 77 34 85 C40 89 46 86 49 81Z" fill="#68a85d" stroke="#397843" stroke-width="1.5"/>
            <path d="M49 88 C62 75 73 81 65 89 C59 93 53 92 49 88Z" fill="#75b96a" stroke="#397843" stroke-width="1.5"/>
            <g fill="url(#${gradientId})" stroke="${outline}" stroke-width="2">
                <ellipse cx="50" cy="25" rx="12.5" ry="22"/>
                <ellipse cx="50" cy="25" rx="12.5" ry="22" transform="rotate(45 50 48)"/>
                <ellipse cx="50" cy="25" rx="12.5" ry="22" transform="rotate(90 50 48)"/>
                <ellipse cx="50" cy="25" rx="12.5" ry="22" transform="rotate(135 50 48)"/>
                <ellipse cx="50" cy="25" rx="12.5" ry="22" transform="rotate(180 50 48)"/>
                <ellipse cx="50" cy="25" rx="12.5" ry="22" transform="rotate(225 50 48)"/>
                <ellipse cx="50" cy="25" rx="12.5" ry="22" transform="rotate(270 50 48)"/>
                <ellipse cx="50" cy="25" rx="12.5" ry="22" transform="rotate(315 50 48)"/>
            </g>
            <circle cx="50" cy="48" r="11" fill="${center}" stroke="#9b6828" stroke-width="2"/>
            <circle cx="46" cy="44" r="2" fill="#fff" opacity=".75"/>
            <circle cx="55" cy="51" r="1.8" fill="#fff" opacity=".65"/>
        </svg>`;
    }

    // ============ ОТРИСОВКА ПОЛЯ ============
    function renderBoard() {
        const grid = document.getElementById('fbGrid');
        if (!grid) return;
        grid.innerHTML = '';
        for (let i = 0; i < TOTAL_CELLS; i++) {
            const color = state.board[i];
            const cell = document.createElement('div');
            cell.className = 'fb-cell' + (color ? ' fb-active' : '');\n            cell.setAttribute('role', 'button');\n            cell.setAttribute('tabindex', '0');\n            cell.setAttribute('aria-label', color ? 'Убрать ' + (flowerColors.find(c => c.id === color)?.name || 'цветок') : 'Добавить ' + (flowerColors.find(c => c.id === (state.selectedColor || 'white'))?.name || 'цветок'));
            if (color) {
                const info = flowerColors.find(c => c.id === color);
                cell.innerHTML = flowerSvg(color, info ? info.letter : '?');
            } else {
                cell.innerHTML = '<span style="color:var(--muted);font-size:12px;">+</span>';
            }
            function toggleCell() {
                if (state.board[i]) state.board[i] = null;
                else state.board[i] = state.selectedColor || 'white';
                recalc();
                renderBoard();
            }
            cell.addEventListener('click', toggleCell);
            cell.addEventListener('keydown', event => {
                if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); toggleCell(); }
            });
            grid.appendChild(cell);
        }
    }

    // ============ БОНУСЫ ============
    function findCombinationsOnBoard() {
        const found = [];
        const lengths = [...new Set(combinations.map(c => c.colors.length))].sort((a,b)=>b-a);
        for (let row = 0; row < ROWS; row++) {
            for (let startCol = 0; startCol < COLS; startCol++) {
                for (const len of lengths) {
                    if (startCol + len > COLS) continue;
                    const pattern = [], colors = [];
                    for (let i=0;i<len;i++) { const idx = row*COLS + startCol + i; pattern.push(idx); colors.push(state.board[idx]); }
                    if (colors.every(c => c !== null)) {
                        const combo = combinations.find(c => c.type === 'horizontal' && c.colors.length === len && arraysEqual(c.colors, colors));
                        if (combo) found.push({ combo, pattern, colors });
                    }
                }
            }
        }
        for (let col = 0; col < COLS; col++) {
            for (let startRow = 0; startRow < ROWS; startRow++) {
                for (const len of lengths) {
                    if (startRow + len > ROWS) continue;
                    const pattern = [], colors = [];
                    for (let i=0;i<len;i++) { const idx = (startRow + i)*COLS + col; pattern.push(idx); colors.push(state.board[idx]); }
                    if (colors.every(c => c !== null)) {
                        const combo = combinations.find(c => c.type === 'vertical' && c.colors.length === len && arraysEqual(c.colors, colors));
                        if (combo) found.push({ combo, pattern, colors });
                    }
                }
            }
        }
        return found;
    }

    function recalc() {
        const all = findCombinationsOnBoard();
        const byId = new Map();
        for (const p of all) if (!byId.has(p.combo.id)) byId.set(p.combo.id, p);
        state.combinationPlacements = {};
        state.usedCombinations = [];
        state.activeBonuses = [];
        const covered = new Set();
        for (const p of byId.values()) {
            state.combinationPlacements[p.combo.id] = p;
            state.usedCombinations.push(p.combo.id);
            const key = p.combo.unit + '|' + p.combo.bonusType;
            if (!covered.has(key)) {
                covered.add(key);
                state.activeBonuses.push({ unit: p.combo.unit, type: p.combo.bonusType, value: p.combo.rarity === 'rare' ? 20 : (p.combo.unit === 'army' ? 5 : 10) });
            }
        }
        updateUI();
    }

    function updateUI() {
        const placed = state.board.filter(c => c).length;
        const countEl = document.getElementById('fbFlowerCountDisplay');
        if (countEl) countEl.textContent = placed + '/35';
        const combosEl = document.getElementById('fbCombinationsCount');
        if (combosEl) combosEl.textContent = state.usedCombinations.length;
        let totalPower = 0;
        for (const id of state.usedCombinations) {
            const combo = combinations.find(c => c.id === id);
            if (combo) totalPower += combo.power || getPowerByLength(combo.colors.length);
        }
        const powerEl = document.getElementById('fbTotalPowerValue');
        if (powerEl) powerEl.textContent = '+' + fmt(totalPower);
        renderCombosList();
    }

    function renderCombosList() {
        const list = document.getElementById('fbCombinationsListContainer');
        if (!list) return;
        if (state.usedCombinations.length === 0) {
            list.innerHTML = `<div class="fb-empty"><svg class="i" aria-hidden="true"><use href="../icons.svg#i-spark"/></svg><h5>Комбинации не найдены</h5><p>Разместите цветки на доске или нажмите «Найти»</p></div>`;
            return;
        }
        list.innerHTML = '';
        for (const id of state.usedCombinations) {
            const combo = combinations.find(c => c.id === id);
            if (!combo) continue;
            const div = document.createElement('div');
            div.className = 'fb-combo-item';
            div.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 10px;border-radius:10px;background:var(--panel-3,#24221a);border:1px solid var(--line,#2c2818);';
            div.innerHTML = `<div><div style="font-weight:700;font-size:13px;color:var(--ink,#ece5d3)">${combo.name}</div><div style="font-size:12px;color:var(--ink-2,#a39c86)">${combo.description}</div></div><span class="tool-badge tool-badge-ready">+${combo.power||2000}</span>`;
            list.appendChild(div);
        }
    }

    function renderColorPalette() {
        const wrap = document.getElementById('fbColorPalette');
        if (!wrap) return;
        wrap.innerHTML = '';
        flowerColors.forEach(color => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'fb-palette-btn' + (state.selectedColor === color.id ? ' active' : '');
            button.setAttribute('aria-label', 'Выбрать цвет: ' + color.name);
            button.setAttribute('aria-pressed', state.selectedColor === color.id ? 'true' : 'false');
            button.innerHTML = flowerSvg(color.id);
            button.addEventListener('click', () => {
                state.selectedColor = color.id;
                renderColorPalette();
            });
            wrap.appendChild(button);
        });
    }

    // ============ РАСЧЁТ ЦВЕТОВ ============
    function renderColorControls() {
        const wrap = document.getElementById('fbFlowerColorDistribution');
        if (!wrap) return;
        wrap.innerHTML = '';
        flowerColors.forEach(c => {
            const row = document.createElement('div');
            row.className = 'fb-color-row';
            row.innerHTML = `
                <div style="width:24px;height:24px;">${flowerSvg(c.id, c.letter)}</div>
                <span class="fb-color-name">${c.name}</span>
                <button class="fb-ctrl-btn" data-color="${c.id}" data-delta="-1">−</button>
                <input type="number" min="0" max="35" value="${state.flowerCounts[c.id]||0}" data-color="${c.id}">
                <button class="fb-ctrl-btn" data-color="${c.id}" data-delta="1">+</button>
            `;
            wrap.appendChild(row);
        });
        wrap.querySelectorAll('button[data-delta]').forEach(btn => {
            btn.addEventListener('click', () => {
                const c = btn.dataset.color, d = parseInt(btn.dataset.delta);
                state.flowerCounts[c] = Math.max(0, (state.flowerCounts[c]||0) + d);
                renderColorControls();
            });
        });
        wrap.querySelectorAll('input[data-color]').forEach(inp => {
            inp.addEventListener('change', () => {
                const c = inp.dataset.color;
                state.flowerCounts[c] = Math.max(0, parseInt(inp.value)||0);
            });
        });
    }

    // ============ ПОИСК (перебор) ============
    function buildBoardFromCounts() {
        const total = Object.values(state.flowerCounts).reduce((a,b)=>a+b,0);
        if (total <= 0) return;
        // Простой жадный перебор: идём по комбинациям приоритета
        const board = Array(TOTAL_CELLS).fill(null);
        const remaining = { ...state.flowerCounts };
        const used = new Set();
        const placements = [];
        for (const combo of combinations) {
            const len = combo.colors.length;
            if (combo.type === 'horizontal') {
                for (let r=0;r<ROWS;r++) for (let sc=0;sc+len<=COLS;sc++) {
                    const pattern = []; for (let i=0;i<len;i++) pattern.push(r*COLS+sc+i);
                    placements.push({ combo, pattern });
                }
            } else {
                for (let c=0;c<COLS;c++) for (let sr=0;sr+len<=ROWS;sr++) {
                    const pattern = []; for (let i=0;i<len;i++) pattern.push((sr+i)*COLS+c);
                    placements.push({ combo, pattern });
                }
            }
        }
        // Сортируем по приоритету: rare > 4 цвета > 3 цвета
        placements.sort((a,b) => {
            const score = (p) => (p.combo.rarity === 'rare' ? 1000 : 0) + p.combo.colors.length * 100 + (state.selectedSoldierTypes.includes(p.combo.unit) ? 500 : 0);
            return score(b) - score(a);
        });
        for (const p of placements) {
            if (used.has(p.combo.id)) continue;
            const need = {};
            let ok = true, newCells = 0;
            for (let i=0;i<p.pattern.length;i++) {
                const cell = p.pattern[i], color = p.combo.colors[i];
                if (board[cell] === null) { need[color] = (need[color]||0)+1; newCells++; }
                else if (board[cell] !== color) { ok = false; break; }
            }
            if (!ok) continue;
            for (const c in need) if ((remaining[c]||0) < need[c]) { ok = false; break; }
            if (!ok) continue;
            for (let i=0;i<p.pattern.length;i++) {
                const cell = p.pattern[i];
                if (board[cell] === null) { board[cell] = p.combo.colors[i]; remaining[p.combo.colors[i]]--; }
            }
            used.add(p.combo.id);
        }
        state.board = board;
        recalc();
        renderBoard();
    }

    // ============ ПРЕСЕТЫ ============
    function loadPreset(type) {
        const preset = presetCombinations[type] || presetCombinations.scout;
        state.board = [];
        for (const row of preset) for (const cell of row) state.board.push(cell);
        recalc();
        renderBoard();
    }

    // ============ ЭКСПОРТ / ИМПОРТ ============
    function getExportJson() {
        const boardStr = state.board.map(c => c ? c[0] : '.').join('');
        return JSON.stringify({ v: "3.0", s: state.selectedSoldierTypes, b: boardStr });
    }
    function importFromJson(json) {
        try {
            const data = JSON.parse(json);
            const colorByLetter = { 'w': 'white', 'b': 'blue', 'p': 'purple', 'y': 'yellow', 'r': 'red' };
            const b = data.b || '';
            if (b.length === TOTAL_CELLS) {
                state.board = b.split('').map(ch => ch === '.' ? null : (colorByLetter[ch] || 'white'));
                if (data.s) state.selectedSoldierTypes = data.s;
                recalc(); renderBoard();
                return true;
            }
        } catch (e) {}
        return false;
    }

    // ============ UI ============
    function bindUI() {
        document.querySelectorAll('.fb-soldier-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const type = btn.dataset.type;
                state.selectedSoldierTypes = [type];
                document.querySelectorAll('.fb-soldier-btn').forEach(b => b.classList.toggle('active', b.dataset.type === type));
            });
        });
        document.querySelectorAll('.fb-mode-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                state.mode = btn.dataset.mode;
                document.querySelectorAll('.fb-mode-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === state.mode));
            });
        });
        const findBtn = document.getElementById('fbApplyAiBtn');
        if (findBtn) findBtn.addEventListener('click', () => {
            buildBoardFromCounts();
        });
        const presetBtn = document.getElementById('fbLoadPresetBtn');
        if (presetBtn) presetBtn.addEventListener('click', () => {
            loadPreset(state.selectedSoldierTypes[0] || 'scout');
        });
        const resetBtn = document.getElementById('fbResetBtn');
        if (resetBtn) resetBtn.addEventListener('click', () => {
            state.board = Array(TOTAL_CELLS).fill(null);
            recalc(); renderBoard();
        });

        const exportBtn = document.getElementById('fbExportBtn');
        if (exportBtn) exportBtn.addEventListener('click', () => {
            document.getElementById('fbExportJsonCode').textContent = getExportJson();
            showModal('fbExportModal');
        });
        const copyBtn = document.getElementById('fbCopyExportBtn');
        if (copyBtn) copyBtn.addEventListener('click', () => {
            const txt = document.getElementById('fbExportJsonCode').textContent;
            if (navigator.clipboard) navigator.clipboard.writeText(txt);
        });
        const importBtn = document.getElementById('fbImportExecuteBtn');
        if (importBtn) importBtn.addEventListener('click', () => {
            const txt = document.getElementById('fbImportJsonInput').value;
            if (importFromJson(txt)) { showNotification('Импорт выполнен'); }
            else { showNotification('Ошибка импорта'); }
        });
        const allBtn = document.getElementById('fbViewAllCombinationsBtn');
        if (allBtn) allBtn.addEventListener('click', () => {
            renderAllCombinations();
            showModal('fbAllCombinationsModal');
        });
        const instrBtn = document.getElementById('fbInstructionsBtn');
        if (instrBtn) instrBtn.addEventListener('click', () => showModal('fbInstructionsModal'));
        const presetModalBtn = document.getElementById('fbPresetBtn');
        if (presetModalBtn) presetModalBtn.addEventListener('click', () => {
            renderPresetBoards();
            showModal('fbPresetCombinationsModal');
        });
        document.querySelectorAll('.load-preset-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                loadPreset(btn.dataset.soldierType);
                hideModal('fbPresetCombinationsModal');
            });
        });
    }

    function showModal(id) {
        const el = document.getElementById(id);
        if (!el) return;
        if (window.bootstrap && window.bootstrap.Modal) window.bootstrap.Modal.getOrCreateInstance(el).show();
        else el.classList.add('is-open', 'is-in');
    }
    function hideModal(id) {
        const el = document.getElementById(id);
        if (!el) return;
        if (window.bootstrap && window.bootstrap.Modal) window.bootstrap.Modal.getOrCreateInstance(el).hide();
        else el.classList.remove('is-in', 'is-open');
    }
    function showNotification(text) {
        const div = document.createElement('div');
        div.textContent = text;
        div.style.cssText = 'position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:var(--amber,#c6a259);color:#16150e;padding:10px 18px;border-radius:10px;font-weight:700;z-index:9999;';
        document.body.appendChild(div);
        setTimeout(() => div.remove(), 2000);
    }

    function renderAllCombinations() {
        const wrap = document.getElementById('fbAllCombinationsList');
        if (!wrap) return;
        wrap.innerHTML = '';
        for (const combo of combinations) {
            const div = document.createElement('div');
            div.style.cssText = 'display:flex;align-items:center;gap:10px;padding:8px;border-radius:10px;background:var(--panel-3,#24221a);border:1px solid var(--line,#2c2818);margin-bottom:6px;';
            const flowers = combo.colors.map(c => `<span style="display:inline-block;width:26px;height:26px;vertical-align:middle;">${flowerSvg(c, flowerColors.find(f=>f.id===c)?.letter||'')}</span>`).join('');
            div.innerHTML = `<div style="display:flex;gap:4px;flex-wrap:wrap;">${flowers}</div><div style="flex:1;font-size:12px;color:var(--ink-2,#a39c86)">${combo.description}</div><span class="tool-badge tool-badge-ready">+${combo.power||2000}</span>`;
            wrap.appendChild(div);
        }
    }

    function renderPresetBoards() {
        const types = ['shooter','scout','fighter'];
        for (const t of types) {
            const el = document.getElementById('fbPresetBoard' + t.charAt(0).toUpperCase() + t.slice(1));
            if (!el) continue;
            el.innerHTML = '';
            const preset = presetCombinations[t];
            for (const row of preset) for (const color of row) {
                const cell = document.createElement('div');
                cell.className = 'fb-preset-cell';
                const info = flowerColors.find(f => f.id === color);
                cell.innerHTML = flowerSvg(color, info ? info.letter : '');
                el.appendChild(cell);
            }
        }
    }

    // ============ ЗАГОТОВКА ИИ (вызывается из ../ai-helper.js) ============
    window.ALH_AI_APPLY = function (r) {
        const L = { 'б': 'white', w: 'white', white: 'white', 'с': 'blue', b: 'blue', blue: 'blue', 'ф': 'purple', p: 'purple', purple: 'purple',
            'ж': 'yellow', y: 'yellow', yellow: 'yellow', 'к': 'red', r: 'red', red: 'red' };
        const done = [];
        let countsSet = false;
        if (r && r.counts && typeof r.counts === 'object') {
            for (const c of flowerColors) {
                const v = parseInt(r.counts[c.id], 10);
                if (!isNaN(v) && v >= 0) { state.flowerCounts[c.id] = Math.min(35, v); countsSet = true; }
            }
            if (countsSet) { renderColorControls(); done.push('количество цветов'); }
        }
        if (r && ['scout', 'fighter', 'shooter'].includes(r.unit)) {
            state.selectedSoldierTypes = [r.unit];
            document.querySelectorAll('.fb-soldier-btn').forEach(b => b.classList.toggle('active', b.dataset.type === r.unit));
            done.push('тип войск');
        }
        let tokens = r && r.board;
        if (typeof tokens === 'string') tokens = tokens.replace(/[\s|,;]/g, '').split('');
        if (Array.isArray(tokens) && tokens.length && Array.isArray(tokens[0])) tokens = [].concat(...tokens);
        if (Array.isArray(tokens) && tokens.length === TOTAL_CELLS) {
            state.board = tokens.map(t => L[String(t).toLowerCase()] || null);
            recalc(); renderBoard();
            done.push('доска (' + state.board.filter(Boolean).length + ' из ' + TOTAL_CELLS + ' клеток)');
        } else if (countsSet) {
            buildBoardFromCounts();
            done.push('доска подобрана по количеству цветов');
        }
        return done.length ? { ok: true, text: 'Заполнено: ' + done.join(', ') + '.' }
                           : { ok: false, text: 'ИИ не нашёл на скриншоте доску или цветы. Откройте экран с цветочной доской и повторите.' };
    };

    // ============ СТАРТ ============
    function init() {
        state.selectedColor = 'white';
        bindUI();
        renderColorPalette();
        renderBoard();
        renderColorControls();
        renderPresetBoards();
        recalc();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
