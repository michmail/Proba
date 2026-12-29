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
    if (window.MivixTokenWallet) window.MivixTokenWallet.save(token, expiresAt);
    form.hidden = true;
    message('', false);

    var style = document.getElementById('mivix-token-modal-style');
    if (!style) {
      style = document.createElement('style');
      style.id = 'mivix-token-modal-style';
      style.textContent = [
        '.mivix-token-overlay{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;padding:20px;background:rgba(12,16,24,.72);backdrop-filter:blur(8px)}',
        '.mivix-token-dialog{position:relative;width:min(100%,440px);padding:30px 22px 24px;border:1px solid var(--line,rgba(130,130,130,.25));border-radius:24px;background:var(--card,#fff);color:var(--text,#222);box-shadow:0 24px 80px rgba(0,0,0,.32);text-align:center}',
        '.mivix-token-dialog h2{margin:0 34px 20px;font-size:clamp(21px,5vw,27px);line-height:1.2}',
        '.mivix-token-dialog code{display:block;overflow-wrap:anywhere;user-select:all;margin:0 0 18px;padding:16px 13px;border-radius:13px;background:var(--surface,#f2f2f2);font-size:15px;line-height:1.55}',
        '.mivix-token-copy{width:100%;justify-content:center;min-height:48px}',
        '.mivix-token-close{position:absolute;top:12px;right:13px;width:36px;height:36px;border:0;border-radius:50%;background:var(--surface,#eee);color:inherit;font-size:23px;cursor:pointer}',
        '.mivix-token-dialog .mivix-token-hint{margin:12px 0 0;font-size:13px;opacity:.72}'
      ].join('');
      document.head.appendChild(style);
    }

    var overlay = document.createElement('div');
    overlay.className = 'mivix-token-overlay';
    overlay.setAttribute('role', 'presentation');

    var dialog = document.createElement('section');
    dialog.className = 'mivix-token-dialog';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'mivix-token-title');

    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'mivix-token-close';
    close.setAttribute('aria-label', 'Закрыть');
    close.textContent = '×';

    var heading = document.createElement('h2');
    heading.id = 'mivix-token-title';
    heading.textContent = 'Ваш индивидуальный токен';

    var code = document.createElement('code');
    code.className = 'access-token';
    code.textContent = token;

    var copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'btn mivix-token-copy';
    copy.textContent = 'Скопировать';

    var hint = document.createElement('p');
    hint.className = 'mivix-token-hint';
    hint.textContent = 'Сохраните токен — он понадобится для входа в приложение.';

    function closeModal() {
      overlay.remove();
      document.removeEventListener('keydown', onKeydown);
    }
    function onKeydown(event) {
      if (event.key === 'Escape') closeModal();
    }
    copy.addEventListener('click', function () {
      function copied() {
        copy.textContent = 'Скопировано!';
        copy.disabled = true;
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(token).then(copied).catch(function () {
          var field = document.createElement('textarea');
          field.value = token;
          field.style.position = 'fixed';
          field.style.opacity = '0';
          document.body.appendChild(field);
          field.select();
          try { if (document.execCommand('copy')) copied(); } finally { field.remove(); }
        });
      } else {
        var field = document.createElement('textarea');
        field.value = token;
        field.style.position = 'fixed';
        field.style.opacity = '0';
        document.body.appendChild(field);
        field.select();
        try { if (document.execCommand('copy')) copied(); } finally { field.remove(); }
      }
    });
    close.addEventListener('click', closeModal);
    overlay.addEventListener('click', function (event) {
      if (event.target === overlay) closeModal();
    });

    dialog.append(close, heading, code, copy, hint);
    overlay.appendChild(dialog);
    document.body.appendChild(overlay);
    document.addEventListener('keydown', onKeydown);
    copy.focus();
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
