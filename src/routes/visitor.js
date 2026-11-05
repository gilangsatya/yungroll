/* Rute akun pengunjung (OPSIONAL): login Google, sesi, profil singkat, riwayat pesanan, dan hapus akun.
   Checkout TIDAK mewajibkan login; login hanya mengisi data checkout otomatis dan menautkan pesanan ke akun. Dipanggil dari routes/api.js. */
import { epoch, err, id, json, limit, now, requireSameOrigin } from '../lib/http.js';
import {
  oauthCookie,
  oauthValue,
  requireVisitor,
  visitorCookie,
  visitorSession,
  visitorTtlMs
} from '../lib/auth.js';
import { googleAuthUrl, googleExchange, googleReady } from '../lib/google.js';
import { orderPublic } from '../data/store.js';

// Hanya jalur situs sendiri yang boleh jadi tujuan setelah login (mencegah open redirect).
const safeReturn = (r) => (typeof r === 'string' && /^\/(?!\/)[\w\-./?=&%#]*$/.test(r) ? r : '/');
// Balasan pengalihan 302 dengan satu atau lebih header Set-Cookie.
const redirect = (location, cookies = []) => {
  const h = new Headers({ location, 'cache-control': 'no-store' });
  for (const c of cookies) h.append('set-cookie', c);
  return new Response(null, { status: 302, headers: h });
};
// Router akun: mengembalikan Response untuk jalur akun; jalur lain → 404 JSON.
export async function visitorApi(req, env, path, url) {
  if (path === '/api/me' && req.method === 'GET') {
    const s = await visitorSession(req, env);
    return json({
      success: true,
      googleEnabled: googleReady(env),
      user: s ? { name: s.name, email: s.email } : null,
      csrf: s ? s.csrf : null
    });
  }
  if (path === '/api/auth/google/start' && req.method === 'GET') {
    await limit(req, env, 'auth-start', 20);
    if (!googleReady(env)) throw err('Login Google belum dikonfigurasi di server ini.', 503);
    const state = id(),
      nonce = id();
    return redirect(googleAuthUrl(env, req, state, nonce), [
      oauthCookie(req, state + '|' + nonce + '|' + safeReturn(url.searchParams.get('return')))
    ]);
  }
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
      return redirect('/?login=gagal', [clear]);
    let g;
    try {
      g = await googleExchange(env, req, code, nonce);
    } catch (e) {
      if (e.status && e.status < 500) return redirect('/?login=gagal', [clear]);
      throw e;
    }
    const t = now();
    await env.DB.prepare(
      'INSERT INTO visitors(id,google_sub,email,name,created_at,last_login_at) VALUES(?,?,?,?,?,?) ON CONFLICT(google_sub) DO UPDATE SET email=excluded.email,name=excluded.name,last_login_at=excluded.last_login_at'
    )
      .bind(id(), g.sub, g.email, g.name, t, t)
      .run();
    const v = await env.DB.prepare('SELECT id FROM visitors WHERE google_sub=?').bind(g.sub).first(),
      sid = id();
    await env.DB.prepare('INSERT INTO visitor_sessions(id,visitor_id,csrf,expires_at) VALUES(?,?,?,?)')
      .bind(sid, v.id, id(), epoch() + visitorTtlMs)
      .run();
    return redirect(safeReturn(ret), [visitorCookie(req, sid), clear]);
  }
  if (path === '/api/auth/logout' && req.method === 'POST') {
    const s = await requireVisitor(req, env, true);
    await env.DB.prepare('DELETE FROM visitor_sessions WHERE id=?').bind(s.id).run();
    return json({ success: true }, 200, { 'set-cookie': visitorCookie(req, '', true) });
  }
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
  // Hapus akun: sesi dan data akun dihapus, pesanan TETAP ada (catatan transaksi) tetapi tidak lagi tertaut ke akun.
  if (path === '/api/me' && req.method === 'DELETE') {
    const s = await requireVisitor(req, env, true);
    await env.DB.batch([
      env.DB.prepare('UPDATE orders SET visitor_id=NULL WHERE visitor_id=?').bind(s.visitor_id),
      env.DB.prepare('DELETE FROM visitor_sessions WHERE visitor_id=?').bind(s.visitor_id),
      env.DB.prepare('DELETE FROM visitors WHERE id=?').bind(s.visitor_id)
    ]);
    return json({ success: true }, 200, { 'set-cookie': visitorCookie(req, '', true) });
  }
  return json({ success: false, error: 'API endpoint tidak dikenal.' }, 404);
}
