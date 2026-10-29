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
  const safeMedia=name=>typeof name==='string'&&name.length<=180&&/^(?:uploads\/[a-f0-9-]{36}\.(?:jpg|png|webp)|[a-z0-9-]+\.(?:jpg|jpeg|png|webp|svg))$/i.test(name);
  const img=body.img||prior?.img||'camera-fallback.svg',shots=body.shots??prior?.shots??[],conditionPhotos=body.conditionPhotos??prior?.conditionPhotos??[];
  if(!safeMedia(img)||!Array.isArray(shots)||shots.length>6||shots.some(x=>!safeMedia(x))||!Array.isArray(conditionPhotos)||conditionPhotos.length>4||conditionPhotos.some(x=>x&&!safeMedia(x)))throw fail('Daftar gambar tidak valid. Maksimal 4 foto kondisi dan 6 hasil jepretan.');
  const p={id:prior?.id,brand,model,price,status,published:body.published===true,category:string(body.category||'Digicam',50),mp:string(body.mp||'-',40),lcd:string(body.lcd||'-',40),memory:string(body.memory||'-',40),condition:string(body.condition||'',4000),img,shots,conditionPhotos,isDemo:prior?.isDemo||false};
  if(p.condition.length>4000||!p.category||p.category.length>50)throw fail('Deskripsi kondisi terlalu panjang atau data kamera tidak valid.');
  // Demo products from seed are clearly labeled, and do not require real photo slots.
  // New, non-demo cameras require documented photos before becoming visible to buyers.
  if(p.published&&!p.isDemo&&(!conditionPhotos.every(Boolean)||conditionPhotos.length!==4||shots.length<1))throw fail('Untuk publikasi unit baru, isi 4 foto kondisi dan minimal 1 foto hasil jepretan. Simpan sebagai draft dulu.');
  return p;
}
export const paymentState=(s,f='accept')=>s==='settlement'||(s==='capture'&&f==='accept')?'paid':s==='capture'?'review':['cancel','deny','expire','failure','refund','partial_refund'].includes(s)?s:'pending';
export function receiptHTML(order,waNumber,sandbox=true){
  const link='https://wa.me/'+waNumber+'?text='+encodeURIComponent(`Halo YUNGROLL! Saya ${order.buyer_name}, mau bertanya tentang pesanan ${order.order_id}.`);
  const line=(label,value)=>`<tr><td style="padding:9px 0;color:#666">${escapeHTML(label)}</td><td style="padding:9px 0;text-align:right;font-weight:600">${escapeHTML(value)}</td></tr>`;
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#f5f2ed;font-family:Arial,sans-serif;color:#211c19"><div style="max-width:580px;margin:25px auto;background:#fff;border:1px solid #ddd9d2;padding:30px"><div style="background:#9e2821;padding:24px;color:#fff"><strong style="font-size:27px;letter-spacing:1px">YUNGROLL.</strong><div style="font-size:12px;margin-top:9px">DIGICAM ARCHIVE / ORDER RECEIPT</div></div><h1 style="font-size:25px;margin-top:28px">Pembayaran Berhasil!</h1><p>Halo <strong>${escapeHTML(order.buyer_name)}</strong>, pembayaran ${sandbox?'simulasi ':''}pesananmu sudah terverifikasi.</p><table style="width:100%;border-collapse:collapse;font-size:14px">${line('Order ID',order.order_id)}${line('Kamera',order.product_name||'Transaksi uji')}${line('Total pembayaran',rupiah(order.amount))}${line('Status','LUNAS'+(sandbox?' — SANDBOX':''))}</table><p style="margin-top:25px">Ada pertanyaan tentang pesanan atau pengiriman? Klik tombol berikut. Pesan dengan Order ID sudah kami siapkan.</p><a href="${escapeHTML(link)}" style="display:block;text-align:center;padding:15px 16px;background:#24211e;color:#fff;text-decoration:none;font-weight:bold">Chat YUNGROLL via WhatsApp ↗</a><p style="color:#777;font-size:12px;margin-top:25px">${sandbox?'INI HANYA PENGUJIAN MIDTRANS SANDBOX. BUKAN BUKTI PEMBELIAN NYATA.':'Simpan email ini sebagai ringkasan pesanan.'} Pesan WhatsApp tidak terkirim sampai kamu menekan Kirim.</p><p style="font-size:11px;color:#777">YUNGROLL · yungroll.com</p></div></body></html>`;
}
export const validWANumber=value=>/^62[0-9]{9,13}$/.test(String(value||''));

// Safe preview/test email: intentionally NOT a receipt and NOT proof of purchase.
export function testEmailHTML(waNumber){
 const message=encodeURIComponent('Halo YUNGROLL! Saya sedang menguji tautan customer support dari email percobaan.');
 const wa='https://wa.me/'+waNumber+'?text='+message;
 return `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#f3f1ec;font-family:Arial,Helvetica,sans-serif;color:#181614"><div style="max-width:570px;margin:22px auto;background:white;border:1px solid #e2ddd6"><div style="background:#b52822;color:white;padding:26px 29px"><div style="font-weight:800;font-size:30px;letter-spacing:-1px">YUNGROLL.</div><div style="font-size:11px;letter-spacing:2px;margin-top:7px">DIGICAM ARCHIVE / EMAIL TEST</div></div><div style="padding:29px"><p style="font-size:12px;font-weight:700;letter-spacing:1px;color:#b52822">TEST MODE · NO PAYMENT</p><h1 style="margin:9px 0 14px;font-size:30px">Email YUNGROLL aktif.</h1><p>Halo! Ini adalah <b>email percobaan</b> dari dashboard admin YUNGROLL.</p><p>Jika kamu menerima pesan ini, permintaan pengiriman sudah diproses oleh penyedia email. Ini <b>bukan receipt, bukan konfirmasi pembayaran, dan bukan pesanan sungguhan.</b></p><p style="margin-top:23px">Coba tombol bantuan berikut:</p><a href="${escapeHTML(wa)}" style="display:block;background:#181614;color:white;text-decoration:none;text-align:center;padding:17px 16px;font-weight:700">Chat YUNGROLL via WhatsApp ↗</a><p style="margin-top:21px;font-size:12px;color:#666">WhatsApp terbuka dengan teks contoh; tidak mengirim pesan sampai penerima menekan Kirim.</p><hr style="border:0;border-top:1px solid #e2ddd6;margin:20px 0"><div style="font-size:11px;color:#666">YUNGROLL · yungroll.com · TEST EMAIL — TIDAK ADA TRANSAKSI</div></div></div></body></html>`;
}
