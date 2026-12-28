# MIVIX — платёжный API и токены доступа

Cloudflare Worker для сайта. Регистрация и вход на самом сайте не добавляются. Android-приложение на этом этапе не меняется.

## Логика доступа

- 300 ₽ за 30 дней через YooKassa.
- Токен создаётся только после webhook payment.succeeded и дополнительной проверки платежа через YooKassa API.
- Пользовательский токен криптографически случайный, действует 30 дней.
- В D1 хранится SHA-256-хеш токена и AES-GCM-зашифрованное значение для показа владельцу заказа после оплаты.
- POST /api/access/verify проверяет пользовательский токен и отдельный админский токен.
- Админский токен задаётся секретом Worker ADMIN_ACCESS_TOKEN, не хранится в GitHub и не выдаётся покупателям. Он бессрочный, пока владелец не заменит секрет.
- GET /api/payments/status?order=... показывает токен только по подтверждённому заказу. Не публикуйте ссылку с UUID заказа.

## Секреты и переменные

Worker secrets: YOOKASSA_SHOP_ID, YOOKASSA_SECRET_KEY, TOKEN_ENCRYPTION_KEY, ADMIN_ACCESS_TOKEN.

TOKEN_ENCRYPTION_KEY — Base64 от 32 криптографически случайных байт. Секреты задаются в настройках Cloudflare Worker, не в файлах сайта или GitHub.

Variables: PUBLIC_SITE_URL=https://vi-mix.ru, ALLOW_ORIGIN=https://vi-mix.ru, RECEIPT_VAT_CODE (точное значение из настроек продавца), при необходимости RECEIPT_TAX_SYSTEM_CODE.

## D1

Привяжите D1 к Worker под именем DB и выполните schema.sql. Если старая база содержит domains, новая схема создаёт access_tokens, но не удаляет старую таблицу. Старые домены новый Worker больше не использует; не удаляйте старую таблицу до проверки резервной копии.

## YooKassa и запуск

Платёжный кабинет и договор с YooKassa должны быть оформлены совершеннолетним владельцем/уполномоченным представителем. Не публикуйте ключи в GitHub, HTML или JavaScript. До завершения настройки Worker, секретов, чеков и тестового платежа кнопка оплаты остаётся отключённой.

Webhook: https://<worker-домен>/webhook/yookassa, событие payment.succeeded.

После теста задайте в site-config.js:
- payUrl — полный URL Worker /api/payments/create;
- paymentStatusUrl — полный URL Worker /api/payments/status;
- accessVerifyUrl — полный URL Worker /api/access/verify.

## Следующий этап

Подключить Android-приложение к /api/access/verify, добавить ввод и сохранение токена и блокировку доступа после истечения срока. Отдельно проверить админскую роль и защищённые административные функции. На этом этапе приложение не меняется.
