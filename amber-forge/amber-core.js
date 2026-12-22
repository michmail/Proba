/* Симулятор наследий — расчёты (без интерфейса; работает и в браузере, и в Node). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.AmberCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  function normalize(r) {
    var s = 0, i; r = r.map(function (x) { x = +x; return x > 0 ? x : 0; });
    for (i = 0; i < r.length; i++) s += r[i];
    return s ? r.map(function (x) { return x / s * 100; }) : [100, 0, 0, 0, 0];
  }
  function roll(rates, rnd) {
    var r = normalize(rates), x = rnd() * 100, acc = 0, i;
    for (i = 0; i < r.length; i++) { acc += r[i]; if (x < acc) return i; }
    return r.length - 1;
  }
  // Одна попытка. st = {progress}. Возвращает {q, pity}. Прогресс мифического копится на каждой попытке.
  function pull(st, typeId, data, rnd) {
    var t = data.types.filter(function (x) { return x.id === typeId; })[0], q, pity = false;
    st.progress = Math.min(100, (st.progress || 0) + (t ? t.pity : 0));
    if (st.progress >= 100) { q = 4; pity = true; st.progress = 0; }
    else { q = roll(data.rates[typeId], rnd); if (q === 4) st.progress = 0; }
    return { q: q, pity: pity };
  }
  // Сколько попыток до качества ≥ goalQ
  function attemptsToGoal(progress, typeId, goalQ, data, rnd, max) {
    var st = { progress: progress }, n = 0; max = max || 100000;
    while (n < max) { n++; if (pull(st, typeId, data, rnd).q >= goalQ) return n; }
    return -1;
  }
  function estimate(progress, typeId, goalQ, data, rnd, runs) {
    runs = runs || 1000; var sum = 0, ok = 0, mx = 0, i;
    for (i = 0; i < runs; i++) { var n = attemptsToGoal(progress, typeId, goalQ, data, rnd, 5000); if (n > 0) { sum += n; ok++; if (n > mx) mx = n; } }
    return { avg: ok ? sum / ok : -1, max: mx, ok: ok };
  }
  return { normalize: normalize, roll: roll, pull: pull, attemptsToGoal: attemptsToGoal, estimate: estimate };
});
