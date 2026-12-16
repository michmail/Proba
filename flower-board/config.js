// Конфигурационные данные приложения

// Цвета цветков с буквенными обозначениями в порядке Б С Ф Ж К
const flowerColors = [
    { id: 'white', name: 'Белый', color: 'white', icon: 'bi-flower1', letter: 'Б' },
    { id: 'blue', name: 'Синий', color: 'blue', icon: 'bi-flower1', letter: 'С' },
    { id: 'purple', name: 'Фиолетовый', color: 'purple', icon: 'bi-flower1', letter: 'Ф' },
    { id: 'yellow', name: 'Желтый', color: 'yellow', icon: 'bi-flower1', letter: 'Ж' },
    { id: 'red', name: 'Красный', color: 'red', icon: 'bi-flower1', letter: 'К' }
];

// Предустановленные комбинации для разных типов войск
const presetCombinations = {
    shooter: [
        ['red', 'red', 'red', 'red', 'blue', 'white', 'red'],
        ['red', 'yellow', 'yellow', 'yellow', 'yellow', 'purple', 'white'],
        ['red', 'yellow', 'purple', 'purple', 'purple', 'purple', 'blue'],
        ['red', 'yellow', 'red', 'white', 'blue', 'purple', 'white'],
        ['blue', 'yellow', 'purple', 'white', 'yellow', 'purple', 'red']
    ],
    scout: [
        ['blue', 'blue', 'blue', 'blue', 'yellow', 'purple', 'blue'],
        ['blue', 'yellow', 'yellow', 'yellow', 'yellow', 'purple', 'white'],
        ['blue', 'white', 'red', 'purple', 'yellow', 'purple', 'red'],
        ['blue', 'yellow', 'yellow', 'white', 'yellow', 'purple', 'white'],
        ['purple', 'purple', 'purple', 'purple', 'red', 'white', 'blue']
    ],
    fighter: [
        ['white', 'white', 'white', 'white', 'red', 'white', 'blue'],
        ['white', 'yellow', 'yellow', 'yellow', 'yellow', 'purple', 'white'],
        ['white', 'yellow', 'purple', 'purple', 'purple', 'purple', 'red'],
        ['white', 'yellow', 'blue', 'white', 'red', 'purple', 'white'],
        ['red', 'yellow', 'purple', 'blue', 'yellow', 'purple', 'blue']
    ]
};

// Данные о бонусах
const bonusData = {
    scout: {
        common: [
            { id: 1, name: "Здоровье солдата-разведчика", value: 10, type: "health", unit: "scout" },
            { id: 2, name: "Защита солдата-разведчика", value: 10, type: "defense", unit: "scout" }
        ],
        rare: [
            { id: 3, name: "Атака солдата-разведчика", value: 20, type: "attack", unit: "scout" }
        ]
    },
    fighter: {
        common: [
            { id: 4, name: "Здоровье солдата-бойца", value: 10, type: "health", unit: "fighter" },
            { id: 5, name: "Защита солдата-бойца", value: 10, type: "defense", unit: "fighter" }
        ],
        rare: [
            { id: 6, name: "Атака солдата-бойца", value: 20, type: "attack", unit: "fighter" }
        ]
    },
    shooter: {
        common: [
            { id: 7, name: "Здоровье солдата-стрелка", value: 10, type: "health", unit: "shooter" },
            { id: 8, name: "Защита солдата-стрелка", value: 10, type: "defense", unit: "shooter" }
        ],
        rare: [
            { id: 9, name: "Атака солдата-стрелка", value: 20, type: "attack", unit: "shooter" }
        ]
    },
    army: {
        common: [
            { id: 10, name: "Защита армии", value: 5, type: "defense", unit: "army" },
            { id: 11, name: "Здоровье армии", value: 5, type: "health", unit: "army" }
        ],
        rare: [
            { id: 12, name: "Защита армии", value: 20, type: "defense", unit: "army" },
            { id: 13, name: "Здоровье армии", value: 20, type: "health", unit: "army" }
        ]
    }
};

