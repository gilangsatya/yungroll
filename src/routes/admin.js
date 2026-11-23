// MVC: CONTROLLER — rute API admin (login, produk, kuis, hero, ulasan, pesanan).
/* Rute /api/admin/*: login, produk, upload foto, kuis, email uji, dan pantau order.
   Urutannya penting: rute 'session' dan 'login' boleh tanpa sesi; SETELAH baris requireAdmin semua rute wajib sesi
   (dan CSRF untuk metode selain GET). Tes keamanan memeriksa urutan ini. */
import { epoch, err, id, isLocal, json, limit, now, readJSON, requireSameOrigin } from '../lib/http.js';
import { adminConfigured, adminSession, passwordMatches, requireAdmin, sessionCookie } from '../lib/auth.js';
import { checkAndSetPaid } from '../integrations/midtrans.js';
import { emailConfig, isValidEmail, maybeReceipt, sendResend } from '../integrations/email.js';
import {
  getProduct,
  getReview,
  heroConfig,
  listProducts,
  listReviews,
  orderPublic,
  quizConfig,
  updateProduct,
  validateHeroRefs,
  validatePhotoRefs,
  validateQuizRefs
} from '../data/store.js';
import { validateHero, validateProduct, validateQuiz, validateReview, testEmailHTML } from '../core.js';

