/* Симулятор наследий — расчёты (без интерфейса; работает и в браузере, и в Node). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.AmberCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  function normalize(r) {
    if (!Array.isArray(r) || r.length !== 5) throw new RangeError('Таблица шансов должна содержать ровно пять качеств');
    var s = 0;
    r = r.map(function (x) {
      x = Number(x);
      return Number.isFinite(x) && x > 0 ? x : 0;
    });
    for (var i = 0; i < r.length; i++) s += r[i];
    return s > 0 ? r.map(function (x) { return x / s * 100; }) : [0, 0, 0, 0, 0];
  }

  function roll(rates, rnd) {
    var r = normalize(rates), x, acc = 0, i;
    if (!r.some(function (value) { return value > 0; })) throw new RangeError('Сумма шансов должна быть больше нуля');
    rnd = typeof rnd === 'function' ? rnd : Math.random;
    x = rnd() * 100;
    for (i = 0; i < r.length; i++) { acc += r[i]; if (x < acc) return i; }
    return r.length - 1;
  }
  // Одна попытка. st = {progress}. Возвращает {q, pity}. Прогресс мифического копится на каждой попытке.
  function pull(st, typeId, data, rnd) {
    var t = data.types.filter(function (x) { return x.id === typeId; })[0];
    if (!t || !data.rates || !Array.isArray(data.rates[typeId]) || data.rates[typeId].length !== 5) throw new RangeError('Неизвестный тип янтаря или некорректная таблица шансов');
    rnd = typeof rnd === 'function' ? rnd : Math.random;
    var current = Number(st.progress);
    current = Number.isFinite(current) ? Math.max(0, Math.min(100, current)) : 0;
    var pity = Number(t.pity);
    pity = Number.isFinite(pity) ? Math.max(0, pity) : 0;
    st.progress = Math.min(100, current + pity);
    if (st.progress >= 100) { st.progress = 0; return { q: 4, pity: true }; }
    var q = roll(data.rates[typeId], rnd);
    if (q === 4) st.progress = 0;
    return { q: q, pity: false };
  }
  // Сколько попыток до качества ≥ goalQ
  function attemptsToGoal(progress, typeId, goalQ, data, rnd, max) {
    var st = { progress: progress }, n = 0; max = max || 100000;
    while (n < max) { n++; if (pull(st, typeId, data, rnd).q >= goalQ) return n; }
    return -1;
  }
  function expectedAttempts(progress, typeId, goalQ, data) {
    var t = data.types.filter(function (x) { return x.id === typeId; })[0];
    if (!t || !data.rates || !Array.isArray(data.rates[typeId]) || data.rates[typeId].length !== 5) return Infinity;
    goalQ = Math.max(0, Math.min(4, Math.floor(Number(goalQ))));
    if (!Number.isFinite(goalQ)) return Infinity;
    var rates;
    try { rates = normalize(data.rates[typeId]); } catch (e) { return Infinity; }
    var success = 0;
    for (var q = goalQ; q < rates.length; q++) success += rates[q] / 100;
    success = Math.max(0, Math.min(1, success));
    var pity = Number(t.pity);
    pity = Number.isFinite(pity) ? Math.max(0, pity) : 0;
    var p = Number(progress);
    p = Number.isFinite(p) ? Math.max(0, Math.min(100, p)) : 0;
    if (success >= 1) return 1;
    var guaranteedAt = pity > 0 ? Math.max(1, Math.ceil((100 - p) / pity - 1e-12)) : Infinity;
    if (!Number.isFinite(guaranteedAt)) return success > 0 ? 1 / success : Infinity;
    if (success <= 0) return guaranteedAt;
    // E[min(geometric(success), guaranteedAt)] = sum of survival
    // probabilities; closed form avoids a 10,000-iteration truncation.
    return -Math.expm1(guaranteedAt * Math.log1p(-success)) / success;
  }
  function estimate(progress, typeId, goalQ, data, rnd, runs) {
    runs = runs || 1000;
    var sum = 0, ok = 0, mx = 0, i;
    for (i = 0; i < runs; i++) {
      var n = attemptsToGoal(progress, typeId, goalQ, data, rnd, 5000);
      if (n > 0) { sum += n; ok++; if (n > mx) mx = n; }
    }
    var exact = expectedAttempts(progress, typeId, goalQ, data);
    return { avg: Number.isFinite(exact) ? exact : -1, max: mx, ok: ok, simulatedAvg: ok ? sum / ok : -1, exact: Number.isFinite(exact) };
  }
  return { normalize: normalize, roll: roll, pull: pull, attemptsToGoal: attemptsToGoal, expectedAttempts: expectedAttempts, estimate: estimate };
});
