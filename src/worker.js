// MVC: CONTROLLER — pintu masuk Worker dan pengatur jalur permintaan.
/* TITIK MASUK Cloudflare Worker: setiap permintaan lewat fetch() di bawah.
   /api/* → routes/api.js | /data.js → data katalog dinamis | /admin.html → wajib sesi
   /checkout → CSP khusus Midtrans | / dan /index.html → CSP khusus widget Follow X | /assets/uploads/* → foto dari R2 | selain itu → file statis di folder public/
   Semua respons dibungkus security() (header keamanan). Peta lengkap: docs/CODE_MAP.md. */
import { API_CSP, CHECKOUT_CSP, HOME_CSP, PAGE_CSP, err, safeError, security } from './lib/http.js';
import { adminSession } from './lib/auth.js';
import { heroDataJs, listProducts, quizDataJs, reviewsDataJs } from './data/store.js';
import { api } from './routes/api.js';
import { validWANumber } from './core.js';
import { rentals } from './rentals.js';

export default {
  async fetch(req, env, ctx) {
    try {
      const url = new URL(req.url),
        path = url.pathname;
      if (path.startsWith('/api/')) {
        return security(await api(req, env, ctx, path, url), API_CSP, true);
      }
      if (path === '/data.js') {
        const p = (await listProducts(env)).map(({ createdAt, updatedAt, published, ...x }) => x);
        const data =
          'window.YR_PRODUCTS = ' +
          JSON.stringify(p).replace(/</g, '\\u003c') +
          ';\nwindow.YR_RENTALS = ' +
          JSON.stringify(rentals).replace(/</g, '\\u003c') +
          ';\n' +
          'window.YR_WA = ' +
          JSON.stringify(validWANumber(env.YUNGROLL_WA_NUMBER) ? String(env.YUNGROLL_WA_NUMBER) : '') +
          ';\n' +
          (await quizDataJs(env)) +
          (await heroDataJs(env)) +
          (await reviewsDataJs(env));
        return security(
          new Response(data, {
            headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-store' }
          })
        );
      }
      if (path === '/admin.html' || path === '/admin') {
        if (!(await adminSession(req, env)))
          return security(Response.redirect(url.origin + '/admin-login.html', 302), PAGE_CSP, true);
        return security(await env.ASSETS.fetch(req), PAGE_CSP, true);
      }
      if (path === '/checkout' || path === '/checkout.html')
        return security(await env.ASSETS.fetch(req), CHECKOUT_CSP);
      if (path === '/' || path === '/index.html') {
        if (req.method !== 'GET' && req.method !== 'HEAD') throw err('Metode tidak didukung.', 405);
        return security(await env.ASSETS.fetch(req), HOME_CSP);
      }
      if (path.startsWith('/assets/uploads/')) {
        if (req.method !== 'GET' && req.method !== 'HEAD') throw err('Metode tidak didukung.', 405);
        const key = path.slice('/assets/'.length);
        if (!/^uploads\/[a-f0-9-]{36}\.(jpg|png|webp)$/.test(key)) throw err('Foto tidak ditemukan.', 404);
        const object = await env.PHOTOS.get(key);
        if (!object) throw err('Foto tidak ditemukan.', 404);
        return security(
          new Response(req.method === 'HEAD' ? null : object.body, {
            headers: {
              'content-type': object.httpMetadata?.contentType || 'application/octet-stream',
              'cache-control': 'public, max-age=3600'
            }
          })
        );
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') throw err('Metode tidak didukung.', 405);
      return security(await env.ASSETS.fetch(req), PAGE_CSP, path.startsWith('/admin'));
    } catch (e) {
      console.error('YUNGROLL endpoint failed', new URL(req.url).pathname, e.status || 500);
      return security(safeError(e), API_CSP, true);
    }
  }
};
