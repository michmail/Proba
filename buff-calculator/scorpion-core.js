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

    var normalized = {};
    var totalAvailable = 0;
    var maxDenomination = 0;
    for (var lv = 1; lv < to; lv++) {
      var greenValue = Number(conversion[lv]);
      if (!Number.isFinite(greenValue) || greenValue <= 0) throw new RangeError('Нет коэффициента компонента уровня ' + lv);
      var qty = Math.max(0, Math.floor(Number(available && available[lv]) || 0));
      normalized[lv] = qty;
      totalAvailable += qty * greenValue;
      if (qty > 0) maxDenomination = Math.max(maxDenomination, greenValue);
    }

    var usedComponents = {};
    var usedGreen = 0;

    if (totalAvailable < required) {
      for (var low = 1; low < to; low++) {
        if (normalized[low] > 0) usedComponents[low] = normalized[low];
      }
      usedGreen = totalAvailable;
    } else {
      // Bounded knapsack: choose the smallest green-equivalent total that
      // reaches the target; on ties, use the fewest components.
      var cap = Math.min(totalAvailable, required + maxDenomination - 1);
      var groups = [];
      for (var levelGroup = 1; levelGroup < to; levelGroup++) {
        var denomination = Number(conversion[levelGroup]);
        var remainingCount = Math.min(normalized[levelGroup] || 0, Math.floor(cap / denomination));
        var chunk = 1;
        while (remainingCount > 0) {
          var take = Math.min(chunk, remainingCount);
          groups.push({ level: levelGroup, count: take, weight: take * denomination });
          remainingCount -= take;
          chunk *= 2;
        }
      }

      var dp = new Float64Array(cap + 1);
      dp.fill(Infinity);
      dp[0] = 0;
      var choices = [];
      for (var g = 0; g < groups.length; g++) {
        var group = groups[g];
        var next = dp.slice();
        var chosen = new Uint8Array(cap + 1);
        for (var sum = 0; sum + group.weight <= cap; sum++) {
          if (dp[sum] === Infinity) continue;
          var nextSum = sum + group.weight;
          var nextCount = dp[sum] + group.count;
          if (nextCount < next[nextSum]) {
            next[nextSum] = nextCount;
            chosen[nextSum] = 1;
          }
        }
        choices.push(chosen);
        dp = next;
      }

      var bestSum = -1;
      for (var candidate = required; candidate <= cap; candidate++) {
        if (dp[candidate] !== Infinity) {
          bestSum = candidate;
          break;
        }
      }

      if (bestSum >= 0) {
        var cursor = bestSum;
        for (var back = groups.length - 1; back >= 0; back--) {
          if (choices[back][cursor]) {
            var picked = groups[back];
            usedComponents[picked.level] = (usedComponents[picked.level] || 0) + picked.count;
            cursor -= picked.weight;
          }
        }
        usedGreen = bestSum;
      } else {
        // Defensive fallback; should not occur when totalAvailable >= required.
        for (var fallback = 1; fallback < to; fallback++) {
          if (normalized[fallback] > 0) usedComponents[fallback] = normalized[fallback];
        }
        usedGreen = totalAvailable;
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
