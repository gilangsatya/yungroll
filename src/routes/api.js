/* Rute /api/* untuk pengunjung: katalog, wilayah, ongkir, checkout Midtrans, webhook, dan cek status order.
   Rute admin dilempar ke routes/admin.js. Alur checkout: shipping/rates (membuat quote) → create-checkout
   (hitung total di server, kunci quote, buat transaksi Midtrans, simpan order pending) → status/notification (verifikasi lunas). */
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

// Unit dianggap ditahan bila ada order checkout LUNAS atau order PENDING yang masih dalam masa tahan (HOLD_MINUTES + 2 menit selisih waktu).
const heldSql =
  "SELECT 1 FROM orders WHERE product_id=? AND kind='checkout' AND (status='paid' OR (status='pending' AND created_at>?))";
const holdCutoff = () => new Date(Date.now() - (HOLD_MINUTES + 2) * 60000).toISOString();
const heldMessage = `Unit ini sedang dalam proses pembayaran pembeli lain. Coba lagi dalam ${HOLD_MINUTES} menit.`;
// Router API publik: mencocokkan path + metode lalu menjalankan logikanya; selain itu 404.
export async function api(req, env, ctx, path, url) {
  if (path.startsWith('/api/admin/')) return adminRoutes(req, env, path);
  if (path === '/api/me' || path === '/api/my/orders' || path.startsWith('/api/auth/'))
    return visitorApi(req, env, path, url);
  if (path === '/api/security/config' && req.method === 'GET')
    return json({
      turnstileEnabled: Boolean(env.TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET_KEY),
      siteKey: env.TURNSTILE_SITE_KEY || null
    });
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
  if (path === '/api/catalog/products' && req.method === 'GET') {
    await limit(req, env, 'catalog', 60);
    return json({ success: true, products: await listProducts(env) });
  }
  if (path === '/api/midtrans/config' && req.method === 'GET')
    return json({
      success: true,
      sandbox: midtransEnv(env) !== 'production',
      configured: midtransConfigured(env),
      clientKey: midtransConfigured(env) ? env.MIDTRANS_CLIENT_KEY : null,
      snapScript: midtransHosts(env).app + '/snap/snap.js'
    });
  if (path === '/api/biteship/check' && req.method === 'GET') {
    await limit(req, env, 'biteship-check', 8);
    const d = await biteship(env, '/v1/couriers');
    const a = Array.isArray(d.couriers) ? d.couriers : [];
    return json({
      success: true,
      message: 'Biteship merespons.',
      availableServiceCount: a.length,
      sampleServices: a
        .slice(0, 5)
        .map((x) => ({
          courierName: x.courier_name,
          courierCode: x.courier_code,
          serviceName: x.courier_service_name
        }))
    });
  }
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
    // Kunci stok: order pending dibuat LEBIH DULU secara atomik (hanya bila tidak ada order lunas/pending lain untuk unit ini), baru transaksi Midtrans dibuat.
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
    // Pembeli yang login Google (opsional): tautkan pesanan ke akunnya. Kegagalan di sini tidak boleh menggagalkan checkout.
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
    if (!order || Number(b.gross_amount) !== order.amount)
      throw err('Order webhook tidak dikenal/nominal tidak cocok.', 404);
    const updated = await checkAndSetPaid(env, order);
    if (updated.status === 'paid') ctx.waitUntil(maybeReceipt(env, order.order_id));
    return json({ success: true });
  }
  const match = path.match(/^\/api\/midtrans\/orders\/([A-Za-z0-9_.~-]{1,80})\/status$/);
  if (match && req.method === 'GET') {
    await limit(req, env, 'midtrans-status', 25);
    const order = await env.DB.prepare('SELECT * FROM orders WHERE order_id=?').bind(match[1]).first();
    if (!order) throw err('Order tidak ditemukan.', 404);
    const updated = await checkAndSetPaid(env, order);
    // Await receipt processing on the explicit status-check path so the buyer sees the real email result,
    // rather than a stale not_sent value returned before the background task updates D1.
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
  return json({ success: false, error: 'API endpoint tidak dikenal.' }, 404);
}
