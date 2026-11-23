// MVC: CONTROLLER — rute API publik (katalog, ongkir, checkout, webhook).
/* Rute /api/* buat pengunjung: katalog, wilayah, ongkir, checkout Midtrans, webhook, dan cek status order.
   Rute admin dioper ke routes/admin.js. Alur checkout: shipping/rates (bikin quote) → create-checkout
   (hitung total di server, kunci quote, bikin transaksi Midtrans, simpan order pending) → status/notification (verifikasi lunas). */
import { epoch, err, id, json, limit, now, readJSON, requireSameOrigin } from '../lib/http.js';
import { sha512, visitorSession } from '../lib/auth.js';
import {
  HOLD_MINUTES,
  checkAndSetPaid,
  createSnap,
  midtransConfigured,
  midtransEnv,
  midtransHosts
} from '../integrations/midtrans.js';
import { biteship, normalizeArea } from '../integrations/biteship.js';
import { emailConfig, maybeReceipt } from '../integrations/email.js';
import { getProduct, listProducts, orderPublic } from '../data/store.js';
import { adminRoutes } from './admin.js';
import { visitorApi } from './visitor.js';
import { validateBuyer } from '../core.js';

// Unit dianggap ditahan kalau ada order checkout LUNAS atau order PENDING yang masih dalam masa tahan (HOLD_MINUTES + 2 menit selisih waktu).
const heldSql =
  "SELECT 1 FROM orders WHERE product_id=? AND kind='checkout' AND (status='paid' OR (status='pending' AND created_at>?))";
