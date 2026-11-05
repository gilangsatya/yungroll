/* Akses data (D1 dan R2): produk kamera, konfigurasi kuis, dan pengecekan foto.
   Katalog publik hanya membaca produk published=1. Detail produk disimpan sebagai JSON di kolom data_json. */
import { err, now } from '../lib/http.js';

// Mengubah satu baris tabel cameras menjadi objek produk (menggabungkan kolom dengan data_json).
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
// Daftar produk. all=false hanya yang terbit (published=1), untuk pengunjung.
export async function listProducts(env, all = false) {
  const d = await env.DB.prepare(
    'SELECT * FROM cameras ' + (all ? '' : 'WHERE published=1 ') + 'ORDER BY created_at ASC,id ASC'
  ).all();
  return (d.results || []).map(mapRow);
}
// Satu produk berdasarkan id.
export async function getProduct(env, productId) {
  return mapRow(await env.DB.prepare('SELECT * FROM cameras WHERE id=?').bind(productId).first());
}
// Menyimpan produk ke D1: INSERT bila baru (id acak), UPDATE bila sudah ada.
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
// Membaca konfigurasi kuis dari tabel quiz_config; null bila belum diatur atau tabel belum ada.
export async function quizConfig(env) {
  try {
    const r = await env.DB.prepare('SELECT data_json FROM quiz_config WHERE id=1').first();
    return r ? JSON.parse(r.data_json) : null;
  } catch {
    return null;
  }
}
// Mengubah konfigurasi kuis menjadi potongan JavaScript untuk /data.js (tanda < di-escape).
export async function quizDataJs(env) {
  const q = await quizConfig(env);
  return q ? 'window.YR_QUIZ = ' + JSON.stringify(q).replace(/</g, '\\u003c') + ';\n' : '';
}
// Memastikan foto kuis yang diunggah benar-benar ada di R2.
export async function validateQuizRefs(env, q) {
  for (const x of new Set(q.photos.map((p) => p.src).filter((s) => s.startsWith('uploads/')))) {
    if (!(await env.PHOTOS.head(x)))
      throw err('Salah satu foto kuis tidak ditemukan di Storage. Unggah ulang foto.');
  }
}
// Membaca konfigurasi hero beranda dari tabel hero_config; null bila belum diatur atau tabel belum ada (beranda memakai foto contoh acak).
export async function heroConfig(env) {
  try {
    const r = await env.DB.prepare('SELECT data_json FROM hero_config WHERE id=1').first();
    return r ? JSON.parse(r.data_json) : null;
  } catch {
    return null;
  }
}
// Mengubah konfigurasi hero menjadi potongan JavaScript untuk /data.js (tanda < di-escape).
export async function heroDataJs(env) {
  const h = await heroConfig(env);
  return h ? 'window.YR_HERO = ' + JSON.stringify(h.photos).replace(/</g, '\\u003c') + ';\n' : '';
}
// Memastikan foto hero yang diunggah benar-benar ada di R2.
export async function validateHeroRefs(env, h) {
  for (const x of new Set(h.photos.filter((s) => s.startsWith('uploads/')))) {
    if (!(await env.PHOTOS.head(x)))
      throw err('Salah satu foto hero tidak ditemukan di Storage. Unggah ulang foto.');
  }
}
// Ulasan terbit untuk beranda (maks 12, urut posisi); kosong bila belum ada ulasan atau tabel belum dimigrasi.
export async function publicReviews(env) {
  try {
    const d = await env.DB.prepare(
      'SELECT name,stars,body,product,photo FROM reviews WHERE published=1 ORDER BY position ASC,created_at DESC LIMIT 12'
    ).all();
    return d.results || [];
  } catch {
    return [];
  }
}
// Mengubah ulasan terbit menjadi potongan JavaScript untuk /data.js (tanda < di-escape).
export async function reviewsDataJs(env) {
  const r = await publicReviews(env);
  return r.length ? 'window.YR_REVIEWS = ' + JSON.stringify(r).replace(/</g, '\\u003c') + ';\n' : '';
}
// Semua ulasan untuk dashboard admin (termasuk yang disembunyikan).
export async function listReviews(env) {
  try {
    const d = await env.DB.prepare(
      'SELECT id,name,stars,body,product,photo,published,position,created_at FROM reviews ORDER BY position ASC,created_at DESC'
    ).all();
    return (d.results || []).map((r) => ({ ...r, published: !!r.published }));
  } catch {
    throw err('Tabel ulasan belum ada. Jalankan migrasi database (npm run db:local).', 503);
  }
}
// Satu ulasan berdasarkan id; null bila tidak ada.
export async function getReview(env, reviewId) {
  try {
    const r = await env.DB.prepare(
      'SELECT id,name,stars,body,product,photo,published,position FROM reviews WHERE id=?'
    )
      .bind(reviewId)
      .first();
    return r ? { ...r, published: !!r.published } : null;
  } catch {
    throw err('Tabel ulasan belum ada. Jalankan migrasi database (npm run db:local).', 503);
  }
}
// Memastikan foto ulasan yang diunggah benar-benar ada di R2.
export async function validateReviewPhoto(env, photo) {
  if (photo && photo.startsWith('uploads/') && !(await env.PHOTOS.head(photo)))
    throw err('Foto ulasan tidak ditemukan di Storage. Unggah ulang foto.');
}
// Memastikan foto produk yang diunggah benar-benar ada di R2.
export async function validatePhotoRefs(env, p) {
  const paths = [p.img, ...p.shots, ...p.conditionPhotos.filter(Boolean)].filter((x) =>
    x.startsWith('uploads/')
  );
  for (const x of new Set(paths)) {
    if (!(await env.PHOTOS.head(x)))
      throw err('Salah satu foto tidak ditemukan di Storage. Unggah ulang foto.');
  }
}
// Bentuk order yang aman dikirim ke browser (tanpa email, alamat, atau nomor HP pembeli).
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