// ВСЕ КОМБИНАЦИИ (20 комбинаций)
const combinations = [
    // ========== ГОРИЗОНТАЛЬНЫЕ 3 ЦВЕТА (5 штук) ==========
    
    // 1. Стрелок: здоровье
    { 
        id: 1, 
        type: "horizontal", 
        colors: ['red', 'yellow', 'purple'],
        letters: ['К', 'Ж', 'Ф'],
        length: 3,
        bonusId: 7, // Здоровье стрелка +10%
        rarity: "common", 
        name: "Г - К Ж Ф",
        description: "Здоровье солдата-стрелка +10%",
        unit: "shooter",
        bonusType: "health",
        power: 2000
    },
    
    // 2. Боец: здоровье
    { 
        id: 2, 
        type: "horizontal", 
        colors: ['white', 'yellow', 'purple'],
        letters: ['Б', 'Ж', 'Ф'],
        length: 3,
        bonusId: 4, // Здоровье бойца +10%
        rarity: "common", 
        name: "Г - Б Ж Ф",
        description: "Здоровье солдата-бойца +10%",
        unit: "fighter",
        bonusType: "health",
        power: 2000
    },
    
    // 3. Разведчик: здоровье
    { 
        id: 3, 
        type: "horizontal", 
        colors: ['blue', 'yellow', 'purple'],
        letters: ['С', 'Ж', 'Ф'],
        length: 3,
        bonusId: 1, // Здоровье разведчика +10%
        rarity: "common", 
        name: "Г - С Ж Ф",
        description: "Здоровье солдата-разведчика +10%",
        unit: "scout",
        bonusType: "health",
        power: 2000
    },
    
    // 4. Армия: защита
    { 
        id: 4, 
        type: "horizontal", 
        colors: ['red', 'white', 'blue'],
        letters: ['К', 'Б', 'С'],
        length: 3,
        bonusId: 10, // Защита армии +5%
        rarity: "common", 
        name: "Г - К Б С",
        description: "Защита армии +5%",
        unit: "army",
        bonusType: "defense",
        power: 2000
    },
    
    // 5. Армия: здоровье
    { 
        id: 5, 
        type: "horizontal", 
        colors: ['blue', 'white', 'red'],
        letters: ['С', 'Б', 'К'],
        length: 3,
        bonusId: 11, // Здоровье армии +5%
        rarity: "common", 
        name: "Г - С Б К",
        description: "Здоровье армии +5%",
        unit: "army",
        bonusType: "health",
        power: 2000
    },
    
    // ========== ВЕРТИКАЛЬНЫЕ 3 ЦВЕТА (5 штук) ==========
    
    // 6. Стрелок: защита
    { 
        id: 6, 
        type: "vertical", 
        colors: ['red', 'yellow', 'purple'],
        letters: ['к', 'ж', 'ф'],
        length: 3,
        bonusId: 8, // Защита стрелка +10%
        rarity: "common", 
        name: "В - к ж ф",
        description: "Защита солдата-стрелка +10%",
        unit: "shooter",
        bonusType: "defense",
        power: 2000
    },
    
    // 7. Боец: защита
    { 
        id: 7, 
        type: "vertical", 
        colors: ['white', 'yellow', 'purple'],
        letters: ['б', 'ж', 'ф'],
        length: 3,
        bonusId: 5, // Защита бойца +10%
        rarity: "common", 
        name: "В - Б Ж Ф",
        description: "Защита солдата-бойца +10%",
        unit: "fighter",
        bonusType: "defense",
        power: 2000
    },
    
    // 8. Разведчик: защита
    { 
        id: 8, 
        type: "vertical", 
        colors: ['blue', 'yellow', 'purple'],
        letters: ['С', 'Ж', 'Ф'],
        length: 3,
        bonusId: 2, // Защита разведчика +10%
        rarity: "common", 
        name: "В - С Ж Ф",
        description: "Защита солдата-разведчика +10%",
        unit: "scout",
        bonusType: "defense",
        power: 2000
    },
    
    // 9. Армия: защита
    { 
        id: 9, 
        type: "vertical", 
        colors: ['red', 'white', 'blue'],
        letters: ['К', 'Б', 'С'],
        length: 3,
        bonusId: 10, // Защита армии +5%
        rarity: "common", 
        name: "В - К Б С",
        description: "Защита армии +5%",
        unit: "army",
        bonusType: "defense",
        power: 2000
    },
    
    // 10. Армия: здоровье
    { 
        id: 10, 
        type: "vertical", 
        colors: ['blue', 'white', 'red'],
        letters: ['с', 'б', 'к'],
        length: 3,
        bonusId: 11, // Здоровье армии +5%
        rarity: "common", 
        name: "В - С Б К",
        description: "Здоровье армии +5%",
        unit: "army",
        bonusType: "health",
        power: 2000
    },
    
    // ========== ГОРИЗОНТАЛЬНЫЕ 4 ЦВЕТА (5 штук) ==========
    
    // 11. Стрелок: атака (редкий)
    { 
        id: 11, 
        type: "horizontal", 
        colors: ['red', 'red', 'red', 'red'],
        letters: ['К', 'К', 'К', 'К'],
        length: 4,
        bonusId: 9, // Атака стрелка +20%
        rarity: "rare", 
        name: "Г - К К К К",
        description: "Атака солдата-стрелка +20%",
        unit: "shooter",
        bonusType: "attack",
        power: 5000
    },
    
    // 12. Боец: атака (редкий)
    { 
        id: 12, 
        type: "horizontal", 
        colors: ['white', 'white', 'white', 'white'],
        letters: ['Б', 'Б', 'Б', 'Б'],
        length: 4,
        bonusId: 6, // Атака бойца +20%
        rarity: "rare", 
        name: "Г - Б Б Б Б",
        description: "Атака солдата-бойца +20%",
        unit: "fighter",
        bonusType: "attack",
        power: 5000
    },
    
    // 13. Разведчик: атака (редкий)
    { 
        id: 13, 
        type: "horizontal", 
        colors: ['blue', 'blue', 'blue', 'blue'],
        letters: ['С', 'С', 'С', 'С'],
        length: 4,
        bonusId: 3, // Атака разведчика +20%
        rarity: "rare", 
        name: "Г - С С С С",
        description: "Атака солдата-разведчика +20%",
        unit: "scout",
        bonusType: "attack",
        power: 5000
    },
    
    // 14. Армия: защита (редкий) - горизонтальный Ф Ф Ф Ф
    { 
        id: 14, 
        type: "horizontal", 
        colors: ['purple', 'purple', 'purple', 'purple'],
        letters: ['Ф', 'Ф', 'Ф', 'Ф'],
        length: 4,
        bonusId: 12, // Защита армии +20%
        rarity: "rare", 
        name: "Г - Ф Ф Ф Ф",
        description: "Защита армии +20%",
        unit: "army",
        bonusType: "defense",
        power: 5000
    },
    
    // 15. Армия: здоровье (редкий) - горизонтальный Ж Ж Ж Ж
    { 
        id: 15, 
        type: "horizontal", 
        colors: ['yellow', 'yellow', 'yellow', 'yellow'],
        letters: ['Ж', 'Ж', 'Ж', 'Ж'],
        length: 4,
        bonusId: 13, // Здоровье армии +20%
        rarity: "rare", 
        name: "Г - Ж Ж Ж Ж",
        description: "Здоровье армии +20%",
        unit: "army",
        bonusType: "health",
        power: 5000
    },
    
    // ========== ВЕРТИКАЛЬНЫЕ 4 ЦВЕТА (5 штук) ==========
    
    // 16. Стрелок: атака (редкий) - вертикальный К К К К
    { 
        id: 16, 
        type: "vertical", 
        colors: ['red', 'red', 'red', 'red'],
        letters: ['К', 'К', 'К', 'К'],
        length: 4,
        bonusId: 9, // Атака стрелка +20%
        rarity: "rare", 
        name: "В - К К К К",
        description: "Атака солдата-стрелка +20%",
        unit: "shooter",
        bonusType: "attack",
        power: 5000
    },
    
    // 17. Боец: атака (редкий) - вертикальный Б Б Б Б
    { 
        id: 17, 
        type: "vertical", 
        colors: ['white', 'white', 'white', 'white'],
        letters: ['Б', 'Б', 'Б', 'Б'],
        length: 4,
        bonusId: 6, // Атака бойца +20%
        rarity: "rare", 
        name: "В - Б Б Б Б",
        description: "Атака солдата-бойца +20%",
        unit: "fighter",
        bonusType: "attack",
        power: 5000
    },
    
    // 18. Разведчик: атака (редкий) - вертикальный С С С С
    { 
        id: 18, 
        type: "vertical", 
        colors: ['blue', 'blue', 'blue', 'blue'],
        letters: ['С', 'С', 'С', 'С'],
        length: 4,
        bonusId: 3, // Атака разведчика +20%
        rarity: "rare", 
        name: "В - С С С С",
        description: "Атака солдата-разведчика +20%",
        unit: "scout",
        bonusType: "attack",
        power: 5000
    },
    
    // 19. Армия: защита (редкий) - вертикальный Ф Ф Ф Ф
    { 
        id: 19, 
        type: "vertical", 
        colors: ['purple', 'purple', 'purple', 'purple'],
        letters: ['Ф', 'Ф', 'Ф', 'Ф'],
        length: 4,
        bonusId: 12, // Защита армии +20%
        rarity: "rare", 
        name: "В - Ф Ф Ф Ф",
        description: "Защита армии +20%",
        unit: "army",
        bonusType: "defense",
        power: 5000
    },
    
    // 20. Армия: здоровье (редкий) - вертикальный Ж Ж Ж Ж
    { 
        id: 20, 
        type: "vertical", 
        colors: ['yellow', 'yellow', 'yellow', 'yellow'],
        letters: ['Ж', 'Ж', 'Ж', 'Ж'],
        length: 4,
        bonusId: 13, // Здоровье армии +20%
        rarity: "rare", 
        name: "В - Ж Ж Ж Ж",
        description: "Здоровье армии +20%",
        unit: "army",
        bonusType: "health",
        power: 5000
    }
];

