// MVC: CONTROLLER — alat pendukung Controller: respons, header keamanan, batas laju.
/* Alat dasar HTTP yang dipakai SEMUA bagian backend: aturan header keamanan (CSP), pembuat respons JSON, pembaca body JSON yang dibatasi, dan pembatas laju.
   Soal "gimana semua respons diamankan?" → security() dipasang di worker.js untuk setiap respons.
   Soal "gimana cegah spam?" → limit() menghitung permintaan per IP per menit di tabel rate_limits. */
import { fail } from '../core.js';

// Header standar semua balasan JSON: nggak di-cache dan tipenya nggak boleh ditebak.
const JSON_HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer'
};
// CSP: halaman publik dan admin tanpa 'unsafe-inline'; checkout cuma dilonggarkan buat Midtrans Snap (Sandbox dan Production) + Turnstile. PAGE_CSP disalin ke public/_headers (dijaga tests/security.test.js).
export const PAGE_CSP =
  "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
// CSP khusus beranda: sama seperti PAGE_CSP, cuma dilonggarkan buat widget resmi "Follow" dari X (platform.twitter.com) di bagian kepercayaan.
// style-src 'unsafe-inline' cuma buat widget X (sama seperti pola CHECKOUT_CSP buat Midtrans Snap); script tetap wajib 'self' + domain X saja.
export const HOME_CSP =
  "default-src 'self'; script-src 'self' https://platform.twitter.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://syndication.twitter.com https://pbs.twimg.com https://abs.twimg.com; font-src 'self'; connect-src 'self' https://platform.twitter.com https://syndication.twitter.com; frame-src https://platform.twitter.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
export const CHECKOUT_CSP =
  "default-src 'self'; script-src 'self' https://app.sandbox.midtrans.com https://api.sandbox.midtrans.com https://app.midtrans.com https://api.midtrans.com https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline' https://app.sandbox.midtrans.com https://app.midtrans.com; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self' https://app.sandbox.midtrans.com https://api.sandbox.midtrans.com https://app.midtrans.com https://api.midtrans.com; frame-src https://app.sandbox.midtrans.com https://app.midtrans.com https://challenges.cloudflare.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
// CSP paling ketat buat balasan API: nggak boleh memuat apa pun.
export const API_CSP = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
// Batas ukuran body JSON (64 KiB) buat semua pemanggil readJSON.
const MAX_JSON = 64 * 1024;
// Waktu sekarang: now() teks ISO buat database, epoch() angka milidetik buat hitung kedaluwarsa.
export const now = () => new Date().toISOString(),
  epoch = () => Date.now();
// Bikin ID acak (UUID) dengan awalan opsional: dipakai buat sesi, token CSRF, dan percobaan email.
export const id = (prefix = '') => prefix + crypto.randomUUID();
// Bikin error dengan kode HTTP; pesannya (bahasa Indonesia) aman ditampilkan ke pengguna.
export const err = (message, status = 400) => fail(message, status);
// Bungkus data jadi respons JSON.
export function json(value, status = 200, headers = {}) {
  return new Response(JSON.stringify(value), { status, headers: { ...JSON_HEADERS, ...headers } });
}
// Ubah error apa pun jadi balasan aman: pesan asli cuma ditampilkan kalau statusnya di bawah 500.
export function safeError(e) {
  return json(
    {
      success: false,
      error: e.status && e.status < 500 ? e.message : 'Layanan sementara bermasalah. Silakan coba lagi.'
    },
    e.status || 500
  );
}
// Baca body JSON dengan syarat: harus application/json dan ukurannya dibatasi (413 kalau kebesaran).
export async function readJSON(req, max = 16000) {
  if (!/^application\/json\s*(;|$)/i.test(req.headers.get('content-type') || ''))
    throw err('Kirim data sebagai application/json.', 415);
  max = Math.min(max, MAX_JSON);
  if (Number(req.headers.get('content-length') || 0) > max) throw err('Formulir terlalu besar.', 413);
  const buf = await req.arrayBuffer();
  if (buf.byteLength > max) throw err('Formulir terlalu besar.', 413);
  try {
    return JSON.parse(new TextDecoder().decode(buf) || '{}');
  } catch {
    throw err('Data JSON tidak valid.');
  }
}
// Tempel header keamanan (CSP, HSTS, nosniff, anti-frame) ke SETIAP respons.
export function security(res, csp = API_CSP, robots = false) {
  const h = new Headers(res.headers);
  h.set('X-Content-Type-Options', 'nosniff');
  h.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  h.set('X-Frame-Options', 'DENY');
  h.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), usb=()');
  h.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  h.set('Cross-Origin-Opener-Policy', csp === CHECKOUT_CSP ? 'same-origin-allow-popups' : 'same-origin');
  h.set('Content-Security-Policy', csp);
  if (robots) h.set('X-Robots-Tag', 'noindex, nofollow');
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}
// Tolak permintaan dari situs lain (lapis pertama pertahanan CSRF).
export function requireSameOrigin(req) {
  if (req.headers.get('sec-fetch-site') === 'cross-site') throw err('Permintaan lintas situs ditolak.', 403);
  const origin = req.headers.get('origin');
  if (origin && new URL(origin).origin !== new URL(req.url).origin)
    throw err('Origin permintaan tidak dikenal.', 403);
}
// Nama host permintaan, buat mengenali server lokal.
function host(req) {
  return new URL(req.url).hostname;
}
// True kalau server jalan lokal (127.0.0.1 atau localhost); beberapa fitur uji cuma aktif di sini.
export const isLocal = (req) => ['127.0.0.1', 'localhost'].includes(host(req));
// Ambil nilai satu cookie dari header Cookie.
export function cookieValue(req, name) {
  return (
    (req.headers.get('cookie') || '')
      .split(';')
      .map((x) => x.trim())
      .find((x) => x.startsWith(name + '='))
      ?.slice(name.length + 1) || ''
  );
}
// Pembatas laju: hitung permintaan per IP per jendela waktu di tabel rate_limits; lewat batas → 429.
export async function limit(req, env, key, max = 10, ms = 60000) {
  const ip = req.headers.get('cf-connecting-ip') || 'local',
    scope = key + ':' + ip,
    bucket = Math.floor(epoch() / ms),
    record = scope + ':' + bucket;
  await env.DB.prepare(
    'INSERT INTO rate_limits(id,cnt,expires_at) VALUES(?,1,?) ON CONFLICT(id) DO UPDATE SET cnt=cnt+1'
  )
    .bind(record, epoch() + ms * 2)
    .run();
  const row = await env.DB.prepare('SELECT cnt FROM rate_limits WHERE id=?').bind(record).first();
  if (row?.cnt > max) throw err('Terlalu banyak percobaan. Coba lagi sebentar.', 429);
}
