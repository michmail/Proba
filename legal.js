/* MIVIX: сайт без регистрации. Оплата и выдача поддомена после подтверждения YooKassa. */
(function () {
  'use strict';
  var cfg = window.ALH_CONFIG || {};
  var origin = /^https?:$/.test(location.protocol) ? location.origin : '';
  document.querySelectorAll('[data-site]').forEach(function (el) {
    if (!origin) return;
    el.textContent = location.host;
    if (el.tagName === 'A') el.setAttribute('href', origin + '/');
  });

  var form = document.getElementById('payForm');
  var note = document.getElementById('payNote');
  var result = document.getElementById('domainResult');
  var btn = document.getElementById('payBtn');

  function show(message, bad) {
    if (!note) return;
    note.textContent = message;
    note.className = 'pay-note' + (bad ? ' bad' : '');
    note.hidden = false;
  }
  function showDomain(data) {
    if (!result || !data || !data.domain) return;
    result.hidden = false;
    result.innerHTML = '';
    var heading = document.createElement('h3');
    heading.textContent = 'Ваш персональный домен';
    var link = document.createElement('a');
    link.href = 'https://' + data.domain;
    link.textContent = data.domain;
    link.rel = 'noopener';
    var expiry = document.createElement('p');
    expiry.textContent = data.expiresAt ? 'Действует до: ' + new Date(data.expiresAt).toLocaleString('ru-RU') : 'Срок действия — 30 дней.';
    var noteText = document.createElement('p');
    noteText.textContent = 'Домен закреплён за вашим заказом. Подключение домена к приложению будет выполнено отдельным этапом.';
    result.append(heading, link, expiry, noteText);
  }
  async function checkOrder(orderId) {
    if (!cfg.paymentStatusUrl || !result) return;
    var endpoint = cfg.paymentStatusUrl + (cfg.paymentStatusUrl.indexOf('?') >= 0 ? '&' : '?') + 'order=' + encodeURIComponent(orderId);
    result.hidden = false;
    result.textContent = 'Проверяем подтверждение оплаты…';
    for (var attempt = 0; attempt < 18; attempt++) {
      try {
        var response = await fetch(endpoint, { cache: 'no-store' });
        var data = await response.json();
        if (data.status === 'succeeded' && data.domain) { showDomain(data); return; }
        if (data.status === 'expired') { result.textContent = 'Срок действия домена истёк.'; return; }
        if (data.status === 'error') { result.textContent = 'Не удалось обработать заказ. Напишите в поддержку.'; return; }
      } catch (e) {}
      await new Promise(function (resolve) { setTimeout(resolve, 5000); });
    }
    result.textContent = 'Платёж ещё обрабатывается. Обновите страницу через минуту — домен появится после подтверждения YooKassa.';
  }

  if (form) form.addEventListener('submit', async function (event) {
    event.preventDefault();
    var email = (form.elements.email.value || '').trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { show('Проверьте адрес email — он нужен для платёжного чека.', true); form.elements.email.focus(); return; }
    if (!form.elements.agree.checked) { show('Подтвердите согласие с офертой и политикой конфиденциальности.', true); return; }
    if (!cfg.payUrl) { show('Платёжный сервер ещё не подключён. Оплата не списывается; сначала завершается настройка YooKassa и доменов.', false); return; }
    btn.disabled = true;
    show('Создаём платёж…', false);
    try {
      var response = await fetch(cfg.payUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email, plan: cfg.subscriptionPlan || '30d', agree: true })
      });
      var data = await response.json();
      if (!response.ok || !data.confirmationUrl) throw new Error('payment create failed');
      location.href = data.confirmationUrl;
    } catch (error) {
      btn.disabled = false;
      show('Не удалось создать платёж. Попробуйте позже или обратитесь в поддержку.', true);
    }
  });

  var order = new URLSearchParams(location.search).get('order');
  if (order) checkOrder(order);
})();
