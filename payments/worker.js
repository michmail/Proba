const API_VERSION = "2024-12-10";
const DOMAIN_SUFFIX = "vi-mix.ru";
const PRICE = "300.00";
const CURRENCY = "RUB";
const PLAN_DAYS = 30;

const cors = (env) => ({
  "Access-Control-Allow-Origin": env.ALLOW_ORIGIN || "https://vi-mix.ru",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Vary": "Origin"
});

function json(data, status, env) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...cors(env) }
  });
}

function validEmail(value) {
  return typeof value === "string" && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function basicAuth(env) {
  if (!env.YOOKASSA_SHOP_ID || !env.YOOKASSA_SECRET_KEY) throw new Error("YooKassa secrets are not configured");
  return "Basic " + btoa(env.YOOKASSA_SHOP_ID + ":" + env.YOOKASSA_SECRET_KEY);
}

async function yooRequest(env, path, options) {
  const response = await fetch("https://api.yookassa.ru/v3/" + path, {
    ...options,
    headers: {
      "Authorization": basicAuth(env),
      "Content-Type": "application/json",
      ...(options && options.headers || {})
    }
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error("YooKassa HTTP " + response.status + ": " + JSON.stringify(body).slice(0, 400));
  return body;
}

function makeSlug() {
  const bytes = crypto.getRandomValues(new Uint8Array(7));
  return Array.from(bytes, b => (b % 36).toString(36)).join("");
}

function paymentReceipt(env, email) {
  const vatCode = Number(env.RECEIPT_VAT_CODE);
  if (!Number.isInteger(vatCode) || vatCode < 1 || vatCode > 6) {
    throw new Error("RECEIPT_VAT_CODE must be configured from the merchant's actual tax settings");
  }
  const receipt = {
    customer: { email },
    items: [{
      description: "Доступ к персональному поддомену MIVIX на 30 дней",
      quantity: "1.00",
      amount: { value: PRICE, currency: CURRENCY },
      vat_code: vatCode,
      payment_mode: "full_payment",
      payment_subject: "service"
    }]
  };
  if (env.RECEIPT_TAX_SYSTEM_CODE) receipt.tax_system_code = Number(env.RECEIPT_TAX_SYSTEM_CODE);
  return receipt;
}

async function createPayment(request, env) {
  let input;
  try { input = await request.json(); } catch { return json({ error: "Некорректный JSON" }, 400, env); }
  if (!validEmail(input.email)) return json({ error: "Укажите корректный email" }, 400, env);
  if (input.plan !== "30d" || input.agree !== true) return json({ error: "Тариф или согласие не подтверждены" }, 400, env);

  const orderId = crypto.randomUUID();
  const now = new Date().toISOString();
  await env.DB.prepare(
    "INSERT INTO orders (order_id, email, plan, amount, currency, status, created_at) VALUES (?, ?, '30d', ?, ?, 'creating', ?)"
  ).bind(orderId, input.email.trim().toLowerCase(), PRICE, CURRENCY, now).run();

  try {
    const confirmation = new URL("/tarif/", env.PUBLIC_SITE_URL || "https://vi-mix.ru");
    confirmation.searchParams.set("order", orderId);
    const payment = await yooRequest(env, "payments", {
      method: "POST",
      headers: { "Idempotence-Key": orderId },
      body: JSON.stringify({
        amount: { value: PRICE, currency: CURRENCY },
        capture: true,
        confirmation: { type: "redirect", return_url: confirmation.toString() },
        description: "Подписка MIVIX на 30 дней",
        metadata: { order_id: orderId, plan: "30d" },
        receipt: paymentReceipt(env, input.email.trim().toLowerCase())
      })
    });
    await env.DB.prepare(
      "UPDATE orders SET payment_id = ?, status = 'pending' WHERE order_id = ?"
    ).bind(payment.id, orderId).run();
    return json({ confirmationUrl: payment.confirmation && payment.confirmation.confirmation_url, orderId }, 200, env);
  } catch (error) {
    await env.DB.prepare("UPDATE orders SET status = 'error' WHERE order_id = ?").bind(orderId).run();
    return json({ error: "Не удалось создать платёж. Проверьте настройки платёжного сервиса." }, 502, env);
  }
}

async function paymentStatus(url, env) {
  const orderId = url.searchParams.get("order") || "";
  if (!/^[0-9a-f-]{36}$/i.test(orderId)) return json({ error: "Заказ не найден" }, 404, env);
  const row = await env.DB.prepare(
    "SELECT o.status, o.created_at, d.slug, d.expires_at FROM orders o LEFT JOIN domains d ON d.order_id = o.order_id WHERE o.order_id = ?"
  ).bind(orderId).first();
  if (!row) return json({ error: "Заказ не найден" }, 404, env);
  const expired = row.expires_at && Date.parse(row.expires_at) <= Date.now();
  return json({
    status: expired ? "expired" : row.status,
    domain: row.slug ? row.slug + "." + DOMAIN_SUFFIX : null,
    expiresAt: row.expires_at || null
  }, 200, env);
}

async function processWebhook(request, env) {
  let event;
  try { event = await request.json(); } catch { return new Response("bad json", { status: 400 }); }
  if (event.event !== "payment.succeeded" || !event.object || !event.object.id) return new Response("ignored", { status: 200 });
  const payment = await yooRequest(env, "payments/" + encodeURIComponent(event.object.id), { method: "GET" });
  if (payment.status !== "succeeded" || !payment.metadata || !payment.metadata.order_id) return new Response("not confirmed", { status: 200 });

  const orderId = String(payment.metadata.order_id);
  const order = await env.DB.prepare("SELECT order_id, status FROM orders WHERE order_id = ? AND payment_id = ?")
    .bind(orderId, payment.id).first();
  if (!order) return new Response("order not found", { status: 404 });
  if (order.status === "succeeded") return new Response("ok", { status: 200 });

  const expiresAt = new Date(Date.now() + PLAN_DAYS * 86400000).toISOString();
  for (let attempt = 0; attempt < 4; attempt++) {
    const slug = makeSlug();
    try {
      await env.DB.batch([
        env.DB.prepare("INSERT INTO domains (slug, order_id, created_at, expires_at) VALUES (?, ?, ?, ?)")
          .bind(slug, orderId, new Date().toISOString(), expiresAt),
        env.DB.prepare("UPDATE orders SET status = 'succeeded', paid_at = ? WHERE order_id = ? AND status != 'succeeded'")
          .bind(new Date().toISOString(), orderId)
      ]);
      return new Response("ok", { status: 200 });
    } catch (error) {
      if (attempt === 3) throw error;
    }
  }
  return new Response("retry", { status: 500 });
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(env) });
    const url = new URL(request.url);
    try {
      if (url.pathname === "/api/payments/create" && request.method === "POST") return await createPayment(request, env);
      if (url.pathname === "/api/payments/status" && request.method === "GET") return await paymentStatus(url, env);
      if (url.pathname === "/webhook/yookassa" && request.method === "POST") return await processWebhook(request, env);
      return json({ error: "Not found" }, 404, env);
    } catch (error) {
      console.error("MIVIX payment API error:", String(error && error.message || error).slice(0, 300));
      return json({ error: "Временная ошибка сервера" }, 500, env);
    }
  }
};