const holdCutoff = () => new Date(Date.now() - (HOLD_MINUTES + 2) * 60000).toISOString();
const heldMessage = `Unit ini sedang dalam proses pembayaran pembeli lain. Coba lagi dalam ${HOLD_MINUTES} menit.`;
// Router API publik: cocokkan path dan metode lalu jalankan logikanya; selain itu 404.
export async function api(req, env, ctx, path, url) {
  // Rute /api/admin/* dilempar ke file terpisah (routes/admin.js).
  if (path.startsWith('/api/admin/')) return adminRoutes(req, env, path);
  // Rute akun pengunjung opsional (login Google, Pesanan saya) dilempar ke routes/visitor.js.
  if (
    path === '/api/me' ||
    path === '/api/me/picture' ||
    path === '/api/my/orders' ||
    path.startsWith('/api/auth/')
  )
    return visitorApi(req, env, path, url);
  // Dipanggil frontend checkout buat tau Turnstile (anti-bot) lagi aktif apa nggak, dan site key publiknya.
  if (path === '/api/security/config' && req.method === 'GET')
    return json({
      turnstileEnabled: Boolean(env.TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET_KEY),
      siteKey: env.TURNSTILE_SITE_KEY || null
    });
  // Endpoint cek kesehatan server: dipanggil dari luar buat tau integrasi apa aja yang sudah terkonfigurasi.
  if (path === '/api/health' && req.method === 'GET')
    return json({
      ok: true,
      version: 'YUNGROLL v10.4 Cloudflare TEST',
      mode: midtransEnv(env) === 'production' ? 'PRODUCTION' : 'SANDBOX ONLY',
      db: 'D1',
      photos: 'R2',
      midtransSandboxConfigured: midtransConfigured(env),
      biteshipConfigured: Boolean(env.BITESHIP_API_KEY && !env.BITESHIP_API_KEY.startsWith('ISI_')),
      resendConfigured: emailConfig(env).missing.indexOf('RESEND_API_KEY') === -1,
      emailEnabled: env.ENABLE_SANDBOX_EMAIL === 'true',
      emailReady: emailConfig(env).ready
    });
  // Daftar kamera yang dipublikasikan (status Draft tidak ikut) — ini yang dipakai katalog publik.
  if (path === '/api/catalog/products' && req.method === 'GET') {
    await limit(req, env, 'catalog', 60);
    return json({ success: true, products: await listProducts(env) });
  }
  // Info buat frontend checkout: lagi Sandbox atau Production, client key publik Midtrans, dan alamat skrip Snap yang perlu dimuat.
  if (path === '/api/midtrans/config' && req.method === 'GET')
    return json({
      success: true,
      sandbox: midtransEnv(env) !== 'production',
      configured: midtransConfigured(env),
      clientKey: midtransConfigured(env) ? env.MIDTRANS_CLIENT_KEY : null,
      snapScript: midtransHosts(env).app + '/snap/snap.js'
    });
  // Dipakai admin buat ngecek koneksi ke Biteship jalan apa nggak (ambil contoh daftar kurir yang tersedia).
  if (path === '/api/biteship/check' && req.method === 'GET') {
    await limit(req, env, 'biteship-check', 8);
    const d = await biteship(env, '/v1/couriers');
    const a = Array.isArray(d.couriers) ? d.couriers : [];
    return json({
      success: true,
      message: 'Biteship merespons.',
      availableServiceCount: a.length,
      sampleServices: a.slice(0, 5).map((x) => ({
        courierName: x.courier_name,
        courierCode: x.courier_code,
        serviceName: x.courier_service_name
      }))
    });
  }
  // Cari wilayah tujuan (buat diisi pembeli pas checkout) lewat pencarian teks ke Biteship, dibatasi 15 hasil teratas.
  if (path === '/api/areas' && req.method === 'GET') {
    await limit(req, env, 'areas', 35);
    const q = (url.searchParams.get('q') || '').trim();
    if (q.length < 3 || q.length > 100) throw err('Ketik nama wilayah/kode pos 3–100 karakter.');
    const d = await biteship(
      env,
      '/v1/maps/areas?countries=ID&input=' + encodeURIComponent(q) + '&type=single'
    );
    return json({
      success: true,
      areas: (d.areas || [])
        .map(normalizeArea)
        .filter((x) => x.id)
        .slice(0, 15)
    });
  }
  // Langkah 1 checkout: hitung tarif ongkir dari Biteship (harga dan berat SELALU dari server, bukan dari input browser),
  // lalu tiap pilihan tarif disimpan jadi "shipping quote" yang berlaku 3 menit dan cuma bisa dipakai sekali.
  if (path === '/api/shipping/rates' && req.method === 'POST') {
    requireSameOrigin(req);
    await limit(req, env, 'rates', 18);
    const b = await readJSON(req);
    if (
      ['items', 'quantity', 'qty', 'weight', 'value', 'price', 'amount', 'parcel'].some((k) =>
        Object.hasOwn(b, k)
      )
    )
      throw err('Harga, berat, jumlah hanya dihitung di server.');
    const p = await getProduct(env, String(b.productId || '')),
      dest = String(b.destinationAreaId || '');
    if (!p || !p.published || p.status !== 'Ready') throw err('Kamera sedang tidak tersedia.', 409);
    if (await env.DB.prepare(heldSql).bind(p.id, holdCutoff()).first()) throw err(heldMessage, 409);
    if (!/^[a-zA-Z0-9_-]{6,120}$/.test(dest)) throw err('Pilih wilayah tujuan dari pencarian Biteship.');
    const origin = env.BITESHIP_ORIGIN_AREA_ID
      ? { origin_area_id: env.BITESHIP_ORIGIN_AREA_ID }
      : { origin_postal_code: Number(env.BITESHIP_ORIGIN_POSTAL_CODE || 0) };
    if (!origin.origin_area_id && !/^\d{5}$/.test(env.BITESHIP_ORIGIN_POSTAL_CODE || ''))
      throw err('Kode pos asal belum disetel.', 503);
    const item = {
      name: (p.brand + ' ' + p.model).slice(0, 100),
      description: 'One unique digicam per package',
      category: 'electronic',
      value: p.price,
      quantity: 1,
      weight: Number(env.BITESHIP_ITEM_WEIGHT_GRAMS || 1000),
      length: Number(env.BITESHIP_ITEM_LENGTH_CM || 20),
      width: Number(env.BITESHIP_ITEM_WIDTH_CM || 15),
      height: Number(env.BITESHIP_ITEM_HEIGHT_CM || 12)
    };
    const d = await biteship(env, '/v1/rates/couriers', 'POST', {
      ...origin,
      destination_area_id: dest,
      couriers: env.BITESHIP_COURIERS || 'jne',
      items: [item]
    });
    const prices = (d.pricing || [])
      .map((r, i) => ({
        courierName: String(r.courier_name || 'Kurir'),
        courierCode: String(r.courier_code || ''),
        serviceName: String(r.courier_service_name || r.service_name || 'Layanan'),
        serviceCode: String(r.courier_service_code || ''),
        duration: String(r.duration || ''),
        price: Number(r.price)
      }))
      .filter(
        (r) =>
          Number.isSafeInteger(r.price) &&
          r.price >= 1000 &&
          !/jtr|cargo|truck|heavy/i.test(r.serviceCode + ' ' + r.serviceName)
      )
      .sort((a, b) => a.price - b.price)
      .slice(0, 15);
    const pricing = [];
    for (const r of prices) {
      const quoteId = id();
      await env.DB.prepare(
        'INSERT INTO shipping_quotes(id,product_id,destination_area_id,price,service_name,expires_at) VALUES(?,?,?,?,?,?)'
      )
        .bind(quoteId, p.id, dest, r.price, r.courierName + ' ' + r.serviceName, epoch() + 180000)
        .run();
      pricing.push({ ...r, quoteId });
    }
    return json({
      success: true,
      pricing,
      quoteMeta: { quantity: 1, productId: p.id, destinationAreaId: dest, notAnOrder: true }
    });
  }
  // Langkah 2 checkout: validasi data pembeli, pastikan quote ongkir masih berlaku dan belum dipakai, hitung total di server,
  // tahan unit (biar nggak kebeli dua kali), baru bikin transaksi Midtrans dan simpan order berstatus pending.
  if (path === '/api/midtrans/create-checkout' && req.method === 'POST') {
    requireSameOrigin(req);
    await limit(req, env, 'midtrans-checkout', 8);
    if (env.ENABLE_TEST_PAYMENT !== 'true') throw err('Checkout uji sedang dinonaktifkan.', 403);
    const b = await readJSON(req);
    if (
      ['price', 'amount', 'gross_amount', 'items', 'quantity', 'qty', 'shippingPrice', 'shippingFee'].some(
        (k) => Object.hasOwn(b, k)
      )
    )
      throw err('Manipulasi harga/ongkir tidak diizinkan.');
    const buyer = validateBuyer(b),
      p = await getProduct(env, String(b.productId || ''));
    if (!p || !p.published || p.status !== 'Ready') throw err('Unit tidak tersedia untuk checkout.', 409);
    const quote = await env.DB.prepare(
      'SELECT * FROM shipping_quotes WHERE id=? AND product_id=? AND destination_area_id=? AND expires_at>? AND used_at IS NULL'
    )
      .bind(String(b.shippingQuoteId || ''), p.id, String(b.destinationAreaId || ''), epoch())
      .first();
    if (!quote) throw err('Quote ongkir tidak ditemukan/kedaluwarsa. Hitung ulang ongkir.', 409);
    // Kalau Turnstile (anti-bot) diaktifkan di server, token dari browser dicek dulu ke Cloudflare sebelum lanjut.
    if (env.TURNSTILE_SECRET_KEY) {
      const token = String(b.turnstileToken || '');
      if (!token) throw err('Verifikasi anti-bot wajib diisi.', 403);
      const verify = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        body: new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token }),
        signal: AbortSignal.timeout(7000)
      });
      const v = await verify.json();
      if (!v.success) throw err('Verifikasi anti-bot gagal. Coba lagi.', 403);
    }
    const amount = p.price + quote.price,
      orderId =
        (midtransEnv(env) === 'production' ? 'YR-LIVE-' : 'YR-SBX-') +
        crypto.randomUUID().replace(/-/g, '').slice(0, 20);
    if (!Number.isSafeInteger(amount) || amount < 1000 || amount > 1e9)
      throw err('Total pembayaran tidak valid.');
    const consumed = await env.DB.prepare(
      'UPDATE shipping_quotes SET used_at=? WHERE id=? AND used_at IS NULL AND expires_at>?'
    )
      .bind(epoch(), quote.id, epoch())
      .run();
    if (!consumed.meta?.changes) throw err('Quote ongkir sudah digunakan. Cek ongkir ulang.', 409);
    // Kunci stok: order pending dibuat DULUAN secara atomik (cuma kalau belum ada order lunas/pending lain buat unit ini), baru transaksi Midtrans dibuat.
    const reserved = await env.DB.prepare(
      'INSERT INTO orders(order_id,kind,amount,product_id,product_name,buyer_name,buyer_phone,buyer_email,address,destination_area_id,shipping,status,created_at,updated_at) SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,? WHERE NOT EXISTS(' +
        heldSql +
        ')'
    )
      .bind(
        orderId,
        'checkout',
        amount,
        p.id,
        (p.brand + ' ' + p.model).slice(0, 130),
        buyer.name,
        buyer.phone,
        buyer.email,
        buyer.address,
        quote.destination_area_id,
        quote.price,
        'pending',
        now(),
        now(),
        p.id,
        holdCutoff()
      )
      .run();
    if (!reserved.meta?.changes) {
      await env.DB.prepare('UPDATE shipping_quotes SET used_at=NULL WHERE id=?').bind(quote.id).run();
      throw err(heldMessage, 409);
    }
    // Kalau pembeli login Google (opsional), tautkan pesanan ke akunnya. Kalau gagal di sini, checkout jangan sampai gagal.
    try {
      const vs = await visitorSession(req, env);
      if (vs)
        await env.DB.prepare('UPDATE orders SET visitor_id=? WHERE order_id=?')
          .bind(vs.visitor_id, orderId)
          .run();
    } catch {}
    let snap;
    try {
      snap = await createSnap(
        env,
        orderId,
        amount,
        [
          { id: p.id, price: p.price, name: (p.brand + ' ' + p.model).slice(0, 50) },
          { id: 'shipping', price: quote.price, name: 'Ongkos kirim' }
        ],
        buyer
      );
    } catch (e) {
      await env.DB.prepare("UPDATE orders SET status='failed',updated_at=? WHERE order_id=?")
        .bind(now(), orderId)
        .run();
      throw e;
    }
    return json({ success: true, orderId, amount, ...snap }, 201);
  }
  // Webhook dari Midtrans: signature SHA-512 dicek dulu (biar yakin beneran dari Midtrans, bukan orang iseng), baru status order diperbarui.
  if (path === '/api/midtrans/notification' && req.method === 'POST') {
    await limit(req, env, 'midtrans-notify', 60);
    const b = await readJSON(req, 15000);
    if (!midtransConfigured(env)) throw err('Midtrans belum terkonfigurasi.', 503);
    if (
      !b.order_id ||
      !b.status_code ||
      !b.gross_amount ||
      !/^[0-9a-f]{128}$/i.test(String(b.signature_key || ''))
    )
      throw err('Format webhook Midtrans tidak valid.', 403);
    const expected = await sha512(
      String(b.order_id) + String(b.status_code) + String(b.gross_amount) + env.MIDTRANS_SERVER_KEY
    );
    let diff = 0;
    for (let i = 0; i < 128; i++)
      diff |= expected.charCodeAt(i) ^ String(b.signature_key).toLowerCase().charCodeAt(i);
    if (diff) throw err('Signature webhook tidak cocok.', 403);
    const order = await env.DB.prepare('SELECT * FROM orders WHERE order_id=?')
      .bind(String(b.order_id))
      .first();
    // Order tidak dikenal (misalnya tes dari dashboard Midtrans): tanda tangan sudah diverifikasi di atas, jadi dibalas 200
    // supaya Midtrans tidak mengulang. Tidak ada data yang diubah; hanya dicatat di log (ID dipotong, tanpa rahasia).
    if (!order) {
      console.warn('Notifikasi Midtrans untuk order tidak dikenal:', String(b.order_id).slice(0, 80));
      return json({ success: true, matched: false });
    }
    // Order dikenal tapi nominal tidak cocok tetap ditolak, karena itu tanda ada yang tidak beres.
    if (Number(b.gross_amount) !== order.amount) throw err('Nominal webhook tidak cocok.', 404);
    const updated = await checkAndSetPaid(env, order);
    if (updated.status === 'paid') ctx.waitUntil(maybeReceipt(env, order.order_id));
    return json({ success: true });
  }
  // Ambil Order ID dari URL buat rute cek status pembayaran di bawah (dipanggil halaman checkout berulang-ulang sambil nunggu pembeli bayar).
  const match = path.match(/^\/api\/midtrans\/orders\/([A-Za-z0-9_.~-]{1,80})\/status$/);
  // Pembeli cek status pembayarannya sendiri; server selalu tanya ulang ke Midtrans (nggak percaya status lama di D1 begitu saja).
  if (match && req.method === 'GET') {
    await limit(req, env, 'midtrans-status', 25);
    const order = await env.DB.prepare('SELECT * FROM orders WHERE order_id=?').bind(match[1]).first();
    if (!order) throw err('Order tidak ditemukan.', 404);
    const updated = await checkAndSetPaid(env, order);
    // Proses receipt ditunggu di jalur cek status ini biar pembeli lihat hasil email yang sebenarnya,
    // bukan nilai not_sent lama yang terkirim sebelum tugas latar belakang memperbarui D1.
    if (updated.status === 'paid') await maybeReceipt(env, order.order_id);
    const o = await env.DB.prepare('SELECT * FROM orders WHERE order_id=?').bind(order.order_id).first();
    const mail = emailConfig(env);
    return json({
      success: true,
      order: orderPublic(o),
      transactionStatus: updated.status,
      emailReady: mail.ready,
      emailMissing: mail.missing
    });
  }
  // Nggak ada rute yang cocok sama sekali.
  return json({ success: false, error: 'API endpoint tidak dikenal.' }, 404);
}
