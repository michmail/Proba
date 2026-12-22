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
      m.setAttribute('content', t === 'dark' ? '#1a120b' : '#fbf3df');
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


  /* Муравьи разбегаются от точки нажатия — только декоративный отклик. */
  d.addEventListener('click', function (event) {
    var target = event.target.closest('button, .btn, .icon-btn, [role="button"], input[type="button"], input[type="submit"]');
    if (!target || target.disabled || target.getAttribute('aria-disabled') === 'true' || reduce) return;
    var rect = target.getBoundingClientRect();
    var x = event.clientX || (rect.left + rect.width / 2);
    var y = event.clientY || (rect.top + rect.height / 2);
    for (var i = 0; i < 7; i++) {
      var ant = d.createElement('span');
      ant.className = 'ant-particle';
      ant.style.left = x + 'px'; ant.style.top = y + 'px';
      var angle = (Math.PI * 2 * i / 7) + Math.random() * .35;
      var distance = 24 + Math.random() * 32;
      ant.style.setProperty('--dx', (Math.cos(angle) * distance) + 'px');
      ant.style.setProperty('--dy', (Math.sin(angle) * distance) + 'px');
      ant.style.animationDelay = (Math.random() * 90) + 'ms';
      d.body.appendChild(ant);
      window.setTimeout(function (node) { if (node.parentNode) node.parentNode.removeChild(node); }, 1000, ant);
    }
  });

  /* Перетаскивание 3D-модели управляет именно вращением вокруг X. */
  var antModel = $('.ant3d');
  if (antModel) {
    var y0 = 0, angle0 = 0, angle = 0, dragging = false;
    function setAntAngle(value) {
      angle = Math.max(-65, Math.min(65, value));
      antModel.style.setProperty('--ant-rotate-x', angle + 'deg');
    }
    antModel.addEventListener('pointerdown', function (event) {
      dragging = true; y0 = event.clientY; angle0 = angle;
      antModel.setPointerCapture(event.pointerId); antModel.classList.add('is-dragging');
    });
    antModel.addEventListener('pointermove', function (event) {
      if (dragging) setAntAngle(angle0 + (y0 - event.clientY) * .8);
    });
    function stopAntDrag() { dragging = false; antModel.classList.remove('is-dragging'); }
    antModel.addEventListener('pointerup', stopAntDrag);
    antModel.addEventListener('pointercancel', stopAntDrag);
    antModel.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault(); setAntAngle(angle + (event.key === 'ArrowUp' ? 5 : -5));
      } else if (event.key === 'Home') setAntAngle(0);
    });
  }

})();