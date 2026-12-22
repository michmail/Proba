/* =====================================================================
   Ant Legion Helper — ИИ-помощник сайта (заготовка).
   Подключается на странице инструмента:
     <script src="../ai-helper.js" data-tool="tetra"></script>
   Адрес ИИ-сервера — в site-config.js: window.ALH_CONFIG.ai (пока пусто — кнопка показывает «скоро»).
   Страница может объявить window.ALH_AI_APPLY(ответ) -> {ok, text}: как заполнить инструмент данными ИИ.
   ===================================================================== */
(function () {
  'use strict';
  var script = document.currentScript;
  var TASK = (script && script.getAttribute('data-tool')) || window.ALH_AI_TASK || '';
  var CFG = window.ALH_CONFIG || {};
  var SERVER_TASKS = { tetra: 1, trap: 1, calc: 1, flower: 1 };   // что умеет сервер сейчас
  var NAMES = { tetra: 'Тетрамино', trap: 'Муравьи в ловушке', calc: 'Калькулятор войск', flower: 'Цветочная доска',
    sort: 'Сортировка колб', hex: 'Уничтожение блоков', legacy: 'Наследия', adventures: 'Приключения', amber: 'Симулятор наследий' };
  var HELP = {
    tetra: 'Загрузите скриншот игры: поле 9×9 и три фигуры внизу. ИИ заполнит поле и фигуры, останется нажать ▶.',
    trap: 'Загрузите скриншот игры: поле 5×5. ИИ отметит открытые клетки и режим, подсказка пересчитается.',
    calc: 'Загрузите скриншот экрана обучения или улучшения войск: ИИ впишет уровень, время и стоимость, затем посчитает.',
    flower: 'Загрузите скриншот цветочной доски: ИИ заполнит доску или количество цветов, затем найдёт комбинации.',
    sort: 'Загрузите скриншот колб: ИИ распознает цвета и заполнит колбы.'
  };
  var on = !!(CFG.ai && SERVER_TASKS[TASK]);
  if (!TASK) return;

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function dev() {
    try { var d = localStorage.getItem('alh_ai_dev'); if (!d) { d = 'w' + Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('alh_ai_dev', d); } return d; }
    catch (e) { return 'w-anon'; }
  }

  // ---------- сжатие снимка ----------
  function shrink(file, maxSide, q) {
    return new Promise(function (ok, no) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var k = Math.min(1, maxSide / Math.max(im.width, im.height));
        var c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        ok(c.toDataURL('image/jpeg', q).split(',')[1]);
      };
      im.onerror = function () { URL.revokeObjectURL(url); no(new Error('Не удалось открыть картинку')); };
      im.src = url;
    });
  }

  // ---------- запрос к серверу ----------
  function ask(b64) {
    var ctl = new AbortController(), timer = setTimeout(function () { ctl.abort(); }, 60000);
    var h = { 'content-type': 'application/json', 'x-device': dev() };
    if (CFG.aiToken) h.authorization = 'Bearer ' + CFG.aiToken;
    return fetch(CFG.ai, { method: 'POST', headers: h, signal: ctl.signal,
      body: JSON.stringify({ v: 1, task: TASK, fmt: 'data', goal: 'auto', step: 1, recent: [], image: b64 }) })
      .then(function (r) { clearTimeout(timer); return r.text().then(function (t) { var j = null; try { j = JSON.parse(t); } catch (e) {} return { code: r.status, json: j }; }); })
      .catch(function (e) { clearTimeout(timer); throw e; });
  }
  function httpMsg(r) {
    var c = r.code, j = r.json || {};
    if (c === 401 || c === 403) return 'Доступ к ИИ закрыт (нужен токен).';
    if (c === 402 || c === 429) return 'Лимит ИИ исчерпан. Попробуйте позже.';
    if (c >= 500) return (j.message || 'ИИ сейчас не отвечает') + (j.detail ? ' (' + j.detail + ')' : '');
    return j.message || ('Сервер ответил кодом ' + c);
  }

  // ---------- встроенный заполнитель для калькулятора (через поля страницы) ----------
  function setVal(id, v) {
    var e = document.getElementById(id); if (!e || v == null || v === '' || isNaN(Number(v))) return false;
    e.value = String(v); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return true;
  }
  function applyCalc(r) {
    var done = [];
    var tmap = { fighter: 'fighter', 'боец': 'fighter', archer: 'archer', shooter: 'archer', 'стрелок': 'archer', scout: 'scout', 'разведчик': 'scout', carrier: 'carrier', 'носильщик': 'carrier' };
    var tt = tmap[String(r.troop || '').toLowerCase()];
    var sel = document.getElementById('troopType');
    if (tt && sel) { sel.value = tt; sel.dispatchEvent(new Event('change', { bubbles: true })); done.push('тип войск'); }
    var mode = r.mode === 'buff' ? 'buff' : r.mode === 'time' ? 'time' : '';
    if (mode) { var mb = document.querySelector('.buff-mode-btn[data-mode="' + mode + '"]'); if (mb) mb.click(); }
    var tier = parseInt(r.tier, 10);
    if (tier >= 1 && tier <= 13) { var tb = document.querySelector('#tierButtons .buff-tier-btn[data-tier="' + tier + '"]'); if (tb) { tb.click(); done.push('Т' + tier); } }
    if (setVal('buildTime', r.buildTimeSec)) done.push('время');
    if (setVal('foodCost', r.food)) done.push('пища');
    if (setVal('leavesCost', r.leaves)) done.push('листья');
    if (setVal('waterCost', r.water)) done.push('вода');
    if (setVal('mushroomsCost', r.mushrooms)) done.push('грибы');
    if (setVal('speedupHours', r.speedupHours)) done.push('ускорения');
    if (setVal('powerBuff', r.powerBuff)) done.push('мощь баффа');
    var btn = document.getElementById('calculateBtn'); if (btn) btn.click();
    return done.length ? { ok: true, text: 'Заполнено: ' + done.join(', ') + '. Проверьте значения и нажмите «Рассчитать», если нужно.' }
                       : { ok: false, text: 'ИИ не нашёл на скриншоте нужных данных. Откройте экран с временем и стоимостью обучения.' };
  }

  function applyData(j) {
    if (typeof window.ALH_AI_APPLY === 'function') return window.ALH_AI_APPLY(j);
    if (TASK === 'calc') return applyCalc(j);
    return { ok: false, text: 'Эта страница пока не умеет принимать ответ ИИ.' };
  }

  // ---------- окно ----------
  var fab = el('button', 'alh-ai-fab', '<svg class="i" aria-hidden="true"><use href="' + (document.documentElement.getAttribute('data-base') || '') + 'icons.svg#i-spark"/></svg><span>' + (on ? 'ИИ-помощник' : 'ИИ · скоро') + '</span>');
  fab.type = 'button'; if (!on) fab.setAttribute('data-off', '1');
  fab.setAttribute('aria-label', 'ИИ-помощник');
  var back = el('div', 'alh-ai-back'); back.setAttribute('role', 'dialog'); back.setAttribute('aria-modal', 'true');
  var box = el('div', 'alh-ai-box');
  var x = el('button', 'alh-ai-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Закрыть');
  var title = el('h3', '', 'ИИ-помощник · ' + (NAMES[TASK] || ''));
  var info = el('p', '', on ? (HELP[TASK] || '') : 'ИИ-помощник скоро появится. Инструмент уже работает и без него.');
  var drop = el('label', 'alh-ai-drop', 'Выберите скриншот, перетащите его сюда или вставьте из буфера (Ctrl+V)');
  var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; drop.appendChild(inp);
  var prev = el('img', 'alh-ai-prev'); prev.alt = 'Скриншот';
  var go = el('button', 'btn', 'Распознать'); go.type = 'button'; go.disabled = true;
  var clr = el('button', 'btn btn-ghost', 'Закрыть'); clr.type = 'button';
  var row = el('div', 'alh-ai-row'); row.appendChild(go); row.appendChild(clr);
  var st = el('div', 'alh-ai-st'); st.setAttribute('role', 'status');
  var det = el('details', 'alh-ai-det', '<summary>Что ответил ИИ</summary><pre></pre>'); det.style.display = 'none';
  var note = el('p', 'alh-ai-note', 'Снимок отправляется на ИИ-сервер, обрабатывается и нигде не хранится. ИИ может ошибаться — проверьте результат.');
  box.appendChild(x); box.appendChild(title); box.appendChild(info);
  if (on) { box.appendChild(drop); box.appendChild(prev); box.appendChild(row); box.appendChild(st); box.appendChild(det); box.appendChild(note); }
  else { var c2 = el('div', 'alh-ai-row'); var cc = el('button', 'btn', 'Понятно'); cc.type = 'button'; cc.onclick = close; c2.appendChild(cc); box.appendChild(c2); }
  back.appendChild(box);

  var file = null;
  function open() { back.classList.add('on'); }
  function close() { back.classList.remove('on'); }
  function setFile(f) {
    if (!f || !/^image\//.test(f.type)) { say('Нужна картинка (PNG или JPG).', 'err'); return; }
    file = f; prev.src = URL.createObjectURL(f); prev.style.display = 'block'; go.disabled = false; say('', '');
  }
  function say(t, cls) { st.textContent = t; st.className = 'alh-ai-st' + (cls ? ' ' + cls : ''); }
  function raw(j) { det.style.display = j ? '' : 'none'; if (j) det.querySelector('pre').textContent = JSON.stringify(j, null, 1); }

  fab.addEventListener('click', open);
  x.addEventListener('click', close); clr.addEventListener('click', close);
  back.addEventListener('click', function (e) { if (e.target === back) close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  if (on) {
    inp.addEventListener('change', function () { setFile(inp.files && inp.files[0]); });
    ['dragover', 'dragenter'].forEach(function (n) { drop.addEventListener(n, function (e) { e.preventDefault(); drop.classList.add('drag'); }); });
    ['dragleave', 'drop'].forEach(function (n) { drop.addEventListener(n, function (e) { e.preventDefault(); drop.classList.remove('drag'); }); });
    drop.addEventListener('drop', function (e) { setFile(e.dataTransfer && e.dataTransfer.files[0]); });
    document.addEventListener('paste', function (e) {
      if (!back.classList.contains('on')) return;
      var it = e.clipboardData && e.clipboardData.files; if (it && it[0]) setFile(it[0]);
    });
    go.addEventListener('click', function () {
      if (!file) return;
      go.disabled = true; raw(null); say('ИИ думает… обычно 5–15 секунд', '');
      shrink(file, 1280, 0.78).then(ask).then(function (r) {
        var j = r.json; raw(j);
        if (r.code !== 200 || !j) { say(httpMsg(r), 'err'); return; }
        if (j.kind === 'reading') {
          var res = applyData(j) || { ok: false, text: 'Не удалось применить ответ.' };
          say(res.text, res.ok ? 'ok' : 'err');
          if (res.ok) setTimeout(close, 1800);
        } else if (j.kind === 'actions') say('Сервер прислал подсказки для приложения, а не данные. Нужно обновить ИИ-сервер.', 'err');
        else say(j.message || 'ИИ не смог разобрать снимок. Откройте нужный экран игры и повторите.', j.kind === 'done' ? 'ok' : 'err');
      }).catch(function (e) {
        say(e && e.name === 'AbortError' ? 'ИИ не ответил за 60 секунд. Попробуйте ещё раз.' : 'Нет связи с ИИ-сервером. Проверьте интернет и повторите.', 'err');
      }).then(function () { go.disabled = !file; });
    });
  }
  function mount() { document.body.appendChild(fab); document.body.appendChild(back); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
  window.ALH_AI = { task: TASK, enabled: on, open: open, close: close };
})();
