/* ============================================================
   BUFF-CALCULATOR — единый JS проекта
   Объединение script.js + modals.js + scorpion-calculator.js
   Логика расчётов не менялась. Тема/меню/прокрутка — в общем alh.js,
   всплывающие окна — в alh-modal.js (замена bootstrap.Modal).
   Изменено только оформление (помечено «ОФОРМЛЕНИЕ»):
     — значки эффективности получают цветовой класс;
     — иконки Font Awesome в итоговом сообщении заменены встроенными.
   ============================================================ */

(function () {
    'use strict';

    /* ============================================================
       БЛОК 1: ДАННЫЕ О ВОЙСКАХ
       ============================================================ */

    var tierPower = {
        1: 4, 2: 6, 3: 8, 4: 12, 5: 15, 6: 20, 7: 25,
        8: 33, 9: 45, 10: 60, 11: 80, 12: 100, 13: 125, 14: 180
    };

    var tierSecretion = {
        1: 4, 2: 6, 3: 8, 4: 10, 5: 12, 6: 14, 7: 16,
        8: 18, 9: 20, 10: 24, 11: 32, 12: 40, 13: 50, 14: null
    };

    var tierDiamondCostPrecomputed = {
        1:  { costPerUnit: 0.01613, description: "124 Т1 войск = 2 алмаза" },
        2:  { costPerUnit: 0.03390, description: "59 Т2 войск = 2 алмаза" },
        3:  { costPerUnit: 0.03509, description: "57 Т3 войск = 2 алмаза" },
        4:  { costPerUnit: 0.03509, description: "57 Т4 войск = 2 алмаза" },
        5:  { costPerUnit: 0.05128, description: "39 Т5 войск = 2 алмаза" },
        6:  { costPerUnit: 0.07143, description: "28 Т6 войск = 2 алмаза" },
        7:  { costPerUnit: 0.08696, description: "23 Т7 войск = 2 алмаза" },
        8:  { costPerUnit: 0.10526, description: "19 Т8 войск = 2 алмаза" },
        9:  { costPerUnit: 0.14286, description: "14 Т9 войск = 2 алмаза" },
        10: { costPerUnit: 0.16667, description: "12 Т10 войск = 2 алмаза" },
        11: { costPerUnit: 0.23392, description: "9 Т11 войск = 2 алмаза" },
        12: { costPerUnit: 0.28571, description: "7 Т12 войск = 2 алмаза" },
        13: { costPerUnit: 0.40000, description: "5 Т13 войск = 2 алмаза" }
    };

    var tierMM = {
        1: 5, 2: 10, 3: 15, 4: 22, 5: 30, 6: 40, 7: 55,
        8: 70, 9: 85, 10: 110, 11: 125, 12: 150, 13: 160, 14: null
    };

    var tier14Details = {
        fighter: { hp: 5350, damage: 54, speed: 400, carry: 42, recruitMinutes: 13, cost: 'T1 ×2266, T2 ×600, T4 ×225, T5 ×52, T9 ×1' },
        archer: { hp: 4621, damage: 102, speed: 400, carry: 42, recruitMinutes: 13, cost: 'T1 ×2266, T2 ×600, T4 ×225, T5 ×52, T9 ×1' },
        scout: { hp: 4620, damage: 65, speed: 650, carry: 28, recruitMinutes: 13, cost: 'T1 ×2266, T2 ×600, T4 ×225, T5 ×52, T9 ×1' },
        carrier: { hp: 5136, damage: 96, speed: 240, carry: 60, recruitMinutes: 13, cost: 'T1 ×2266, T2 ×984, T4 ×225, T5 ×52, T9 ×1' }
    };

    var tierEfficiency = {};
    for (var t = 1; t <= 14; t++) {
        tierEfficiency[t] = tierMM[t] != null && tierPower[t] > 0
            ? (tierMM[t] / tierPower[t]).toFixed(2)
            : null;
    }

    function getEfficiencySymbol(tier) {
        if (!tierEfficiency || !tierEfficiency[tier]) return '—';
        var efficiency = parseFloat(tierEfficiency[tier]);
        if (isNaN(efficiency)) return '—';
        if (efficiency >= 2.1) return '★';
        if (efficiency >= 2.0) return '✓';
        if (efficiency >= 1.8) return '!';
        return '×';
    }

    // ОФОРМЛЕНИЕ: класс для окраски значка эффективности (пороги те же, что в getEfficiencySymbol)
    function effClass(tier) {
        var e = parseFloat(tierEfficiency[tier]);
        if (isNaN(e)) return 'none';
        if (e >= 2.1) return 'high';
        if (e >= 2.0) return 'medium';
        if (e >= 1.8) return 'low';
        return 'very-low';
    }

    // ОФОРМЛЕНИЕ: кнопки-«div» (тиры, уровни) доступны с клавиатуры: Tab, Enter, Пробел
    function keyable(el) {
        el.setAttribute('role', 'button');
        el.setAttribute('tabindex', '0');
        el.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
                e.preventDefault();
                el.click();
            }
        });
    }

    function getEfficiencyValue(tier) {
        if (tierEfficiency && tierEfficiency[tier]) return tierEfficiency[tier];
        return '—';
    }

    function cleanDecimal(numStr) {
        if (numStr === null || numStr === undefined) return '0';
        if (typeof numStr !== 'string') numStr = numStr.toString();
        if (numStr.indexOf('.') !== -1) {
            var parts = numStr.split('.');
            if (parts.length === 2 && /^0+$/.test(parts[1])) return parts[0];
            if (parts.length === 2 && parts[1].length === 2 && parts[1].charAt(1) === '0') {
                return parts[0] + '.' + parts[1].charAt(0);
            }
        }
        return numStr;
    }

    function formatNumber(num) {
        if (num === null || num === undefined || isNaN(num)) return '0';
        num = Number(num);
        if (num >= 1000000) {
            return cleanDecimal((num / 1000000).toFixed(2)) + 'M';
        } else if (num >= 1000) {
            return cleanDecimal((num / 1000).toFixed(1)) + 'K';
        }
        return cleanDecimal(num.toString());
    }

    window.tierPower = tierPower;
    window.tierSecretion = tierSecretion;
    window.tierDiamondCostPrecomputed = tierDiamondCostPrecomputed;
    window.tierMM = tierMM;
    window.tierEfficiency = tierEfficiency;
    window.getEfficiencySymbol = getEfficiencySymbol;
    window.getEfficiencyValue = getEfficiencyValue;
    window.formatNumber = formatNumber;
    window.cleanDecimal = cleanDecimal;

    /* ============================================================
       БЛОК 2: ОСНОВНОЙ КАЛЬКУЛЯТОР (script.js)
       ============================================================ */

    var tierButtonsContainer = document.getElementById('tierButtons');
    var calculateBtn = document.getElementById('calculateBtn');
    var troopTypeSelect = document.getElementById('troopType');
    var modeButtons = document.querySelectorAll('.buff-mode-btn');
    var timeModeRow = document.getElementById('timeModeRow');
    var buffModeRow = document.getElementById('buffModeRow');
    var speedupHoursInput = document.getElementById('speedupHours');
    var powerBuffInput = document.getElementById('powerBuff');
    var targetLabel = document.getElementById('targetLabel');

    var foodCostInput = document.getElementById('foodCost');
    var leavesCostInput = document.getElementById('leavesCost');
    var waterCostInput = document.getElementById('waterCost');
    var mushroomsCostInput = document.getElementById('mushroomsCost');
    var buildTimeInput = document.getElementById('buildTime');

    var totalUnitsElement = document.getElementById('totalUnits');
    var totalPowerElement = document.getElementById('totalPower');
    var totalTimeElement = document.getElementById('totalTime');
    var totalDaysElement = document.getElementById('totalDays');
    var totalFoodElement = document.getElementById('totalFood');
    var totalLeavesElement = document.getElementById('totalLeaves');
    var totalWaterElement = document.getElementById('totalWater');
    var totalMushroomsElement = document.getElementById('totalMushrooms');
    var timePerUnitElement = document.getElementById('timePerUnit');
    var totalSecondsElement = document.getElementById('totalSeconds');
    var timeHoursElement = document.getElementById('timeHours');
    var timeDaysElement = document.getElementById('timeDays');
    var powerPerUnitElement = document.getElementById('powerPerUnit');
    var buffPowerElement = document.getElementById('buffPower');
    var finalPowerElement = document.getElementById('finalPower');
    var unitsForBuffElement = document.getElementById('unitsForBuff');
    var mmPerUnitElement = document.getElementById('mmPerUnit');
    var efficiencyElement = document.getElementById('efficiency');
    var modeTitle = document.getElementById('modeTitle');
    var modeValue = document.getElementById('modeValue');

    var currentTier = 1;
    var currentMode = 'time';

    function createTierButtons() {
        if (!tierButtonsContainer) return;
        tierButtonsContainer.innerHTML = '';

        for (var ti = 1; ti <= 14; ti++) {
            var button = document.createElement('div');
            button.className = 'buff-tier-btn';
            if (ti === currentTier) button.classList.add('active');

            var number = document.createElement('span');
            number.className = 'buff-tier-number';
            number.textContent = 'Т' + ti;

            var eff = document.createElement('span');
            eff.className = 'buff-tier-efficiency buff-eff-' + effClass(ti);   // ОФОРМЛЕНИЕ
            eff.textContent = getEfficiencySymbol(ti);

            button.appendChild(number);
            button.appendChild(eff);
            button.dataset.tier = ti;
            keyable(button);
            var detail = ti === 14 ? tier14Details[troopTypeSelect ? troopTypeSelect.value : 'fighter'] : null;
            button.title = 'Т' + ti + (ti === 14 ? ' (Мутант)' : '') + ': Мощь=' + tierPower[ti] +
                           ', ММ=' + (tierMM[ti] == null ? 'нет подтверждённых данных' : tierMM[ti]) +
                           ', Эффективность=' + (tierEfficiency[ti] || 'нет данных') +
                           (detail ? ', HP=' + detail.hp + ', урон=' + detail.damage + ', скорость=' + detail.speed +
                           ', груз=' + detail.carry + ', найм=' + detail.recruitMinutes + ' мин, стоимость: ' + detail.cost : '');

            button.addEventListener('click', function () {
                setActiveTier(parseInt(this.dataset.tier));
            });

            tierButtonsContainer.appendChild(button);
        }
    }

    function updateTierInfo() {
        var info = document.getElementById('tier14Info');
        if (!info) return;
        if (currentTier !== 14) {
            info.hidden = true;
            info.textContent = '';
            return;
        }
        var type = troopTypeSelect ? troopTypeSelect.value : 'fighter';
        var detail = tier14Details[type];
        if (!detail) {
            info.hidden = false;
            info.textContent = 'Для выбранного типа войск нет подтверждённой карточки T14.';
            return;
        }
        info.hidden = false;
        info.textContent = 'T14 · Мутант: HP ' + detail.hp + ' · урон ' + detail.damage +
            ' · скорость ' + detail.speed + ' · груз ' + detail.carry +
            ' · найм ' + detail.recruitMinutes + ' мин. Стоимость: ' + detail.cost +
            '. ММ, секреции и алмазная ставка не подтверждены.';
    }

    function setActiveTier(tier) {
        if (!tierButtonsContainer) return;
        var buttons = tierButtonsContainer.querySelectorAll('.buff-tier-btn');
        for (var i = 0; i < buttons.length; i++) {
            buttons[i].classList.toggle('active', parseInt(buttons[i].dataset.tier) === tier);
        }
        currentTier = tier;
        updateTierInfo();
        calculate();
        saveState();
    }

    function setupModeSwitcher() {
        if (troopTypeSelect) {
            troopTypeSelect.addEventListener('change', function () {
                updateTierInfo();
                createTierButtons();
            });
        }

        if (modeButtons) {
            for (var i = 0; i < modeButtons.length; i++) {
                modeButtons[i].addEventListener('click', function () {
                    switchMode(this.dataset.mode);
                });
            }
        }

        if (speedupHoursInput) {
            speedupHoursInput.addEventListener('input', function () {
                saveInputValue(this.id, this.value);
                updateModeTitle();
                calculate();
            });
        }

        if (powerBuffInput) {
            powerBuffInput.addEventListener('input', function () {
                saveInputValue(this.id, this.value);
                updateModeTitle();
                calculate();
            });
        }
    }

    function switchMode(mode) {
        if (mode === currentMode) return;
        currentMode = mode;

        if (modeButtons) {
            for (var i = 0; i < modeButtons.length; i++) {
                modeButtons[i].classList.toggle('active', modeButtons[i].dataset.mode === mode);
            }
        }

        if (mode === 'time') {
            if (timeModeRow) timeModeRow.style.display = 'block';
            if (buffModeRow) buffModeRow.style.display = 'none';
        } else {
            if (timeModeRow) timeModeRow.style.display = 'none';
            if (buffModeRow) buffModeRow.style.display = 'block';
        }

        updateModeTitle();
        calculate();
        saveState();
    }

    function updateModeTitle() {
        if (!modeTitle || !modeValue) return;
        if (currentMode === 'time') {
            var hours = parseFloat(speedupHoursInput.value) || 0;
            modeTitle.innerHTML = 'По времени: <span id="modeValue">' + hours + '</span>ч';
        } else {
            var power = parseFloat(powerBuffInput.value) || 0;
            modeTitle.innerHTML = 'По бафу: <span id="modeValue">' + formatNumber(power) + '</span>';
        }
    }

    function calculate() {
        var foodCost = Math.max(0, parseFloat(foodCostInput.value) || 0);
        var leavesCost = Math.max(0, parseFloat(leavesCostInput.value) || 0);
        var waterCost = Math.max(0, parseFloat(waterCostInput.value) || 0);
        var mushroomsCost = Math.max(0, parseFloat(mushroomsCostInput.value) || 0);
        var buildTimePerUnit = Math.max(0, parseFloat(buildTimeInput.value) || 0);
        var powerPerUnit = tierPower[currentTier] || 0;

        var unitsForBuff = 0;
        if (currentMode === 'time') {
            var speedupHours = Math.max(0, parseFloat(speedupHoursInput.value) || 0);
            var speedupSeconds = speedupHours * 3600;
            unitsForBuff = buildTimePerUnit > 0 ? Math.floor(speedupSeconds / buildTimePerUnit) : 0;
        } else {
            var powerBuff = Math.max(0, parseFloat(powerBuffInput.value) || 0);
            unitsForBuff = powerBuff > 0 && powerPerUnit > 0 ? Math.ceil(powerBuff / powerPerUnit) : 0;
        }

        var totalFood = Math.ceil(foodCost * unitsForBuff);
        var totalLeaves = Math.ceil(leavesCost * unitsForBuff);
        var totalWater = Math.ceil(waterCost * unitsForBuff);
        var totalMushrooms = Math.ceil(mushroomsCost * unitsForBuff);
        var totalSeconds = Math.ceil(buildTimePerUnit * unitsForBuff);
        var totalHours = totalSeconds / 3600;
        var totalDays = totalHours / 24;
        var totalPowerValue = unitsForBuff * powerPerUnit;
        var mmPerUnit = tierMM[currentTier] == null ? '—' : tierMM[currentTier];
        var efficiency = tierEfficiency[currentTier] || '—';

        if (totalUnitsElement) totalUnitsElement.textContent = formatNumber(unitsForBuff);
        if (totalPowerElement) totalPowerElement.textContent = formatNumber(totalPowerValue);
        if (totalTimeElement) totalTimeElement.textContent = cleanDecimal(totalHours.toFixed(1));
        if (totalDaysElement) totalDaysElement.textContent = cleanDecimal(totalDays.toFixed(1));

        if (totalFoodElement) totalFoodElement.textContent = formatNumber(totalFood);
        if (totalLeavesElement) totalLeavesElement.textContent = formatNumber(totalLeaves);
        if (totalWaterElement) totalWaterElement.textContent = formatNumber(totalWater);
        if (totalMushroomsElement) totalMushroomsElement.textContent = formatNumber(totalMushrooms);

        if (timePerUnitElement) timePerUnitElement.textContent = cleanDecimal(buildTimePerUnit.toString()) + ' сек';
        if (totalSecondsElement) totalSecondsElement.textContent = formatNumber(totalSeconds) + ' сек';
        if (timeHoursElement) timeHoursElement.textContent = cleanDecimal(totalHours.toFixed(1)) + ' ч';
        if (timeDaysElement) timeDaysElement.textContent = cleanDecimal(totalDays.toFixed(1)) + ' д';

        if (powerPerUnitElement) powerPerUnitElement.textContent = powerPerUnit;
        if (buffPowerElement) {
            if (currentMode === 'time') {
                buffPowerElement.textContent = formatNumber(totalPowerValue);
            } else {
                var powerBuffVal = parseFloat(powerBuffInput.value) || 0;
                buffPowerElement.textContent = formatNumber(powerBuffVal);
            }
        }
        if (finalPowerElement) finalPowerElement.textContent = formatNumber(totalPowerValue);
        if (unitsForBuffElement) unitsForBuffElement.textContent = formatNumber(unitsForBuff);

        if (mmPerUnitElement) mmPerUnitElement.textContent = mmPerUnit;
        if (efficiencyElement) {
            efficiencyElement.textContent = cleanDecimal(efficiency);
            efficiencyElement.className = 'buff-result-value';
            var effNum = parseFloat(efficiency);
            if (!isNaN(effNum)) {
                if (effNum >= 2.1) efficiencyElement.classList.add('buff-efficiency-high');
                else if (effNum >= 2.0) efficiencyElement.classList.add('buff-efficiency-medium');
                else if (effNum >= 1.8) efficiencyElement.classList.add('buff-efficiency-low');
                else efficiencyElement.classList.add('buff-efficiency-very-low');
            }
        }

        updateModeTitle();
        saveState();
    }

    function setupMobileOptimizations() {
        if (/iPhone|iPad|iPod/.test(navigator.userAgent)) {
            var inputs = document.querySelectorAll('input[type="number"]');
            for (var i = 0; i < inputs.length; i++) {
                inputs[i].addEventListener('focus', function () { this.style.fontSize = '16px'; });
                inputs[i].addEventListener('blur', function () { this.style.fontSize = ''; });
            }
        }
    }

    function saveInputValue(fieldId, value) {
        try {
            var saved = JSON.parse(localStorage.getItem('troopCalculatorInputValues') || '{}');
            saved[fieldId] = value;
            localStorage.setItem('troopCalculatorInputValues', JSON.stringify(saved));
        } catch (e) { /* ignore */ }
    }

    function loadInputValues() {
        try {
            var saved = JSON.parse(localStorage.getItem('troopCalculatorInputValues') || '{}');
            var fields = ['foodCost', 'leavesCost', 'waterCost', 'mushroomsCost', 'buildTime', 'speedupHours', 'powerBuff'];
            for (var i = 0; i < fields.length; i++) {
                if (saved[fields[i]] !== undefined) {
                    var el = document.getElementById(fields[i]);
                    if (el) el.value = saved[fields[i]];
                }
            }
        } catch (e) { /* ignore */ }
    }

    // ИСПРАВЛЕНО: в исходнике «Сбросить настройки» не сбрасывала — при перезагрузке
    // beforeunload снова записывал текущие значения. Теперь после сброса запись отключена.
    var resetting = false;

    function saveState() {
        if (resetting) return;
        var state = {
            troopType: troopTypeSelect ? troopTypeSelect.value : 'fighter',
            tier: currentTier,
            mode: currentMode,
            buildTime: buildTimeInput ? buildTimeInput.value : '30',
            speedupHours: speedupHoursInput ? speedupHoursInput.value : '24',
            powerBuff: powerBuffInput ? powerBuffInput.value : '15000000',
            foodCost: foodCostInput ? foodCostInput.value : '100',
            leavesCost: leavesCostInput ? leavesCostInput.value : '50',
            waterCost: waterCostInput ? waterCostInput.value : '30',
            mushroomsCost: mushroomsCostInput ? mushroomsCostInput.value : '20'
        };
        try {
            localStorage.setItem('troopCalculatorState', JSON.stringify(state));
        } catch (e) { /* ignore */ }
    }

    function loadState() {
        try {
            var saved = localStorage.getItem('troopCalculatorState');
            if (saved) {
                var state = JSON.parse(saved);
                if (troopTypeSelect && state.troopType) troopTypeSelect.value = state.troopType;
                if (buildTimeInput && state.buildTime) buildTimeInput.value = state.buildTime;
                if (speedupHoursInput && state.speedupHours) speedupHoursInput.value = state.speedupHours;
                if (powerBuffInput && state.powerBuff) powerBuffInput.value = state.powerBuff;
                if (foodCostInput && state.foodCost) foodCostInput.value = state.foodCost;
                if (leavesCostInput && state.leavesCost) leavesCostInput.value = state.leavesCost;
                if (waterCostInput && state.waterCost) waterCostInput.value = state.waterCost;
                if (mushroomsCostInput && state.mushroomsCost) mushroomsCostInput.value = state.mushroomsCost;
                if (state.tier && state.tier >= 1 && state.tier <= 14) {
                    currentTier = state.tier;
                    setActiveTier(state.tier);
                }
                if (state.mode) switchMode(state.mode);
            } else {
                loadInputValues();
            }
        } catch (e) {
            loadInputValues();
        }
    }

    /* ============================================================
       БЛОК 3: МОДАЛКИ (modals.js)
       ============================================================ */

    var currentLossTier = 1;
    var currentModalTier = 1;
    var troopsForRecovery = [];

    var lossTierButtonsContainer = document.getElementById('lossTierButtons');
    var modalTierButtonsContainer = document.getElementById('modalTierButtons');
    var caveCapacityInput = document.getElementById('caveCapacity');
    var calculateLossBtn = document.getElementById('calculateLossBtn');
    var lossResult = document.getElementById('lossResult');
    var lossUnitsElement = document.getElementById('lossUnits');
    var lossPowerPerUnitElement = document.getElementById('lossPowerPerUnit');
    var lossTotalPowerElement = document.getElementById('lossTotalPower');
    var lossMMElement = document.getElementById('lossMM');
    var lossEfficiencyElement = document.getElementById('lossEfficiency');

    var condensationRateInput = document.getElementById('condensationRate');
    var dailyQuestsPointsInput = document.getElementById('dailyQuestsPoints');
    var dailyQuestsTotalElement = document.getElementById('dailyQuestsTotal');
    var troopList = document.getElementById('troopList');
    var addTroopBtn = document.getElementById('addTroopBtn');
    var calculateRecoveryBtn = document.getElementById('calculateRecoveryBtn');
    var recoveryResult = document.getElementById('recoveryResult');
    var totalSecretionElement = document.getElementById('totalSecretion');
    var dailySecretionElement = document.getElementById('dailySecretion');
    var recoveryHoursElement = document.getElementById('recoveryHours');
    var recoveryDaysElement = document.getElementById('recoveryDays');
    var totalDiamondsElement = document.getElementById('totalDiamonds');
    var diamondInfo = document.getElementById('diamondInfo');
    var diamondRatesList = document.getElementById('diamondRatesList');
    var troopCountInput = document.getElementById('troopCount');
    var saveTroopBtn = document.getElementById('saveTroop');

    function createLossTierButtons() {
        if (!lossTierButtonsContainer) return;
        lossTierButtonsContainer.innerHTML = '';
        for (var tier = 1; tier <= 14; tier++) {
            var button = createTierButton(tier, tier === currentLossTier, setActiveLossTier);
            lossTierButtonsContainer.appendChild(button);
        }
    }

    function createModalTierButtons() {
        if (!modalTierButtonsContainer) return;
        modalTierButtonsContainer.innerHTML = '';
        for (var tier = 1; tier <= 14; tier++) {
            var button = createTierButton(tier, tier === currentModalTier, setActiveModalTier);
            modalTierButtonsContainer.appendChild(button);
        }
    }

    function createTierButton(tier, isActive, clickHandler) {
        var button = document.createElement('div');
        button.className = 'buff-tier-btn';
        if (isActive) button.classList.add('active');

        var number = document.createElement('span');
        number.className = 'buff-tier-number';
        number.textContent = 'Т' + tier;

        var eff = document.createElement('span');
        eff.className = 'buff-tier-efficiency buff-eff-' + effClass(tier);   // ОФОРМЛЕНИЕ
        eff.textContent = getEfficiencySymbol(tier);

        button.appendChild(number);
        button.appendChild(eff);
        button.dataset.tier = tier;
        keyable(button);
        var detail = tier === 14 ? tier14Details[troopTypeSelect ? troopTypeSelect.value : 'fighter'] : null;
        button.title = 'Т' + tier + (tier === 14 ? ' (Мутант)' : '') + ': Мощь=' + (tierPower[tier] || 0) +
                       ', ММ=' + (tierMM[tier] == null ? 'нет подтверждённых данных' : tierMM[tier]) +
                       ', Эффективность=' + (tierEfficiency[tier] || 'нет данных') +
                       (detail ? ', HP=' + detail.hp + ', урон=' + detail.damage + ', скорость=' + detail.speed +
                       ', груз=' + detail.carry + ', найм=' + detail.recruitMinutes + ' мин, стоимость: ' + detail.cost : '');

        button.addEventListener('click', function () {
            clickHandler(tier);
        });

        return button;
    }

    function setActiveLossTier(tier) {
        if (!lossTierButtonsContainer) return;
        var buttons = lossTierButtonsContainer.querySelectorAll('.buff-tier-btn');
        for (var i = 0; i < buttons.length; i++) {
            buttons[i].classList.toggle('active', parseInt(buttons[i].dataset.tier) === tier);
        }
        currentLossTier = tier;
        calculateLoss();
        saveModalState();
    }

    function setActiveModalTier(tier) {
        if (!modalTierButtonsContainer) return;
        var buttons = modalTierButtonsContainer.querySelectorAll('.buff-tier-btn');
        for (var i = 0; i < buttons.length; i++) {
            buttons[i].classList.toggle('active', parseInt(buttons[i].dataset.tier) === tier);
        }
        currentModalTier = tier;
        saveModalState();
    }

    function calculateLoss() {
        if (!caveCapacityInput || !lossUnitsElement) return;

        var caveCapacity = Math.max(0, parseFloat(caveCapacityInput.value) || 0);
        var powerPerUnit = tierPower[currentLossTier] || 0;
        var mmPerUnit = tierMM[currentLossTier] == null ? '—' : tierMM[currentLossTier];
        var efficiency = tierEfficiency[currentLossTier] || '—';
        var lossUnits = Math.max(0, Math.floor(caveCapacity));
        var lossTotalPower = lossUnits * powerPerUnit;

        lossUnitsElement.textContent = formatNumber(lossUnits);
        if (lossPowerPerUnitElement) lossPowerPerUnitElement.textContent = powerPerUnit;
        if (lossTotalPowerElement) lossTotalPowerElement.textContent = formatNumber(lossTotalPower);
        if (lossMMElement) lossMMElement.textContent = mmPerUnit;
        if (lossEfficiencyElement) {
            lossEfficiencyElement.textContent = cleanDecimal(efficiency);
            lossEfficiencyElement.className = 'buff-result-value';
            var effNum = parseFloat(efficiency);
            if (!isNaN(effNum)) {
                if (effNum >= 2.1) lossEfficiencyElement.classList.add('buff-efficiency-high');
                else if (effNum >= 2.0) lossEfficiencyElement.classList.add('buff-efficiency-medium');
                else if (effNum >= 1.8) lossEfficiencyElement.classList.add('buff-efficiency-low');
                else lossEfficiencyElement.classList.add('buff-efficiency-very-low');
            }
        }

        if (lossResult) lossResult.style.display = 'block';
        saveModalState();
    }

    function calculateRecovery() {
        if (!condensationRateInput || troopsForRecovery.length === 0) {
            if (recoveryResult) recoveryResult.style.display = 'none';
            if (diamondInfo) diamondInfo.style.display = 'none';
            return;
        }

        var condensationRate = parseFloat(condensationRateInput.value) || 0;
        if (condensationRate <= 0) return;

        var totalSecretion = 0;
        var totalDiamonds = 0;
        var hasUnknownRecoveryData = false;

        for (var i = 0; i < troopsForRecovery.length; i++) {
            var troop = troopsForRecovery[i];
            var count = Math.max(0, Math.floor(Number(troop.count) || 0));
            var secretionPerUnit = tierSecretion[troop.tier];
            var diamondRow = tierDiamondCostPrecomputed[troop.tier];
            if (secretionPerUnit == null || !diamondRow) {
                hasUnknownRecoveryData = true;
            } else {
                totalSecretion += count * secretionPerUnit;
                totalDiamonds += count * diamondRow.costPerUnit;
            }
        }

        totalDiamonds = Math.ceil(totalDiamonds * 100) / 100;

        var dailyQuestPoints = parseInt(dailyQuestsPointsInput.value) || 0;
        if (dailyQuestPoints > 195) dailyQuestPoints = 195;
        if (dailyQuestPoints < 0) dailyQuestPoints = 0;

        var dailySecretionFromQuests = dailyQuestPoints * 1000;
        var dailyCondensation = condensationRate * 24;
        var dailySecretionTotal = dailySecretionFromQuests + dailyCondensation;

        var recoveryHours, recoveryDays;
        if (dailySecretionTotal > 0) {
            recoveryDays = totalSecretion / dailySecretionTotal;
            recoveryHours = recoveryDays * 24;
        } else {
            recoveryHours = totalSecretion / condensationRate;
            recoveryDays = recoveryHours / 24;
        }

        if (totalSecretionElement) totalSecretionElement.textContent = hasUnknownRecoveryData ? 'нет данных по выбранному тиру' : formatNumber(totalSecretion);
        if (dailySecretionElement) dailySecretionElement.textContent = formatNumber(dailySecretionTotal) + '/день';
        if (recoveryHoursElement) recoveryHoursElement.textContent = hasUnknownRecoveryData ? '—' : cleanDecimal(recoveryHours.toFixed(1));
        if (recoveryDaysElement) recoveryDaysElement.textContent = hasUnknownRecoveryData ? '—' : cleanDecimal(recoveryDays.toFixed(1));
        if (totalDiamondsElement) totalDiamondsElement.textContent = hasUnknownRecoveryData ? 'нет данных' : formatNumber(totalDiamonds);
        var recoveryNotice = document.getElementById('recoveryNotice');
        if (recoveryNotice) {
            recoveryNotice.hidden = !hasUnknownRecoveryData;
            recoveryNotice.textContent = hasUnknownRecoveryData
                ? 'Для T14 (мутантов) открытые источники не подтверждают расход секреций и стоимость восстановления в алмазах. Эти значения не подменяются догадками.'
                : '';
        }

        if (recoveryResult) recoveryResult.style.display = 'block';
        updateDiamondRatesInfo();
        saveModalState();
    }

    function updateDiamondRatesInfo() {
        if (!diamondInfo || !diamondRatesList) return;
        if (troopsForRecovery.length === 0) {
            diamondInfo.style.display = 'none';
            return;
        }

        var uniqueTiers = [];
        for (var i = 0; i < troopsForRecovery.length; i++) {
            var tier = troopsForRecovery[i].tier;
            if (uniqueTiers.indexOf(tier) === -1) uniqueTiers.push(tier);
        }

        diamondRatesList.innerHTML = '';
        for (var j = 0; j < uniqueTiers.length; j++) {
            var tv = uniqueTiers[j];
            var rate = tierDiamondCostPrecomputed[tv];
            if (rate) {
                var item = document.createElement('div');
                item.className = 'buff-diamond-rate';
                item.innerHTML = '<span>Т' + tv + ':</span><span>' + rate.description + '</span>';
                diamondRatesList.appendChild(item);
            }
        }
        diamondInfo.style.display = 'block';
    }

    function addTroopToRecovery() {
        if (!troopCountInput) return;
        var troopCount = parseInt(troopCountInput.value) || 0;
        if (troopCount <= 0) {
            alert('Укажите количество войск');
            return;
        }

        troopsForRecovery.push({
            tier: currentModalTier,
            count: troopCount,
            efficiency: getEfficiencyValue(currentModalTier),
            efficiencySymbol: getEfficiencySymbol(currentModalTier)
        });

        updateTroopList();
        saveTroopsToStorage();
        saveModalState();

        var troopModalEl = document.getElementById('troopModal');
        if (troopModalEl && typeof bootstrap !== 'undefined' && bootstrap.Modal) {
            try {
                var instance = bootstrap.Modal.getInstance(troopModalEl);
                if (instance) instance.hide();
            } catch (e) { /* ignore */ }
        }

        calculateRecovery();
    }

    function updateTroopList() {
        if (!troopList) return;
        troopList.innerHTML = '';

        if (troopsForRecovery.length === 0) {
            troopList.innerHTML = '<p class="buff-troop-empty">Добавьте войска для восстановления</p>';
            if (recoveryResult) recoveryResult.style.display = 'none';
            if (diamondInfo) diamondInfo.style.display = 'none';
            return;
        }

        for (var i = 0; i < troopsForRecovery.length; i++) {
            var troop = troopsForRecovery[i];
            var item = document.createElement('div');
            item.className = 'buff-troop-item';

            var info = document.createElement('div');
            info.style.flex = '1';

            var first = document.createElement('div');
            first.style.display = 'flex';
            first.style.alignItems = 'center';
            first.style.gap = '5px';
            first.innerHTML = '<span class="buff-troop-eff">' + (troop.efficiencySymbol || '×') + '</span> Т' + troop.tier + ' войск: ' + formatNumber(troop.count);

            var second = document.createElement('div');
            second.className = 'buff-troop-meta';
            var diamondRow = tierDiamondCostPrecomputed[troop.tier];
            var costText = diamondRow ? formatNumber(troop.count * diamondRow.costPerUnit) : 'нет данных';
            second.textContent = 'Алмазов: ' + costText + ' | Эффективность: ' + (troop.efficiency || getEfficiencyValue(troop.tier));

            info.appendChild(first);
            info.appendChild(second);

            var remove = document.createElement('button');
            remove.className = 'buff-remove-troop';
            remove.dataset.index = i;
            remove.textContent = '×';
            remove.title = 'Удалить';
            remove.setAttribute('aria-label', 'Удалить');

            item.appendChild(info);
            item.appendChild(remove);
            troopList.appendChild(item);
        }

        var removeBtns = troopList.querySelectorAll('.buff-remove-troop');
        for (var r = 0; r < removeBtns.length; r++) {
            removeBtns[r].addEventListener('click', function () {
                var index = parseInt(this.dataset.index);
                troopsForRecovery.splice(index, 1);
                updateTroopList();
                saveTroopsToStorage();
                calculateRecovery();
            });
        }

        if (troopsForRecovery.length > 0) updateDiamondRatesInfo();
    }

    function createDailyPointsControls() {
        if (!dailyQuestsPointsInput) return;
        var parent = dailyQuestsPointsInput.closest('.buff-control');
        if (!parent) return;

        var container = parent.querySelector('.buff-points-controls');
        if (!container) return;

        var btns = container.querySelectorAll('.buff-points-btn');
        for (var i = 0; i < btns.length; i++) {
            btns[i].addEventListener('click', function () {
                var value = parseInt(this.dataset.value);
                dailyQuestsPointsInput.value = value;
                saveModalInputValue('dailyQuestsPoints', value);
                handleDailyPointsChange.call(dailyQuestsPointsInput);
            });
        }
    }

    function handleDailyPointsChange() {
        var points = parseInt(this.value) || 0;
        if (points > 195) { this.value = 195; points = 195; }
        if (points < 0) { this.value = 0; points = 0; }

        var total = points * 1000;
        if (dailyQuestsTotalElement) dailyQuestsTotalElement.textContent = formatNumber(total);
        saveModalInputValue('dailyQuestsPoints', points);
        setTimeout(calculateRecovery, 100);
    }

    function saveModalState() {
        var state = {
            lossTier: currentLossTier,
            modalTier: currentModalTier,
            caveCapacity: caveCapacityInput ? caveCapacityInput.value : '1000000',
            condensationRate: condensationRateInput ? condensationRateInput.value : '7500',
            dailyQuestPoints: dailyQuestsPointsInput ? dailyQuestsPointsInput.value : '195'
        };
        try { localStorage.setItem('troopModalState', JSON.stringify(state)); } catch (e) {}
    }

    function loadModalState() {
        try {
            var saved = localStorage.getItem('troopModalState');
            if (saved) {
                var state = JSON.parse(saved);
                if (state.lossTier >= 1 && state.lossTier <= 14) {
                    currentLossTier = state.lossTier;
                    setActiveLossTier(state.lossTier);
                }
                if (state.modalTier >= 1 && state.modalTier <= 14) {
                    currentModalTier = state.modalTier;
                    setActiveModalTier(state.modalTier);
                }
                if (state.caveCapacity && caveCapacityInput) caveCapacityInput.value = state.caveCapacity;
                if (state.condensationRate && condensationRateInput) condensationRateInput.value = state.condensationRate;
                if (state.dailyQuestPoints && dailyQuestsPointsInput) {
                    dailyQuestsPointsInput.value = state.dailyQuestPoints;
                    if (dailyQuestsTotalElement) {
                        var pts = parseInt(state.dailyQuestPoints) || 0;
                        if (pts > 195) pts = 195;
                        dailyQuestsTotalElement.textContent = formatNumber(pts * 1000);
                    }
                }
            }
        } catch (e) {}
    }

    function saveModalInputValue(fieldId, value) {
        try {
            var saved = JSON.parse(localStorage.getItem('troopModalInputValues') || '{}');
            saved[fieldId] = value;
            localStorage.setItem('troopModalInputValues', JSON.stringify(saved));
        } catch (e) {}
    }

    function loadModalInputValues() {
        try {
            var saved = JSON.parse(localStorage.getItem('troopModalInputValues') || '{}');
            var ids = ['caveCapacity', 'condensationRate', 'dailyQuestsPoints', 'troopCount'];
            for (var i = 0; i < ids.length; i++) {
                if (saved[ids[i]] !== undefined) {
                    var el = document.getElementById(ids[i]);
                    if (el) el.value = saved[ids[i]];
                }
            }
        } catch (e) {}
    }

    function saveTroopsToStorage() {
        try { localStorage.setItem('troopsForRecovery', JSON.stringify(troopsForRecovery)); } catch (e) {}
    }

    function loadTroopsFromStorage() {
        try {
            var saved = localStorage.getItem('troopsForRecovery');
            if (saved) {
                troopsForRecovery = JSON.parse(saved);
                for (var i = 0; i < troopsForRecovery.length; i++) {
                    if (!troopsForRecovery[i].efficiency) troopsForRecovery[i].efficiency = getEfficiencyValue(troopsForRecovery[i].tier);
                    if (!troopsForRecovery[i].efficiencySymbol) troopsForRecovery[i].efficiencySymbol = getEfficiencySymbol(troopsForRecovery[i].tier);
                }
            }
        } catch (e) {}
    }

    function setupModalEventListeners() {
        if (calculateLossBtn) calculateLossBtn.addEventListener('click', calculateLoss);
        if (caveCapacityInput) {
            caveCapacityInput.addEventListener('input', function () {
                saveModalInputValue(this.id, this.value);
                setTimeout(calculateLoss, 100);
            });
            caveCapacityInput.addEventListener('change', function () {
                saveModalInputValue(this.id, this.value);
                calculateLoss();
            });
        }

        if (calculateRecoveryBtn) calculateRecoveryBtn.addEventListener('click', calculateRecovery);
        if (condensationRateInput) {
            condensationRateInput.addEventListener('input', function () {
                saveModalInputValue(this.id, this.value);
                setTimeout(calculateRecovery, 100);
            });
            condensationRateInput.addEventListener('change', function () {
                saveModalInputValue(this.id, this.value);
                calculateRecovery();
            });
        }

        if (dailyQuestsPointsInput) {
            dailyQuestsPointsInput.addEventListener('input', handleDailyPointsChange);
            dailyQuestsPointsInput.addEventListener('change', handleDailyPointsChange);
        }

        if (saveTroopBtn) saveTroopBtn.addEventListener('click', addTroopToRecovery);
        if (troopCountInput) {
            troopCountInput.addEventListener('input', function () {
                saveModalInputValue(this.id, this.value);
            });
        }
    }

    /* ============================================================
       БЛОК 4: СКОРПИОН (scorpion-calculator.js)
       ============================================================ */

    var componentData = {
        1:  { name: "Зеленый", color: "#10b981", short: "З" },
        2:  { name: "Синий", color: "#3b82f6", short: "С" },
        3:  { name: "Фиолетовый", color: "#8b5cf6", short: "Ф" },
        4:  { name: "Желтый", color: "#f59e0b", short: "Ж" },
        5:  { name: "Красный 5", color: "#ef4444", short: "К5" },
        6:  { name: "Красный 6", color: "#ef4444", short: "К6" },
        7:  { name: "Красный 7", color: "#ef4444", short: "К7" },
        8:  { name: "Красный 8", color: "#ef4444", short: "К8" },
        9:  { name: "Красный 9", color: "#ef4444", short: "К9" },
        10: { name: "Красный 10", color: "#ef4444", short: "К10" }
    };

    var greenConversion = {
        1: 1, 2: 3, 3: 9, 4: 27, 5: 81,
        6: 243, 7: 729, 8: 2187, 9: 6561, 10: 19683
    };

    var currentLevel = 1;
    var targetLevel = 2;
    var userComponents = {};

    function initScorpionCalculator() {
        loadScorpionState();
        createLevelButtons();
        createComponentCards();
        updateLevelDisplay();
        updateComponentCards();
        setupScorpionEventListeners();
    }

    function setupScorpionEventListeners() {
        var calculateBtnSc = document.getElementById('calculateScorpionBtn');
        if (calculateBtnSc) calculateBtnSc.addEventListener('click', calculateScorpionResults);

        var resetBtnSc = document.getElementById('resetScorpionBtn');
        if (resetBtnSc) resetBtnSc.addEventListener('click', resetScorpionCalculator);

        var addGreenBtn = document.getElementById('addGreen100Btn');
        if (addGreenBtn) {
            addGreenBtn.addEventListener('click', function () {
                addComponents(1, 100);
            });
        }

        var clearBtn = document.getElementById('clearComponentsBtn');
        if (clearBtn) clearBtn.addEventListener('click', clearComponents);

        document.addEventListener('click', function (e) {
            var levelBtn = e.target.closest('.buff-level-btn');
            if (levelBtn) {
                var levelType = levelBtn.dataset.type;
                var level = parseInt(levelBtn.dataset.level);
                if (levelType === 'current') setCurrentLevel(level);
                else if (levelType === 'target') setTargetLevel(level);
                return;
            }

            var compBtn = e.target.closest('.buff-component-btn');
            if (compBtn) {
                var action = compBtn.dataset.action;
                var lvl = parseInt(compBtn.dataset.level);
                if (action === 'decrease') changeComponentQuantity(lvl, -1);
                else if (action === 'increase') changeComponentQuantity(lvl, 1);
            }
        });

        document.addEventListener('input', function (e) {
            if (e.target.classList.contains('buff-component-input')) {
                var level = parseInt(e.target.dataset.level);
                var value = parseInt(e.target.value) || 0;
                if (value >= 0) {
                    userComponents[level] = value;
                    updateComponentGreenEquivalent(level, value);
                    updateComponentTotal();
                    saveScorpionState();
                }
            }
        });

        document.addEventListener('change', function (e) {
            if (e.target.classList.contains('buff-component-input')) {
                var level = parseInt(e.target.dataset.level);
                var value = parseInt(e.target.value) || 0;
                if (value >= 0) {
                    userComponents[level] = value;
                    updateComponentGreenEquivalent(level, value);
                    updateComponentTotal();
                    saveScorpionState();
                }
            }
        });
    }

    function createLevelButtons() {
        var currentLevelContainer = document.getElementById('currentLevelButtons');
        var targetLevelContainer = document.getElementById('targetLevelButtons');

        if (!currentLevelContainer || !targetLevelContainer) return;

        currentLevelContainer.innerHTML = '';
        targetLevelContainer.innerHTML = '';

        for (var level = 1; level <= 10; level++) {
            var component = componentData[level];

            var currentBtn = createLevelButton(level, 'current', component);
            currentLevelContainer.appendChild(currentBtn);

            var targetBtn = createLevelButton(level, 'target', component);
            targetLevelContainer.appendChild(targetBtn);
        }
    }

    function createLevelButton(level, type, component) {
        var button = document.createElement('div');
        button.className = 'buff-level-btn';
        button.dataset.type = type;
        button.dataset.level = level;
        keyable(button);
        button.title = component.name + ' (Уровень ' + level + ')';

        var levelNumber = document.createElement('div');
        levelNumber.className = 'buff-level-number';
        levelNumber.textContent = level;

        var levelName = document.createElement('div');
        levelName.className = 'buff-level-name';
        levelName.textContent = component.short;
        levelName.style.setProperty('--c', component.color);   // ОФОРМЛЕНИЕ: цвет компонента — точкой, текст остаётся читаемым

        button.appendChild(levelNumber);
        button.appendChild(levelName);

        if ((type === 'current' && level === currentLevel) ||
            (type === 'target' && level === targetLevel)) {
            button.classList.add('active');
        }

        return button;
    }

    function setCurrentLevel(level) {
        if (level < 1 || level > 10) return;
        currentLevel = level;
        if (currentLevel >= targetLevel) {
            targetLevel = Math.min(currentLevel + 1, 10);
        }
        updateLevelDisplay();
        updateComponentCards();
        saveScorpionState();
    }

    function setTargetLevel(level) {
        if (level < 1 || level > 10) return;
        if (level <= currentLevel) level = currentLevel + 1;
        targetLevel = Math.min(level, 10);
        updateLevelDisplay();
        updateComponentCards();
        saveScorpionState();
    }

    function updateLevelDisplay() {
        var currentBtns = document.querySelectorAll('.buff-level-btn[data-type="current"]');
        var targetBtns = document.querySelectorAll('.buff-level-btn[data-type="target"]');

        for (var i = 0; i < currentBtns.length; i++) {
            var l = parseInt(currentBtns[i].dataset.level);
            currentBtns[i].classList.toggle('active', l === currentLevel);
        }
        for (var j = 0; j < targetBtns.length; j++) {
            var lt = parseInt(targetBtns[j].dataset.level);
            targetBtns[j].classList.toggle('active', lt === targetLevel);
        }

        var currentLevelDisplay = document.getElementById('currentLevelDisplay');
        var targetLevelDisplay = document.getElementById('targetLevelDisplay');

        if (currentLevelDisplay) {
            var currentComp = componentData[currentLevel];
            currentLevelDisplay.innerHTML =
                '<div class="buff-color-dot" style="background: ' + currentComp.color + '"></div>' +
                '<div><div class="buff-level-display-title">Уровень ' + currentLevel + '</div>' +
                '<div class="buff-level-display-sub">' + currentComp.name + '</div></div>';
        }

        if (targetLevelDisplay) {
            var targetComp = componentData[targetLevel];
            targetLevelDisplay.innerHTML =
                '<div class="buff-color-dot" style="background: ' + targetComp.color + '"></div>' +
                '<div><div class="buff-level-display-title">Уровень ' + targetLevel + '</div>' +
                '<div class="buff-level-display-sub">' + targetComp.name + '</div></div>';
        }

        updateLevelSummary();
    }

    function updateLevelSummary() {
        var levelsCount = document.getElementById('levelsCount');
        var componentsCount = document.getElementById('componentsCount');
        var maxComponentLevel = document.getElementById('maxComponentLevel');

        if (levelsCount && componentsCount && maxComponentLevel) {
            var levelsToUpgrade = targetLevel - currentLevel;
            levelsCount.textContent = levelsToUpgrade;

            var totalComponentsNeeded = 0;
            var multiplier = 1;

            for (var i = 0; i < levelsToUpgrade; i++) {
                totalComponentsNeeded += 3 * multiplier;
                multiplier *= 3;
            }

            componentsCount.textContent = totalComponentsNeeded;
            maxComponentLevel.textContent = targetLevel - 1;
        }
    }

    function createComponentCards() {
        var componentsContainer = document.getElementById('componentsContainer');
        if (!componentsContainer) return;

        componentsContainer.innerHTML = '';
        var maxLevel = targetLevel - 1;

        if (maxLevel < 1) {
            componentsContainer.innerHTML = '<div class="buff-no-components-message">Для выбранных уровней компоненты не требуются</div>';
            return;
        }

        var currentRow;

        for (var level = 1; level <= maxLevel; level++) {
            var component = componentData[level];

            if ((level - 1) % 5 === 0) {
                currentRow = document.createElement('div');
                currentRow.className = 'buff-components-row';
                componentsContainer.appendChild(currentRow);
            }

            var componentCard = createComponentCard(level, component);
            currentRow.appendChild(componentCard);
        }

        updateComponentTotal();
    }

    function createComponentCard(level, component) {
        var card = document.createElement('div');
        card.className = 'buff-compact-component';
        card.style.borderLeftColor = component.color;

        var quantity = userComponents[level] || 0;
        var greenEquivalent = quantity * greenConversion[level];

        card.innerHTML =
            '<div class="buff-component-header">' +
                '<div class="buff-component-color" style="background: ' + component.color + '"></div>' +
                '<div class="buff-component-name">' + component.short + '</div>' +
                '<div class="buff-component-level">Ур.' + level + '</div>' +
            '</div>' +
            '<div class="buff-component-controls">' +
                '<button class="buff-control-btn buff-component-btn" data-action="decrease" data-level="' + level + '">−</button>' +
                '<input type="number" class="buff-component-input" data-level="' + level + '" value="' + quantity + '" min="0">' +
                '<button class="buff-control-btn buff-component-btn" data-action="increase" data-level="' + level + '">+</button>' +
            '</div>' +
            '<div class="buff-component-equivalent" id="componentGreen' + level + '">= ' + formatNumber(greenEquivalent) + ' зеленых</div>';

        return card;
    }

    function changeComponentQuantity(level, change) {
        if (!userComponents[level]) userComponents[level] = 0;
        var newValue = Math.max(0, userComponents[level] + change);
        userComponents[level] = newValue;

        var input = document.querySelector('.buff-component-input[data-level="' + level + '"]');
        if (input) input.value = newValue;

        updateComponentGreenEquivalent(level, newValue);
        updateComponentTotal();
        saveScorpionState();
    }

    function updateComponentGreenEquivalent(level, quantity) {
        var el = document.getElementById('componentGreen' + level);
        if (el) {
            var greenEquivalent = quantity * greenConversion[level];
            el.textContent = '= ' + formatNumber(greenEquivalent) + ' зеленых';
        }
    }

    function addComponents(level, amount) {
        if (!userComponents[level]) userComponents[level] = 0;
        var newValue = userComponents[level] + amount;
        userComponents[level] = newValue;

        var input = document.querySelector('.buff-component-input[data-level="' + level + '"]');
        if (input) input.value = newValue;

        updateComponentGreenEquivalent(level, newValue);
        updateComponentTotal();
        saveScorpionState();
    }

    function clearComponents() {
        if (confirm('Вы уверены, что хотите очистить все компоненты?')) {
            userComponents = {};
            for (var level = 1; level <= 9; level++) {
                var input = document.querySelector('.buff-component-input[data-level="' + level + '"]');
                if (input) input.value = 0;
                updateComponentGreenEquivalent(level, 0);
            }
            updateComponentTotal();
            saveScorpionState();
        }
    }

    function updateComponentCards() {
        createComponentCards();
    }

    function updateComponentTotal() {
        var totalCount = document.getElementById('componentsTotalCount');
        var totalGreen = document.getElementById('componentsTotalGreen');

        if (!totalCount || !totalGreen) return;

        var totalComponents = 0;
        var totalGreenEquivalent = 0;
        var maxLevel = targetLevel - 1;

        for (var level = 1; level <= maxLevel; level++) {
            var quantity = userComponents[level] || 0;
            totalComponents += quantity;
            totalGreenEquivalent += quantity * greenConversion[level];
        }

        totalCount.textContent = totalComponents;
        totalGreen.textContent = formatNumber(totalGreenEquivalent);
    }

    // ОФОРМЛЕНИЕ: встроенные иконки вместо Font Awesome
    function svgIcon(id) {
        var base = document.documentElement.getAttribute('data-base') || '';
        return '<svg class="i" aria-hidden="true"><use href="' + base + 'icons.svg#' + id + '"/></svg>';
    }

    function calculateScorpionResults() {
        var resultsSection = document.getElementById('scorpionResults');
        var upgradePath = document.getElementById('upgradePath');
        var totalGreenNeeded = document.getElementById('totalGreenNeeded');
        var componentsNeededList = document.getElementById('componentsNeededList');
        var greenCalculation = document.getElementById('greenCalculation');
        var finalMessage = document.getElementById('finalMessage');

        if (!resultsSection || !upgradePath || !totalGreenNeeded ||
            !componentsNeededList || !greenCalculation || !finalMessage) {
            return;
        }

        var levelsToUpgrade = targetLevel - currentLevel;

        if (levelsToUpgrade <= 0) {
            resultsSection.classList.add('hidden');
            return;
        }

        resultsSection.classList.remove('hidden');

        upgradePath.textContent = 'Уровень ' + currentLevel + ' → Уровень ' + targetLevel;

        var availableComponents = {};
        for (var k in userComponents) {
            if (userComponents.hasOwnProperty(k)) availableComponents[k] = userComponents[k];
        }

        var plan = window.ScorpionCore.plan(currentLevel, targetLevel, availableComponents, greenConversion);
        var totalGreenAllAvailable = plan.totalAvailable;
        var totalGreenRequired = plan.totalRequired;
        var usedComponents = plan.usedComponents;
        var greenMissing = plan.missing;
        var usedGreen = plan.usedGreen;

        componentsNeededList.innerHTML = '';

        for (var lv3 = 9; lv3 >= 1; lv3--) {
            if (usedComponents[lv3]) {
                var component = componentData[lv3];
                var used = usedComponents[lv3];
                var avail = availableComponents[lv3] || 0;
                var gv = used * greenConversion[lv3];

                var listItem = document.createElement('div');
                listItem.className = 'buff-component-need-item';
                listItem.style.borderLeftColor = component.color;

                listItem.innerHTML =
                    '<div class="buff-need-color" style="background: ' + component.color + '"></div>' +
                    '<div class="buff-need-info">' +
                        '<div class="buff-need-name">' + component.name + ' (Ур.' + lv3 + ')</div>' +
                        '<div class="buff-need-stats">' +
                            '<span class="buff-has-count">Использовано: ' + used + ' из ' + avail + '</span>' +
                            '<span class="buff-need-count">= ' + formatNumber(gv) + ' зеленых</span>' +
                        '</div>' +
                    '</div>';

                componentsNeededList.appendChild(listItem);
            }
        }

        if (componentsNeededList.children.length === 0) {
            componentsNeededList.innerHTML = '<div class="buff-no-needs">Нет доступных компонентов для использования</div>';
        }

        totalGreenNeeded.innerHTML = 'Всего нужно: <span>' + formatNumber(totalGreenRequired) + '</span> зеленых';


        greenCalculation.innerHTML =
            '<div class="buff-calc-item"><span>Для улучшения нужно зеленых:</span><span class="value">' + formatNumber(totalGreenRequired) + '</span></div>' +
            '<div class="buff-calc-item"><span>Можно получить из компонентов:</span><span class="value">' + formatNumber(totalGreenAllAvailable) + '</span></div>' +
            '<div class="buff-calc-item' + (greenMissing > 0 ? ' missing' : '') + '"><span>' + (greenMissing > 0 ? 'Не хватает:' : 'Остаток после улучшения:') + '</span><span class="value">' + formatNumber(greenMissing > 0 ? greenMissing : plan.surplus) + '</span></div>';

        if (greenMissing <= 0) {
            finalMessage.innerHTML =
                '<div class="buff-result-icon success">' + svgIcon('i-circle-check') + '</div>' +
                '<div class="buff-result-text">' +
                    '<div class="buff-result-title">Готово! Достаточно компонентов</div>' +
                    '<div class="buff-result-desc">Можно улучшить скорпиона с ' + currentLevel + ' до ' + targetLevel + ' уровня<br>Использовано зеленых: ' + formatNumber(usedGreen) + '</div>' +
                '</div>';
            finalMessage.className = 'buff-final-message success';
        } else {
            finalMessage.innerHTML =
                '<div class="buff-result-icon warning">' + svgIcon('i-warning') + '</div>' +
                '<div class="buff-result-text">' +
                    '<div class="buff-result-title">Не хватает компонентов</div>' +
                    '<div class="buff-result-desc">Нужно еще ' + formatNumber(greenMissing) + ' зеленых<br>Или соберите больше компонентов</div>' +
                '</div>';
            finalMessage.className = 'buff-final-message warning';
        }

        setTimeout(function () {
            var activeElement = document.activeElement;
            if (!activeElement || !activeElement.classList.contains('buff-component-input')) {
                resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        }, 300);
    }

    function resetScorpionCalculator() {
        if (confirm('Вы уверены, что хотите сбросить все настройки калькулятора скорпиона?')) {
            currentLevel = 1;
            targetLevel = 2;
            userComponents = {};
            updateLevelDisplay();
            createComponentCards();
            var resultsSection = document.getElementById('scorpionResults');
            if (resultsSection) resultsSection.classList.add('hidden');
            saveScorpionState();
        }
    }

    function saveScorpionState() {
        var state = {
            currentLevel: currentLevel,
            targetLevel: targetLevel,
            userComponents: userComponents,
            version: '1.3'
        };
        try {
            localStorage.setItem('scorpionCalculatorState', JSON.stringify(state));
        } catch (e) {}
    }

    function loadScorpionState() {
        try {
            var savedState = localStorage.getItem('scorpionCalculatorState');
            if (savedState) {
                var state = JSON.parse(savedState);
                if (state.currentLevel) currentLevel = state.currentLevel;
                if (state.targetLevel) targetLevel = state.targetLevel;
                if (state.userComponents) userComponents = state.userComponents;

                if (currentLevel < 1) currentLevel = 1;
                if (currentLevel > 10) currentLevel = 10;
                if (targetLevel < 1) targetLevel = 2;
                if (targetLevel > 10) targetLevel = 10;
                if (targetLevel <= currentLevel) targetLevel = Math.min(currentLevel + 1, 10);
            }
        } catch (e) {}
    }

    /* ============================================================
       БЛОК 5: ОБЩИЕ ОБРАБОТЧИКИ (модалки Bootstrap, сброс, кнопка расчёта)
       ============================================================ */

    function setupGlobalEventListeners() {
        if (calculateBtn) {
            calculateBtn.addEventListener('click', calculate);
        }

        var fields = document.querySelectorAll('.input-field, .form-control, .select-field, .form-select');
        for (var i = 0; i < fields.length; i++) {
            (function (field) {
                if (!field) return;
                var eventName = field.tagName === 'SELECT' ? 'change' : 'input';
                field.addEventListener(eventName, function () {
                    if (this.id) saveInputValue(this.id, this.value);
                    if (this.closest('.modal')) return;
                    setTimeout(calculate, 200);
                });
            })(fields[i]);
        }

        var resetBtn = document.getElementById('resetSettingsBtn');
        if (resetBtn) {
            resetBtn.addEventListener('click', function () {
                if (confirm('Вы уверены, что хотите сбросить все настройки?')) {
                    resetting = true;
                    localStorage.removeItem('troopCalculatorState');
                    localStorage.removeItem('troopCalculatorInputValues');
                    localStorage.removeItem('troopModalState');
                    localStorage.removeItem('troopModalInputValues');
                    localStorage.removeItem('troopsForRecovery');
                    localStorage.removeItem('scorpionCalculatorState');
                    location.reload();
                }
            });
        }

        var modalTriggers = {
            'openInstructionModal': 'instructionModal',
            'openLossModal': 'lossModal',
            'openRecoveryModal': 'recoveryModal',
            'openScorpionModal': 'scorpionModal'
        };

        var triggerIds = Object.keys(modalTriggers);
        for (var m = 0; m < triggerIds.length; m++) {
            (function (btnId) {
                var btn = document.getElementById(btnId);
                if (btn) {
                    btn.addEventListener('click', function () {
                        var modalEl = document.getElementById(modalTriggers[btnId]);
                        if (modalEl && typeof bootstrap !== 'undefined' && bootstrap.Modal) {
                            try {
                                var modal = bootstrap.Modal.getInstance(modalEl);
                                if (!modal) modal = new bootstrap.Modal(modalEl);
                                modal.show();
                            } catch (e) { /* ignore */ }
                        }
                    });
                }
            })(triggerIds[m]);
        }

        var addTroopBtnEl = document.getElementById('addTroopBtn');
        if (addTroopBtnEl) {
            addTroopBtnEl.addEventListener('click', function () {
                var recoveryModalEl = document.getElementById('recoveryModal');
                if (recoveryModalEl && typeof bootstrap !== 'undefined' && bootstrap.Modal) {
                    try {
                        var recoveryInstance = bootstrap.Modal.getInstance(recoveryModalEl);
                        if (recoveryInstance) recoveryInstance.hide();
                    } catch (e) { /* ignore */ }
                }

                var troopModalEl = document.getElementById('troopModal');
                if (troopModalEl && typeof bootstrap !== 'undefined' && bootstrap.Modal) {
                    setTimeout(function () {
                        try {
                            var troopInstance = bootstrap.Modal.getInstance(troopModalEl);
                            if (!troopInstance) troopInstance = new bootstrap.Modal(troopModalEl);
                            troopInstance.show();
                        } catch (e) { /* ignore */ }
                    }, 300);
                }
            });
        }

        var troopModalEl2 = document.getElementById('troopModal');
        if (troopModalEl2) {
            troopModalEl2.addEventListener('hidden.bs.modal', function () {
                var recoveryModalEl = document.getElementById('recoveryModal');
                if (recoveryModalEl && typeof bootstrap !== 'undefined' && bootstrap.Modal) {
                    try {
                        var recoveryInstance = bootstrap.Modal.getInstance(recoveryModalEl);
                        if (!recoveryInstance) recoveryInstance = new bootstrap.Modal(recoveryModalEl);
                        recoveryInstance.show();
                    } catch (e) { /* ignore */ }
                }
            });
        }
    }

    /* ============================================================
       БЛОК 6: BOOT
       ============================================================ */

    function boot() {
        // Калькулятор
        createTierButtons();
        setupModeSwitcher();
        loadState();
        calculate();
        setupMobileOptimizations();

        // Модалки
        createLossTierButtons();
        createModalTierButtons();
        loadTroopsFromStorage();
        loadModalState();
        loadModalInputValues();
        setupModalEventListeners();

        if (dailyQuestsPointsInput && dailyQuestsTotalElement) {
            var points = parseInt(dailyQuestsPointsInput.value) || 195;
            if (points > 195) points = 195;
            if (points < 0) points = 0;
            dailyQuestsTotalElement.textContent = formatNumber(points * 1000);
        }

        createDailyPointsControls();
        updateTroopList();

        // Скорпион
        initScorpionCalculator();

        // Глобальные
        setupGlobalEventListeners();

        setTimeout(function () {
            calculateLoss();
            calculateRecovery();
        }, 300);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }

    window.addEventListener('beforeunload', saveState);

    // Экспорт
    window.buffCalculator = {
        getState: function () {
            return { tier: currentTier, mode: currentMode };
        },
        calculate: calculate,
        reset: function () {
            localStorage.removeItem('troopCalculatorState');
            location.reload();
        }
    };

    window.troopsForRecovery = troopsForRecovery;
    window.updateTroopList = updateTroopList;
    window.calculateRecovery = calculateRecovery;
    window.calculateLoss = calculateLoss;
    window.addTroopToRecovery = addTroopToRecovery;
})();