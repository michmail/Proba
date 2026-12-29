(function () {
  'use strict';
  var form = document.getElementById('supportForm');
  if (!form) return;
  var cfg = window.ALH_CONFIG || {};
  var amount = document.getElementById('supportAmount');
  var email = document.getElementById('supportEmail');
  var agree = form.querySelector('input[name="agree"]');
  var button = document.getElementById('supportBtn');
  var note = document.getElementById('supportNote');

  function message(text, isError) {
    note.hidden = !text;
    note.textContent = text || '';
    note.setAttribute('data-state', isError ? 'error' : 'info');
  }

  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    message('', false);
    if (!amount.value || !amount.checkValidity()) { amount.reportValidity(); return; }
    if (!email.value || !email.checkValidity()) { email.reportValidity(); return; }
    if (!agree.checked) { message('Подтвердите условия поддержки.', true); return; }
    if (!cfg.payUrl || !/^https:\/\//.test(cfg.payUrl)) {
      message('Приём платежей пока не настроен.', true);
      return;
    }
    var endpoint;
    try {
      endpoint = new URL(cfg.payUrl);
      endpoint.pathname = endpoint.pathname.replace(/\/api\/payments\/create\/?$/, '/api/support/create');
      endpoint.search = '';
      if (!/\/api\/support\/create$/.test(endpoint.pathname)) throw new Error('api');
    } catch (e) {
      message('Не удалось определить адрес платёжного сервиса.', true);
      return;
    }
    button.disabled = true;
    button.textContent = 'Создаём платёж…';
    try {
      var response = await fetch(endpoint.toString(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: amount.value, email: email.value.trim(), agree: true })
      });
      var data = await response.json();
      if (!response.ok || !data.confirmationUrl || !data.orderId) {
        throw new Error(data.error || 'Не удалось создать платёж.');
      }
      window.location.assign(data.confirmationUrl);
    } catch (e) {
      message(e.message || 'Ошибка соединения. Попробуйте позже.', true);
      button.disabled = false;
      button.textContent = 'Поддержать проект';
    }
  });

  var params = new URLSearchParams(window.location.search);
  if (params.get('support') === 'return') {
    message('Спасибо за поддержку MIVIX! Если вы завершили оплату, платёж будет подтверждён YooKassa.', false);
    var clean = new URL(window.location.href);
    clean.searchParams.delete('support');
    window.history.replaceState({}, '', clean.pathname + clean.hash + clean.search);
  }
})();