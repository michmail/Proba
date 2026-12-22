/* =====================================================================
   Наследия Ant Legion — данные.
   ВАЖНО: сейчас здесь ДЕМОНСТРАЦИОННЫЕ данные (demo: true). Настоящие 184 наследия и 46 муравьёв
   вписываются в эти же массивы в том же формате — страница подхватит их сама, а жёлтая плашка исчезнет
   (поставьте demo: false).
   Поля наследия: id, name, troop (Боец | Стрелок | Разведчик | Мирный), rarity (0 Обычное … 4 Мифическое),
   kind ('combat' | 'peace'), army ('' | 'малая' | 'средняя' | 'большая'), exclusive (true/false),
   size (бонус к размеру армии: true/false), ant (id муравья или 0), effect (текст эффекта).
   Поля муравья: id, name, troop.
   ===================================================================== */
window.LEGACY_DATA = {
  demo: true,
  troops: ["Боец", "Стрелок", "Разведчик", "Мирный"],
  rarities: ["Обычное", "Хорошее", "Редкое", "Эпическое", "Мифическое"],
  armies: ["малая","средняя","большая"],
  ants: [
    {"id": 1, "name": "Муравей 1", "troop": "Боец"},
    {"id": 2, "name": "Муравей 2", "troop": "Стрелок"},
    {"id": 3, "name": "Муравей 3", "troop": "Разведчик"},
    {"id": 4, "name": "Муравей 4", "troop": "Мирный"},
    {"id": 5, "name": "Муравей 5", "troop": "Боец"},
    {"id": 6, "name": "Муравей 6", "troop": "Стрелок"},
    {"id": 7, "name": "Муравей 7", "troop": "Разведчик"},
    {"id": 8, "name": "Муравей 8", "troop": "Мирный"},
    {"id": 9, "name": "Муравей 9", "troop": "Боец"},
    {"id": 10, "name": "Муравей 10", "troop": "Стрелок"},
    {"id": 11, "name": "Муравей 11", "troop": "Разведчик"},
    {"id": 12, "name": "Муравей 12", "troop": "Мирный"}
  ],
  legacies: [
    {"id": 1, "name": "Стойкость", "troop": "Боец", "rarity": 3, "kind": "combat", "army": "", "exclusive": false, "size": false, "ant": 0, "effect": "Бонус (пример)"},
    {"id": 2, "name": "Ярость", "troop": "Боец", "rarity": 4, "kind": "combat", "army": "малая", "exclusive": false, "size": true, "ant": 0, "effect": "Бонус (пример)"},
    {"id": 3, "name": "Закалка", "troop": "Боец", "rarity": 0, "kind": "combat", "army": "средняя", "exclusive": false, "size": false, "ant": 0, "effect": "Бонус (пример)"},
    {"id": 4, "name": "Натиск", "troop": "Боец", "rarity": 1, "kind": "combat", "army": "большая", "exclusive": false, "size": false, "ant": 0, "effect": "Бонус (пример)"},
    {"id": 5, "name": "Броня", "troop": "Боец", "rarity": 2, "kind": "combat", "army": "", "exclusive": false, "size": true, "ant": 0, "effect": "Бонус (пример)"},
    {"id": 6, "name": "Выносливость", "troop": "Боец", "rarity": 2, "kind": "combat", "army": "малая", "exclusive": true, "size": false, "ant": 7, "effect": "Бонус (пример)"},
    {"id": 7, "name": "Меткость", "troop": "Стрелок", "rarity": 1, "kind": "combat", "army": "", "exclusive": false, "size": false, "ant": 0, "effect": "Бонус (пример)"},
    {"id": 8, "name": "Дальнобойность", "troop": "Стрелок", "rarity": 2, "kind": "combat", "army": "малая", "exclusive": false, "size": true, "ant": 0, "effect": "Бонус (пример)"},
    {"id": 9, "name": "Прицел", "troop": "Стрелок", "rarity": 2, "kind": "combat", "army": "средняя", "exclusive": false, "size": false, "ant": 0, "effect": "Бонус (пример)"},
    {"id": 10, "name": "Залп", "troop": "Стрелок", "rarity": 3, "kind": "combat", "army": "большая", "exclusive": false, "size": false, "ant": 0, "effect": "Бонус (пример)"},
    {"id": 11, "name": "Скорострельность", "troop": "Стрелок", "rarity": 4, "kind": "combat", "army": "", "exclusive": false, "size": true, "ant": 0, "effect": "Бонус (пример)"},
    {"id": 12, "name": "Бдительность", "troop": "Стрелок", "rarity": 0, "kind": "combat", "army": "малая", "exclusive": true, "size": false, "ant": 1, "effect": "Бонус (пример)"},
    {"id": 13, "name": "Скорость", "troop": "Разведчик", "rarity": 2, "kind": "combat", "army": "", "exclusive": false, "size": false, "ant": 0, "effect": "Бонус (пример)"},
    {"id": 14, "name": "Манёвр", "troop": "Разведчик", "rarity": 3, "kind": "combat", "army": "малая", "exclusive": false, "size": true, "ant": 0, "effect": "Бонус (пример)"},
    {"id": 15, "name": "Зоркость", "troop": "Разведчик", "rarity": 4, "kind": "combat", "army": "средняя", "exclusive": false, "size": false, "ant": 0, "effect": "Бонус (пример)"},
    {"id": 16, "name": "Налёт", "troop": "Разведчик", "rarity": 0, "kind": "combat", "army": "большая", "exclusive": false, "size": false, "ant": 0, "effect": "Бонус (пример)"},
    {"id": 17, "name": "Хитрость", "troop": "Разведчик", "rarity": 1, "kind": "combat", "army": "", "exclusive": false, "size": true, "ant": 0, "effect": "Бонус (пример)"},
    {"id": 18, "name": "Тропа", "troop": "Разведчик", "rarity": 2, "kind": "combat", "army": "малая", "exclusive": true, "size": false, "ant": 7, "effect": "Бонус (пример)"},
    {"id": 19, "name": "Сбор", "troop": "Мирный", "rarity": 0, "kind": "peace", "army": "", "exclusive": false, "size": false, "ant": 0, "effect": "Бонус (пример)"},
    {"id": 20, "name": "Запас", "troop": "Мирный", "rarity": 1, "kind": "peace", "army": "", "exclusive": false, "size": false, "ant": 0, "effect": "Бонус (пример)"},
    {"id": 21, "name": "Урожай", "troop": "Мирный", "rarity": 2, "kind": "peace", "army": "", "exclusive": false, "size": false, "ant": 0, "effect": "Бонус (пример)"},
    {"id": 22, "name": "Строительство", "troop": "Мирный", "rarity": 2, "kind": "peace", "army": "", "exclusive": false, "size": false, "ant": 0, "effect": "Бонус (пример)"},
    {"id": 23, "name": "Забота", "troop": "Мирный", "rarity": 3, "kind": "peace", "army": "", "exclusive": false, "size": false, "ant": 0, "effect": "Бонус (пример)"},
    {"id": 24, "name": "Щедрость", "troop": "Мирный", "rarity": 4, "kind": "peace", "army": "", "exclusive": false, "size": false, "ant": 0, "effect": "Бонус (пример)"}
  ]
};
