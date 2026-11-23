// MVC: CONTROLLER — alat pendukung Controller: alur login Google.
/* Login Google buat pengunjung (OpenID Connect, alur authorization code). Situs nggak menerima atau menyimpan password; scope cuma openid, email, profile.
   Alurnya: googleAuthUrl → Google → /api/auth/google/callback → googleExchange (tukar code, cek penerbit, audiens, kedaluwarsa, nonce, email terverifikasi). */
import { err } from './http.js';

const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth',
  TOKEN_URL = 'https://oauth2.googleapis.com/token';
// Login Google aktif kalau Client ID dan Client Secret sudah dipasang (bukan nilai contoh ISI_/GANTI_).
export const googleReady = (env) =>
  Boolean(
    env.GOOGLE_CLIENT_ID &&
      env.GOOGLE_CLIENT_SECRET &&
      !/^(?:ISI_|GANTI_|TEMPEL_)/i.test(env.GOOGLE_CLIENT_ID)
  );
// Alamat callback = origin permintaan + jalur tetap; harus sama persis dengan yang didaftarkan di Google Cloud Console.
export const googleRedirectUri = (req) => new URL(req.url).origin + '/api/auth/google/callback';
// URL halaman persetujuan Google; state buat melawan CSRF login, nonce mengikat id_token ke permintaan ini.
export function googleAuthUrl(env, req, state, nonce) {
  return (
    AUTH_URL +
    '?' +
    new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID,
      redirect_uri: googleRedirectUri(req),
      response_type: 'code',
      scope: 'openid email profile',
      state,
      nonce,
      prompt: 'select_account'
    })
  );
}
// Urai isi (payload) id_token; token diterima langsung dari endpoint token Google lewat TLS, bukan dari browser.
function jwtPayload(token) {
  try {
    const b = String(token || '')
      .split('.')[1]
      .replace(/-/g, '+')
      .replace(/_/g, '/');
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b), (c) => c.charCodeAt(0))));
  } catch {
    throw err('Respons Google tidak valid.', 502);
  }
}
// Tukar code jadi identitas pengguna {sub, email, name}; kalau ada pemeriksaan gagal → error 4xx (bukan 5xx) biar pengguna balik ke halaman dengan pesan.
export async function googleExchange(env, req, code, nonce) {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: googleRedirectUri(req),
      grant_type: 'authorization_code'
    }),
    signal: AbortSignal.timeout(10000)
  });
  if (!res.ok) {
    const g = await res.json().catch(() => ({}));
    console.error('Google token ditolak:', res.status, g.error || '', g.error_description || '');
    throw err('Masuk dengan Google gagal. Coba lagi.', 401);
  }
  const p = jwtPayload((await res.json()).id_token);
  if (
    !['https://accounts.google.com', 'accounts.google.com'].includes(p.iss) ||
    p.aud !== env.GOOGLE_CLIENT_ID ||
    !p.exp ||
    p.exp * 1000 < Date.now() ||
    p.nonce !== nonce
  )
    throw err('Verifikasi Google gagal.', 401);
  if (!p.sub || !p.email || p.email_verified !== true) throw err('Email Google belum terverifikasi.', 401);
  return {
    sub: String(p.sub),
    email: String(p.email).slice(0, 120),
    name: String(p.name || p.email.split('@')[0]).slice(0, 100),
    picture: fotoGoogle(p.picture)
  };
}
// Foto profil hanya disimpan kalau alamatnya dari host foto Google (googleusercontent.com, https); selain itu dikosongkan.
export const fotoGoogle = (url) =>
  typeof url === 'string' && /^https:\/\/[a-z0-9.-]+\.googleusercontent\.com\/[^\s]{1,400}$/i.test(url)
    ? url
    : '';
