// bonuses.js

(function () {
    'use strict';

    function getBonusForComboLocal(combo) {
        if (!combo) return null;
        if (combo.unit === 'army') {
            var armyBonuses = window.config.bonusData.army;
            return armyBonuses.common.find(function (b) { return b.id === combo.bonusId; }) ||
                   armyBonuses.rare.find(function (b) { return b.id === combo.bonusId; });
        }
        var soldierBonuses = window.config.bonusData[combo.unit];
        return soldierBonuses.common.find(function (b) { return b.id === combo.bonusId; }) ||
               soldierBonuses.rare.find(function (b) { return b.id === combo.bonusId; });
    }

    function calculateBonuses() {
        var state = window.appState.getState();
        var foundCombinations = window.placementOptimizer.findIntersectingCombinations(state.boardFlowers);

        window.appState.clearActiveBonuses();
        window.appState.clearUsedCombinations();
        state.combinationPlacements = {};

        var uniqueComboIds = new Set();

        foundCombinations.forEach(function (placement) {
            var combo = placement.combo;
            if (uniqueComboIds.has(combo.id)) return;
            uniqueComboIds.add(combo.id);

            var bonus = getBonusForComboLocal(combo);
            if (bonus) {
                var existingBonusIndex = -1;
                for (var i = 0; i < state.activeBonuses.length; i++) {
                    var b = state.activeBonuses[i];
                    if (b.unit === bonus.unit && b.type === bonus.type) {
                        existingBonusIndex = i;
                        break;
                    }
                }
                if (existingBonusIndex !== -1) {
                    if (bonus.value > state.activeBonuses[existingBonusIndex].value) {
                        state.activeBonuses[existingBonusIndex] = Object.assign({}, bonus);
                    }
                } else {
                    window.appState.addActiveBonus(Object.assign({}, bonus));
                }

                window.appState.addUsedCombination(combo.id);
                state.combinationPlacements[combo.id] = placement;
            }
        });

        updateFlowerUsageStats();
        updateUsedCombinationsCount();
        window.boardManager.updateFlowerGrid();
        updateColorDistributionAfterChange();

        if (window.aiOptimizer && window.aiOptimizer.highlightFoundCombinations) {
            window.aiOptimizer.highlightFoundCombinations();
        }

        if (window.uiHandler) {
            setTimeout(function () {
                if (window.uiHandler.updateFlowerCountDisplay) {
                    window.uiHandler.updateFlowerCountDisplay();
                }
            }, 100);
        }

        document.dispatchEvent(new CustomEvent('combinationsUpdated'));
        if (window.storageManager && window.storageManager.autoSaveState) {
            setTimeout(window.storageManager.autoSaveState, 1000);
        }
    }

    function updateFlowerUsageStats() {
        var state = window.appState.getState();
        state.flowerUsage = {};
        if (state.combinationPlacements) {
            for (var id in state.combinationPlacements) {
                if (!state.combinationPlacements.hasOwnProperty(id)) continue;
                var placement = state.combinationPlacements[id];
                placement.pattern.forEach(function (cellIndex) {
                    var color = state.boardFlowers[cellIndex];
                    if (color) state.flowerUsage[color] = (state.flowerUsage[color] || 0) + 1;
                });
            }
        }
        updatePlacedFlowersCount();
    }

    function updatePlacedFlowersCount() {
        var state = window.appState.getState();
        var placedFlowers = { white: 0, blue: 0, purple: 0, yellow: 0, red: 0 };
        state.boardFlowers.forEach(function (color) {
            if (color && placedFlowers.hasOwnProperty(color)) placedFlowers[color]++;
        });
        window.placedFlowersCount = placedFlowers;
        if (window.boardManager && window.boardManager.updateFlowerUsageBadges) {
            window.boardManager.updateFlowerUsageBadges();
        }
        return placedFlowers;
    }

    function updateUsedCombinationsCount() {
        var counter = document.getElementById('fbCombinationsCount');
        if (counter) {
            var state = window.appState.getState();
            counter.textContent = state.usedCombinations.length;
        }
    }

    function updateColorDistributionAfterChange() {
        if (window.bonusManager && window.bonusManager.preventAutoShowCombinations) return;
        if (window.uiHandler) {
            setTimeout(function () {
                if (window.uiHandler.updateColorDistribution) window.uiHandler.updateColorDistribution();
                if (window.uiHandler.updateFlowerCountDisplay) window.uiHandler.updateFlowerCountDisplay();
            }, 100);
        }
    }

    function showCombinationDetailsForCell(cellIndex) {
        var state = window.appState.getState();
        var combinations = window.boardManager.getCombinationsForCell(cellIndex);
        if (combinations.length === 0) return;

        var html = '';

        var activityLevel = '';
        var activityClass = '';
        if (combinations.length === 1) {
            activityLevel = 'стандартная активность';
            activityClass = 'fb-activity-info';
        } else if (combinations.length >= 2 && combinations.length <= 3) {
            activityLevel = 'повышенная активность';
            activityClass = 'fb-activity-warning';
        } else if (combinations.length >= 4) {
            activityLevel = 'максимальная активность';
            activityClass = 'fb-activity-danger';
        }

        html +=
            '<div class="alert ' + activityClass + '">' +
                '<div class="d-flex justify-content-between align-items-center">' +
                    '<div>' +
                        '<i class="fas ' + (combinations.length > 1 ? 'fa-star' : 'fa-star-o') + ' me-2"></i>' +
                        '<strong>' + combinations.length + ' комбинаций</strong>' +
                    '</div>' +
                    '<div><small class="tool-badge">' + activityLevel + '</small></div>' +
                '</div>' +
            '</div>';

        if (combinations.length > 1) {
            html += '<h6>Этот цветок участвует в ' + combinations.length + ' комбинациях:</h6>';
        } else {
            html += '<h6>Комбинация этого цветка:</h6>';
        }

        html += '<ul class="list-unstyled">';

        combinations.forEach(function (comboId) {
            var combo = window.config.combinations.find(function (c) { return c.id === comboId; });
            if (combo && state.combinationPlacements[combo.id]) {
                var bonus = getBonusForComboLocal(combo);
                var isRare = combo.rarity === 'rare';

                html +=
                    '<li class="mb-2 p-2 border rounded ' + (isRare ? 'border-warning' : 'border-secondary') + '">' +
                        '<div class="d-flex justify-content-between align-items-center">' +
                            '<div>' +
                                '<strong>' + combo.name + '</strong><br>' +
                                '<small>' + combo.description + '</small>' +
                            '</div>' +
                            '<div class="text-end">' +
                                '<span class="tool-badge ' + (isRare ? 'tool-badge-testing' : 'tool-badge-ready') + '">' +
                                    '+' + ((bonus && bonus.value) || 0) + '%' +
                                '</span>' +
                            '</div>' +
                        '</div>' +
                        '<div class="small text-muted mt-1">' +
                            '<i class="fas ' + (combo.type === 'horizontal' ? 'fa-arrow-right' : 'fa-arrow-down') + ' me-1"></i>' +
                            (combo.type === 'horizontal' ? 'Горизонтальная' : 'Вертикальная') + ' комбинация ' +
                            '<span class="tool-badge ms-2">' + (combo.power || window.config.getPowerByLength(combo.colors.length)) + ' мощности</span>' +
                        '</div>' +
                    '</li>';
            }
        });

        html += '</ul>';

        var color = state.boardFlowers[cellIndex];
        var colorInfo = window.config.flowerColors.find(function (c) { return c.id === color; });

        if (colorInfo) {
            var placedFlowers = window.appState.getPlacedFlowersCount();
            var totalOnBoard = placedFlowers[color] || 0;
            var colorMap = {
                'white': 'white.png', 'blue': 'blue.png', 'purple': 'purple.png',
                'yellow': 'yellow.png', 'red': 'red.png'
            };
            html +=
                '<div class="mt-3 pt-3 border-top">' +
                    '<div class="d-flex align-items-center">' +
                        '<div class="fb-color-icon me-2" style="width:40px;height:40px;">' +
                            '<img src="images/' + (colorMap[color] || 'white.png') + '" alt="' + colorInfo.name + '">' +
                        '</div>' +
                        '<div>' +
                            '<div class="fw-bold">' + colorInfo.name + ' (' + colorInfo.letter + ')</div>' +
                            '<div class="small text-muted">Ячейка ' + (cellIndex + 1) + '</div>' +
                            '<div class="small">Всего на доске: <span class="fw-bold">' + totalOnBoard + '</span> цветков</div>' +
                        '</div>' +
                    '</div>' +
                '</div>';
        }

        var modalElement = document.getElementById('fbCombinationDetailModal');
        if (modalElement) {
            var titleEl = document.getElementById('fbCombinationDetailTitle');
            var contentEl = document.getElementById('fbCombinationDetailContent');
            if (titleEl) {
                titleEl.textContent = combinations.length > 1 ? 'Множественные комбинации цветка' : 'Комбинация цветка';
            }
            if (contentEl) contentEl.innerHTML = html;
            if (typeof bootstrap !== 'undefined' && bootstrap.Modal) {
                new bootstrap.Modal(modalElement).show();
            }
        }
    }

    function showAllCombinations() {
        var state = window.appState.getState();
        var usedCombinations = new Set(state.usedCombinations || []);

        var colorMap = {
            'white': 'white.png', 'blue': 'blue.png', 'purple': 'purple.png',
            'yellow': 'yellow.png', 'red': 'red.png'
        };

        var horizontalCommon = [];
        var horizontalRare = [];
        var verticalCommon = [];
        var verticalRare = [];

        window.config.combinations.forEach(function (combo) {
            var bonus = getBonusForComboLocal(combo);
            var isRare = combo.rarity === 'rare';
            var isHorizontal = combo.type === 'horizontal';
            var isActive = usedCombinations.has(combo.id);

            var comboData = {
                id: combo.id,
                colors: combo.colors,
                rarity: combo.rarity,
                type: combo.type,
                isActive: isActive,
                flowerImages: combo.colors.map(function (color) {
                    return '<img src="images/' + (colorMap[color] || 'white.png') + '" class="fb-all-combo-flower-img" alt="' + color + '" title="' + color + '">';
                }).join(''),
                bonusText: bonus ?
                    ((bonus.type === 'attack' ? '⚔ ' : bonus.type === 'health' ? '❤ ' : '🛡 ') + (bonus.name || bonus.type)) :
                    combo.description,
                bonusValue: bonus ? '+' + bonus.value + '%' : '',
                powerValue: combo.power || window.config.getPowerByLength(combo.colors.length) || 0,
                arrowIcon: isHorizontal ? '→' : '↓',
                typeText: isHorizontal ? 'Горизонтальная' : 'Вертикальная'
            };

            if (isHorizontal && isRare) horizontalRare.push(comboData);
            else if (isHorizontal && !isRare) horizontalCommon.push(comboData);
            else if (!isHorizontal && isRare) verticalRare.push(comboData);
            else verticalCommon.push(comboData);
        });

        var totalActive = usedCombinations.size;
        var totalAll = window.config.combinations.length;

        function renderComboGroup(title, combos, isRare) {
            if (combos.length === 0) return '';
            var activeInGroup = combos.filter(function (c) { return c.isActive; }).length;
            return '' +
                '<div class="fb-all-combos-group">' +
                    '<div class="fb-all-combos-group-title">' +
                        '<span>' + title + '</span>' +
                        '<span class="tool-badge">' + activeInGroup + '/' + combos.length + '</span>' +
                    '</div>' +
                    '<div class="fb-all-combos-grid">' +
                        combos.map(function (combo) {
                            return '' +
                                '<div class="fb-all-combo-item ' + (isRare ? 'fb-rare' : '') + ' ' + (combo.isActive ? 'fb-active' : 'fb-inactive') + '">' +
                                    '<div class="fb-all-combo-status">' +
                                        (combo.isActive
                                            ? '<span class="fb-status-badge fb-active" title="Активна на доске">✓</span>'
                                            : '<span class="fb-status-badge fb-inactive" title="Не используется">○</span>') +
                                    '</div>' +
                                    '<div class="fb-all-combo-flowers">' + combo.flowerImages + '</div>' +
                                    '<span class="fb-all-combo-type">' +
                                        '<span class="fb-arrow-icon">' + combo.arrowIcon + '</span>' +
                                        combo.typeText + ' | ' + combo.colors.length +
                                    '</span>' +
                                    '<span class="fb-all-combo-desc">' + combo.bonusText + '</span>' +
                                    (isRare ? '<span class="fb-combo-rare">★ Редкая</span>' : '') +
                                    '<div class="fb-all-combo-values">' +
                                        '<span class="fb-combo-bonus ' + (isRare ? 'fb-rare' : '') + '">' + combo.bonusValue + '</span>' +
                                        '<span class="fb-combo-power">+' + combo.powerValue + '</span>' +
                                    '</div>' +
                                '</div>';
                        }).join('') +
                    '</div>' +
                '</div>';
        }

        var html = '' +
            '<div class="fb-all-combinations-wrapper">' +
                '<div class="fb-all-combos-stats">' +
                    '<div class="fb-stat-item">' +
                        '<span class="fb-stat-label">Всего комбинаций:</span>' +
                        '<span class="fb-stat-value">' + totalAll + '</span>' +
                    '</div>' +
                    '<div class="fb-stat-item">' +
                        '<span class="fb-stat-label">Активных на доске:</span>' +
                        '<span class="fb-stat-value fb-active">' + totalActive + '</span>' +
                    '</div>' +
                    '<div class="fb-stat-item">' +
                        '<span class="fb-stat-label">Доступно для активации:</span>' +
                        '<span class="fb-stat-value fb-inactive">' + (totalAll - totalActive) + '</span>' +
                    '</div>' +
                '</div>' +
                renderComboGroup('Горизонтальные (Обычные)', horizontalCommon, false) +
                renderComboGroup('Горизонтальные (Редкие)', horizontalRare, true) +
                renderComboGroup('Вертикальные (Обычные)', verticalCommon, false) +
                renderComboGroup('Вертикальные (Редкие)', verticalRare, true) +
            '</div>';

        var allCombinationsList = document.getElementById('fbAllCombinationsList');
        if (allCombinationsList) {
            allCombinationsList.innerHTML = html;
            var modalElement = document.getElementById('fbAllCombinationsModal');
            if (modalElement && typeof bootstrap !== 'undefined' && bootstrap.Modal) {
                new bootstrap.Modal(modalElement).show();
            }
        }
    }

    window.bonusManager = {
        calculateBonuses: calculateBonuses,
        showCombinationDetailsForCell: showCombinationDetailsForCell,
        showAllCombinations: showAllCombinations,
        updateFlowerUsageStats: updateFlowerUsageStats,
        updateUsedCombinationsCount: updateUsedCombinationsCount,
        updateColorDistributionAfterChange: updateColorDistributionAfterChange,
        updatePlacedFlowersCount: updatePlacedFlowersCount,
        getBonusForCombo: getBonusForComboLocal,
        preventAutoShowCombinations: false
    };
})();