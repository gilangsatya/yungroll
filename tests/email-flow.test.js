import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';
import {testEmailHTML,receiptHTML} from '../src/core.js';

class FakeDB{
 constructor(){this.sessions=new Map();this.limits=new Map();}
 prepare(sql){const db=this,args=[];return {
  bind(...values){args.push(...values);return this;},
  async first(){
   if(sql.includes('FROM admin_sessions')){const s=db.sessions.get(args[0]);return s?.expires_at>args[1]?s:null;}
   if(sql.includes('SELECT cnt FROM rate_limits'))return {cnt:db.limits.get(args[0])||0};
   throw Error('Unexpected first query '+sql);
  },
  async run(){
   if(sql.includes('INSERT INTO rate_limits')){db.limits.set(args[0],(db.limits.get(args[0])||0)+1);return{meta:{changes:1}};}
   if(sql.includes('DELETE FROM admin_sessions'))return{meta:{changes:1}};
   if(sql.includes('INSERT INTO admin_sessions')){db.sessions.set(args[0],{id:args[0],csrf:args[1],expires_at:args[2]});return{meta:{changes:1}};}
   throw Error('Unexpected run query '+sql);
  }
 };}
}
const root='http://127.0.0.1:8787';
const ctx={waitUntil(){}};
function makeEnv(){return {DB:new FakeDB(),ADMIN_PASSWORD:'Password-unik-untuk-test',RESEND_API_KEY:'re_testkeywithtenmorecharacters',RECEIPT_FROM:'YUNGROLL <receipt@yungroll.com>',YUNGROLL_WA_NUMBER:'6281234567890',ENABLE_SANDBOX_EMAIL:'true',ASSETS:{fetch:async()=>new Response('ok')}};}
async function login(env,base=root){const res=await worker.fetch(new Request(base+'/api/admin/login',{method:'POST',headers:{'Content-Type':'application/json',origin:base},body:JSON.stringify({password:env.ADMIN_PASSWORD})}),env,ctx);assert.equal(res.status,200);return{cookie:res.headers.get('set-cookie').split(';')[0],csrf:(await res.json()).csrf};}
function request(path,payload,session={},base=root){return new Request(base+path,{method:'POST',headers:{'Content-Type':'application/json',origin:base,...(session.cookie?{cookie:session.cookie}:{}),...(session.csrf?{'x-admin-csrf':session.csrf}:{})},body:JSON.stringify(payload)});}

test('template percobaan eksplisit BUKAN receipt/pembayaran asli dan tautan WA encoded',()=>{
 const html=testEmailHTML('6281234567890');
 assert.match(html,/TEST MODE · NO PAYMENT/);
 assert.match(html,/bukan receipt/i);
 assert.match(html,/wa\.me\/6281234567890\?text=/);
 assert.doesNotMatch(html,/Pembayaran Berhasil/);
 const receipt=receiptHTML({buyer_name:'Santi',product_name:'Canon A620',order_id:'YR-SBX-01',amount:350000,shipping:10000},'6281234567890',true);
 assert.match(receipt,/YR-SBX-01/);
 assert.match(receipt,/SANDBOX/);
});

test('email test ditolak tanpa login atau tanpa CSRF',async()=>{
 const e=makeEnv();const payload={email:'penerima@example.com',confirmEmail:'penerima@example.com'};
 assert.equal((await worker.fetch(request('/api/admin/email/test',payload),e,ctx)).status,401);
 const session=await login(e);
 assert.equal((await worker.fetch(request('/api/admin/email/test',payload,{cookie:session.cookie}),e,ctx)).status,403);
});