// Вспомогательные функции
function getSoldierName(type) {
    switch(type) {
        case 'scout': return 'солдата-разведчика';
        case 'fighter': return 'солдата-бойца';
        case 'shooter': return 'солдата-стрелка';
        default: return 'солдата';
    }
}

function getUnitName(unit) {
    switch(unit) {
        case 'scout': return 'Разведчик';
        case 'fighter': return 'Боец';
        case 'shooter': return 'Стрелок';
        case 'army': return 'Армия';
        default: return unit;
    }
}

function getTypeName(type) {
    switch(type) {
        case 'attack': return 'Атака';
        case 'defense': return 'Защита';
        case 'health': return 'Здоровье';
        default: return type;
    }
}

function getBonusTypeName(type) {
    switch(type) {
        case 'attack': return 'Атака';
        case 'defense': return 'Защита';
        case 'health': return 'Здоровье';
        default: return type;
    }
}

// Функция для получения мощности комбинации по количеству цветков
function getPowerByLength(length) {
    switch(length) {
        case 3: return 2000;
        case 4: return 5000;        
        default: return 1000;
    }
}

// Единая функция для расчета общей мощности
function calculateTotalPowerForBoard(board) {
    // Проверяем, что placementOptimizer существует
    if (typeof window.placementOptimizer === 'undefined' || 
        typeof window.placementOptimizer.findIntersectingCombinations !== 'function') {
        console.error('placementOptimizer.findIntersectingCombinations не доступна');
        return {
            totalPower: 0,
            combinationsCount: 0,
            uniqueCombinationsCount: 0
        };
    }
    
    const foundCombinations = window.placementOptimizer.findIntersectingCombinations(board);
    let totalPower = 0;
    const uniqueComboIds = new Set();
    
    foundCombinations.forEach(placement => {
        const combo = placement.combo;
        if (!uniqueComboIds.has(combo.id)) {
            uniqueComboIds.add(combo.id);
            const comboPower = combo.power || getPowerByLength(combo.colors.length);
            totalPower += comboPower;
        }
    });
    
    return {
        totalPower,
        combinationsCount: foundCombinations.length,
        uniqueCombinationsCount: uniqueComboIds.size
    };
}

// Функция для получения предустановленной комбинации
function getPresetCombination(soldierType) {
    return presetCombinations[soldierType] || presetCombinations.scout;
}

// Экспортируем константы и функции
window.config = {
    flowerColors,
    bonusData,
    combinations,
    presetCombinations,
    getSoldierName,
    getUnitName,
    getTypeName,
    getBonusTypeName,
    getPowerByLength,
    calculateTotalPowerForBoard,
    getPresetCombination
};