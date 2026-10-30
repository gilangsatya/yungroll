import {validateBuyer,validateProduct,validateQuiz,escapeHTML,paymentState,receiptHTML,testEmailHTML,validWANumber,fail} from './core.js';
import {rentals} from './rentals.js';

const JSON_HEADERS={'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer'};
// CSP: halaman publik/admin tanpa 'unsafe-inline'; checkout hanya dilonggarkan untuk Midtrans Snap Sandbox + Turnstile. PAGE_CSP disalin ke public/_headers (dijaga tests/security.test.js).
const PAGE_CSP="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
const CHECKOUT_CSP="default-src 'self'; script-src 'self' https://app.sandbox.midtrans.com https://api.sandbox.midtrans.com https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline' https://app.sandbox.midtrans.com; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self' https://app.sandbox.midtrans.com https://api.sandbox.midtrans.com; frame-src https://app.sandbox.midtrans.com https://challenges.cloudflare.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
const API_CSP="default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
const MAX_JSON=64*1024;
const now=()=>new Date().toISOString(), epoch=()=>Date.now();
const id=(prefix='')=>prefix+crypto.randomUUID();
const err=(message,status=400)=>fail(message,status);
function json(value,status=200,headers={}){return new Response(JSON.stringify(value),{status,headers:{...JSON_HEADERS,...headers}});}
function safeError(e){return json({success:false,error:e.status&&e.status<500?e.message:'Layanan sementara bermasalah. Silakan coba lagi.'},e.status||500);}
async function readJSON(req,max=16000){if(!/^application\/json\s*(;|$)/i.test(req.headers.get('content-type')||''))throw err('Kirim data sebagai application/json.',415);max=Math.min(max,MAX_JSON);if(Number(req.headers.get('content-length')||0)>max)throw err('Formulir terlalu besar.',413);const buf=await req.arrayBuffer();if(buf.byteLength>max)throw err('Formulir terlalu besar.',413);try{return JSON.parse(new TextDecoder().decode(buf)||'{}');}catch{throw err('Data JSON tidak valid.');}}
function security(res,csp=API_CSP,robots=false){const h=new Headers(res.headers);h.set('X-Content-Type-Options','nosniff');h.set('Referrer-Policy','strict-origin-when-cross-origin');h.set('X-Frame-Options','DENY');h.set('Permissions-Policy','camera=(), microphone=(), geolocation=(), usb=()');h.set('Strict-Transport-Security','max-age=31536000; includeSubDomains');h.set('Cross-Origin-Opener-Policy',csp===CHECKOUT_CSP?'same-origin-allow-popups':'same-origin');h.set('Content-Security-Policy',csp);if(robots)h.set('X-Robots-Tag','noindex, nofollow');return new Response(res.body,{status:res.status,statusText:res.statusText,headers:h});}
function requireSameOrigin(req){if(req.headers.get('sec-fetch-site')==='cross-site')throw err('Permintaan lintas situs ditolak.',403);const origin=req.headers.get('origin');if(origin&&new URL(origin).origin!==new URL(req.url).origin)throw err('Origin permintaan tidak dikenal.',403);}
function host(req){return new URL(req.url).hostname;}
const isLocal=req=>['127.0.0.1','localhost'].includes(host(req));
function cookieValue(req,name){return (req.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(name+'='))?.slice(name.length+1)||'';}
function sessionCookie(req,sid='',clear=false){const local=isLocal(req),name=local?'yr_admin_dev':'__Host-yr_admin';return `${name}=${sid}; Path=/; HttpOnly; SameSite=Strict; ${local?'':'Secure; '}Max-Age=${clear?0:28800}`;}
async function limit(req,env,key,max=10,ms=60000){
 const ip=req.headers.get('cf-connecting-ip')||'local',scope=key+':'+ip,bucket=Math.floor(epoch()/ms),record=scope+':'+bucket;
 await env.DB.prepare('INSERT INTO rate_limits(id,cnt,expires_at) VALUES(?,1,?) ON CONFLICT(id) DO UPDATE SET cnt=cnt+1').bind(record,epoch()+ms*2).run();
 const row=await env.DB.prepare('SELECT cnt FROM rate_limits WHERE id=?').bind(record).first();
 if(row?.cnt>max)throw err('Terlalu banyak percobaan. Coba lagi sebentar.',429);
}
async function adminSession(req,env){const sid=cookieValue(req,isLocal(req)?'yr_admin_dev':'__Host-yr_admin');if(!/^[a-f0-9-]{36}$/.test(sid))return null;return env.DB.prepare('SELECT id,csrf,expires_at FROM admin_sessions WHERE id=? AND expires_at>?').bind(sid,epoch()).first();}
async function requireAdmin(req,env,write=false){const s=await adminSession(req,env);if(!s)throw err('Sesi habis. Silakan login.',401);if(write){requireSameOrigin(req);if(req.headers.get('x-admin-csrf')!==s.csrf)throw err('Token CSRF tidak sesuai. Login ulang.',403);}return s;}
async function sha512(value){const data=new TextEncoder().encode(value);return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-512',data))).map(x=>x.toString(16).padStart(2,'0')).join('');}
async function passwordMatches(candidate,correct){if(typeof candidate!=='string'||candidate.length>300||typeof correct!=='string')return false;const [a,b]=await Promise.all([sha512(candidate),sha512(correct)]);let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0;}
function adminConfigured(env,req){const minimum=req&&isLocal(req)?10:14;return Boolean(env.ADMIN_PASSWORD?.length>=minimum&&!/^(?:ISI_|GANTI_|TEMPEL_|PASSWORD_|CHANGE_ME|YOUR_)/i.test(env.ADMIN_PASSWORD));}
function midtransConfigured(env){const server=env.MIDTRANS_SERVER_KEY||'',client=env.MIDTRANS_CLIENT_KEY||'';return /^SB-Mid-server-.{6,}$/.test(server)&&/^SB-Mid-client-.{6,}$/.test(client)&&![server,client].some(x=>/ISI_|TEMPEL_|GANTI_/i.test(x));}
async function midtrans(url,method,env,body){if(!midtransConfigured(env))throw err('Isi kedua key Midtrans Sandbox di konfigurasi server.',503);
 let response;try{response=await fetch(url,{method,headers:{Authorization:'Basic '+btoa(env.MIDTRANS_SERVER_KEY+':'),'content-type':'application/json','accept':'application/json'},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(15000)});}catch{throw err('Gagal menghubungi Midtrans Sandbox.',502);}
 let d;try{d=await response.json();}catch{throw err('Midtrans mengirim respons tidak valid.',502);}if(!response.ok){console.error('Midtrans upstream HTTP',response.status);throw err(response.status===401?'Server Key Midtrans Sandbox ditolak.':`Midtrans menolak permintaan (HTTP ${response.status}).`,502);}return d;
}
async function createSnap(env,orderId,amount,items,buyer){
 const total=items.reduce((sum,it)=>sum+it.price,0);if(total!==amount||!Number.isSafeInteger(amount)||amount<1000||amount>1000000000)throw err('Total transaksi tidak sesuai.');
 const d=await midtrans('https://app.sandbox.midtrans.com/snap/v1/transactions','POST',env,{transaction_details:{order_id:orderId,gross_amount:amount},item_details:items.map(it=>({id:String(it.id).slice(0,50),price:it.price,quantity:1,name:String(it.name).slice(0,50)})),...(buyer?{customer_details:{first_name:buyer.name,phone:buyer.phone,email:buyer.email}}:{})});
 if(!d.token||!String(d.redirect_url||'').startsWith('https://app.sandbox.midtrans.com/'))throw err('Token Midtrans tidak lengkap.',502);
 return {token:d.token,redirectUrl:d.redirect_url};
}
async function getMidtransStatus(env,order){const p=await midtrans('https://api.sandbox.midtrans.com/v2/'+encodeURIComponent(order.order_id)+'/status','GET',env);if(String(p.order_id)!==order.order_id||Number(p.gross_amount)!==order.amount)throw err('Status/nominal Midtrans tidak sesuai.',409);return p;}
const mapRow=r=>{if(!r)return null;const j=JSON.parse(r.data_json);return {...j,id:r.id,price:r.price,status:r.status,published:!!r.published,createdAt:r.created_at,updatedAt:r.updated_at};};
async function listProducts(env,all=false){const d=await env.DB.prepare('SELECT * FROM cameras '+(all?'':'WHERE published=1 ')+'ORDER BY created_at ASC,id ASC').all();return (d.results||[]).map(mapRow);}
async function getProduct(env,productId){return mapRow(await env.DB.prepare('SELECT * FROM cameras WHERE id=?').bind(productId).first());}
async function updateProduct(env,p,isNew=false){const datetime=now();if(isNew){p.id='yr-'+crypto.randomUUID().slice(0,8);p.isDemo=false;await env.DB.prepare('INSERT INTO cameras(id,brand,model,price,status,published,data_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)').bind(p.id,p.brand,p.model,p.price,p.status,p.published?1:0,JSON.stringify(p),datetime,datetime).run();}
 else await env.DB.prepare('UPDATE cameras SET brand=?,model=?,price=?,status=?,published=?,data_json=?,updated_at=? WHERE id=?').bind(p.brand,p.model,p.price,p.status,p.published?1:0,JSON.stringify(p),datetime,p.id).run();return getProduct(env,p.id);}
async function quizConfig(env){try{const r=await env.DB.prepare('SELECT data_json FROM quiz_config WHERE id=1').first();return r?JSON.parse(r.data_json):null;}catch{return null;}}
async function quizDataJs(env){const q=await quizConfig(env);return q?'window.YR_QUIZ = '+JSON.stringify(q).replace(/</g,'\\u003c')+';\n':'';}
async function validateQuizRefs(env,q){for(const x of new Set(q.photos.map(p=>p.src).filter(s=>s.startsWith('uploads/')))){if(!(await env.PHOTOS.head(x)))throw err('Salah satu foto kuis tidak ditemukan di Storage. Unggah ulang foto.');}}
async function validatePhotoRefs(env,p){const paths=[p.img,...p.shots,...p.conditionPhotos.filter(Boolean)].filter(x=>x.startsWith('uploads/'));for(const x of new Set(paths)){if(!(await env.PHOTOS.head(x)))throw err('Salah satu foto tidak ditemukan di Storage. Unggah ulang foto.');}}
async function biteship(env,route,method='GET',body){const key=(env.BITESHIP_API_KEY||'').trim().replace(/^Bearer\s+/i,'');if(!key||key.startsWith('ISI_'))throw err('Token Biteship belum diatur.',503);const base=(env.BITESHIP_BASE_URL||'https://api.biteship.com').replace(/\/$/,'');let r;
 try{r=await fetch(base+route,{method,headers:{Authorization:key,Accept:'application/json','Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(15000)});}catch{throw err('Gagal menghubungi Biteship.',502);}
 let d;try{d=await r.json();}catch{throw err('Respons Biteship tidak dapat dibaca.',502);}if(!r.ok||d.success===false){console.error('Biteship upstream HTTP',r.status);throw err(r.status===400?String(d.error||d.message||'Wilayah tidak valid.').slice(0,160):'Layanan Biteship sedang bermasalah.',r.status===400?400:502);}return d;}
function normalizeArea(a){return {id:String(a.id||''),name:String(a.name||''),postalCode:String(a.postal_code||''),province:String(a.administrative_division_level_1_name||''),city:String(a.administrative_division_level_2_name||''),district:String(a.administrative_division_level_3_name||'')};}
function orderPublic(o){return {orderId:o.order_id,kind:o.kind,amount:o.amount,status:o.status,createdAt:o.created_at,emailReceipt:o.receipt_status,receiptMessage:o.receipt_message||''};}
async function checkAndSetPaid(env,order){const status=await getMidtransStatus(env,order);const state=paymentState(status.transaction_status,status.fraud_status);await env.DB.prepare('UPDATE orders SET status=?,updated_at=? WHERE order_id=?').bind(state,now(),order.order_id).run();return {...order,status:state};}
function isValidEmail(value){
 return typeof value==='string'&&value.length<=120&&value.length>=6&&/^[^\s@<>]+@(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}$/.test(value);
}
function emailConfig(env){
 const api=typeof env.RESEND_API_KEY==='string'&&/^re_[A-Za-z0-9_-]{10,}$/.test(env.RESEND_API_KEY)&&!/ISI_|GANTI_|TEMPEL_|YOUR_/i.test(env.RESEND_API_KEY);
 const from=typeof env.RECEIPT_FROM==='string'&&/^[^<>\r\n]*<[^\s<>@]+@[^\s<>@]+\.[A-Za-z]{2,}>$/.test(env.RECEIPT_FROM);
 const wa=validWANumber(env.YUNGROLL_WA_NUMBER);
 const enabled=env.ENABLE_SANDBOX_EMAIL==='true';
 const missing=[!api&&'RESEND_API_KEY',!from&&'RECEIPT_FROM',!wa&&'YUNGROLL_WA_NUMBER',!enabled&&'ENABLE_SANDBOX_EMAIL'].filter(Boolean);
 return {ready:missing.length===0,missing,enabled,waConfigured:wa,senderConfigured:from};
}
async function sendResend(env,{to,subject,html,idempotencyKey}){
 let res;try{res=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':idempotencyKey},body:JSON.stringify({from:env.RECEIPT_FROM,to:[to],subject,html}),signal:AbortSignal.timeout(14000)});}catch{throw err('Resend tidak bisa dihubungi. Cek dashboard Resend sebelum mencoba lagi.',502);}
 let data={};try{data=await res.json();}catch{}
 if(!res.ok||typeof data.id!=='string'||!data.id){
  const code=String(data.name||data.error?.name||'').slice(0,50);
  const detail=res.status===403?'Pengirim/domain belum diizinkan atau penerima dibatasi oleh Resend. Periksa Resend Domains dan email akun Resend.':
    res.status===401?'API key Resend ditolak. Buat dan pasang API key yang valid.':
    res.status===422?'Alamat pengirim/penerima atau domain belum memenuhi aturan Resend. Cek Resend Logs.':
    res.status===429?'Batas kirim Resend tercapai. Jangan mengulang berkali-kali.':'Periksa Resend Emails/Logs.';
  throw err('Resend HTTP '+res.status+(code?' ('+code+')':'')+'. '+detail,res.status>=400&&res.status<500?422:502);
 }
 return data.id;
}
async function maybeReceipt(env,orderId,force=false){
 const order=await env.DB.prepare('SELECT * FROM orders WHERE order_id=?').bind(orderId).first();
 if(!order||order.kind!=='checkout'||order.status!=='paid'||!order.buyer_email)return;
 const config=emailConfig(env);
 if(!config.ready){
  if(order.receipt_status==='not_sent')await env.DB.prepare("UPDATE orders SET receipt_message=? WHERE order_id=? AND receipt_status='not_sent'").bind('Email belum siap: '+config.missing.join(', '),orderId).run();
  return;
 }
 const current=force?['not_sent','failed','accepted']:['not_sent'];
 const placeholders=current.map(()=>'?').join(',');
 const claim=await env.DB.prepare(`UPDATE orders SET receipt_status='sending' WHERE order_id=? AND status='paid' AND receipt_status IN (${placeholders})`).bind(orderId,...current).run();
 if(!claim.meta?.changes)return;
 const attemptId=id('mail-');
 try{
  const html=receiptHTML(order,env.YUNGROLL_WA_NUMBER,true);
  const providerId=await sendResend(env,{to:order.buyer_email,subject:`yungroll — Pembayaran Sandbox Terverifikasi | ${order.order_id}`,html,idempotencyKey:attemptId});
  await env.DB.prepare("UPDATE orders SET receipt_status='accepted',receipt_message=? WHERE order_id=?").bind('Diterima Resend (belum tentu masuk Inbox).',orderId).run();
  await env.DB.prepare('INSERT INTO receipt_attempts(id,order_id,email,attempted_at,status,provider_id,message) VALUES(?,?,?,?,?,?,?)').bind(attemptId,orderId,order.buyer_email,now(),'accepted',providerId,'accepted').run();
 }catch(e){console.error('Resend receipt error',String(e.message).slice(0,160));
  const failureMessage=String(e?.message||'Pengiriman email gagal.').replace(/[\r\n]+/g,' ').slice(0,220);
  await env.DB.prepare("UPDATE orders SET receipt_status='failed',receipt_message=? WHERE order_id=?").bind(failureMessage,orderId).run();
  await env.DB.prepare('INSERT INTO receipt_attempts(id,order_id,email,attempted_at,status,message) VALUES(?,?,?,?,?,?)').bind(attemptId,orderId,order.buyer_email,now(),'failed',failureMessage).run();
 }
}
const types={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
function validImage(buffer,type){const b=new Uint8Array(buffer);return type==='image/jpeg'?b.length>3&&b[0]===255&&b[1]===216&&b[2]===255:type==='image/png'?b.length>8&&[137,80,78,71,13,10,26,10].every((x,i)=>b[i]===x):type==='image/webp'?b.length>12&&String.fromCharCode(...b.slice(0,4))==='RIFF'&&String.fromCharCode(...b.slice(8,12))==='WEBP':false;}
async function adminRoutes(req,env,path){
 if(path==='/api/admin/session'&&req.method==='GET'){const s=await adminSession(req,env);return json({authenticated:!!s,configured:adminConfigured(env,req),...(s?{csrf:s.csrf}:{})});}
 if(path==='/api/admin/login'&&req.method==='POST'){
  requireSameOrigin(req);await limit(req,env,'admin-login',6,15*60*1000);
  if(!adminConfigured(env,req))throw err(isLocal(req)?'Password admin lokal minimal 10 karakter. Isi .dev.vars.':'Password admin online minimal 14 karakter. Konfigurasi Wrangler Secrets.',503);
  const input=await readJSON(req);if(!await passwordMatches(input.password,env.ADMIN_PASSWORD))throw err('Password tidak sesuai.',401);
  await env.DB.prepare('DELETE FROM admin_sessions WHERE expires_at<?').bind(epoch()).run();const sid=id(),csrf=id();await env.DB.prepare('INSERT INTO admin_sessions(id,csrf,expires_at) VALUES(?,?,?)').bind(sid,csrf,epoch()+8*60*60*1000).run();
  return json({success:true,csrf},200,{'set-cookie':sessionCookie(req,sid)});
 }
 const s=await requireAdmin(req,env,req.method!=='GET');
 if(path==='/api/admin/logout'&&req.method==='POST'){await env.DB.prepare('DELETE FROM admin_sessions WHERE id=?').bind(s.id).run();return json({success:true},200,{'set-cookie':sessionCookie(req,'',true)});}
 if(path==='/api/admin/products'&&req.method==='GET')return json({success:true,products:await listProducts(env,true)});
 if(path==='/api/admin/quiz'&&req.method==='GET')return json({success:true,quiz:await quizConfig(env)});
 if(path==='/api/admin/quiz'&&req.method==='PUT'){
  const q=validateQuiz(await readJSON(req,60000));await validateQuizRefs(env,q);
  try{await env.DB.prepare('INSERT INTO quiz_config(id,data_json,updated_at) VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET data_json=excluded.data_json,updated_at=excluded.updated_at').bind(JSON.stringify(q),now()).run();}catch{throw err('Tabel kuis belum ada. Jalankan migrasi database (npm run db:local).',503);}
  return json({success:true,quiz:q});
 }
 if(path==='/api/admin/quiz'&&req.method==='DELETE'){try{await env.DB.prepare('DELETE FROM quiz_config WHERE id=1').run();}catch{throw err('Tabel kuis belum ada. Jalankan migrasi database (npm run db:local).',503);}return json({success:true});}
 // Demo publish helper is exclusively for local sandbox testing and always requires admin session + CSRF.
 if(path==='/api/admin/demo/publish-one'&&req.method==='POST'){
  if(!isLocal(req))throw err('Publikasi cepat demo hanya tersedia di server lokal.',403);
  const b=await readJSON(req),productId=String(b.productId||'a620-silver-01');
  if(!/^[a-z0-9-]{2,90}$/.test(productId))throw err('Kode kamera demo tidak valid.');
  const prior=await getProduct(env,productId);
  if(!prior||!prior.isDemo)throw err('Kamera demo tidak ditemukan. Pastikan migrasi database selesai.',404);
  const p=validateProduct({...prior,published:true},prior);
  return json({success:true,product:await updateProduct(env,p),message:'Satu kamera DEMO sudah dipublikasikan untuk testing lokal. Bukan stok sungguhan.'});
 }

 if(path==='/api/admin/products'&&req.method==='POST'){
  const p=validateProduct(await readJSON(req),null);await validatePhotoRefs(env,p);return json({success:true,product:await updateProduct(env,p,true)},201);
 }
 const m=path.match(/^\/api\/admin\/products\/([\w-]{1,90})$/);
 if(m&&req.method==='PATCH'){const prior=await getProduct(env,m[1]);if(!prior)throw err('Kamera tidak ditemukan.',404);const p=validateProduct({...prior,...await readJSON(req)},prior);await validatePhotoRefs(env,p);return json({success:true,product:await updateProduct(env,p)});}
 if(m&&req.method==='DELETE'){await env.DB.prepare('UPDATE cameras SET published=0,updated_at=? WHERE id=?').bind(now(),m[1]).run();return json({success:true});}
 if(path==='/api/admin/upload'&&req.method==='POST'){
  await limit(req,env,'admin-upload',25,60_000);
  const type=(req.headers.get('content-type')||'').split(';')[0].toLowerCase();if(!types[type])throw err('Unggah JPG/PNG/WebP. Konversi HEIC menjadi JPEG. ',415);
  if(Number(req.headers.get('content-length')||0)>4*1024*1024)throw err('Foto maksimal 4 MB.',413);
  const b=await req.arrayBuffer();if(b.byteLength>4*1024*1024)throw err('Foto maksimal 4 MB.',413);
  if(!validImage(b,type))throw err('Isi file tidak sesuai format foto.',415);
  const key='uploads/'+crypto.randomUUID()+'.'+types[type];await env.PHOTOS.put(key,b,{httpMetadata:{contentType:type,cacheControl:'public, max-age=3600'}});return json({success:true,img:key},201);
 }
 if(path==='/api/admin/email/config'&&req.method==='GET'){
  const c=emailConfig(env);return json({success:true,ready:c.ready,enabled:c.enabled,missing:c.missing,sender:typeof env.RECEIPT_FROM==='string'?env.RECEIPT_FROM:'(belum diisi)',senderTestMode:String(env.RECEIPT_FROM||'').includes('onboarding@resend.dev'),note:'Email perlu domain pengirim yang terverifikasi di Resend untuk kirim ke pembeli. Test sender Resend hanya untuk pengujian akun sendiri. Tidak ada API key dikirim ke browser.'});
 }
 if(path==='/api/admin/email/test'&&req.method==='POST'){
  if(!isLocal(req))throw err('Email contoh dari admin hanya tersedia untuk testing lokal.',403);
  await limit(req,env,'admin-test-email',3,60*60*1000);
  const c=emailConfig(env);if(!c.ready)throw err('Email belum siap. Periksa: '+c.missing.join(', '),503);
  const b=await readJSON(req);const email=String(b.email||'').trim().toLowerCase();const confirm=String(b.confirmEmail||'').trim().toLowerCase();
  if(!isValidEmail(email)||email!==confirm)throw err('Email tujuan tidak valid atau konfirmasi tidak sama.');
  const providerId=await sendResend(env,{to:email,subject:'[TEST SAJA] yungroll — Uji Notifikasi Email',html:testEmailHTML(env.YUNGROLL_WA_NUMBER),idempotencyKey:id('yr-test-mail-')});
  return json({success:true,status:'accepted',providerId,message:'Resend menerima permintaan TEST EMAIL. Cek Inbox, Spam, dan dashboard Resend; bukan receipt pembayaran.'});
 }
 if(path==='/api/admin/orders'&&req.method==='GET'){const rs=await env.DB.prepare('SELECT order_id,kind,amount,product_name,buyer_name,buyer_email,status,receipt_status,receipt_message,created_at FROM orders ORDER BY created_at DESC LIMIT 100').all();return json({success:true,orders:rs.results||[]});}

 const verify=path.match(/^\/api\/admin\/orders\/([A-Za-z0-9_.~-]{1,80})\/verify$/);
 if(verify&&req.method==='POST'){
  await limit(req,env,'admin-verify-order',10,60_000);
  const order=await env.DB.prepare('SELECT * FROM orders WHERE order_id=?').bind(verify[1]).first();
  if(!order||order.kind!=='checkout')throw err('Order checkout tidak ditemukan.',404);
  const updated=await checkAndSetPaid(env,order); // server-side verified via Midtrans, never trust browser-paid flag
  if(updated.status==='paid')await maybeReceipt(env,order.order_id);
  const fresh=await env.DB.prepare('SELECT * FROM orders WHERE order_id=?').bind(order.order_id).first();
  return json({success:true,order:orderPublic(fresh),receiptMessage:fresh.receipt_message||'',emailReady:emailConfig(env).ready,
    message:updated.status==='paid'?'Midtrans telah memverifikasi LUNAS. Status receipt diperbarui.':'Status Midtrans belum LUNAS: '+updated.status+'. Tidak ada receipt dikirim.'});
 }
 const receipt=path.match(/^\/api\/admin\/orders\/([A-Za-z0-9_.~-]{1,80})\/receipt$/);
 if(receipt&&req.method==='POST'){
  await limit(req,env,'admin-receipt',12,60_000);const o=await env.DB.prepare('SELECT * FROM orders WHERE order_id=?').bind(receipt[1]).first();if(!o||o.kind!=='checkout')throw err('Order checkout tidak ditemukan.',404);if(o.status!=='paid')throw err('Email receipt hanya untuk order berstatus lunas terverifikasi.',409);
  const c=emailConfig(env);if(!c.ready)throw err('Email belum siap: '+c.missing.join(', '),503);
  const b=await readJSON(req),email=String(b.email||'').trim().toLowerCase(),confirm=String(b.confirmEmail||'').trim().toLowerCase();
  if(!isValidEmail(email)||email!==confirm)throw err('Email baru tidak valid atau konfirmasi email tidak cocok.');
  if(o.receipt_status==='accepted'&&email===o.buyer_email)throw err('Receipt sudah diterima Resend untuk email ini. Cek status di Resend sebelum mengirim ulang.',409);
  await env.DB.prepare("UPDATE orders SET buyer_email=?,receipt_status='not_sent' WHERE order_id=?").bind(email,o.order_id).run();
  await maybeReceipt(env,o.order_id,false);
  const row=await env.DB.prepare('SELECT receipt_status,receipt_message FROM orders WHERE order_id=?').bind(o.order_id).first();
  return json({success:true,receiptStatus:row.receipt_status,message:row.receipt_message||'Pengiriman belum dikonfigurasi. Cek secrets.'});
 }
 return json({success:false,error:'Admin endpoint tidak ditemukan.'},404);
}
async function api(req,env,ctx,path,url){
 if(path.startsWith('/api/admin/'))return adminRoutes(req,env,path);
 if(path==='/api/security/config'&&req.method==='GET')return json({turnstileEnabled:Boolean(env.TURNSTILE_SITE_KEY&&env.TURNSTILE_SECRET_KEY),siteKey:env.TURNSTILE_SITE_KEY||null});
 if(path==='/api/health'&&req.method==='GET')return json({ok:true,version:'YUNGROLL v10.4 Cloudflare TEST',mode:'SANDBOX ONLY',db:'D1',photos:'R2',midtransSandboxConfigured:midtransConfigured(env),biteshipConfigured:Boolean(env.BITESHIP_API_KEY&&!env.BITESHIP_API_KEY.startsWith('ISI_')),resendConfigured:emailConfig(env).missing.indexOf('RESEND_API_KEY')===-1,emailEnabled:env.ENABLE_SANDBOX_EMAIL==='true',emailReady:emailConfig(env).ready});
 if(path==='/api/catalog/products'&&req.method==='GET'){await limit(req,env,'catalog',60);return json({success:true,products:await listProducts(env)});}
 if(path==='/api/midtrans/config'&&req.method==='GET')return json({success:true,sandbox:true,configured:midtransConfigured(env),clientKey:midtransConfigured(env)?env.MIDTRANS_CLIENT_KEY:null,snapScript:'https://app.sandbox.midtrans.com/snap/snap.js'});
 if(path==='/api/biteship/check'&&req.method==='GET'){await limit(req,env,'biteship-check',8);const d=await biteship(env,'/v1/couriers');const a=Array.isArray(d.couriers)?d.couriers:[];return json({success:true,message:'Biteship merespons.',availableServiceCount:a.length,sampleServices:a.slice(0,5).map(x=>({courierName:x.courier_name,courierCode:x.courier_code,serviceName:x.courier_service_name}))});}
 if(path==='/api/areas'&&req.method==='GET'){
  await limit(req,env,'areas',35);const q=(url.searchParams.get('q')||'').trim();if(q.length<3||q.length>100)throw err('Ketik nama wilayah/kode pos 3–100 karakter.');
  const d=await biteship(env,'/v1/maps/areas?countries=ID&input='+encodeURIComponent(q)+'&type=single');return json({success:true,areas:(d.areas||[]).map(normalizeArea).filter(x=>x.id).slice(0,15)});
 }
 if(path==='/api/shipping/rates'&&req.method==='POST'){
  requireSameOrigin(req);await limit(req,env,'rates',18);const b=await readJSON(req);
  if(['items','quantity','qty','weight','value','price','amount','parcel'].some(k=>Object.hasOwn(b,k)))throw err('Harga, berat, jumlah hanya dihitung di server.');
  const p=await getProduct(env,String(b.productId||'')),dest=String(b.destinationAreaId||'');if(!p||!p.published||p.status!=='Ready')throw err('Kamera sedang tidak tersedia.',409);
  if(!/^[a-zA-Z0-9_-]{6,120}$/.test(dest))throw err('Pilih wilayah tujuan dari pencarian Biteship.');
  const origin=env.BITESHIP_ORIGIN_AREA_ID?{origin_area_id:env.BITESHIP_ORIGIN_AREA_ID}:{origin_postal_code:Number(env.BITESHIP_ORIGIN_POSTAL_CODE||0)};
  if(!origin.origin_area_id&&!/^\d{5}$/.test(env.BITESHIP_ORIGIN_POSTAL_CODE||''))throw err('Kode pos asal belum disetel.',503);
  const item={name:(p.brand+' '+p.model).slice(0,100),description:'One unique digicam per package',category:'electronic',value:p.price,quantity:1,weight:Number(env.BITESHIP_ITEM_WEIGHT_GRAMS||1000),length:Number(env.BITESHIP_ITEM_LENGTH_CM||20),width:Number(env.BITESHIP_ITEM_WIDTH_CM||15),height:Number(env.BITESHIP_ITEM_HEIGHT_CM||12)};
  const d=await biteship(env,'/v1/rates/couriers','POST',{...origin,destination_area_id:dest,couriers:env.BITESHIP_COURIERS||'jne',items:[item]});
  const prices=(d.pricing||[]).map((r,i)=>({courierName:String(r.courier_name||'Kurir'),courierCode:String(r.courier_code||''),serviceName:String(r.courier_service_name||r.service_name||'Layanan'),serviceCode:String(r.courier_service_code||''),duration:String(r.duration||''),price:Number(r.price)})).filter(r=>Number.isSafeInteger(r.price)&&r.price>=1000&&!/jtr|cargo|truck|heavy/i.test(r.serviceCode+' '+r.serviceName)).sort((a,b)=>a.price-b.price).slice(0,15);
  const pricing=[];for(const r of prices){const quoteId=id();await env.DB.prepare('INSERT INTO shipping_quotes(id,product_id,destination_area_id,price,service_name,expires_at) VALUES(?,?,?,?,?,?)').bind(quoteId,p.id,dest,r.price,r.courierName+' '+r.serviceName,epoch()+180000).run();pricing.push({...r,quoteId});}
  return json({success:true,pricing,quoteMeta:{quantity:1,productId:p.id,destinationAreaId:dest,notAnOrder:true}});
 }
 if(path==='/api/midtrans/create-checkout'&&req.method==='POST'){
  requireSameOrigin(req);await limit(req,env,'midtrans-checkout',8);if(env.ENABLE_TEST_PAYMENT!=='true')throw err('Checkout uji sedang dinonaktifkan.',403);
  const b=await readJSON(req);if(['price','amount','gross_amount','items','quantity','qty','shippingPrice','shippingFee'].some(k=>Object.hasOwn(b,k)))throw err('Manipulasi harga/ongkir tidak diizinkan.');
  const buyer=validateBuyer(b),p=await getProduct(env,String(b.productId||''));if(!p||!p.published||p.status!=='Ready')throw err('Unit tidak tersedia untuk checkout.',409);
  const quote=await env.DB.prepare('SELECT * FROM shipping_quotes WHERE id=? AND product_id=? AND destination_area_id=? AND expires_at>? AND used_at IS NULL').bind(String(b.shippingQuoteId||''),p.id,String(b.destinationAreaId||''),epoch()).first();
  if(!quote)throw err('Quote ongkir tidak ditemukan/kedaluwarsa. Hitung ulang ongkir.',409);
  if(env.TURNSTILE_SECRET_KEY){
   const token=String(b.turnstileToken||'');if(!token)throw err('Verifikasi anti-bot wajib diisi.',403);
   const verify=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret:env.TURNSTILE_SECRET_KEY,response:token}),signal:AbortSignal.timeout(7000)});
   const v=await verify.json();if(!v.success)throw err('Verifikasi anti-bot gagal. Coba lagi.',403);
  }
  const amount=p.price+quote.price,orderId='YR-SBX-'+crypto.randomUUID().replace(/-/g,'').slice(0,20);
  if(!Number.isSafeInteger(amount)||amount<1000||amount>1e9)throw err('Total pembayaran tidak valid.');
  const consumed=await env.DB.prepare('UPDATE shipping_quotes SET used_at=? WHERE id=? AND used_at IS NULL AND expires_at>?').bind(epoch(),quote.id,epoch()).run();
  if(!consumed.meta?.changes)throw err('Quote ongkir sudah digunakan. Cek ongkir ulang.',409);
  const snap=await createSnap(env,orderId,amount,[{id:p.id,price:p.price,name:(p.brand+' '+p.model).slice(0,50)},{id:'shipping',price:quote.price,name:'Ongkos kirim'}],buyer);
  await env.DB.prepare('INSERT INTO orders(order_id,kind,amount,product_id,product_name,buyer_name,buyer_phone,buyer_email,address,destination_area_id,shipping,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(orderId,'checkout',amount,p.id,(p.brand+' '+p.model).slice(0,130),buyer.name,buyer.phone,buyer.email,buyer.address,quote.destination_area_id,quote.price,'pending',now(),now()).run();
  return json({success:true,orderId,amount,...snap},201);
 }
 if(path==='/api/midtrans/notification'&&req.method==='POST'){
  await limit(req,env,'midtrans-notify',60);const b=await readJSON(req,15000);if(!midtransConfigured(env))throw err('Midtrans Sandbox belum terkonfigurasi.',503);
  if(!b.order_id||!b.status_code||!b.gross_amount||!/^[0-9a-f]{128}$/i.test(String(b.signature_key||'')))throw err('Format webhook Midtrans tidak valid.',403);
  const expected=await sha512(String(b.order_id)+String(b.status_code)+String(b.gross_amount)+env.MIDTRANS_SERVER_KEY);let diff=0;for(let i=0;i<128;i++)diff|=expected.charCodeAt(i)^String(b.signature_key).toLowerCase().charCodeAt(i);if(diff)throw err('Signature webhook tidak cocok.',403);
  const order=await env.DB.prepare('SELECT * FROM orders WHERE order_id=?').bind(String(b.order_id)).first();if(!order||Number(b.gross_amount)!==order.amount)throw err('Order webhook tidak dikenal/nominal tidak cocok.',404);
  const updated=await checkAndSetPaid(env,order);if(updated.status==='paid')ctx.waitUntil(maybeReceipt(env,order.order_id));return json({success:true});
 }
 const match=path.match(/^\/api\/midtrans\/orders\/([A-Za-z0-9_.~-]{1,80})\/status$/);
 if(match&&req.method==='GET'){
  await limit(req,env,'midtrans-status',25);const order=await env.DB.prepare('SELECT * FROM orders WHERE order_id=?').bind(match[1]).first();if(!order)throw err('Order Sandbox tidak ditemukan.',404);
  const updated=await checkAndSetPaid(env,order);
  // Await receipt processing on the explicit status-check path so the buyer sees the real email result,
  // rather than a stale not_sent value returned before the background task updates D1.
  if(updated.status==='paid')await maybeReceipt(env,order.order_id);
  const o=await env.DB.prepare('SELECT * FROM orders WHERE order_id=?').bind(order.order_id).first();
  const mail=emailConfig(env);
  return json({success:true,order:orderPublic(o),transactionStatus:updated.status,emailReady:mail.ready,emailMissing:mail.missing});
 }
 return json({success:false,error:'API endpoint tidak dikenal.'},404);
}

export default {
 async fetch(req,env,ctx){
  try{
   const url=new URL(req.url),path=url.pathname;
   if(path.startsWith('/api/')){return security(await api(req,env,ctx,path,url),API_CSP,true);}
   if(path==='/data.js'){
    const p=(await listProducts(env)).map(({createdAt,updatedAt,published,...x})=>x);
    const data='window.YR_PRODUCTS = '+JSON.stringify(p).replace(/</g,'\\u003c')+';\nwindow.YR_RENTALS = '+JSON.stringify(rentals).replace(/</g,'\\u003c')+';\n'+'window.YR_WA = '+JSON.stringify(validWANumber(env.YUNGROLL_WA_NUMBER)?String(env.YUNGROLL_WA_NUMBER):'')+';\n'+await quizDataJs(env);
    return security(new Response(data,{headers:{'content-type':'text/javascript; charset=utf-8','cache-control':'no-store'}}));
   }
   if(path==='/admin.html'){
    if(!await adminSession(req,env))return security(Response.redirect(url.origin+'/admin-login.html',302),PAGE_CSP,true);
    return security(await env.ASSETS.fetch(req),PAGE_CSP,true);
   }
   if(path==='/checkout'||path==='/checkout.html')return security(await env.ASSETS.fetch(req),CHECKOUT_CSP);
   if(path.startsWith('/assets/uploads/')){
    if(req.method!=='GET'&&req.method!=='HEAD')throw err('Metode tidak didukung.',405);
    const key=path.slice('/assets/'.length);if(!/^uploads\/[a-f0-9-]{36}\.(jpg|png|webp)$/.test(key))throw err('Foto tidak ditemukan.',404);
    const object=await env.PHOTOS.get(key);if(!object)throw err('Foto tidak ditemukan.',404);
    return security(new Response(req.method==='HEAD'?null:object.body,{headers:{'content-type':object.httpMetadata?.contentType||'application/octet-stream','cache-control':'public, max-age=3600'}}));
   }
   if(req.method!=='GET'&&req.method!=='HEAD')throw err('Metode tidak didukung.',405);
   return security(await env.ASSETS.fetch(req),PAGE_CSP,path.startsWith('/admin'));
  }catch(e){console.error('YUNGROLL endpoint failed',new URL(req.url).pathname,e.status||500);return security(safeError(e),API_CSP,true);}
 }
};
