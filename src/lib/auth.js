// MVC: CONTROLLER — alat pendukung Controller: sesi, cookie, dan CSRF.
/* Login admin: password, sesi di database, cookie, dan token CSRF.
   Alurnya: cocokkan password (passwordMatches) → bikin sesi di tabel admin_sessions → kirim cookie HttpOnly.
   Setiap aksi tulis admin lewat requireAdmin(req, env, true): cek sesi + token CSRF + same-origin. */
import { cookieValue, epoch, err, isLocal, requireSameOrigin } from './http.js';

// Bikin header Set-Cookie sesi admin (HttpOnly, SameSite=Strict, Secure di server online).
export function sessionCookie(req, sid = '', clear = false) {
  const local = isLocal(req),
    name = local ? 'yr_admin_dev' : '__Host-yr_admin';
  return `${name}=${sid}; Path=/; HttpOnly; SameSite=Strict; ${local ? '' : 'Secure; '}Max-Age=${clear ? 0 : 28800}`;
}
// Cari sesi admin yang masih berlaku di database lewat cookie; null kalau nggak ada.
export async function adminSession(req, env) {
  const sid = cookieValue(req, isLocal(req) ? 'yr_admin_dev' : '__Host-yr_admin');
  if (!/^[a-f0-9-]{36}$/.test(sid)) return null;
  return env.DB.prepare('SELECT id,csrf,expires_at FROM admin_sessions WHERE id=? AND expires_at>?')
    .bind(sid, epoch())
    .first();
}
// Penjaga rute admin. Kalau write=true (aksi tulis), wajib juga same-origin dan token CSRF yang cocok.
export async function requireAdmin(req, env, write = false) {
  const s = await adminSession(req, env);
  if (!s) throw err('Sesi habis. Silakan login.', 401);
  if (write) {
    requireSameOrigin(req);
    if (req.headers.get('x-admin-csrf') !== s.csrf) throw err('Token CSRF tidak sesuai. Login ulang.', 403);
  }
  return s;
}
// ---- Sesi pengunjung (login Google opsional): dipisah dari sesi admin. Cookie SameSite=Lax biar tetap kekirim waktu balik dari Google. ----
const VISITOR_TTL = 14 * 86400;
// Nama cookie sesi pengunjung (pakai awalan __Host- di server online) dan cookie sementara OAuth (state, nonce, halaman tujuan).
const visitorName = (req) => (isLocal(req) ? 'yr_visitor_dev' : '__Host-yr_visitor'),
  oauthName = (req) => (isLocal(req) ? 'yr_oauth_dev' : '__Host-yr_oauth');
// Header Set-Cookie sesi pengunjung (HttpOnly, SameSite=Lax, Secure di online); clear=true buat menghapus.
export function visitorCookie(req, sid = '', clear = false) {
  return `${visitorName(req)}=${sid}; Path=/; HttpOnly; SameSite=Lax; ${isLocal(req) ? '' : 'Secure; '}Max-Age=${clear ? 0 : VISITOR_TTL}`;
}
// Header Set-Cookie sementara buat OAuth (10 menit); nilainya di-encode biar aman.
export function oauthCookie(req, value = '', clear = false) {
  return `${oauthName(req)}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; ${isLocal(req) ? '' : 'Secure; '}Max-Age=${clear ? 0 : 600}`;
}
// Baca cookie OAuth sementara (state|nonce|tujuan); string kosong kalau nggak ada.
export function oauthValue(req) {
  try {
    return decodeURIComponent(cookieValue(req, oauthName(req)));
  } catch {
    return '';
  }
}
// Masa berlaku sesi pengunjung dalam milidetik.
export const visitorTtlMs = VISITOR_TTL * 1000;
// Cari sesi pengunjung yang masih berlaku; null kalau belum login. Kalau nggak ada cookie, database nggak disentuh.
export async function visitorSession(req, env) {
  const sid = cookieValue(req, visitorName(req));
  if (!/^[a-f0-9-]{36}$/.test(sid)) return null;
  return env.DB.prepare(
    'SELECT s.id,s.csrf,v.id AS visitor_id,v.name,v.email,v.picture FROM visitor_sessions s JOIN visitors v ON v.id=s.visitor_id WHERE s.id=? AND s.expires_at>?'
  )
    .bind(sid, epoch())
    .first();
}
// Penjaga rute akun: wajib login; aksi tulis juga wajib same-origin dan token CSRF pengunjung (header x-visitor-csrf).
export async function requireVisitor(req, env, write = false) {
  const s = await visitorSession(req, env);
  if (!s) throw err('Silakan masuk dengan Google dulu.', 401);
  if (write) {
    requireSameOrigin(req);
    if (req.headers.get('x-visitor-csrf') !== s.csrf)
      throw err('Token CSRF tidak sesuai. Muat ulang halaman.', 403);
  }
  return s;
}
// Hash SHA-512 sebuah teks (buat banding password dan cek tanda tangan webhook).
export async function sha512(value) {
  const data = new TextEncoder().encode(value);
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-512', data)))
    .map((x) => x.toString(16).padStart(2, '0'))
    .join('');
}
// Banding password dengan cara waktu-konstan (hash dulu lalu XOR) biar susah ditebak.
export async function passwordMatches(candidate, correct) {
  if (typeof candidate !== 'string' || candidate.length > 300 || typeof correct !== 'string') return false;
  const [a, b] = await Promise.all([sha512(candidate), sha512(correct)]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
// Cek password admin sudah diatur dan cukup panjang (10 karakter di lokal, 14 di online).
export function adminConfigured(env, req) {
  const minimum = req && isLocal(req) ? 10 : 14;
  return Boolean(
    env.ADMIN_PASSWORD?.length >= minimum &&
      !/^(?:ISI_|GANTI_|TEMPEL_|PASSWORD_|CHANGE_ME|YOUR_)/i.test(env.ADMIN_PASSWORD)
  );
}
