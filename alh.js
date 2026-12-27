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
      m.setAttribute('content', t === 'dark' ? '#0b0b0e' : '#f7f2e9');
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
      var img = d.createElement('img'); img.className = 'logo'; img.src = BASE + 'IMG_5798.jpeg'; img.alt = 'MIVIX';
      svg.parentNode.replaceChild(img, svg);
    });
    $$('.hero-art .mascot').forEach(function (svg) {
      var img = d.createElement('img'); img.className = 'mascot'; img.src = BASE + 'IMG_5798.jpeg'; img.alt = 'Логотип MIVIX';
      svg.parentNode.replaceChild(img, svg);
    });
    $$('link[rel~="icon"], link[rel="apple-touch-icon"]').forEach(function (link) { link.href = BASE + 'IMG_5798.jpeg'; });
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

})();