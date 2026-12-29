(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ScorpionCore = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  function plan(currentLevel, targetLevel, available, conversion) {
    var from = Math.floor(Number(currentLevel));
    var to = Math.floor(Number(targetLevel));
    if (!Number.isFinite(from) || !Number.isFinite(to) || from < 1 || to > 10 || to <= from) {
      throw new RangeError('Некорректный диапазон уровней скорпиона');
    }
    var required = 0;
    for (var level = from; level < to; level++) {
      var value = Number(conversion[level]);
      if (!Number.isFinite(value) || value <= 0) throw new RangeError('Нет коэффициента компонента уровня ' + level);
      required += 3 * value;
    }
    var totalAvailable = 0;
    var normalized = {};
    for (var lv = 1; lv < to; lv++) {
      var qty = Math.max(0, Math.floor(Number(available && available[lv]) || 0));
      normalized[lv] = qty;
      totalAvailable += qty * Number(conversion[lv]);
    }
    var remaining = required;
    var usedComponents = {};
    var usedGreen = 0;
    for (var pick = to - 1; pick >= 1 && remaining > 0; pick--) {
      var count = normalized[pick] || 0;
      var greenValue = Number(conversion[pick]);
      if (!count || !greenValue) continue;
      var used = Math.min(count, Math.ceil(remaining / greenValue));
      if (used > 0) {
        usedComponents[pick] = used;
        var contribution = used * greenValue;
        usedGreen += contribution;
        remaining = Math.max(0, remaining - contribution);
      }
    }
    return {
      totalRequired: required,
      totalAvailable: totalAvailable,
      usedComponents: usedComponents,
      usedGreen: usedGreen,
      missing: Math.max(0, required - usedGreen),
      surplus: Math.max(0, usedGreen - required),
      enough: usedGreen >= required
    };
  }
  return { plan: plan };
});
