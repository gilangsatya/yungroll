// MVC: CONTROLLER — rute akun Pembeli (login Google, wajib untuk membeli; My orders).
/* Rute akun pengunjung: login Google (mencari kamera tanpa login, membeli wajib login), sesi, profil singkat, riwayat pesanan, dan hapus akun.
   Membeli wajib login (SRS Revisi 6): login mengisi data checkout otomatis dan menautkan pesanan ke akun. Dipanggil dari routes/api.js. */
import { epoch, err, id, json, limit, now, requireSameOrigin } from '../lib/http.js';
import {
  oauthCookie,
  oauthValue,
  requireVisitor,
  visitorCookie,
  visitorSession,
  visitorTtlMs
} from '../lib/auth.js';
import { fotoGoogle, googleAuthUrl, googleExchange, googleReady } from '../lib/google.js';
import { orderPublic } from '../data/store.js';

// Cuma jalur situs sendiri yang boleh jadi tujuan setelah login (biar nggak jadi open redirect).
const safeReturn = (r) => (typeof r === 'string' && /^\/(?!\/)[\w\-./?=&%#]*$/.test(r) ? r : '/');
// Tujuan setelah login gagal atau dibatalkan: halaman asal (jalur aman yang sama) dengan penanda ?login=gagal,
// supaya pembeli kembali ke unit yang sedang dibuka dan bisa mencoba lagi dari sana.
const gagalKe = (ret) => {
  const u = new URL(safeReturn(ret), 'https://yungroll.invalid');
  u.searchParams.set('login', 'gagal');
  return u.pathname + u.search + u.hash;
};
// Balasan pengalihan 302 dengan satu atau lebih header Set-Cookie.
const redirect = (location, cookies = []) => {
  const h = new Headers({ location, 'cache-control': 'no-store' });
  for (const c of cookies) h.append('set-cookie', c);
  return new Response(null, { status: 302, headers: h });
};
// Router akun: kembalikan Response buat jalur akun; jalur lain → 404 JSON.
export async function visitorApi(req, env, path, url) {
  // Dipanggil tiap halaman dimuat: tau pengunjung lagi login apa nggak, dan apa fitur login Google diaktifkan server.
  if (path === '/api/me' && req.method === 'GET') {
    const s = await visitorSession(req, env);
    return json({
      success: true,
      googleEnabled: googleReady(env),
      user: s ? { name: s.name, email: s.email, picture: s.picture ? '/api/me/picture' : '' } : null,
      csrf: s ? s.csrf : null
    });
  }
  // Foto profil akun Google: browser memintanya dari situs sendiri (satu asal), lalu Worker mengambil dari host Google yang sudah dicek.
  if (path === '/api/me/picture' && req.method === 'GET') {
    const s = await visitorSession(req, env);
    if (!s || !fotoGoogle(s.picture)) return json({ success: false, error: 'Foto tidak tersedia.' }, 404);
    const up = await fetch(s.picture, { signal: AbortSignal.timeout(5000), redirect: 'error' }).catch(
      () => null
    );
    const tipe = up && up.headers.get('content-type');
    if (!up || !up.ok || !tipe || !tipe.startsWith('image/'))
      return json({ success: false, error: 'Foto tidak tersedia.' }, 404);
    return new Response(up.body, {
      headers: {
        'content-type': tipe,
        'cache-control': 'private, max-age=86400',
        'x-content-type-options': 'nosniff'
      }
    });
  }
  // Langkah 1 login Google: bikin state+nonce (anti-CSRF buat OAuth) terus arahkan browser ke halaman login Google.
  if (path === '/api/auth/google/start' && req.method === 'GET') {
    await limit(req, env, 'auth-start', 20);
    if (!googleReady(env)) throw err('Login Google belum dikonfigurasi di server ini.', 503);
    const state = id(),
      nonce = id();
    return redirect(googleAuthUrl(env, req, state, nonce), [
      oauthCookie(req, state + '|' + nonce + '|' + safeReturn(url.searchParams.get('return')))
    ]);
  }
  // Langkah 2 login Google: Google ngarahin balik ke sini bawa "code"; code itu ditukar ke data akun (googleExchange),
  // lalu akun pengunjung dibuat/diperbarui (upsert pakai google_sub) dan sesi baru dibikin.
  if (path === '/api/auth/google/callback' && req.method === 'GET') {
    await limit(req, env, 'auth-callback', 20);
    const [state, nonce, ret] = oauthValue(req).split('|'),
      clear = oauthCookie(req, '', true),
      code = url.searchParams.get('code');
    if (
      !googleReady(env) ||
      url.searchParams.get('error') ||
      !state ||
      url.searchParams.get('state') !== state ||
      !code
    )
      return redirect(gagalKe(ret), [clear]);
    let g;
    try {
      g = await googleExchange(env, req, code, nonce);
    } catch (e) {
      if (e.status && e.status < 500) return redirect(gagalKe(ret), [clear]);
      throw e;
    }
    const t = now();
    await env.DB.prepare(
      'INSERT INTO visitors(id,google_sub,email,name,picture,created_at,last_login_at) VALUES(?,?,?,?,?,?,?) ON CONFLICT(google_sub) DO UPDATE SET email=excluded.email,name=excluded.name,picture=excluded.picture,last_login_at=excluded.last_login_at'
    )
      .bind(id(), g.sub, g.email, g.name, g.picture, t, t)
      .run();
    const v = await env.DB.prepare('SELECT id FROM visitors WHERE google_sub=?').bind(g.sub).first(),
      sid = id();
    await env.DB.prepare('INSERT INTO visitor_sessions(id,visitor_id,csrf,expires_at) VALUES(?,?,?,?)')
      .bind(sid, v.id, id(), epoch() + visitorTtlMs)
      .run();
    return redirect(safeReturn(ret), [visitorCookie(req, sid), clear]);
  }
  // Logout: hapus sesi pengunjung dari database dan hapus cookie-nya; akun Google-nya sendiri tetap ada.
  if (path === '/api/auth/logout' && req.method === 'POST') {
    const s = await requireVisitor(req, env, true);
    await env.DB.prepare('DELETE FROM visitor_sessions WHERE id=?').bind(s.id).run();
    return json({ success: true }, 200, { 'set-cookie': visitorCookie(req, '', true) });
  }
  // Riwayat pesanan milik akun yang lagi login (halaman "Pesanan saya"); cuma pesanan sendiri yang kelihatan.
  if (path === '/api/my/orders' && req.method === 'GET') {
    const s = await requireVisitor(req, env);
    const d = await env.DB.prepare(
      "SELECT * FROM orders WHERE visitor_id=? AND kind='checkout' ORDER BY created_at DESC LIMIT 50"
    )
      .bind(s.visitor_id)
      .all();
    return json({
      success: true,
      orders: (d.results || []).map((o) => ({ ...orderPublic(o), productName: o.product_name || '' }))
    });
  }
  // Hapus akun: sesi dan data akun dihapus, pesanan TETAP ada (catatan transaksi) tapi nggak tertaut lagi ke akun.
  if (path === '/api/me' && req.method === 'DELETE') {
    const s = await requireVisitor(req, env, true);
    await env.DB.batch([
      env.DB.prepare('UPDATE orders SET visitor_id=NULL WHERE visitor_id=?').bind(s.visitor_id),
      env.DB.prepare('DELETE FROM visitor_sessions WHERE visitor_id=?').bind(s.visitor_id),
      env.DB.prepare('DELETE FROM visitors WHERE id=?').bind(s.visitor_id)
    ]);
    return json({ success: true }, 200, { 'set-cookie': visitorCookie(req, '', true) });
  }
  // Nggak ada rute yang cocok sama sekali.
  return json({ success: false, error: 'API endpoint tidak dikenal.' }, 404);
}
