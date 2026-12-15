/* =====================================================================
   Ant Legion Helper — плашка «Добавить на экран Домой».
   Показывается только на телефонах и планшетах, если сайт ещё не установлен.
   После закрытия не появляется 14 дней.
   ===================================================================== */
(function () {
  'use strict';
  var COOLDOWN = 14 * 24 * 3600 * 1000, DELAY = 2500;
  var bar = document.getElementById('pwaBar');
  if (!bar) return;
  var BASE = document.documentElement.getAttribute('data-base') || '';
  var deferred = null, shown = false;

  function key(s) { return 'alh_pwa_' + s; }
  function get(s) { try { return localStorage.getItem(key(s)); } catch (e) { return null; } }
  function set(s, v) { try { localStorage.setItem(key(s), v); } catch (e) {} }

  var ua = navigator.userAgent || '';
  var ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var android = /Android/.test(ua);
  var mobile = ios || android || /Mobi|Windows Phone/.test(ua);
  var standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;

  if (!mobile || standalone || get('installed') === '1') return;
  var last = parseInt(get('dismissed') || '0', 10);
  if (last && Date.now() - last < COOLDOWN) return;

  function build() {
    var logo = '<svg class="logo" viewBox="0 0 64 64" aria-hidden="true"><use href="' + BASE + 'icons.svg#logo"/></svg>';
    var close = '<button class="icon-btn" type="button" id="pwaClose" aria-label="Закрыть"><svg class="i" aria-hidden="true"><use href="' + BASE + 'icons.svg#i-close"/></svg></button>';
    if (ios) {
      bar.innerHTML = '<div class="pwa-row">' + logo +
        '<div class="pwa-text"><p class="pwa-title">Добавьте на экран «Домой»</p>' +
        '<p class="pwa-sub">Нажмите «Поделиться» <svg class="i" aria-hidden="true"><use href="' + BASE + 'icons.svg#i-share"/></svg> внизу экрана → «На экран Домой»</p></div>' + close + '</div>';
    } else {
      bar.innerHTML = '<div class="pwa-row">' + logo +
        '<div class="pwa-text"><p class="pwa-title">Установите Ant Legion Helper</p>' +
        '<p class="pwa-sub" id="pwaSub">Быстрый доступ с экрана телефона, без браузера</p></div>' +
        '<button class="btn btn-sm" type="button" id="pwaInstall">Установить</button>' + close + '</div>';
    }
    var c = document.getElementById('pwaClose');
    if (c) c.addEventListener('click', function () { hide(); set('dismissed', String(Date.now())); });
    var b = document.getElementById('pwaInstall');
    if (b) b.addEventListener('click', install);
  }
  function show() { if (shown) return; shown = true; build(); bar.hidden = false; bar.classList.add('is-on'); }
  function hide() { bar.classList.remove('is-on'); bar.hidden = true; }

  function install() {
    if (!deferred) {
      var sub = document.getElementById('pwaSub'), b = document.getElementById('pwaInstall');
      if (sub) sub.textContent = 'Меню браузера (⋮) → «Добавить на главный экран»';
      if (b) b.style.display = 'none';
      return;
    }
    deferred.prompt();
    deferred.userChoice.then(function (ch) {
      if (ch.outcome === 'accepted') set('installed', '1'); else set('dismissed', String(Date.now()));
      hide(); deferred = null;
    });
  }

  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; });
  window.addEventListener('appinstalled', function () { set('installed', '1'); hide(); });
  setTimeout(show, DELAY);
})();
