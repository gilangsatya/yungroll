// Pure utilities for validation, formatting and safe output. Can be tested without Cloudflare credentials.
export const fail=(message,status=400)=>Object.assign(new Error(message),{status});
export const string=(value,max)=>typeof value==='string'?value.trim().slice(0,max+1):'';
export const escapeHTML=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const rupiah=n=>'Rp'+new Intl.NumberFormat('id-ID').format(n);
export function validateBuyer(body){
  if(!body||typeof body!=='object'||Array.isArray(body))throw fail('Formulir tidak valid.');
  const name=string(body.name,100),phone=string(body.phone,22),email=string(body.email,120).toLowerCase(),emailConfirm=string(body.emailConfirm,120).toLowerCase(),address=string(body.address,600);
  if(name.length<3||name.length>100||!/[\p{L}]/u.test(name))throw fail('Nama penerima minimal 3 dan maksimal 100 karakter.');
  if(!/^(?:\+62|62|0)8\d{8,11}$/.test(phone.replace(/[\s-]/g,'')))throw fail('Nomor HP Indonesia tidak valid. Gunakan 08xxxxxxxxxx.');
  if(email.length<6||email.length>120||!/^[-a-zA-Z0-9.!#$%&'*+/=?^_`{|}~]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z]{2,})+$/.test(email))throw fail('Isi alamat email yang valid.');
  if(email!==emailConfirm)throw fail('Konfirmasi email tidak sama. Periksa kembali alamat email.');
  if(address.length<15||address.length>600)throw fail('Alamat lengkap perlu 15–600 karakter, termasuk patokan/RT/RW jika ada.');
  if(!/^[a-zA-Z0-9_-]{6,120}$/.test(String(body.destinationAreaId||'')))throw fail('Pilih wilayah tujuan dari hasil pencarian.');
  return {name,phone,email,address};
}
export function validateProduct(body,prior){
  if(!body||typeof body!=='object'||Array.isArray(body))throw fail('Data kamera tidak valid.');
  const brand=string(body.brand,60),model=string(body.model,100),price=Number(body.price),status=String(body.status||'Ready');
  if(brand.length<2||brand.length>60||model.length<2||model.length>100||!Number.isSafeInteger(price)||price<1000||price>1e9||!['Ready','On hold','Sold'].includes(status))throw fail('Periksa merek, model, harga dan status stok.');
  const safeMedia=name=>typeof name==='string'&&name.length<=180&&/^(?:uploads\/[a-f0-9-]{36}\.(?:jpg|png|webp)|(?:cameras\/|photos\/)?[a-z0-9-]+\.(?:jpg|jpeg|png|webp|svg))$/i.test(name);
  const img=body.img||prior?.img||'camera-fallback.svg',shots=body.shots??prior?.shots??[],conditionPhotos=body.conditionPhotos??prior?.conditionPhotos??[];
  if(!safeMedia(img)||!Array.isArray(shots)||shots.length>6||shots.some(x=>!safeMedia(x))||!Array.isArray(conditionPhotos)||conditionPhotos.length>4||conditionPhotos.some(x=>x&&!safeMedia(x)))throw fail('Daftar gambar tidak valid. Maksimal 4 foto kondisi dan 6 hasil jepretan.');
  const p={id:prior?.id,brand,model,price,status,published:body.published===true,category:string(body.category||'Digicam',50),color:string(body.color||'',30),mp:string(body.mp||'-',40),lcd:string(body.lcd||'-',40),memory:string(body.memory||'-',40),condition:string(body.condition||'',4000),img,shots,conditionPhotos,isDemo:prior?.isDemo||false};
  if(p.condition.length>4000||!p.category||p.category.length>50)throw fail('Deskripsi kondisi terlalu panjang atau data kamera tidak valid.');
  // Foto kondisi dan hasil jepretan bersifat fleksibel: tidak ada jumlah minimum untuk publikasi (maks 4 kondisi, 6 hasil).
  return p;
}
export const paymentState=(s,f='accept')=>s==='settlement'||(s==='capture'&&f==='accept')?'paid':s==='capture'?'review':['cancel','deny','expire','failure','refund','partial_refund'].includes(s)?s:'pending';
export function receiptHTML(order,waNumber,sandbox=true){
  const link='https://wa.me/'+waNumber+'?text='+encodeURIComponent(`Halo yungroll! Saya ${order.buyer_name}, mau bertanya tentang pesanan ${order.order_id}.`);
  const line=(label,value)=>`<tr><td style="padding:12px 0;border-bottom:1px solid #D2D2D7;color:#6E6E73">${escapeHTML(label)}</td><td style="padding:12px 0;border-bottom:1px solid #D2D2D7;text-align:right;font-weight:600">${escapeHTML(value)}</td></tr>`;
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#ffffff;font-family:-apple-system,'Segoe UI',Helvetica,Arial,sans-serif;color:#1D1D1F"><div style="max-width:560px;margin:24px auto;background:#ffffff;border:1px solid #D2D2D7;border-radius:20px;overflow:hidden"><div style="padding:28px 32px 0"><div style="font:700 22px/1 -apple-system,'Segoe UI',Helvetica,Arial,sans-serif;letter-spacing:-1px;color:#1D1D1F">yungroll<span style="font-size:11px;vertical-align:top;margin-left:2px;color:#B5412F">✳</span></div><div style="font:500 11px/1.4 'DM Mono',ui-monospace,Menlo,Consolas,monospace;letter-spacing:1px;color:#6E6E73;margin-top:12px">ORDER RECEIPT</div></div><div style="padding:24px 32px 32px"><h1 style="font-size:28px;line-height:1.15;letter-spacing:-1px;font-weight:600;margin:0 0 14px">Pembayaran berhasil.</h1><p style="margin:0 0 20px;line-height:1.5">Halo <strong>${escapeHTML(order.buyer_name)}</strong>, pembayaran ${sandbox?'simulasi ':''}pesananmu sudah terverifikasi.</p><table style="width:100%;border-collapse:collapse;font-size:14px;border-top:1px solid #D2D2D7">${line('Order ID',order.order_id)}${line('Kamera',order.product_name||'Transaksi uji')}${line('Total pembayaran',rupiah(order.amount))}${line('Status','LUNAS'+(sandbox?' — SANDBOX':''))}</table><p style="margin:24px 0 16px;line-height:1.5">Ada pertanyaan tentang pesanan atau pengiriman? Klik tombol berikut. Pesan dengan Order ID sudah kami siapkan.</p><a href="${escapeHTML(link)}" style="display:block;text-align:center;padding:15px 24px;background:#1D1D1F;color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;border-radius:999px">Chat yungroll via WhatsApp ↗</a><p style="color:#6E6E73;font-size:12px;line-height:1.5;margin:24px 0 0;padding:12px 14px;background:#F5F5F7;border-left:3px solid #B5412F;border-radius:8px">${sandbox?'INI HANYA PENGUJIAN MIDTRANS SANDBOX. BUKAN BUKTI PEMBELIAN NYATA.':'Simpan email ini sebagai ringkasan pesanan.'} Pesan WhatsApp tidak terkirim sampai kamu menekan Kirim.</p><p style="font:500 11px/1.4 'DM Mono',ui-monospace,Menlo,Consolas,monospace;letter-spacing:1px;color:#6E6E73;margin:20px 0 0">yungroll · yungroll.com</p></div></div></body></html>`;
}
export const validWANumber=value=>/^62[0-9]{9,13}$/.test(String(value||''));

// Safe preview/test email: intentionally NOT a receipt and NOT proof of purchase.
export function testEmailHTML(waNumber){
 const message=encodeURIComponent('Halo yungroll! Saya sedang menguji tautan customer support dari email percobaan.');
 const wa='https://wa.me/'+waNumber+'?text='+message;
 return `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#ffffff;font-family:-apple-system,'Segoe UI',Helvetica,Arial,sans-serif;color:#1D1D1F"><div style="max-width:560px;margin:24px auto;background:#ffffff;border:1px solid #D2D2D7;border-radius:20px;overflow:hidden"><div style="padding:28px 32px 0"><div style="font:700 22px/1 -apple-system,'Segoe UI',Helvetica,Arial,sans-serif;letter-spacing:-1px;color:#1D1D1F">yungroll<span style="font-size:11px;vertical-align:top;margin-left:2px;color:#B5412F">✳</span></div><div style="font:500 11px/1.4 'DM Mono',ui-monospace,Menlo,Consolas,monospace;letter-spacing:1px;color:#6E6E73;margin-top:12px">EMAIL TEST</div></div><div style="padding:24px 32px 32px"><p style="font:500 11px/1.4 'DM Mono',ui-monospace,Menlo,Consolas,monospace;letter-spacing:1px;color:#B5412F;margin:0">TEST MODE · NO PAYMENT</p><h1 style="margin:10px 0 14px;font-size:28px;line-height:1.15;letter-spacing:-1px;font-weight:600">Email yungroll aktif.</h1><p style="line-height:1.5;margin:0 0 12px">Halo! Ini adalah <b>email percobaan</b> dari dashboard admin yungroll.</p><p style="line-height:1.5;margin:0 0 12px">Jika kamu menerima pesan ini, permintaan pengiriman sudah diproses oleh penyedia email. Ini <b>bukan receipt, bukan konfirmasi pembayaran, dan bukan pesanan sungguhan.</b></p><p style="margin:24px 0 16px">Coba tombol bantuan berikut:</p><a href="${escapeHTML(wa)}" style="display:block;text-align:center;padding:15px 24px;background:#1D1D1F;color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;border-radius:999px">Chat yungroll via WhatsApp ↗</a><p style="margin:20px 0 0;font-size:12px;line-height:1.5;color:#6E6E73">WhatsApp terbuka dengan teks contoh; tidak mengirim pesan sampai penerima menekan Kirim.</p><hr style="border:0;border-top:1px solid #D2D2D7;margin:20px 0"><div style="font:500 11px/1.4 'DM Mono',ui-monospace,Menlo,Consolas,monospace;letter-spacing:1px;color:#6E6E73">yungroll · yungroll.com · TEST EMAIL — TIDAK ADA TRANSAKSI</div></div></div></body></html>`;
}

// Konfigurasi kuis "Bantu saya memilih kamera" dari admin. Menolak data berbahaya; tidak ada jumlah minimum.
const QUIZ_TEXT_KEYS=['title','firstTime','experienced','pickTitle','pickHint','brandTitle','resultTitle','emptyText'];
export function validateQuiz(body){
  if(!body||typeof body!=='object'||Array.isArray(body))throw fail('Data kuis tidak valid.');
  const safeSrc=s=>typeof s==='string'&&s.length<=180&&/^(?:uploads\/[a-f0-9-]{36}\.(?:jpg|png|webp)|(?:cameras\/)?[a-z0-9-]+\.(?:jpg|jpeg|png|webp|svg))$/i.test(s);
  const brandsIn=body.brands??[],photosIn=body.photos??[],textsIn=body.texts??{};
  if(!Array.isArray(brandsIn)||brandsIn.length>8)throw fail('Merek kuis maksimal 8.');
  const brands=[];
  for(const b of brandsIn){const v=string(b,30);if(!v||v.length>30)throw fail('Nama merek kuis 1 sampai 30 karakter.');if(!brands.includes(v))brands.push(v);}
  if(!Array.isArray(photosIn)||photosIn.length>12)throw fail('Foto kuis maksimal 12.');
  const seen=new Set(),photos=photosIn.map((p,i)=>{
    if(!p||typeof p!=='object')throw fail('Data foto kuis tidak valid.');
    const label=string(p.label,60),brand=string(p.brand,30),src=p.src;
    if(!label||label.length>60)throw fail('Label foto kuis 1 sampai 60 karakter.');
    if(brand.length>30)throw fail('Merek foto kuis maksimal 30 karakter.');
    if(!safeSrc(src))throw fail('Foto kuis tidak valid. Unggah JPG, PNG, atau WebP.');
    const products=Array.isArray(p.products)?p.products:[];
    if(products.length>8||products.some(x=>typeof x!=='string'||!/^[a-z0-9-]{2,90}$/.test(x)))throw fail('Daftar unit pada foto kuis tidak valid (maksimal 8).');
    let id=typeof p.id==='string'&&/^[a-z0-9-]{1,40}$/.test(p.id)?p.id:'p'+(i+1);
    while(seen.has(id))id+='x';
    seen.add(id);
    return {id,src,label,brand,products:[...new Set(products)]};
  });
  const texts={};
  for(const k of QUIZ_TEXT_KEYS){if(textsIn[k]===undefined||textsIn[k]==='')continue;const v=string(textsIn[k],160);if(v.length>160)throw fail('Teks kuis maksimal 160 karakter.');texts[k]=v;}
  return {demo:false,brands,photos,texts};
}
