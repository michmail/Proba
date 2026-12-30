/* =====================================================================
   Ant Legion Helper — общий скрипт интерфейса (на каждой странице).
   Тема, меню, шапка, прогресс прокрутки, появление блоков, счётчики, ссылки из site-config.js.
   Без внешних библиотек.
   ===================================================================== */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var BASE = root.getAttribute('data-base') || '';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); }

  /* ---------- Тема ---------- */
  var KEY = 'alh-theme';
  var themeBtn = $('#themeBtn');
  function sysTheme() { return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; }
  function curTheme() { return root.dataset.theme || sysTheme(); }
  function paintTheme() {
    var t = curTheme();
    $$('meta[name="theme-color"]').forEach(function (m) {
      m.removeAttribute('media');
      m.setAttribute('content', t === 'dark' ? '#090809' : '#f7f3ed');
    });
    if (themeBtn) {
      themeBtn.setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false');
      themeBtn.setAttribute('aria-label', t === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему');
    }
  }
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = curTheme() === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next;
      try { localStorage.setItem(KEY, next); } catch (e) {}
      paintTheme();
    });
  }
  try {
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
      var saved = null; try { saved = localStorage.getItem(KEY); } catch (e) {}
      if (!saved) paintTheme();
    });
  } catch (e) {}
  paintTheme();

  /* ---------- Меню «Инструменты» (компьютер) ---------- */
  var menus = $$('.has-menu');
  function closeMenus(except) {
    menus.forEach(function (m) {
      if (m === except) return;
      m.classList.remove('is-open');
      var b = $('[data-menu]', m); if (b) b.setAttribute('aria-expanded', 'false');
    });
  }
  menus.forEach(function (m) {
    var b = $('[data-menu]', m);
    if (!b) return;
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = !m.classList.contains('is-open');
      closeMenus(open ? m : null);
      m.classList.toggle('is-open', open);
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });
  d.addEventListener('click', function (e) { if (!e.target.closest || !e.target.closest('.has-menu')) closeMenus(); });
  d.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    closeMenus(); closeMobile();
  });

  /* ---------- Мобильное меню ---------- */
  var burger = $('#burger'), mobile = $('#mobileMenu');
  function setBurgerIcon(open) {
    var use = burger && $('use', burger);
    if (use) use.setAttribute('href', BASE + 'icons.svg#' + (open ? 'i-close' : 'i-menu'));
    if (burger) burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  }
  function closeMobile() {
    if (!mobile || !mobile.classList.contains('is-open')) return;
    mobile.classList.remove('is-open');
    burger.setAttribute('aria-expanded', 'false');
    setBurgerIcon(false);
  }
  if (burger && mobile) {
    burger.addEventListener('click', function () {
      var open = !mobile.classList.contains('is-open');
      mobile.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      setBurgerIcon(open);
    });
    $$('a[href^="#"], a[href="./"]', mobile).forEach(function (a) { a.addEventListener('click', closeMobile); });
    var subBtn = $('[data-sub]', mobile), sub = $('#mobileSub');
    if (subBtn && sub) subBtn.addEventListener('click', function () {
      var open = !sub.classList.contains('is-open');
      sub.classList.toggle('is-open', open);
      subBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      var chev = $('.chev', subBtn); if (chev) chev.style.transform = open ? 'rotate(180deg)' : '';
    });
    window.addEventListener('resize', function () { if (window.innerWidth >= 900) closeMobile(); });
  }

  /* ---------- Шапка и полоса прокрутки ---------- */
  var nav = $('#nav'), bar = $('#scrollProgress'), ticking = false;
  function onScroll() {
    ticking = false;
    var y = window.scrollY || root.scrollTop;
    if (nav) nav.classList.toggle('is-scrolled', y > 8);
    if (bar) {
      var h = root.scrollHeight - window.innerHeight;
      bar.style.width = (h > 0 ? Math.min(100, y / h * 100) : 0) + '%';
    }
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* ---------- Появление блоков ---------- */
  var reveals = $$('.reveal');
  function showAll() { reveals.forEach(function (el) { el.classList.add('is-in'); }); }
  if (!('IntersectionObserver' in window) || reduce) { showAll(); }
  else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
    reveals.forEach(function (el) { io.observe(el); });
    setTimeout(showAll, 3000);   // страховка: контент не должен остаться невидимым
  }

  /* ---------- Счётчики ---------- */
  function countUp(el) {
    var to = parseInt(el.getAttribute('data-count'), 10) || 0, t0 = performance.now(), dur = 1100;
    (function tick(now) {
      var k = Math.min((now - t0) / dur, 1), e = 1 - Math.pow(1 - k, 3);
      el.textContent = String(Math.round(to * e));
      if (k < 1) requestAnimationFrame(tick);
    })(t0);
  }
  var counters = $$('[data-count]');
  if (counters.length && 'IntersectionObserver' in window && !reduce) {
    var io2 = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { countUp(en.target); io2.unobserve(en.target); } });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { io2.observe(el); });
  }

  /* ---------- Подсветка карточек за курсором (только мышь) ---------- */
  $$('.tool').forEach(function (el) {
    el.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* ---------- Ссылки из site-config.js ---------- */
  var C = window.ALH_CONFIG || {};
  function okUrl(u) { return typeof u === 'string' && /^https:\/\/[^\s]+$/.test(u); }
  if (okUrl(C.vk)) {
    $$('[data-link="vk"]').forEach(function (a) {
      a.setAttribute('href', C.vk);
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener noreferrer');
      a.removeAttribute('aria-disabled');
      a.removeAttribute('role');
      var on = a.getAttribute('data-label-on'), lab = $('[data-label]', a);
      if (on && lab) lab.textContent = on;
    });
    $$('[data-link-wrap="vk"]').forEach(function (w) { w.hidden = false; });
  }


  /* Горизонтальное вращение исходного маскота вокруг оси Y. */
  var antModel = $('.ant3d');
  if (antModel) {
    var x0 = 0, angle0 = -9, angle = -9, dragging = false;
    function setAntAngle(value) {
      angle = Math.max(-48, Math.min(48, value));
      antModel.style.setProperty('--ant-rotate-y', angle + 'deg');
    }
    antModel.addEventListener('pointerdown', function (event) {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      dragging = true; x0 = event.clientX; angle0 = angle;
      if (antModel.setPointerCapture) antModel.setPointerCapture(event.pointerId);
      antModel.classList.add('is-dragging');
    });
    antModel.addEventListener('pointermove', function (event) {
      if (dragging) setAntAngle(angle0 + (event.clientX - x0) * .55);
    });
    function stopAntDrag() { dragging = false; antModel.classList.remove('is-dragging'); }
    antModel.addEventListener('pointerup', stopAntDrag);
    antModel.addEventListener('pointercancel', stopAntDrag);
    antModel.addEventListener('lostpointercapture', stopAntDrag);
    antModel.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault(); setAntAngle(angle + (event.key === 'ArrowRight' ? 6 : -6));
      } else if (event.key === 'Home') {
        event.preventDefault(); setAntAngle(-9);
      }
    });
  }


  /* VI-MIX: build a real extruded 3D logo from the original transparent artwork. */
  (function buildHeroLogo3D() {
    var model = $('.hero-logo-3d');
    if (!model || model.dataset.depthBuilt === 'true') return;
    var front = $('.mascot', model);
    if (!front) return;
    var depth = 22;
    model.dataset.depthBuilt = 'true';
    model.style.setProperty('--logo-depth', depth + 'px');
    for (var i = 1; i <= depth; i++) {
      var side = front.cloneNode(false);
      side.removeAttribute('alt');
      side.setAttribute('aria-hidden', 'true');
      side.className = 'logo-depth';
      side.style.setProperty('--slice-z', '-' + i + 'px');
      side.style.setProperty('--slice-shade', String(.34 + .22 * (i / depth)));
      model.insertBefore(side, front);
    }
    var back = front.cloneNode(false);
    back.removeAttribute('alt');
    back.setAttribute('aria-hidden', 'true');
    back.className = 'logo-back';
    model.appendChild(back);
  })();

  /* MIVIX brand and metadata */
  (function applyMivix() {
    var walker = d.createTreeWalker(d.body, NodeFilter.SHOW_TEXT, null), nodes = [], n;
    while ((n = walker.nextNode())) {
      var p = n.parentElement;
      if (p && !/^(SCRIPT|STYLE|NOSCRIPT)$/.test(p.tagName)) nodes.push(n);
    }
    nodes.forEach(function (node) {
      node.nodeValue = node.nodeValue.replace(/Ant Legion Helper/g, 'MIVIX').replace(/ANT LEGION HELPER/g, 'MIVIX').replace(/Ant Helper/g, 'MIVIX').replace(/2025–2026/g, '2026–2027');
    });
    if (d.title) d.title = d.title.replace(/Ant Legion Helper/g, 'MIVIX');
    $$('meta').forEach(function (m) {
      if (m.content) m.content = m.content.replace(/Ant Legion Helper/g, 'MIVIX').replace(/ANT LEGION HELPER/g, 'MIVIX').replace(/2025–2026/g, '2026–2027');
      if (m.getAttribute('property') === 'og:site_name' || m.name === 'apple-mobile-web-app-title') m.content = 'MIVIX';
    });
    $$('*').forEach(function (el) {
      Array.prototype.slice.call(el.attributes || []).forEach(function (a) {
        if (/Ant Legion Helper|ANT LEGION HELPER|2025–2026/.test(a.value)) {
          el.setAttribute(a.name, a.value.replace(/Ant Legion Helper/g, 'MIVIX').replace(/ANT LEGION HELPER/g, 'MIVIX').replace(/2025–2026/g, '2026–2027'));
        }
      });
    });
    $$('svg.logo').forEach(function (svg) {
      var img = d.createElement('img'); img.className = 'logo'; img.src = BASE + '6D34613C-6844-40DC-8A34-581895D93165.png?v=20261230-logo5'; img.alt = 'MIVIX'; img.decoding = 'async'; img.loading = 'eager'; img.fetchPriority = 'high';
      svg.parentNode.replaceChild(img, svg);
    });
    $('.hero-art .mascot').forEach(function (source) {
      var img = d.createElement('img');
      img.className = 'mascot';
      img.src = BASE + '6D34613C-6844-40DC-8A34-581895D93165.png?v=20261230-logo3d';
      img.alt = 'Объёмный 3D-логотип VI-MIX';
      img.decoding = 'async'; img.loading = 'eager'; img.fetchPriority = 'high';
      source.parentNode.replaceChild(img, source);
      var wrap = d.createElement('div');
      wrap.className = 'hero-logo-3d';
      img.parentNode.insertBefore(wrap, img);
      wrap.appendChild(img);
      for (var layer = 18; layer >= 1; layer--) {
        var side = d.createElement('img');
        side.className = 'logo-depth';
        side.src = img.src; side.alt = '';
        side.setAttribute('aria-hidden', 'true');
        side.decoding = 'async'; side.loading = 'eager';
        side.style.transform = 'translateZ(' + (-layer * 1.15) + 'px)';
        side.style.filter = 'brightness(' + (0.25 + (layer / 18) * 0.18) + ') saturate(.85)';
        wrap.insertBefore(side, img);
      }
    });
    $$('link[rel~="icon"], link[rel="apple-touch-icon"]').forEach(function (link) { link.href = BASE + '6D34613C-6844-40DC-8A34-581895D93165.png?v=20261230-logo5'; });
  })();

  (function cookieConsent() {
    var key = 'mivix-cookie-consent-v1';
    try { if (localStorage.getItem(key)) return; } catch (e) {}
    function build() {
      if (!d.body || d.querySelector('.mivix-cookie')) return;
      var panel = d.createElement('section');
      panel.className = 'mivix-cookie';
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-label', 'Настройки cookie');
      panel.innerHTML = '<div class="mivix-cookie-copy"><strong>Ваши настройки конфиденциальности</strong><p>MIVIX использует необходимые данные браузера для работы настроек и сохранения выбранной темы. Аналитические и рекламные cookie не включены. Подробнее — в <a href="' + BASE + 'privacy/">политике конфиденциальности</a>.</p></div><div class="mivix-cookie-actions"><button type="button" class="mivix-cookie-necessary">Только необходимые</button><button type="button" class="mivix-cookie-accept">Принять</button></div>';
      d.body.appendChild(panel);
      function save(value) {
        try { localStorage.setItem(key, value); } catch (e) {}
        panel.classList.add('is-closing');
        setTimeout(function () { if (panel.parentNode) panel.parentNode.removeChild(panel); }, 220);
      }
      $('.mivix-cookie-necessary', panel).addEventListener('click', function () { save('necessary'); });
      $('.mivix-cookie-accept', panel).addEventListener('click', function () { save('accepted'); });
    }
    if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', build);
    else build();
  })();


  /* ---------- Единый поиск по разделам MIVIX ---------- */
  (function initMivixSearch() {
    var navIn = $('.nav-in');
    if (!navIn || $('.mivix-search-trigger', navIn)) return;
    var items = [
      { title:'Калькулятор постройки войск', path:'buff-calculator/', desc:'Расчёт ресурсов, времени и ускорений', keys:'войска калькулятор ресурсы ускорения' },
      { title:'Мудрость муравьёв: Тетрамино', path:'tetramino/', desc:'Поле 9×9, фигуры и подсказки ходов', keys:'тетрис тетрамино головоломка поле' },
      { title:'Муравьи в ловушке', path:'trap/', desc:'Тактическая головоломка с уровнями', keys:'ловушка игра тактика' },
      { title:'Цветочная доска', path:'flower-board/', desc:'Цветы, комбинации и игровые бонусы', keys:'цветы цветочная доска комбинации' },
      { title:'Наследия Ant Legion', path:'legacy/', desc:'Справочник наследий и муравьёв', keys:'наследия справочник ant legion' },
      { title:'Подбор отряда', path:'adventures/', desc:'Состав отряда и рекомендации', keys:'отряд подбор приключения' },
      { title:'Сортировка колб', path:'sortirovka/', desc:'Логическая игра с цветами и колбами', keys:'сортировка колбы бутылки' },
      { title:'Уничтожение блоков', path:'hex/', desc:'Головоломка с шестигранным полем', keys:'блоки hex шестигранник' },
      { title:'Симулятор получения наследий', path:'amber-forge/', desc:'Вероятности и расчёт попыток', keys:'симулятор янтарь шанс вероятность' },
      { title:'События Ant Legion', path:'events/', desc:'Календарь и информация об игровых событиях', keys:'ивенты события календарь' },
      { title:'Подписка и тарифы', path:'tarif/', desc:'Доступ MIVIX на 30 дней', keys:'оплата токен тариф подписка' },
      { title:'Скачать приложение', path:'download/', desc:'Установка приложения MIVIX', keys:'apk скачать android приложение' }
    ];
    var trigger = d.createElement('button');
    trigger.type = 'button';
    trigger.className = 'mivix-search-trigger';
    trigger.setAttribute('aria-label', 'Поиск по MIVIX');
    trigger.innerHTML = '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"></circle><path d="m16 16 5 5"></path></svg><span>Поиск</span>';
    var themeButton = $('#themeBtn');
    navIn.insertBefore(trigger, themeButton || $('#burger') || null);

    var overlay = d.createElement('div');
    overlay.className = 'mivix-search-overlay';
    overlay.hidden = true;
    overlay.innerHTML = '<section class="mivix-search-dialog" role="dialog" aria-modal="true" aria-labelledby="mivixSearchTitle"><div class="mivix-search-head"><strong id="mivixSearchTitle">Поиск по MIVIX</strong><button class="mivix-search-close" type="button" aria-label="Закрыть поиск">×</button></div><div class="mivix-search-field-wrap"><input class="mivix-search-field" type="search" autocomplete="off" placeholder="Например: тетрамино, цветы, подписка" aria-label="Что найти на сайте"></div><div class="mivix-search-hint">Введите название инструмента или ключевое слово · Esc — закрыть</div><div class="mivix-search-results" role="list"></div></section>';
    d.body.appendChild(overlay);
    var field = $('.mivix-search-field', overlay);
    var results = $('.mivix-search-results', overlay);
    var closeButton = $('.mivix-search-close', overlay);
    function drawResults(query) {
      var q = String(query || '').trim().toLocaleLowerCase('ru');
      var found = items.filter(function (item) {
        return !q || (item.title + ' ' + item.desc + ' ' + item.keys).toLocaleLowerCase('ru').indexOf(q) !== -1;
      });
      if (!q) found = found.slice(0, 7);
      results.innerHTML = '';
      if (!found.length) {
        var empty = d.createElement('div');
        empty.className = 'mivix-search-empty';
        empty.textContent = 'Ничего не найдено. Попробуйте другое название.';
        results.appendChild(empty);
        return;
      }
      found.forEach(function (item) {
        var link = d.createElement('a');
        link.className = 'mivix-search-result';
        link.href = BASE + item.path;
        link.setAttribute('role', 'listitem');
        var icon = d.createElement('span');
        icon.className = 'mivix-search-result-icon';
        icon.textContent = '✦';
        var copy = d.createElement('span');
        copy.className = 'mivix-search-result-copy';
        var title = d.createElement('strong');
        title.textContent = item.title;
        var desc = d.createElement('small');
        desc.textContent = item.desc;
        copy.append(title, desc);
        link.append(icon, copy);
        results.appendChild(link);
      });
    }
    function openSearch() {
      overlay.hidden = false;
      field.value = '';
      drawResults('');
      root.classList.add('mivix-search-open');
      window.requestAnimationFrame(function () { field.focus(); });
    }
    function closeSearch() {
      overlay.hidden = true;
      root.classList.remove('mivix-search-open');
      trigger.focus();
    }
    trigger.addEventListener('click', openSearch);
    closeButton.addEventListener('click', closeSearch);
    overlay.addEventListener('click', function (event) { if (event.target === overlay) closeSearch(); });
    field.addEventListener('input', function () { drawResults(field.value); });
    field.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') {
        var first = $('.mivix-search-result', results);
        if (first) first.click();
      }
    });
    d.addEventListener('keydown', function (event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (overlay.hidden) openSearch(); else closeSearch();
      } else if (event.key === 'Escape' && !overlay.hidden) {
        closeSearch();
      }
    });
  })();


})();