// MVC: MODEL — akses data D1 dan R2.
/* Akses data ke D1 dan R2: produk kamera (CameraModel), pesanan dan quote ongkir (OrderModel), config kuis dan hero, serta ulasan.
   Katalog publik cuma baca produk yang published=1. Detail produk disimpan sebagai JSON di kolom data_json. */
import { epoch, err, now } from '../lib/http.js';
import { HOLD_MINUTES } from '../core.js';

// Ubah satu baris tabel cameras jadi objek produk (gabung kolom biasa + data_json).
const mapRow = (r) => {
  if (!r) return null;
  const j = JSON.parse(r.data_json);
  return {
    ...j,
    id: r.id,
    price: r.price,
    status: r.status,
    published: !!r.published,
    createdAt: r.created_at,
    updatedAt: r.updated_at
  };
};
// Daftar produk. all=false berarti cuma yang tayang (published=1), buat pengunjung.
export async function listProducts(env, all = false) {
  const d = await env.DB.prepare(
    'SELECT * FROM cameras ' + (all ? '' : 'WHERE published=1 ') + 'ORDER BY created_at ASC,id ASC'
  ).all();
  return (d.results || []).map(mapRow);
}
// Ambil satu produk lewat id.
export async function getProduct(env, productId) {
  return mapRow(await env.DB.prepare('SELECT * FROM cameras WHERE id=?').bind(productId).first());
}
// Simpan produk ke D1: INSERT kalau baru (id acak), UPDATE kalau sudah ada.
export async function updateProduct(env, p, isNew = false) {
  const datetime = now();
  if (isNew) {
    p.id = 'yr-' + crypto.randomUUID().slice(0, 8);
    p.isDemo = false;
    await env.DB.prepare(
      'INSERT INTO cameras(id,brand,model,price,status,published,data_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)'
    )
      .bind(
        p.id,
        p.brand,
        p.model,
        p.price,
        p.status,
        p.published ? 1 : 0,
        JSON.stringify(p),
        datetime,
        datetime
      )
      .run();
  } else
    await env.DB.prepare(
      'UPDATE cameras SET brand=?,model=?,price=?,status=?,published=?,data_json=?,updated_at=? WHERE id=?'
    )
      .bind(p.brand, p.model, p.price, p.status, p.published ? 1 : 0, JSON.stringify(p), datetime, p.id)
      .run();
  return getProduct(env, p.id);
}
// Baca config kuis dari quiz_config; null kalau belum diatur atau tabel belum ada.
export async function quizConfig(env) {
  try {
    const r = await env.DB.prepare('SELECT data_json FROM quiz_config WHERE id=1').first();
    return r ? JSON.parse(r.data_json) : null;
  } catch {
    return null;
  }
}
// Ubah config kuis jadi potongan JS buat /data.js (tanda < di-escape).
export async function quizDataJs(env) {
  const q = await quizConfig(env);
  return q ? 'window.YR_QUIZ = ' + JSON.stringify(q).replace(/</g, '\\u003c') + ';\n' : '';
}
// Pastikan foto kuis yang diupload memang ada di R2.
export async function validateQuizRefs(env, q) {
  for (const x of new Set(q.photos.map((p) => p.src).filter((s) => s.startsWith('uploads/')))) {
    if (!(await env.PHOTOS.head(x)))
      throw err('Salah satu foto kuis tidak ditemukan di Storage. Unggah ulang foto.');
  }
}
// Baca config hero dari hero_config; null kalau belum diatur (beranda pakai foto contoh acak).
export async function heroConfig(env) {
  try {
    const r = await env.DB.prepare('SELECT data_json FROM hero_config WHERE id=1').first();
    return r ? JSON.parse(r.data_json) : null;
  } catch {
    return null;
  }
}
// Ubah config hero jadi potongan JS buat /data.js (tanda < di-escape).
export async function heroDataJs(env) {
  const h = await heroConfig(env);
  return h ? 'window.YR_HERO = ' + JSON.stringify(h.photos).replace(/</g, '\\u003c') + ';\n' : '';
}
// Pastikan foto hero yang diupload memang ada di R2.
export async function validateHeroRefs(env, h) {
  for (const x of new Set(h.photos.filter((s) => s.startsWith('uploads/')))) {
    if (!(await env.PHOTOS.head(x)))
      throw err('Salah satu foto hero tidak ditemukan di Storage. Unggah ulang foto.');
  }
}
// Ulasan yang tayang buat beranda (maks 12, urut posisi); kosong kalau belum ada atau tabel belum dimigrasi.
export async function publicReviews(env) {
  try {
    const d = await env.DB.prepare(
      'SELECT name,stars,body,product FROM reviews WHERE published=1 ORDER BY position ASC,created_at DESC LIMIT 12'
    ).all();
    return d.results || [];
  } catch {
    return [];
  }
}
// Ubah ulasan tayang jadi potongan JS buat /data.js (tanda < di-escape).
export async function reviewsDataJs(env) {
  const r = await publicReviews(env);
  return r.length ? 'window.YR_REVIEWS = ' + JSON.stringify(r).replace(/</g, '\\u003c') + ';\n' : '';
}
// Semua ulasan buat dashboard admin, termasuk yang disembunyikan.
export async function listReviews(env) {
  try {
    const d = await env.DB.prepare(
      'SELECT id,name,stars,body,product,published,position,created_at FROM reviews ORDER BY position ASC,created_at DESC'
    ).all();
    return (d.results || []).map((r) => ({ ...r, published: !!r.published }));
  } catch {
    throw err('Tabel ulasan belum ada. Jalankan migrasi database (npm run db:local).', 503);
  }
}
// Satu ulasan lewat id; null kalau nggak ada.
export async function getReview(env, reviewId) {
  try {
    const r = await env.DB.prepare(
      'SELECT id,name,stars,body,product,published,position FROM reviews WHERE id=?'
    )
      .bind(reviewId)
      .first();
    return r ? { ...r, published: !!r.published } : null;
  } catch {
    throw err('Tabel ulasan belum ada. Jalankan migrasi database (npm run db:local).', 503);
  }
}
// Pastikan foto produk yang diupload memang ada di R2.
export async function validatePhotoRefs(env, p) {
  const paths = [p.img, ...p.shots, ...p.conditionPhotos.filter(Boolean)].filter((x) =>
    x.startsWith('uploads/')
  );
  for (const x of new Set(paths)) {
    if (!(await env.PHOTOS.head(x)))
      throw err('Salah satu foto tidak ditemukan di Storage. Unggah ulang foto.');
  }
}
// CameraModel: simpan satu file foto ke R2 lewat variabel PHOTOS; isi file sudah dicek controller (validImage).
export async function savePhoto(env, key, file, type) {
  await env.PHOTOS.put(key, file, {
    httpMetadata: { contentType: type, cacheControl: 'public, max-age=3600' }
  });
  return key;
}
// CameraModel: hapus record kamera permanen (foto di R2 tidak ikut dihapus). Arsip cukup published=0 lewat updateProduct.
export async function deleteProduct(env, productId) {
  await env.DB.prepare('DELETE FROM cameras WHERE id=?').bind(productId).run();
}