// Tipe foto yang boleh dan ekstensinya.
const types = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
// Cek isi file (magic bytes JPEG/PNG/WebP), bukan cuma percaya tipe yang diklaim browser.
function validImage(buffer, type) {
  const b = new Uint8Array(buffer);
  return type === 'image/jpeg'
    ? b.length > 3 && b[0] === 255 && b[1] === 216 && b[2] === 255
    : type === 'image/png'
      ? b.length > 8 && [137, 80, 78, 71, 13, 10, 26, 10].every((x, i) => b[i] === x)
      : type === 'image/webp'
        ? b.length > 12 &&
          String.fromCharCode(...b.slice(0, 4)) === 'RIFF' &&
          String.fromCharCode(...b.slice(8, 12)) === 'WEBP'
        : false;
}
// Semua rute /api/admin/*. Sebelum baris requireAdmin cuma 'session' dan 'login' yang boleh tanpa sesi.
export async function adminRoutes(req, env, path) {
  // Cek status login: dipanggil dashboard admin pas dibuka, buat tau udah login apa belum (dan csrf-nya kalau udah).
  if (path === '/api/admin/session' && req.method === 'GET') {
    const s = await adminSession(req, env);
    return json({
      authenticated: !!s,
      configured: adminConfigured(env, req),
      ...(s ? { csrf: s.csrf } : {})
    });
  }
  // Login admin: cek password, bikin sesi baru + token CSRF, dibatasi 6x percobaan per 15 menit biar nggak di-brute-force.
  if (path === '/api/admin/login' && req.method === 'POST') {
    requireSameOrigin(req);
    await limit(req, env, 'admin-login', 6, 15 * 60 * 1000);
    if (!adminConfigured(env, req))
      throw err(
        isLocal(req)
          ? 'Password admin lokal minimal 10 karakter. Isi .dev.vars.'
          : 'Password admin online minimal 14 karakter. Konfigurasi Wrangler Secrets.',
        503
      );
    const input = await readJSON(req);
    if (!(await passwordMatches(input.password, env.ADMIN_PASSWORD)))
      throw err('Password tidak sesuai.', 401);
    await env.DB.prepare('DELETE FROM admin_sessions WHERE expires_at<?').bind(epoch()).run();
    const sid = id(),
      csrf = id();
    await env.DB.prepare('INSERT INTO admin_sessions(id,csrf,expires_at) VALUES(?,?,?)')
      .bind(sid, csrf, epoch() + 8 * 60 * 60 * 1000)
      .run();
    return json({ success: true, csrf }, 200, { 'set-cookie': sessionCookie(req, sid) });
  }
  // Dari sini ke bawah WAJIB sesi admin valid; kalau metodenya bukan GET, wajib token CSRF juga (requireAdmin yang ngecek).
  const s = await requireAdmin(req, env, req.method !== 'GET');
  // Logout: hapus sesi dari database dan hapus cookie-nya di browser.
  if (path === '/api/admin/logout' && req.method === 'POST') {
    await env.DB.prepare('DELETE FROM admin_sessions WHERE id=?').bind(s.id).run();
    return json({ success: true }, 200, { 'set-cookie': sessionCookie(req, '', true) });
  }
  // Daftar semua kamera (termasuk yang Draft) buat tabel di dashboard admin.
  if (path === '/api/admin/products' && req.method === 'GET')
    return json({ success: true, products: await listProducts(env, true) });
  // Ambil konfigurasi kuis rekomendasi yang lagi aktif (buat diedit di dashboard).
  if (path === '/api/admin/quiz' && req.method === 'GET')
    return json({ success: true, quiz: await quizConfig(env) });
  // Simpan konfigurasi kuis baru. Cuma ada satu baris config (id selalu 1), jadi INSERT atau UPDATE kalau udah ada.
  if (path === '/api/admin/quiz' && req.method === 'PUT') {
    const q = validateQuiz(await readJSON(req, 60000));
    await validateQuizRefs(env, q);
    try {
      await env.DB.prepare(
        'INSERT INTO quiz_config(id,data_json,updated_at) VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET data_json=excluded.data_json,updated_at=excluded.updated_at'
      )
        .bind(JSON.stringify(q), now())
        .run();
    } catch {
      throw err('Tabel kuis belum ada. Jalankan migrasi database (npm run db:local).', 503);
    }
    return json({ success: true, quiz: q });
  }
  // Matiin kuis rekomendasi (hapus konfigurasinya, tombol kuis di beranda ikut hilang).
  if (path === '/api/admin/quiz' && req.method === 'DELETE') {
    try {
      await env.DB.prepare('DELETE FROM quiz_config WHERE id=1').run();
    } catch {
      throw err('Tabel kuis belum ada. Jalankan migrasi database (npm run db:local).', 503);
    }
    return json({ success: true });
  }
  // Ambil konfigurasi foto hero (carousel) beranda yang lagi aktif.
  if (path === '/api/admin/hero' && req.method === 'GET')
    return json({ success: true, hero: await heroConfig(env) });
  // Simpan pilihan foto hero. Sama kayak quiz_config, cuma satu baris (id=1), INSERT atau UPDATE.
  if (path === '/api/admin/hero' && req.method === 'PUT') {
    const h = validateHero(await readJSON(req, 20000));
    await validateHeroRefs(env, h);
    try {
      await env.DB.prepare(
        'INSERT INTO hero_config(id,data_json,updated_at) VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET data_json=excluded.data_json,updated_at=excluded.updated_at'
      )
        .bind(JSON.stringify(h), now())
        .run();
    } catch {
      throw err('Tabel hero belum ada. Jalankan migrasi database (npm run db:local).', 503);
    }
    return json({ success: true, hero: h });
  }
  // Hapus pilihan foto hero custom; beranda balik ke carousel bawaan/default.
  if (path === '/api/admin/hero' && req.method === 'DELETE') {
    try {
      await env.DB.prepare('DELETE FROM hero_config WHERE id=1').run();
    } catch {
      throw err('Tabel hero belum ada. Jalankan migrasi database (npm run db:local).', 503);
    }
    return json({ success: true });
  }
  // Ulasan pembeli (dikelola admin): daftar, tambah, ubah/sembunyikan, urutan, hapus. Semuanya setelah requireAdmin (tulis = sesi + CSRF + same-origin).
  // Daftar semua ulasan (termasuk yang disembunyikan) buat tabel kelola ulasan di dashboard.
  if (path === '/api/admin/reviews' && req.method === 'GET')
    return json({ success: true, reviews: await listReviews(env) });
  // Tambah ulasan baru; posisi urutannya otomatis ditaruh paling akhir (MAX(position)+1).
  if (path === '/api/admin/reviews' && req.method === 'POST') {
    const r = validateReview(await readJSON(req), null),
      rid = id('rv-'),
      t = now();
    try {
      await env.DB.prepare(
        'INSERT INTO reviews(id,name,stars,body,product,published,position,created_at,updated_at) SELECT ?,?,?,?,?,?,COALESCE(MAX(position),0)+1,?,? FROM reviews'
      )
        .bind(rid, r.name, r.stars, r.body, r.product, r.published ? 1 : 0, t, t)
        .run();
    } catch {
      throw err('Tabel ulasan belum ada. Jalankan migrasi database (npm run db:local).', 503);
    }
    return json({ success: true, review: await getReview(env, rid) }, 201);
  }
  // Atur ulang urutan tampil ulasan di beranda: kirim daftar ID sesuai urutan yang diinginkan, posisinya ditulis ulang 1,2,3,...
  if (path === '/api/admin/reviews/order' && req.method === 'POST') {
    const ids = (await readJSON(req)).ids;
    if (
      !Array.isArray(ids) ||
      ids.length > 100 ||
      ids.some((x) => typeof x !== 'string' || !/^rv-[\w-]{1,60}$/.test(x))
    )
      throw err('Urutan ulasan tidak valid.');
    for (const [i, rid] of ids.entries())
      await env.DB.prepare('UPDATE reviews SET position=?,updated_at=? WHERE id=?')
        .bind(i + 1, now(), rid)
        .run();
    return json({ success: true, reviews: await listReviews(env) });
  }
  // Ambil ID ulasan dari URL (misal /api/admin/reviews/rv-abc123), dipakai sama rute ubah dan hapus di bawah.
  const rv = path.match(/^\/api\/admin\/reviews\/(rv-[\w-]{1,60})$/);
  // Ubah isi ulasan atau sembunyikan/tampilkan (field published).
  if (rv && req.method === 'PATCH') {
    const prior = await getReview(env, rv[1]);
    if (!prior) throw err('Ulasan tidak ditemukan.', 404);
    const r = validateReview(await readJSON(req), prior);
    await env.DB.prepare(
      'UPDATE reviews SET name=?,stars=?,body=?,product=?,published=?,updated_at=? WHERE id=?'
    )
      .bind(r.name, r.stars, r.body, r.product, r.published ? 1 : 0, now(), rv[1])
      .run();
    return json({ success: true, review: await getReview(env, rv[1]) });
  }
  // Hapus ulasan permanen dari database.
  if (rv && req.method === 'DELETE') {
    if (!(await getReview(env, rv[1]))) throw err('Ulasan tidak ditemukan.', 404);
    await env.DB.prepare('DELETE FROM reviews WHERE id=?').bind(rv[1]).run();
    return json({ success: true });
  }
  // Helper publish demo cuma buat uji lokal dan selalu butuh sesi admin + CSRF.
  if (path === '/api/admin/demo/publish-one' && req.method === 'POST') {
    if (!isLocal(req)) throw err('Publikasi cepat demo hanya tersedia di server lokal.', 403);
    const b = await readJSON(req),
      productId = String(b.productId || 'a620-silver-01');
    if (!/^[a-z0-9-]{2,90}$/.test(productId)) throw err('Kode kamera demo tidak valid.');
    const prior = await getProduct(env, productId);
    if (!prior || !prior.isDemo)
      throw err('Kamera demo tidak ditemukan. Pastikan migrasi database selesai.', 404);
    const p = validateProduct({ ...prior, published: true }, prior);
    return json({
      success: true,
      product: await updateProduct(env, p),
      message: 'Satu kamera DEMO sudah dipublikasikan untuk testing lokal. Bukan stok sungguhan.'
    });
  }

  // Tambah kamera baru ke katalog. ID baru dibuat sendiri (bukan data demo), foto-fotonya dicek dulu bener-bener ada di R2.
  if (path === '/api/admin/products' && req.method === 'POST') {
    const p = validateProduct(await readJSON(req), null);
    await validatePhotoRefs(env, p);
    return json({ success: true, product: await updateProduct(env, p, true) }, 201);
  }
  // Ambil ID kamera dari URL (misal /api/admin/products/a620-silver-01), dipakai rute ubah dan hapus di bawah.
  const m = path.match(/^\/api\/admin\/products\/([\w-]{1,90})$/);
  // Ubah data kamera (harga, status stok, publikasi, dll); field yang nggak dikirim tetap pakai nilai lama.
  if (m && req.method === 'PATCH') {
    const prior = await getProduct(env, m[1]);
    if (!prior) throw err('Kamera tidak ditemukan.', 404);
    const p = validateProduct({ ...prior, ...(await readJSON(req)) }, prior);
    await validatePhotoRefs(env, p);
    return json({ success: true, product: await updateProduct(env, p) });
  }
  // Hapus record kamera permanen dari database (bukan arsip; arsip pakai published=0 di PATCH).
  if (m && req.method === 'DELETE') {
    if (!(await getProduct(env, m[1]))) throw err('Kamera tidak ditemukan.', 404);
    await env.DB.prepare('DELETE FROM cameras WHERE id=?').bind(m[1]).run();
    return json({ success: true });
  }
  // Unggah satu foto ke R2: cek tipe dari header, ukuran maksimal 4 MB, lalu cek isi filenya beneran JPG/PNG/WebP (bukan cuma percaya klaim header).
  if (path === '/api/admin/upload' && req.method === 'POST') {
    await limit(req, env, 'admin-upload', 25, 60_000);
    const type = (req.headers.get('content-type') || '').split(';')[0].toLowerCase();
    if (!types[type]) throw err('Unggah JPG/PNG/WebP. Konversi HEIC menjadi JPEG. ', 415);
    if (Number(req.headers.get('content-length') || 0) > 4 * 1024 * 1024)
      throw err('Foto maksimal 4 MB.', 413);
    const b = await req.arrayBuffer();
    if (b.byteLength > 4 * 1024 * 1024) throw err('Foto maksimal 4 MB.', 413);
    if (!validImage(b, type)) throw err('Isi file tidak sesuai format foto.', 415);
    const key = 'uploads/' + crypto.randomUUID() + '.' + types[type];
    await env.PHOTOS.put(key, b, {
      httpMetadata: { contentType: type, cacheControl: 'public, max-age=3600' }
    });
    return json({ success: true, img: key }, 201);
  }
  // Cek status konfigurasi pengiriman email receipt (sudah siap apa belum, domain pengirim apa, dll) buat ditampilin di dashboard.
  if (path === '/api/admin/email/config' && req.method === 'GET') {
    const c = emailConfig(env);
    return json({
      success: true,
      ready: c.ready,
      enabled: c.enabled,
      missing: c.missing,
      sender: typeof env.RECEIPT_FROM === 'string' ? env.RECEIPT_FROM : '(belum diisi)',
      senderTestMode: String(env.RECEIPT_FROM || '').includes('onboarding@resend.dev'),
      note: 'Email perlu domain pengirim yang terverifikasi di Resend untuk kirim ke pembeli. Test sender Resend hanya untuk pengujian akun sendiri. Tidak ada API key dikirim ke browser.'
    });
  }
  // Kirim email tes (bukan receipt sungguhan) ke alamat sendiri buat ngecek konfigurasi Resend jalan atau nggak. Dibatasi 3x per jam.
  if (path === '/api/admin/email/test' && req.method === 'POST') {
    await limit(req, env, 'admin-test-email', 3, 60 * 60 * 1000);
    const c = emailConfig(env);
    if (!c.ready) throw err('Email belum siap. Periksa: ' + c.missing.join(', '), 503);
    const b = await readJSON(req);
    const email = String(b.email || '')
      .trim()
      .toLowerCase();
    const confirm = String(b.confirmEmail || '')
      .trim()
      .toLowerCase();
    if (!isValidEmail(email) || email !== confirm)
      throw err('Email tujuan tidak valid atau konfirmasi tidak sama.');
    const providerId = await sendResend(env, {
      to: email,
      subject: '[TEST SAJA] yungroll — Uji Notifikasi Email',
      html: testEmailHTML(env.YUNGROLL_WA_NUMBER),
      idempotencyKey: id('yr-test-mail-')
    });
    return json({
      success: true,
      status: 'accepted',
      providerId,
      message:
        'Resend menerima permintaan TEST EMAIL. Cek Inbox, Spam, dan dashboard Resend; bukan receipt pembayaran.'
    });
  }
  // Daftar 100 pesanan terbaru buat tabel "Pesanan" di dashboard; data sensitif (alamat lengkap) sengaja nggak diambil di query ini.
  if (path === '/api/admin/orders' && req.method === 'GET') {
    const rs = await env.DB.prepare(
      'SELECT order_id,kind,amount,product_name,buyer_name,buyer_email,status,receipt_status,receipt_message,created_at FROM orders ORDER BY created_at DESC LIMIT 100'
    ).all();
    return json({ success: true, orders: rs.results || [] });
  }

  // Ambil Order ID dari URL buat rute verifikasi pembayaran manual di bawah.
  const verify = path.match(/^\/api\/admin\/orders\/([A-Za-z0-9_.~-]{1,80})\/verify$/);
  // Admin cek ulang status pembayaran ke Midtrans secara manual (misal webhook gagal masuk); kalau ternyata lunas, receipt langsung diproses.
  if (verify && req.method === 'POST') {
    await limit(req, env, 'admin-verify-order', 10, 60_000);
    const order = await env.DB.prepare('SELECT * FROM orders WHERE order_id=?').bind(verify[1]).first();
    if (!order || order.kind !== 'checkout') throw err('Order checkout tidak ditemukan.', 404);
    const updated = await checkAndSetPaid(env, order); // status dicek ke Midtrans di server, nggak percaya flag dari browser
    if (updated.status === 'paid') await maybeReceipt(env, order.order_id);
    const fresh = await env.DB.prepare('SELECT * FROM orders WHERE order_id=?').bind(order.order_id).first();
    return json({
      success: true,
      order: orderPublic(fresh),
      receiptMessage: fresh.receipt_message || '',
      emailReady: emailConfig(env).ready,
      message:
        updated.status === 'paid'
          ? 'Midtrans telah memverifikasi LUNAS. Status receipt diperbarui.'
          : 'Status Midtrans belum LUNAS: ' + updated.status + '. Tidak ada receipt dikirim.'
    });
  }
  // Ambil Order ID dari URL buat rute koreksi email + kirim ulang receipt di bawah.
  const receipt = path.match(/^\/api\/admin\/orders\/([A-Za-z0-9_.~-]{1,80})\/receipt$/);
  // Admin perbaiki email pembeli yang salah ketik lalu kirim ulang receipt; cuma boleh buat order yang udah lunas (paid).
  if (receipt && req.method === 'POST') {
    await limit(req, env, 'admin-receipt', 12, 60_000);
    const o = await env.DB.prepare('SELECT * FROM orders WHERE order_id=?').bind(receipt[1]).first();
    if (!o || o.kind !== 'checkout') throw err('Order checkout tidak ditemukan.', 404);
    if (o.status !== 'paid') throw err('Email receipt hanya untuk order berstatus lunas terverifikasi.', 409);
    const c = emailConfig(env);
    if (!c.ready) throw err('Email belum siap: ' + c.missing.join(', '), 503);
    const b = await readJSON(req),
      email = String(b.email || '')
        .trim()
        .toLowerCase(),
      confirm = String(b.confirmEmail || '')
        .trim()
        .toLowerCase();
    if (!isValidEmail(email) || email !== confirm)
      throw err('Email baru tidak valid atau konfirmasi email tidak cocok.');
    if (o.receipt_status === 'accepted' && email === o.buyer_email)
      throw err(
        'Receipt sudah diterima Resend untuk email ini. Cek status di Resend sebelum mengirim ulang.',
        409
      );
    await env.DB.prepare("UPDATE orders SET buyer_email=?,receipt_status='not_sent' WHERE order_id=?")
      .bind(email, o.order_id)
      .run();
    await maybeReceipt(env, o.order_id, false);
    const row = await env.DB.prepare('SELECT receipt_status,receipt_message FROM orders WHERE order_id=?')
      .bind(o.order_id)
      .first();
    return json({
      success: true,
      receiptStatus: row.receipt_status,
      message: row.receipt_message || 'Pengiriman belum dikonfigurasi. Cek secrets.'
    });
  }
  // Nggak ada rute yang cocok sama sekali.
  return json({ success: false, error: 'Admin endpoint tidak ditemukan.' }, 404);
}
