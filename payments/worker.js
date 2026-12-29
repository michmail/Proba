const PRICE="300.00",CURRENCY="RUB",PLAN_DAYS=30;
const cors=env=>({"Access-Control-Allow-Origin":env.ALLOW_ORIGIN||"https://vi-mix.ru","Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type","Vary":"Origin"});
function json(data,status,env){return new Response(JSON.stringify(data),{status:status||200,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store",...cors(env)}});}
function emailOK(v){return typeof v==="string"&&v.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);}
function auth(env){if(!env.YOOKASSA_SHOP_ID||!env.YOOKASSA_SECRET_KEY)throw Error("YooKassa secrets missing");return "Basic "+btoa(env.YOOKASSA_SHOP_ID+":"+env.YOOKASSA_SECRET_KEY);}
async function yoo(env,path,options){const r=await fetch("https://api.yookassa.ru/v3/"+path,{...options,headers:{"Authorization":auth(env),"Content-Type":"application/json",...(options&&options.headers||{})}});const b=await r.json().catch(()=>({}));if(!r.ok)throw Error("YooKassa HTTP "+r.status);return b;}
function b64(bytes){let s="";for(const x of bytes)s+=String.fromCharCode(x);return btoa(s);}
function unb64(s){return Uint8Array.from(atob(s),c=>c.charCodeAt(0));}
function token(){return "MIVIX-"+Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,"0")).join("");}
async function hash(v){return b64(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(v))));}
async function key(env){if(!env.TOKEN_ENCRYPTION_KEY)throw Error("TOKEN_ENCRYPTION_KEY missing");const k=unb64(env.TOKEN_ENCRYPTION_KEY);if(k.length!==32)throw Error("TOKEN_ENCRYPTION_KEY must decode to 32 bytes");return crypto.subtle.importKey("raw",k,{name:"AES-GCM"},false,["encrypt","decrypt"]);}
async function seal(v,env){const iv=crypto.getRandomValues(new Uint8Array(12)),k=await key(env),c=await crypto.subtle.encrypt({name:"AES-GCM",iv},k,new TextEncoder().encode(v));return b64(new Uint8Array([...iv,...new Uint8Array(c)]));}
async function unseal(v,env){const a=unb64(v),iv=a.slice(0,12),k=await key(env),c=await crypto.subtle.decrypt({name:"AES-GCM",iv},k,a.slice(12));return new TextDecoder().decode(c);}
function receipt(env,email,amount,description){const vat=Number(env.RECEIPT_VAT_CODE);if(!Number.isInteger(vat)||vat<1||vat>6)throw Error("RECEIPT_VAT_CODE missing");const r={customer:{email},items:[{description,quantity:"1.00",amount:{value:amount,currency:CURRENCY},vat_code:vat,payment_mode:"full_payment",payment_subject:"service"}]};if(env.RECEIPT_TAX_SYSTEM_CODE)r.tax_system_code=Number(env.RECEIPT_TAX_SYSTEM_CODE);return r;}
async function createPayment(req,env){
 let x;try{x=await req.json()}catch{return json({error:"Некорректный JSON"},400,env);}
 if(!emailOK(x.email))return json({error:"Укажите корректный email"},400,env);
 if(x.plan!=="30d"||x.agree!==true)return json({error:"Тариф или согласие не подтверждены"},400,env);
 const id=crypto.randomUUID(),email=x.email.trim().toLowerCase();
 await env.DB.prepare("INSERT INTO orders(order_id,email,plan,amount,currency,status,created_at) VALUES(?,?,'30d',?,?,'creating',?)").bind(id,email,PRICE,CURRENCY,new Date().toISOString()).run();
 try{
  const back=new URL("/tarif/",env.PUBLIC_SITE_URL||"https://vi-mix.ru");back.searchParams.set("order",id);
  const pay=await yoo(env,"payments",{method:"POST",headers:{"Idempotence-Key":id},body:JSON.stringify({amount:{value:PRICE,currency:CURRENCY},capture:true,confirmation:{type:"redirect",return_url:back.toString()},description:"Доступ к приложению MIVIX на 30 дней",metadata:{order_id:id,plan:"30d"},receipt:receipt(env,email,PRICE,"Доступ к приложению MIVIX на 30 дней")})});
  if(!pay.id||!pay.confirmation||!pay.confirmation.confirmation_url)throw Error("Incomplete payment response");
  await env.DB.prepare("UPDATE orders SET payment_id=?,status='pending' WHERE order_id=? AND status='creating'").bind(pay.id,id).run();
  return json({confirmationUrl:pay.confirmation.confirmation_url,orderId:id},200,env);
 }catch(e){await env.DB.prepare("UPDATE orders SET status='error' WHERE order_id=? AND status='creating'").bind(id).run();return json({error:"Не удалось создать платёж. Проверьте настройки платёжного сервиса."},502,env);}
}
async function createSupportPayment(req,env){
 let x;try{x=await req.json()}catch{return json({error:"Некорректный JSON"},400,env);}
 if(!emailOK(x.email))return json({error:"Укажите корректный email для чека"},400,env);
 if(x.agree!==true)return json({error:"Подтвердите условия поддержки"},400,env);
 const raw=String(x.amount==null?"":x.amount).trim().replace(",",".");
 if(!/^[0-9]{1,6}(?:\.[0-9]{1,2})?$/.test(raw))return json({error:"Введите сумму от 10 до 100 000 ₽"},400,env);
 const numeric=Number(raw);if(!Number.isFinite(numeric)||numeric<10||numeric>100000)return json({error:"Сумма должна быть от 10 до 100 000 ₽"},400,env);
 const amount=numeric.toFixed(2),id=crypto.randomUUID(),email=x.email.trim().toLowerCase(),description="Поддержка проекта MIVIX";
 await env.DB.prepare("INSERT INTO support_orders(order_id,email,amount,currency,status,created_at) VALUES(?,?,?,?,'creating',?)").bind(id,email,amount,CURRENCY,new Date().toISOString()).run();
 try{
  const back=new URL("/",env.PUBLIC_SITE_URL||"https://vi-mix.ru");back.searchParams.set("support","return");
  const pay=await yoo(env,"payments",{method:"POST",headers:{"Idempotence-Key":id},body:JSON.stringify({amount:{value:amount,currency:CURRENCY},capture:true,confirmation:{type:"redirect",return_url:back.toString()},description,metadata:{kind:"support",order_id:id},receipt:receipt(env,email,amount,description)})});
  if(!pay.id||!pay.confirmation||!pay.confirmation.confirmation_url)throw Error("Incomplete payment response");
  await env.DB.prepare("UPDATE support_orders SET payment_id=?,status='pending' WHERE order_id=? AND status='creating'").bind(pay.id,id).run();
  return json({confirmationUrl:pay.confirmation.confirmation_url,orderId:id},200,env);
 }catch(e){await env.DB.prepare("UPDATE support_orders SET status='error' WHERE order_id=? AND status='creating'").bind(id).run();return json({error:"Не удалось создать платёж. Проверьте настройки платёжного сервиса."},502,env);}
}
async function paymentStatus(url,env){
 const id=url.searchParams.get("order")||"";
 if(!/^[0-9a-f-]{36}$/i.test(id))return json({error:"Заказ не найден"},404,env);
 const r=await env.DB.prepare("SELECT o.status,t.encrypted_token,t.expires_at FROM orders o LEFT JOIN access_tokens t ON t.order_id=o.order_id WHERE o.order_id=?").bind(id).first();
 if(!r)return json({error:"Заказ не найден"},404,env);
 const expired=r.expires_at&&Date.parse(r.expires_at)<=Date.now(),out={status:expired?"expired":r.status,expiresAt:r.expires_at||null,accessToken:null};
 if(r.status==="succeeded"&&!expired&&r.encrypted_token)out.accessToken=await unseal(r.encrypted_token,env);
 return json(out,200,env);
}
async function webhook(req,env){
 let e;try{e=await req.json()}catch{return new Response("bad json",{status:400});}
 if(e.event!=="payment.succeeded"||!e.object||!e.object.id)return new Response("ignored");
 // Never trust notification contents: fetch the payment directly from YooKassa.
 const p=await yoo(env,"payments/"+encodeURIComponent(e.object.id),{method:"GET"});
 if(p.id!==e.object.id||p.status!=="succeeded"||p.paid!==true||!p.metadata||!p.metadata.order_id)return new Response("not confirmed",{status:400});
 if(p.metadata.kind==="support"){
  const sid=String(p.metadata.order_id),so=await env.DB.prepare("SELECT order_id,status,amount,currency FROM support_orders WHERE order_id=? AND payment_id=?").bind(sid,p.id).first();
  if(!so)return new Response("support order not found",{status:404});
  if(!p.amount||p.amount.value!==so.amount||p.amount.currency!==so.currency||so.currency!==CURRENCY)return new Response("support amount mismatch",{status:400});
  if(so.status==="succeeded")return new Response("ok");
  if(so.status!=="pending")return new Response("support order not payable",{status:409});
  await env.DB.prepare("UPDATE support_orders SET status='succeeded',paid_at=? WHERE order_id=? AND payment_id=? AND status='pending'").bind(new Date().toISOString(),sid,p.id).run();
  const confirmed=await env.DB.prepare("SELECT status FROM support_orders WHERE order_id=?").bind(sid).first();
  return confirmed&&confirmed.status==="succeeded"?new Response("ok"):new Response("retry",{status:503});
 }
 if(p.metadata.plan!=="30d")return new Response("not confirmed",{status:400});
 if(!p.amount||p.amount.value!==PRICE||p.amount.currency!==CURRENCY)return new Response("amount mismatch",{status:400});
 const id=String(p.metadata.order_id);
 const o=await env.DB.prepare("SELECT order_id,status,amount,currency,plan FROM orders WHERE order_id=? AND payment_id=?").bind(id,p.id).first();
 if(!o)return new Response("order not found",{status:404});
 if(o.amount!==PRICE||o.currency!==CURRENCY||o.plan!=="30d")return new Response("order mismatch",{status:400});
 if(o.status==="succeeded")return new Response("ok");
 if(o.status!=="pending")return new Response("order not payable",{status:409});
 const t=token(),h=await hash(t),encrypted=await seal(t,env),now=new Date(),expiry=new Date(now.getTime()+PLAN_DAYS*86400000).toISOString();
 // D1 batch is transactional. UNIQUE(order_id) guarantees only one token even for simultaneous duplicate webhooks.
 await env.DB.batch([
  env.DB.prepare("INSERT OR IGNORE INTO access_tokens(token_id,order_id,token_hash,encrypted_token,created_at,expires_at) VALUES(?,?,?,?,?,?)").bind(crypto.randomUUID(),id,h,encrypted,now.toISOString(),expiry),
  env.DB.prepare("UPDATE orders SET status='succeeded',paid_at=? WHERE order_id=? AND payment_id=? AND status='pending' AND EXISTS (SELECT 1 FROM access_tokens WHERE order_id=?)").bind(now.toISOString(),id,p.id,id)
 ]);
 const done=await env.DB.prepare("SELECT status FROM orders WHERE order_id=?").bind(id).first();
 return done&&done.status==="succeeded"?new Response("ok"):new Response("retry",{status:503});
}
function equal(a,b){if(typeof a!=="string"||typeof b!=="string"||a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0;}
async function verify(req,env){let x;try{x=await req.json()}catch{return json({valid:false},400,env);}const t=typeof x.token==="string"?x.token.trim():"";if(!t||t.length>160)return json({valid:false},401,env);if(env.ADMIN_ACCESS_TOKEN&&equal(t,env.ADMIN_ACCESS_TOKEN))return json({valid:true,role:"admin",expiresAt:null},200,env);const h=await hash(t),r=await env.DB.prepare("SELECT expires_at,revoked_at FROM access_tokens WHERE token_hash=?").bind(h).first();if(!r||r.revoked_at||Date.parse(r.expires_at)<=Date.now())return json({valid:false},401,env);return json({valid:true,role:"user",expiresAt:r.expires_at},200,env);}
export default {async fetch(req,env){
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors(env)});
 const u=new URL(req.url);
 try{
  if(u.pathname==="/api/payments/create"&&req.method==="POST")return await createPayment(req,env);
  if(u.pathname==="/api/support/create"&&req.method==="POST")return await createSupportPayment(req,env);
  if(u.pathname==="/api/payments/status"&&req.method==="GET")return await paymentStatus(u,env);
  if(u.pathname==="/api/access/verify"&&req.method==="POST")return await verify(req,env);
  if(u.pathname==="/webhook/yookassa"&&req.method==="POST")return await webhook(req,env);
  return json({error:"Not found"},404,env);
 }catch(e){console.error("MIVIX API error",String(e&&e.message||e).slice(0,250));return json({error:"Временная ошибка сервера"},500,env);}
}};
