/* =====================================================================
   Ant Legion Helper — всплывающие окна.
   Это лёгкая замена Bootstrap Modal с теми же командами, поэтому старый код инструментов
   (bootstrap.Modal.getInstance(el), new bootstrap.Modal(el), .show(), .hide(), событие
   'hidden.bs.modal', кнопки data-bs-dismiss="modal") работает без изменений.
   Подключается на страницах, где есть окна: <script src="../alh-modal.js"></script>
   ===================================================================== */
(function () {
  'use strict';
  if (window.bootstrap && window.bootstrap.Modal && window.bootstrap.Modal.__alh !== true) return; // настоящий Bootstrap уже подключён

  var d = document, root = d.documentElement, stack = [];
  var FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

  function emit(el, name) {
    var ev; try { ev = new CustomEvent(name, { bubbles: true }); } catch (e) { ev = d.createEvent('Event'); ev.initEvent(name, true, false); }
    el.dispatchEvent(ev);
  }
  function lock() { root.classList.add('modal-open'); }
  function unlock() { if (!stack.length) root.classList.remove('modal-open'); }

  function Modal(el) {
    if (!(this instanceof Modal)) return new Modal(el);
    this.el = el; this.timer = null; this.opener = null;
    el._alhModal = this;
  }
  Modal.__alh = true;
  Modal.getInstance = function (el) { return (el && el._alhModal) || null; };
  Modal.getOrCreateInstance = function (el) { return Modal.getInstance(el) || new Modal(el); };

  Modal.prototype.show = function () {
    var el = this.el, self = this;
    if (el.classList.contains('is-open') && el.classList.contains('is-in')) return;
    clearTimeout(this.timer);
    this.opener = d.activeElement;
    el.classList.add('is-open');
    el.removeAttribute('aria-hidden');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('role', 'dialog');
    if (stack.indexOf(this) === -1) stack.push(this);
    lock();
    void el.offsetWidth;            // запустить анимацию
    el.classList.add('is-in');
    var body = el.querySelector('.modal-body'); if (body) body.scrollTop = 0;
    this.timer = setTimeout(function () {
      var f = el.querySelector('[autofocus]') || el.querySelector('.modal-content');
      if (f) { if (!f.hasAttribute('tabindex')) f.setAttribute('tabindex', '-1'); try { f.focus({ preventScroll: true }); } catch (e) {} }
      emit(el, 'shown.bs.modal');
    }, 60);
    return self;
  };

  Modal.prototype.hide = function () {
    var el = this.el, self = this;
    if (!el.classList.contains('is-open')) return;
    clearTimeout(this.timer);
    el.classList.remove('is-in');
    el.setAttribute('aria-hidden', 'true');
    var i = stack.indexOf(this); if (i > -1) stack.splice(i, 1);
    this.timer = setTimeout(function () {
      el.classList.remove('is-open');
      unlock();
      emit(el, 'hidden.bs.modal');
      var o = self.opener; self.opener = null;
      if (o && o.focus && d.body.contains(o) && !stack.length) { try { o.focus({ preventScroll: true }); } catch (e) {} }
    }, 190);
    return self;
  };
  Modal.prototype.toggle = function () { return this.el.classList.contains('is-in') ? this.hide() : this.show(); };

  // кнопки «закрыть», клик по фону, Esc, кнопки с data-bs-toggle="modal"
  d.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest) return;
    var dis = t.closest('[data-bs-dismiss="modal"]');
    if (dis) { var m = dis.closest('.modal'); if (m && m._alhModal) m._alhModal.hide(); return; }
    var tog = t.closest('[data-bs-toggle="modal"][data-bs-target]');
    if (tog) {
      var target = d.querySelector(tog.getAttribute('data-bs-target'));
      if (target) { e.preventDefault(); Modal.getOrCreateInstance(target).show(); }
      return;
    }
    if (t.classList && t.classList.contains('modal') && t._alhModal && t.getAttribute('data-bs-backdrop') !== 'static') t._alhModal.hide();
  });
  d.addEventListener('keydown', function (e) {
    if (!stack.length) return;
    var top = stack[stack.length - 1];
    if (e.key === 'Escape') { e.preventDefault(); top.hide(); return; }
    if (e.key === 'Tab') {                       // фокус не уходит за окно
      var items = [].slice.call(top.el.querySelectorAll(FOCUSABLE)).filter(function (n) { return n.offsetParent !== null; });
      if (!items.length) return;
      var first = items[0], last = items[items.length - 1];
      if (e.shiftKey && (d.activeElement === first || d.activeElement === top.el.querySelector('.modal-content'))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && d.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  window.bootstrap = window.bootstrap || {};
  window.bootstrap.Modal = Modal;
})();
