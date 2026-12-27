/* Страницы тарифа/оферты/политики/контактов: подстановка адреса сайта и форма оплаты.
   Адрес платежного сервера вписывается в site-config.js: payUrl: '/api/pay' (пока пусто — оплата ещё не подключена). */
(function () {
  'use strict';
  var cfg = window.ALH_CONFIG || {};

  var origin = /^https?:$/.test(location.protocol) ? location.origin : '';
  var els = document.querySelectorAll('[data-site]');
  for (var i = 0; i < els.length; i++) {
    if (!origin) continue;
    els[i].textContent = location.host;
    if (els[i].tagName === 'A') els[i].setAttribute('href', origin + '/');
  }

  var form = document.getElementById('payForm');
  if (!form) return;
  var note = document.getElementById('payNote');
  var btn = document.getElementById('payBtn');

  function show(text, bad) {
    note.textContent = text;
    note.className = 'pay-note' + (bad ? ' bad' : '');
    note.hidden = false;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var email = (form.elements.email.value || '').trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { show('Проверьте адрес email — на него придёт чек и данные доступа.', true); form.elements.email.focus(); return; }
    if (!form.elements.agree.checked) { show('Отметьте согласие с офертой и политикой конфиденциальности.', true); return; }
    var url = cfg.payUrl;
    if (!url) { show('Приём оплаты на сайте подключается. Пока оплатить нельзя — по вопросам напишите на email из раздела «Контакты».', false); return; }
    btn.disabled = true;
    show('Создаём платёж…', false);
    fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email, plan: cfg.subscriptionPlan || '30d', agree: true }) })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (j && j.url) { location.href = j.url; } else { throw new Error('no url'); } })
      .catch(function () { btn.disabled = false; show('Не удалось создать платёж. Попробуйте ещё раз или напишите нам на email.', true); });
  });
})();
