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
    const colorMap = { white: '#f5f5f5', blue: '#3b82f6', purple: '#8b5cf6', yellow: '#f59e0b', red: '#ef4444' };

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
        { id: 20, type: "vertical", colors: ['yellow','yellow','yellow','yellow'], length:
