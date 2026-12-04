// MVC: MODEL — aturan validasi dan bentuk data (fungsi murni).
/* Fungsi-fungsi murni (nggak nyentuh database atau jaringan), jadi gampang dites dan gampang dijelaskan.
   Isi: validasi pembeli, produk, kuis, dan ulasan; ubah status Midtrans jadi status internal; escape HTML; dua template email. */
// Bikin Error yang bawa kode status HTTP; dipakai err()/safeError() di lib/http.js buat balikin pesan yang aman ditampilkan.
export const fail = (message, status = 400) => Object.assign(new Error(message), { status });
// Berapa menit satu unit ditahan buat satu pembeli; transaksi Midtrans kedaluwarsa di waktu yang sama.
export const HOLD_MINUTES = 15;
// Ambil string dari input, buang spasi di pinggir, potong ke panjang maksimal (+1 biar validasi "kepanjangan" tetap bisa ketahuan).
export const string = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max + 1) : '');
// Ganti karakter HTML berbahaya jadi entity, biar teks dari pengguna aman ditaruh di dalam email HTML.
export const escapeHTML = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
// Format angka jadi "Rp1.234.567" (format Indonesia, tanpa desimal).
export const rupiah = (n) => 'Rp' + new Intl.NumberFormat('id-ID').format(n);
// Nama file gambar yang aman: foto upload (uploads/<uuid>.ext) atau aset bawaan (cameras/, photos/).
export const safeMedia = (name) =>
  typeof name === 'string' &&
  name.length <= 180 &&
  /^(?:uploads\/[a-f0-9-]{36}\.(?:jpg|png|webp)|(?:cameras\/|photos\/)?[a-z0-9-]+\.(?:jpg|jpeg|png|webp|svg))$/i.test(
    name
  );
// Aturan isian checkout (SRS Revisi 6, Ketentuan Data P-004). Browser memakai aturan yang sama (public/js/app.js).
// Nama: hanya huruf dan spasi (tanpa angka dan simbol). Nomor WhatsApp: hanya angka, 08xxxxxxxxxx atau 628xxxxxxxxxx.
// Email: wajib memakai @ dengan domain yang valid. Konfirmasi email: aturan sama dengan email dan harus identik.
export const NAME_RE = /^\p{L}+(?: \p{L}+)*$/u;
export const PHONE_RE = /^(?:62|0)8\d{8,11}$/;
export const EMAIL_RE =
  /^[-a-zA-Z0-9.!#$%&'*+/=?^_`{|}~]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z]{2,})+$/;
// Alamat pengiriman dipecah (SRS Revisi 6): alamat jalan, kode pos (5 angka), lalu provinsi, kota/kabupaten, dan kecamatan yang
// diisi otomatis dari hasil pencarian Biteship, serta kelurahan yang diisi pembeli. Nama wilayah: huruf, spasi, titik, tanda hubung.
export const POSTAL_RE = /^\d{5}$/;
export const PLACE_RE = /^\p{L}[\p{L} .'-]{1,58}\p{L}\.?$/u;
// Validasi data pembeli pas checkout: nama, nomor HP Indonesia, email (harus sama dengan konfirmasinya), alamat, dan wilayah tujuan.
export function validateBuyer(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw fail('Formulir tidak valid.');
  const name = string(body.name, 100),
    phone = string(body.phone, 22),
    email = string(body.email, 120).toLowerCase(),
    emailConfirm = string(body.emailConfirm, 120).toLowerCase(),
    address = string(body.address, 300),
    postalCode = string(body.postalCode, 5),
    province = string(body.province, 60),
    city = string(body.city, 60),
    district = string(body.district, 60),
    village = string(body.village, 60);
  if (name.length < 3 || name.length > 100) throw fail('Nama penerima minimal 3 dan maksimal 100 karakter.');
  if (!NAME_RE.test(name)) throw fail('Nama hanya boleh berisi huruf dan spasi, tanpa angka atau simbol.');
  if (!PHONE_RE.test(phone)) throw fail('Nomor WhatsApp hanya boleh angka, contoh 081234567890.');
  if (email.length < 6 || email.length > 120 || !EMAIL_RE.test(email))
    throw fail('Email tidak valid. Gunakan @ dan domain yang benar, contoh nama@email.com.');
  if (!EMAIL_RE.test(emailConfirm))
    throw fail('Konfirmasi email tidak valid. Gunakan @ dan domain yang benar.');
  if (email !== emailConfirm) throw fail('Konfirmasi email tidak sama. Periksa kembali alamat email.');
  if (address.length < 10 || address.length > 300)
    throw fail('Alamat perlu 10–300 karakter: nama jalan, nomor rumah, RT/RW, atau patokan.');
  if (!POSTAL_RE.test(postalCode)) throw fail('Kode pos hanya boleh 5 angka, contoh 16680.');
  if (!/^[a-zA-Z0-9_-]{6,120}$/.test(String(body.destinationAreaId || '')))
    throw fail('Pilih wilayah tujuan dari hasil pencarian kode pos.');
  for (const [label, v] of [
    ['Provinsi', province],
    ['Kota/Kabupaten', city],
    ['Kecamatan', district]
  ])
    if (!PLACE_RE.test(v)) throw fail(label + ' belum terisi. Pilih wilayah dari hasil pencarian kode pos.');
  if (!PLACE_RE.test(village))
    throw fail('Kelurahan hanya boleh huruf, spasi, titik, atau tanda hubung (minimal 3 huruf).');
  // Satu teks alamat untuk database dan receipt: kolom orders.address tetap satu, jadi skema database tidak berubah.
  return {
    name,
    phone,
    email,
    address: `${address}, Kel. ${village}, Kec. ${district}, ${city}, ${province} ${postalCode}`
  };
}
// Validasi data kamera dari admin (tambah atau ubah): merek, model, harga, status stok, dan daftar foto.
// prior = data lama kalau ini update sebagian (field yang nggak dikirim tetap pakai nilai lama).
export function validateProduct(body, prior) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw fail('Data kamera tidak valid.');
  const brand = string(body.brand, 60),
    model = string(body.model, 100),
    price = Number(body.price),
    status = String(body.status || 'Ready');
  if (
    brand.length < 2 ||
    brand.length > 60 ||
    model.length < 2 ||
    model.length > 100 ||
    !Number.isSafeInteger(price) ||
    price < 1000 ||
    price > 1e9 ||
    !['Ready', 'On hold', 'Sold'].includes(status)
  )
    throw fail('Periksa merek, model, harga dan status stok.');
  const img = body.img || prior?.img || 'camera-fallback.svg',
    shots = body.shots ?? prior?.shots ?? [],
    conditionPhotos = body.conditionPhotos ?? prior?.conditionPhotos ?? [];
  if (
    !safeMedia(img) ||
    !Array.isArray(shots) ||
    shots.length > 6 ||
    shots.some((x) => !safeMedia(x)) ||
    !Array.isArray(conditionPhotos) ||
    conditionPhotos.length > 4 ||
    conditionPhotos.some((x) => x && !safeMedia(x))
  )
    throw fail('Daftar gambar tidak valid. Maksimal 4 foto kondisi dan 6 hasil foto kamera.');
  const p = {
    id: prior?.id,
    brand,
    model,
    price,
    status,
    published: body.published === true,
    category: string(body.category || 'Digicam', 50),
    color: string(body.color || '', 30),
    mp: string(body.mp || '-', 40),
    lcd: string(body.lcd || '-', 40),
    memory: string(body.memory || '-', 40),
    condition: string(body.condition || '', 4000),
    img,
    shots,
    conditionPhotos,
    isDemo: prior?.isDemo || false
  };
  if (p.condition.length > 4000 || !p.category || p.category.length > 50)
    throw fail('Deskripsi kondisi terlalu panjang atau data kamera tidak valid.');
  // Jumlah foto nggak ada minimumnya, cuma dibatasi maksimal (4 kondisi, 6 hasil foto kamera).
  return p;
}
// Validasi ulasan dari admin: nama 2-40, bintang 1-5, isi 10-300, unit boleh kosong (maks 60). prior = data lama kalau cuma update sebagian.
export function validateReview(body, prior) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw fail('Data ulasan tidak valid.');
  const src = { ...prior, ...body },
    name = string(src.name, 40),
    text = string(src.body, 300),
    product = string(src.product || '', 60),
    stars = Number(src.stars);
  if (name.length < 2 || name.length > 40) throw fail('Nama pemberi ulasan 2–40 karakter.');
  if (!Number.isInteger(stars) || stars < 1 || stars > 5)
    throw fail('Bintang harus bilangan bulat 1 sampai 5.');
  if (text.length < 10 || text.length > 300) throw fail('Isi ulasan 10–300 karakter.');
  if (product.length > 60) throw fail('Nama unit maksimal 60 karakter.');
  return {
    name,
    stars,
    body: text,
    product,
    published: body.published !== undefined ? body.published === true : prior ? !!prior.published : true
  };
}
// Ubah status mentah dari Midtrans (transaction_status + fraud_status) jadi status internal yang dipakai tabel orders.
export const paymentState = (s, f = 'accept') =>
  s === 'settlement' || (s === 'capture' && f === 'accept')
    ? 'paid'
    : s === 'capture'
      ? 'review'
      : ['cancel', 'deny', 'expire', 'failure', 'refund', 'partial_refund'].includes(s)
        ? s
        : 'pending';
// Email receipt bergaya sama kayak situs: latar krem, kartu putih, titik REC oranye.
// Pakai tabel dan style inline biar tampil benar di Gmail dan Outlook; font ada fallback-nya.
const EMAIL_FONT = "-apple-system,'Segoe UI',Helvetica,Arial,sans-serif",
  EMAIL_SERIF = "'Instrument Serif',Georgia,'Times New Roman',serif",
  EMAIL_MONO = "'DM Mono',ui-monospace,Menlo,Consolas,monospace";
// Label kecil bertitik oranye (contoh "ORDER RECEIPT") di bagian atas email.
const emailLabel = (text, color = '#66645D') =>
  `<p style="margin:0;font:500 12px/1.4 ${EMAIL_MONO};letter-spacing:1px;color:${color}"><span style="color:#C2410C">●</span>&nbsp; ${escapeHTML(text)}</p>`;
// Tombol pil oranye (link WhatsApp) di dalam email.
const emailButton = (href, text) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse"><tr><td align="center" style="border-radius:999px;background:#C2410C"><a href="${escapeHTML(href)}" style="display:block;padding:16px 24px;color:#ffffff;text-decoration:none;font:600 16px/1.2 ${EMAIL_FONT};border-radius:999px">${escapeHTML(text)}</a></td></tr></table>`;
// Bungkus kartu email: logo yungroll + label di atas, isi (body) di tengah, catatan kaki di bawah. Dipakai receiptHTML dan testEmailHTML.
function emailShell(title, kicker, body, footer) {
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${escapeHTML(title)}</title></head><body style="margin:0;padding:0;background:#F7F6F2;font-family:${EMAIL_FONT};color:#141414"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:#F7F6F2"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;border-collapse:separate;background:#ffffff;border:1px solid #E3E1DA;border-radius:24px"><tr><td style="padding:28px 28px 0"><div style="font:700 22px/1 ${EMAIL_FONT};letter-spacing:-1px;color:#141414">yungroll<span style="display:inline-block;width:7px;height:7px;margin:0 0 0 2px;border-radius:50%;background:#C2410C;vertical-align:top"></span></div><div style="margin-top:20px">${kicker}</div></td></tr><tr><td style="padding:12px 28px 28px">${body}</td></tr></table><p style="max-width:560px;margin:16px auto 0;font:500 12px/1.5 ${EMAIL_MONO};letter-spacing:1px;color:#66645D">${escapeHTML(footer)}</p></td></tr></table></body></html>`;
}
export function receiptHTML(order, waNumber, sandbox = true) {
  const link =
    'https://wa.me/' +
    waNumber +
    '?text=' +
    encodeURIComponent(
      `Halo yungroll! Saya ${order.buyer_name}, mau bertanya tentang pesanan ${order.order_id}.`
    );
  const line = (label, value, strong = false) =>
    `<tr><td style="padding:13px 0;border-bottom:1px solid #E3E1DA;color:#66645D;font-size:14px">${escapeHTML(label)}</td><td style="padding:13px 0;border-bottom:1px solid #E3E1DA;text-align:right;font-weight:600;font-size:${strong ? '18px' : '14px'};color:#141414">${escapeHTML(value)}</td></tr>`;
  // Rincian kamera dan ongkir ditampilkan cuma kalau ongkir dari server masuk akal, kalau nggak ya total saja.
  const ship = Number(order.shipping),
    split = Number.isSafeInteger(ship) && ship > 0 && ship < order.amount;
  const rows =
    line('Order ID', order.order_id) +
    line('Kamera', order.product_name || 'Transaksi uji') +
    (split ? line('Harga kamera', rupiah(order.amount - ship)) + line('Ongkir', rupiah(ship)) : '') +
    line('Total pembayaran', rupiah(order.amount), true);
  const status = `<p style="margin:20px 0 0"><span style="display:inline-block;padding:7px 12px;border-radius:999px;background:#E8F2EB;color:#1E6B3A;font:500 12px/1 ${EMAIL_MONO};letter-spacing:1px">● LUNAS${sandbox ? ' — SANDBOX' : ''}</span></p>`;
  const body = `<h1 style="margin:0 0 14px;font:400 40px/1.02 ${EMAIL_SERIF};letter-spacing:-.5px;color:#141414">Pembayaran berhasil.</h1><p style="margin:0 0 20px;font-size:16px;line-height:1.55;color:#46443E">Halo <strong style="color:#141414">${escapeHTML(order.buyer_name)}</strong>, pembayaran ${sandbox ? 'simulasi ' : ''}pesananmu sudah terverifikasi.</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border-top:1px solid #E3E1DA">${rows}</table>${status}<p style="margin:24px 0 16px;font-size:15px;line-height:1.55;color:#46443E">Ada pertanyaan tentang pesanan atau pengiriman? Tekan tombol berikut. Pesan dengan Order ID sudah kami siapkan.</p>${emailButton(link, 'Chat yungroll via WhatsApp ↗')}<p style="margin:24px 0 0;padding:12px 14px;border-left:3px solid #C2410C;border-radius:8px;background:#FBEDE5;color:#46443E;font-size:13px;line-height:1.5">${sandbox ? 'INI HANYA PENGUJIAN MIDTRANS SANDBOX. BUKAN BUKTI PEMBELIAN NYATA.' : 'Simpan email ini sebagai ringkasan pesanan.'} Pesan WhatsApp tidak terkirim sampai kamu menekan Kirim.</p>`;
  return emailShell('Receipt pesanan yungroll', emailLabel('ORDER RECEIPT'), body, 'yungroll · yungroll.com');
}
export const validWANumber = (value) => /^62[0-9]{9,13}$/.test(String(value || ''));
// Alasan sebuah unit tidak bisa dibeli, dalam kalimat untuk pembeli dan dengan jalan keluar ke katalog.
// String kosong berarti unit boleh dibeli. Dipakai ongkir dan checkout, jadi aturannya sama di kedua langkah.
export function unitUnavailable(p) {
  if (!p || !p.published) return 'Unit tidak ditemukan. Lihat kamera lain di katalog.';
  // Unit contoh (isDemo) sengaja boleh lewat: situs belum dibuka untuk pembelian nyata, jadi alur login, checkout,
  // dan simulasi Sandbox tetap bisa dicoba (keputusan pemilik, 4 Des 2026). Tinjau lagi sebelum situs dibuka untuk umum.
  if (p.status === 'Sold') return 'Unit ini sudah terjual. Lihat kamera lain di katalog.';
  if (p.status !== 'Ready') return 'Unit ini sedang tidak tersedia. Lihat kamera lain di katalog.';
  return '';
}

// Email percobaan: sengaja BUKAN receipt dan bukan bukti pembelian.
export function testEmailHTML(waNumber) {
  const message = encodeURIComponent(
    'Halo yungroll! Saya sedang menguji tautan customer support dari email percobaan.'
  );
  const wa = 'https://wa.me/' + waNumber + '?text=' + message;
  const body = `<p style="margin:0 0 10px;font:500 12px/1.4 ${EMAIL_MONO};letter-spacing:1px;color:#C2410C">TEST MODE · NO PAYMENT</p><h1 style="margin:0 0 14px;font:400 40px/1.02 ${EMAIL_SERIF};letter-spacing:-.5px;color:#141414">Email yungroll aktif.</h1><p style="margin:0 0 12px;font-size:16px;line-height:1.55;color:#46443E">Halo! Ini adalah <b style="color:#141414">email percobaan</b> dari dashboard admin yungroll.</p><p style="margin:0 0 12px;font-size:16px;line-height:1.55;color:#46443E">Jika kamu menerima pesan ini, permintaan pengiriman sudah diproses oleh penyedia email. Ini <b style="color:#141414">bukan receipt, bukan konfirmasi pembayaran, dan bukan pesanan sungguhan.</b></p><p style="margin:24px 0 16px;font-size:15px;color:#46443E">Coba tombol bantuan berikut:</p>${emailButton(wa, 'Chat yungroll via WhatsApp ↗')}<p style="margin:20px 0 0;padding:12px 14px;border-left:3px solid #C2410C;border-radius:8px;background:#FBEDE5;color:#46443E;font-size:13px;line-height:1.5">WhatsApp terbuka dengan teks contoh; tidak mengirim pesan sampai penerima menekan Kirim.</p>`;
  return emailShell(
    'Email percobaan yungroll',
    emailLabel('EMAIL TEST'),
    body,
    'yungroll · yungroll.com · TEST EMAIL — TIDAK ADA TRANSAKSI'
  );
}

// Config kuis "Bantu saya memilih kamera" dari admin. Data aneh ditolak, jumlah minimum nggak ada.
const QUIZ_TEXT_KEYS = [
  'title',
  'firstTime',
  'experienced',
  'pickTitle',
  'pickHint',
  'brandTitle',
  'resultTitle',
  'emptyText'
];
export function validateQuiz(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw fail('Data kuis tidak valid.');
  const safeSrc = (s) =>
    typeof s === 'string' &&
    s.length <= 180 &&
    /^(?:uploads\/[a-f0-9-]{36}\.(?:jpg|png|webp)|(?:cameras\/)?[a-z0-9-]+\.(?:jpg|jpeg|png|webp|svg))$/i.test(
      s
    );
  const brandsIn = body.brands ?? [],
    photosIn = body.photos ?? [],
    textsIn = body.texts ?? {};
  if (!Array.isArray(brandsIn) || brandsIn.length > 8) throw fail('Merek kuis maksimal 8.');
  const brands = [];
  for (const b of brandsIn) {
    const v = string(b, 30);
    if (!v || v.length > 30) throw fail('Nama merek kuis 1 sampai 30 karakter.');
    if (!brands.includes(v)) brands.push(v);
  }
  if (!Array.isArray(photosIn) || photosIn.length > 12) throw fail('Foto kuis maksimal 12.');
  const seen = new Set(),
    photos = photosIn.map((p, i) => {
      if (!p || typeof p !== 'object') throw fail('Data foto kuis tidak valid.');
      const label = string(p.label, 60),
        brand = string(p.brand, 30),
        src = p.src;
      if (!label || label.length > 60) throw fail('Label foto kuis 1 sampai 60 karakter.');
      if (brand.length > 30) throw fail('Merek foto kuis maksimal 30 karakter.');
      if (!safeSrc(src)) throw fail('Foto kuis tidak valid. Unggah JPG, PNG, atau WebP.');
      const products = Array.isArray(p.products) ? p.products : [];
      if (products.length > 8 || products.some((x) => typeof x !== 'string' || !/^[a-z0-9-]{2,90}$/.test(x)))
        throw fail('Daftar unit pada foto kuis tidak valid (maksimal 8).');
      let id = typeof p.id === 'string' && /^[a-z0-9-]{1,40}$/.test(p.id) ? p.id : 'p' + (i + 1);
      while (seen.has(id)) id += 'x';
      seen.add(id);
      return { id, src, label, brand, products: [...new Set(products)] };
    });
  const texts = {};
  for (const k of QUIZ_TEXT_KEYS) {
    if (textsIn[k] === undefined || textsIn[k] === '') continue;
    const v = string(textsIn[k], 160);
    if (v.length > 160) throw fail('Teks kuis maksimal 160 karakter.');
    texts[k] = v;
  }
  return { demo: false, brands, photos, texts };
}
// Config foto hero beranda dari admin: harus pas 5 foto (kartu yang melayang jumlahnya tetap).
export function validateHero(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw fail('Data hero tidak valid.');
  const photos = body.photos ?? [];
  if (!Array.isArray(photos) || photos.length !== 5 || photos.some((x) => !safeMedia(x)))
    throw fail('Pilih tepat 5 foto untuk hero beranda.');
  return { photos };
}
