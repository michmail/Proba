(function () {
  'use strict';
  var form = document.getElementById('payForm');
  if (!form) return;
  var cfg = window.ALH_CONFIG || {};
  var button = document.getElementById('payBtn');
  var note = document.getElementById('payNote');
  var result = document.getElementById('tokenResult');
  var email = document.getElementById('payEmail');
  var agree = form.querySelector('input[name="agree"]');
  function message(text, isError) {
    note.hidden = !text;
    note.textContent = text || '';
    note.setAttribute('data-state', isError ? 'error' : 'info');
  }
  function showToken(token, expiresAt) {
    result.hidden = false;
    result.textContent = '';
    var heading = document.createElement('strong');
    heading.textContent = 'Оплата подтверждена. Ваш токен доступа:';
    var code = document.createElement('code');
    code.className = 'access-token';
    code.textContent = token;
    var copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'btn btn-sm';
    copy.textContent = 'Скопировать токен';
    copy.addEventListener('click', function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(token).then(function () { copy.textContent = 'Скопировано'; }).catch(function () { message('Не удалось скопировать. Выделите токен и скопируйте вручную.', true); });
      } else {
        message('Выделите токен и скопируйте вручную.', false);
      }
    });
    var expiry = document.createElement('p');
    expiry.textContent = expiresAt ? 'Действует до: ' + new Date(expiresAt).toLocaleString('ru-RU') : 'Срок действия — 30 дней.';
    result.append(heading, code, copy, expiry);
    form.hidden = true;
    message('', false);
  }
  async function checkOrder(orderId) {
    if (!cfg.paymentStatusUrl) { message('Платёж создан. Настройка получения результата ещё не завершена.', true); return; }
    var endpoint = cfg.paymentStatusUrl + (cfg.paymentStatusUrl.indexOf('?') >= 0 ? '&' : '?') + 'order=' + encodeURIComponent(orderId);
    for (var i = 0; i < 40; i++) {
      try {
        var response = await fetch(endpoint, { cache: 'no-store' });
        if (!response.ok) throw new Error('status');
        var data = await response.json();
        if (data.status === 'succeeded' && data.accessToken) { showToken(data.accessToken, data.expiresAt); return; }
        if (data.status === 'expired') { message('Срок действия заказа истёк. Если вы уже оплатили, обратитесь в поддержку.', true); return; }
        if (data.status === 'canceled' || data.status === 'error') { message('Платёж не завершён. Можно попробовать ещё раз.', true); return; }
      } catch (e) {}
      await new Promise(function (resolve) { setTimeout(resolve, 3000); });
    }
    message('Платёж пока обрабатывается. Обновите эту страницу позже — токен появится после подтверждения YooKassa.', false);
  }
  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    message('', false);
    if (!email.value || !email.checkValidity()) { email.reportValidity(); return; }
    if (!agree.checked) { message('Подтвердите согласие с офертой и политикой конфиденциальности.', true); return; }
    if (!cfg.payUrl || !/^https:\/\//.test(cfg.payUrl)) { message('Приём платежей пока не включён. Сначала необходимо завершить настройку YooKassa.', true); return; }
    button.disabled = true;
    button.textContent = 'Создаём защищённый платёж…';
    try {
      var response = await fetch(cfg.payUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.value.trim(), plan: '30d', agree: true })
      });
      var data = await response.json();
      if (!response.ok || !data.confirmationUrl || !data.orderId) throw new Error(data.error || 'Не удалось создать платёж.');
      window.location.assign(data.confirmationUrl);
    } catch (e) {
      message(e.message || 'Ошибка соединения. Попробуйте позже.', true);
      button.disabled = false;
      button.textContent = 'Получить токен доступа — 300 ₽';
    }
  });
  var params = new URLSearchParams(window.location.search);
  var orderId = params.get('order');
  if (orderId && /^[0-9a-f-]{36}$/i.test(orderId)) {
    form.hidden = true;
    message('Проверяем подтверждение оплаты…', false);
    checkOrder(orderId);
  }
})();