/* ===== OrderModel: data pesanan, quote ongkir, dan status receipt (SRS Revisi 6, class diagram P-004) ===== */
// Unit dianggap ditahan kalau ada order checkout LUNAS atau order PENDING yang masih dalam masa tahan (HOLD_MINUTES + 2 menit selisih waktu).
const heldSql =
  "SELECT 1 FROM orders WHERE product_id=? AND kind='checkout' AND (status='paid' OR (status='pending' AND created_at>?))";
const holdCutoff = () => new Date(Date.now() - (HOLD_MINUTES + 2) * 60000).toISOString();
export const heldMessage = `Unit ini sedang dalam proses pembayaran pembeli lain. Coba lagi dalam ${HOLD_MINUTES} menit.`;
// Cek apakah unit sedang ditahan pembeli lain atau sudah lunas.
export async function isHeld(env, productId) {
  return Boolean(await env.DB.prepare(heldSql).bind(productId, holdCutoff()).first());
}
// Simpan satu pilihan tarif sebagai quote ongkir yang berlaku 3 menit dan sekali pakai.
export async function saveQuote(env, q) {
  await env.DB.prepare(
    'INSERT INTO shipping_quotes(id,product_id,destination_area_id,price,service_name,expires_at) VALUES(?,?,?,?,?,?)'
  )
    .bind(q.id, q.productId, q.destinationAreaId, q.price, q.serviceName, epoch() + 180000)
    .run();
  return q.id;
}
// Ambil quote yang masih berlaku lalu tandai terpakai secara atomik; gagal kalau kedaluwarsa atau sudah dipakai.
export async function useQuote(env, quoteId, productId, destinationAreaId) {
  const quote = await env.DB.prepare(
    'SELECT * FROM shipping_quotes WHERE id=? AND product_id=? AND destination_area_id=? AND expires_at>? AND used_at IS NULL'
  )
    .bind(String(quoteId || ''), productId, String(destinationAreaId || ''), epoch())
    .first();
  if (!quote) throw err('Quote ongkir tidak ditemukan/kedaluwarsa. Hitung ulang ongkir.', 409);
  const consumed = await env.DB.prepare(
    'UPDATE shipping_quotes SET used_at=? WHERE id=? AND used_at IS NULL AND expires_at>?'
  )
    .bind(epoch(), quote.id, epoch())
    .run();
  if (!consumed.meta?.changes) throw err('Quote ongkir sudah digunakan. Cek ongkir ulang.', 409);
  return quote;
}
// Simpan order pending secara atomik (hanya kalau unit belum ditahan), lalu tautkan ke akun Pembeli.
// Kalau unit ternyata ditahan pembeli lain, quote dikembalikan supaya bisa dipakai ulang dan pembelian ditolak.
export async function createOrder(env, o) {
  const reserved = await env.DB.prepare(
    'INSERT INTO orders(order_id,kind,amount,product_id,product_name,buyer_name,buyer_phone,buyer_email,address,destination_area_id,shipping,status,created_at,updated_at) SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,? WHERE NOT EXISTS(' +
      heldSql +
      ')'
  )
    .bind(
      o.orderId,
      'checkout',
      o.amount,
      o.productId,
      o.productName,
      o.buyer.name,
      o.buyer.phone,
      o.buyer.email,
      o.buyer.address,
      o.destinationAreaId,
      o.shipping,
      'pending',
      now(),
      now(),
      o.productId,
      holdCutoff()
    )
    .run();
  if (!reserved.meta?.changes) {
    await env.DB.prepare('UPDATE shipping_quotes SET used_at=NULL WHERE id=?').bind(o.quoteId).run();
    throw err(heldMessage, 409);
  }
  // Pembelian wajib login (SRS Revisi 6), jadi setiap order baru tertaut ke akun Pembeli.
  await env.DB.prepare('UPDATE orders SET visitor_id=? WHERE order_id=?').bind(o.visitorId, o.orderId).run();
  return o.orderId;
}
// Ambil satu order lewat Order ID; null kalau tidak ada.
export async function getOrder(env, orderId) {
  return env.DB.prepare('SELECT * FROM orders WHERE order_id=?').bind(orderId).first();
}
// Simpan status pembayaran hasil verifikasi Midtrans. Begitu LUNAS, kamera langsung Sold (aman diulang).
export async function updatePayment(env, order, state) {
  await env.DB.prepare('UPDATE orders SET status=?,updated_at=? WHERE order_id=?')
    .bind(state, now(), order.order_id)
    .run();
  if (state === 'paid' && order.product_id)
    await env.DB.prepare("UPDATE cameras SET status='Sold',updated_at=? WHERE id=? AND status<>'Sold'")
      .bind(now(), order.product_id)
      .run();
}
// Ganti email penerima receipt (koreksi admin) dan siapkan receipt untuk dikirim ulang.
export async function updateBuyerEmail(env, orderId, email) {
  await env.DB.prepare("UPDATE orders SET buyer_email=?,receipt_status='not_sent' WHERE order_id=?")
    .bind(email, orderId)
    .run();
}
// "Rebut" hak kirim receipt secara atomik (status sending) supaya receipt tidak terkirim dobel.
export async function claimReceipt(env, orderId, allowed) {
  const placeholders = allowed.map(() => '?').join(',');
  const claim = await env.DB.prepare(
    `UPDATE orders SET receipt_status='sending' WHERE order_id=? AND status='paid' AND receipt_status IN (${placeholders})`
  )
    .bind(orderId, ...allowed)
    .run();
  return Boolean(claim.meta?.changes);
}
// Simpan hasil receipt: 'accepted' atau 'failed' (beserta catatan percobaan), atau hanya pesan bila email belum siap.
export async function updateReceipt(env, orderId, r) {
  if (r.status === 'not_ready') {
    await env.DB.prepare("UPDATE orders SET receipt_message=? WHERE order_id=? AND receipt_status='not_sent'")
      .bind(r.message, orderId)
      .run();
    return;
  }
  if (r.status === 'accepted') {
    await env.DB.prepare("UPDATE orders SET receipt_status='accepted',receipt_message=? WHERE order_id=?")
      .bind(r.message, orderId)
      .run();
    await env.DB.prepare(
      'INSERT INTO receipt_attempts(id,order_id,email,attempted_at,status,provider_id,message) VALUES(?,?,?,?,?,?,?)'
    )
      .bind(r.attemptId, orderId, r.email, now(), 'accepted', r.providerId, 'accepted')
      .run();
    return;
  }
  await env.DB.prepare("UPDATE orders SET receipt_status='failed',receipt_message=? WHERE order_id=?")
    .bind(r.message, orderId)
    .run();
  await env.DB.prepare(
    'INSERT INTO receipt_attempts(id,order_id,email,attempted_at,status,message) VALUES(?,?,?,?,?,?)'
  )
    .bind(r.attemptId, orderId, r.email, now(), 'failed', r.message)
    .run();
}
// Bentuk order yang aman dikirim ke browser (tanpa email, alamat, dan nomor HP pembeli).
export function orderPublic(o) {
  return {
    orderId: o.order_id,
    kind: o.kind,
    amount: o.amount,
    status: o.status,
    createdAt: o.created_at,
    emailReceipt: o.receipt_status,
    receiptMessage: o.receipt_message || ''
  };
}