test('email configuration hanya menampilkan status tanpa API key',async()=>{
 const e=makeEnv();const s=await login(e);
 const res=await worker.fetch(new Request(root+'/api/admin/email/config',{headers:{cookie:s.cookie}}),e,ctx);
 assert.equal(res.status,200);const text=await res.text();assert.equal(JSON.parse(text).ready,true);assert.ok(!text.includes(e.RESEND_API_KEY));
 e.ENABLE_SANDBOX_EMAIL='false';const res2=await worker.fetch(new Request(root+'/api/admin/email/config',{headers:{cookie:s.cookie}}),e,ctx);
 assert.deepEqual((await res2.json()).missing,['ENABLE_SANDBOX_EMAIL']);
});

test('email tidak terkirim kalau fitur belum aktif, tanpa panggil provider',async()=>{
 const e=makeEnv();e.ENABLE_SANDBOX_EMAIL='false';const s=await login(e);
 const res=await worker.fetch(request('/api/admin/email/test',{email:'penerima@example.com',confirmEmail:'penerima@example.com'},s),e,ctx);
 assert.equal(res.status,503);
});

test('email test: hanya dikirim setelah validasi alamat, provider menerima test tanpa receipt',async()=>{
 const e=makeEnv(),s=await login(e);
 const wrong=await worker.fetch(request('/api/admin/email/test',{email:'penerima@example.com',confirmEmail:'lain@example.com'},s),e,ctx);
 assert.equal(wrong.status,400);
 const original=globalThis.fetch;
 let count=0;try{
  globalThis.fetch=async(url,init)=>{count++;assert.equal(url,'https://api.resend.com/emails');const msg=JSON.parse(init.body);assert.match(msg.subject,/TEST SAJA/);assert.match(msg.html,/bukan receipt/i);assert.equal(msg.to[0],'penerima@example.com');assert.match(init.headers.Authorization,/^Bearer re_/);return new Response(JSON.stringify({id:'resend-test-provider-id'}),{status:200,headers:{'content-type':'application/json'}});};
  const res=await worker.fetch(request('/api/admin/email/test',{email:'penerima@example.com',confirmEmail:'penerima@example.com'},s),e,ctx);
  assert.equal(res.status,200);assert.equal((await res.json()).status,'accepted');assert.equal(count,1);
 }finally{globalThis.fetch=original;}
});

test('email test tidak aktif di domain produksi walaupun login sah',async()=>{
 const domain='https://yungroll.com',e=makeEnv(),s=await login(e,domain);
 const r=await worker.fetch(request('/api/admin/email/test',{email:'penerima@example.com',confirmEmail:'penerima@example.com'},s,domain),e,ctx);
 assert.equal(r.status,403);
});

test('email receipt dan uji mengikuti gaya V4: putih polos, tanpa gradient/blur/bayangan, tanpa warna lama, penanda tetap ada',()=>{
 const receipt=receiptHTML({buyer_name:'Santi',product_name:'Canon A620',order_id:'YR-SBX-01',amount:350000},'6281234567890',true);
 const test=testEmailHTML('6281234567890');
 for(const html of [receipt,test]){
  assert.match(html,/yungroll<span[^>]*>✳<\/span>/,'wordmark huruf kecil bertanda aksen');
  assert.doesNotMatch(html,/>yungroll\.</,'wordmark lama "yungroll." (dengan titik) hilang');
  assert.doesNotMatch(html,/gradient|blur\(|box-shadow|backdrop-filter/i);
  assert.doesNotMatch(html,/#9e2821|#b52822|#f5f2ed|#f3f1ec|DIGICAM ARCHIVE/i,'warna dan label gaya lama hilang');
  assert.match(html,/background:#ffffff/);assert.match(html,/#D2D2D7/);
  assert.match(html,/https:\/\/wa\.me\/6281234567890\?text=/);
 }
 assert.match(receipt,/SANDBOX/);assert.match(receipt,/YR-SBX-01/);assert.match(receipt,/Rp\s?350\.000/);
 assert.match(test,/bukan receipt/i);assert.match(test,/TEST MODE · NO PAYMENT/);assert.match(test,/TIDAK ADA TRANSAKSI/);
});
