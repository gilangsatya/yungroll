// Kontrak keamanan (mock, tanpa layanan live): header di semua respons, CSP tanpa 'unsafe-inline',
// rute tulis admin wajib sesi + CSRF + same-origin, cookie, batas body JSON, unggahan, rate limit, robots.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import worker from '../src/worker.js';
import { rapatkanCss } from './helpers/baca-publik.js';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
// Backend dipecah per tanggung jawab (src/lib, integrations, data, routes); kontrak teks diperiksa pada gabungan semua modul.
const listJs = (dir) =>
  readdirSync(new URL(dir, root), { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? listJs(`${dir}${d.name}/`) : d.name.endsWith('.js') ? [`${dir}${d.name}`] : []
  );
const src = listJs('src/').sort().map(read).join('\n');
const adminSrc = read('src/routes/admin.js');
const PAGE_CSP = src.match(/PAGE_CSP =\s+"([^"]+)"/)[1];
const HOME_CSP = src.match(/HOME_CSP =\s+"([^"]+)"/)[1];
const CHECKOUT_CSP = src.match(/CHECKOUT_CSP =\s+"([^"]+)"/)[1];

class FakeDB {
  constructor() {
    this.sessions = new Map();
    this.limits = new Map();
  }
  prepare(sql) {
    const db = this,
      args = [];
    return {
      bind(...a) {
        args.push(...a);
        return this;
      },
      async all() {
        if (sql.includes('FROM cameras')) return { results: [] };
        if (sql.includes('FROM orders')) return { results: [] };
        throw Error('Unknown all ' + sql);
      },
      async first() {
        if (sql.includes('FROM admin_sessions')) {
          const row = db.sessions.get(args[0]);
          return row?.expires_at > args[1] ? row : null;
        }
        if (sql.includes('SELECT cnt FROM rate_limits')) return { cnt: db.limits.get(args[0]) || 0 };
        if (sql.includes('FROM quiz_config')) return null;
        if (sql.includes('FROM cameras')) return null;
        throw Error('Unknown first ' + sql);
      },
      async run() {
        if (sql.includes('INSERT INTO rate_limits')) {
          db.limits.set(args[0], (db.limits.get(args[0]) || 0) + 1);
          return { meta: { changes: 1 } };
        }
        if (sql.includes('DELETE FROM admin_sessions')) {
          if (args.length) db.sessions.delete(args[0]);
          return { meta: { changes: 1 } };
        }
        if (sql.includes('INSERT INTO admin_sessions')) {
          db.sessions.set(args[0], { id: args[0], csrf: args[1], expires_at: args[2] });
          return { meta: { changes: 1 } };
        }
        throw Error('Unknown run ' + sql);
      }
    };
  }
}
const ctx = { waitUntil() {} };
const base = 'http://localhost:8787';
const env = () => ({
  DB: new FakeDB(),
  PHOTOS: { put: async () => {}, get: async () => null, head: async () => null },
  ADMIN_PASSWORD: 'sangat-rahasia-untuk-testing',
  ASSETS: {
    fetch: async (req) =>
      new URL(req.url).pathname === '/missing.html'
        ? new Response('Not found', { status: 404 })
        : new Response('<!doctype html><title>x</title>', { headers: { 'content-type': 'text/html' } })
  }
});
const call = (e, path, init) => worker.fetch(new Request(base + path, init), e, ctx);
const json = (body, extra = {}) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json', origin: base, ...extra },
  body: typeof body === 'string' ? body : JSON.stringify(body)
});
async function login(e, host = base) {
  const r = await worker.fetch(
    new Request(host + '/api/admin/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: host },
      body: JSON.stringify({ password: e.ADMIN_PASSWORD })
    }),
    e,
    ctx
  );
  assert.equal(r.status, 200);
  return {
    csrf: (await r.json()).csrf,
    raw: r.headers.get('set-cookie'),
    cookie: r.headers.get('set-cookie').split(';')[0]
  };
}

const REQUIRED = [
  'strict-transport-security',
  'x-content-type-options',
  'referrer-policy',
  'permissions-policy',
  'cross-origin-opener-policy',
  'x-frame-options',
  'content-security-policy'
];
const assertHeaders = (r, label) => {
  for (const h of REQUIRED) assert.ok(r.headers.get(h), `${label}: header ${h} wajib ada`);
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(r.headers.get('x-frame-options'), 'DENY');
};

test('header keamanan ada di semua respons Worker: API 200/404/415, data.js, 404 aset, admin, checkout, galat', async () => {
  const e = env();
  const cases = [
    ['/api/health', undefined, 200],
    ['/api/tidak-ada', undefined, 404],
    ['/api/catalog/products', undefined, 200],
    ['/api/admin/login', { method: 'POST', headers: { origin: base }, body: '{}' }, 415],
    ['/api/shipping/rates', { method: 'POST', headers: { origin: base }, body: '{}' }, 401],
    ['/data.js', undefined, 200],
    ['/missing.html', undefined, 404],
    ['/admin.html', undefined, 302],
    ['/admin', undefined, 302],
    ['/checkout', undefined, 200],
    ['/', undefined, 200],
    ['/index.html', undefined, 200],
    ['/index.html', { method: 'POST' }, 405],
    ['/assets/uploads/bukan-foto.svg', undefined, 404]
  ];
  for (const [path, init, status] of cases) {
    const r = await call(e, path, init);
    assert.equal(r.status, status, `${path}: status`);
    assertHeaders(r, path);
  }
  assert.equal((await call(e, '/missing.html')).headers.get('content-security-policy'), PAGE_CSP);
  assert.equal((await call(e, '/checkout.html')).headers.get('content-security-policy'), CHECKOUT_CSP);
  assert.equal((await call(e, '/')).headers.get('content-security-policy'), HOME_CSP);
  assert.equal((await call(e, '/index.html')).headers.get('content-security-policy'), HOME_CSP);
  assert.match((await call(e, '/api/health')).headers.get('content-security-policy'), /^default-src 'none'/);
  assert.equal((await call(e, '/api/health')).headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.equal((await call(e, '/admin.html')).headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.match((await call(e, '/api/health')).headers.get('strict-transport-security'), /max-age=31536000/);
});

test('CSP: halaman tanpa unsafe-inline/eval dan tanpa domain font luar; checkout hanya menambah Midtrans Sandbox + Turnstile', () => {
  assert.doesNotMatch(PAGE_CSP, /unsafe-inline|unsafe-eval|https?:|googleapis|gstatic/);
  for (const d of [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "font-src 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'"
  ])
    assert.ok(PAGE_CSP.includes(d), d);
  assert.doesNotMatch(HOME_CSP, /unsafe-eval|googleapis|gstatic/);
  assert.doesNotMatch(
    HOME_CSP,
    /script-src[^;]*unsafe-inline/,
    'skrip inline tetap dilarang di beranda; cuma style yang dilonggarkan buat widget X'
  );
  assert.match(HOME_CSP, /script-src 'self' https:\/\/platform\.twitter\.com/);
  assert.match(HOME_CSP, /frame-src https:\/\/platform\.twitter\.com/);
  assert.doesNotMatch(CHECKOUT_CSP, /unsafe-eval|googleapis|gstatic/);
  assert.match(CHECKOUT_CSP, /script-src 'self' https:\/\/app\.sandbox\.midtrans\.com/);
  assert.match(
    CHECKOUT_CSP,
    /frame-src https:\/\/app\.sandbox\.midtrans\.com https:\/\/app\.midtrans\.com https:\/\/challenges\.cloudflare\.com/
  );
  assert.doesNotMatch(
    CHECKOUT_CSP,
    /script-src[^;]*unsafe-inline/,
    'skrip inline tetap dilarang di checkout'
  );
  const headers = read('public/_headers').replace(/\r\n/g, '\n');
  assert.ok(
    headers.includes(`Content-Security-Policy: ${PAGE_CSP}\n`),
    '_headers memakai CSP yang sama dengan PAGE_CSP'
  );
  for (const h of [
    'Strict-Transport-Security',
    'X-Content-Type-Options: nosniff',
    'Referrer-Policy',
    'Permissions-Policy',
    'Cross-Origin-Opener-Policy',
    'X-Frame-Options: DENY'
  ])
    assert.ok(headers.includes(h), `_headers: ${h}`);
  assert.match(headers, /\/admin\*\n {2}X-Robots-Tag: noindex, nofollow/);
  const wrangler = read('wrangler.jsonc');
  for (const p of ['/checkout', '/checkout.html', '/admin', '/admin.html', '/api/*', '/', '/index.html'])
    assert.ok(wrangler.includes(`"${p}"`), `run_worker_first memuat ${p}`);
});

test('HTML/JS publik dan admin patuh CSP: tanpa skrip inline, atribut style, handler on*, atau font Google; font host sendiri', () => {
  const pub = new URL('public/', root);
  for (const name of readdirSync(pub).filter((n) => n.endsWith('.html'))) {
    const html = read('public/' + name);
    assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/, `${name}: skrip inline`);
    assert.doesNotMatch(html, /\sstyle="/, `${name}: atribut style inline`);
    assert.doesNotMatch(html, /\son[a-z]+="/, `${name}: handler inline`);
    assert.doesNotMatch(html, /fonts\.(googleapis|gstatic)\.com/, `${name}: font Google`);
  }
  for (const f of [
    'admin-panel.js',
    'admin-login.js',
    'admin-quiz.js',
    'js/app.js',
    'js/quiz.js',
    'js/rent-request.js'
  ])
    assert.doesNotMatch(read('public/' + f), /<[a-z][^<>`]*\sstyle=/i, `${f}: atribut style di template`);
  const css = rapatkanCss(read('public/css/style.css'));
  for (const f of ['inter-latin', 'dm-mono-400-latin', 'dm-mono-500-latin', 'instrument-serif-latin']) {
    assert.match(css, new RegExp(`src:url\\(\\.\\./assets/fonts/${f}\\.woff2\\) format\\("woff2"\\)`));
    assert.equal(
      readFileSync(new URL(`public/assets/fonts/${f}.woff2`, root))
        .subarray(0, 4)
        .toString('latin1'),
      'wOF2',
      `${f}: berkas woff2 valid`
    );
  }
});

test('rute tulis admin: semua lewat requireAdmin(write) — tanpa CSRF 403, lintas origin 403, tanpa sesi 401', async () => {
  const guard = adminSrc.indexOf("const s = await requireAdmin(req, env, req.method !== 'GET');");
  assert.ok(guard > 0, 'penjaga tunggal untuk semua rute admin setelah login (src/routes/admin.js)');
  const writes = [
    ...adminSrc.matchAll(
      /if \((?:path === '(\/api\/admin\/[^']+)'|\w+) && req\.method === '(POST|PUT|PATCH|DELETE)'\)/g
    )
  ].filter((m) => !/login/.test(m[1] || ''));
  for (const m of writes)
    assert.ok(m.index > guard, `rute ${m[1] || '(regex)'} ${m[2]} berada setelah penjaga requireAdmin`);
  const e = env();
  const s = await login(e);
  const routes = [
    ['POST', '/api/admin/products'],
    ['PATCH', '/api/admin/products/demo-1'],
    ['DELETE', '/api/admin/products/demo-1'],
    ['PUT', '/api/admin/quiz'],
    ['DELETE', '/api/admin/quiz'],
    ['POST', '/api/admin/upload'],
    ['POST', '/api/admin/email/test'],
    ['POST', '/api/admin/demo/publish-one'],
    ['POST', '/api/admin/orders/X1/verify'],
    ['POST', '/api/admin/orders/X1/receipt'],
    ['POST', '/api/admin/logout']
  ];
  for (const [method, path] of routes) {
    const noSession = await call(e, path, {
      method,
      headers: { 'content-type': 'application/json', origin: base },
      body: '{}'
    });
    assert.equal(noSession.status, 401, `${method} ${path}: tanpa sesi`);
    const noCsrf = await call(e, path, {
      method,
      headers: { cookie: s.cookie, 'content-type': 'application/json', origin: base },
      body: '{}'
    });
    assert.equal(noCsrf.status, 403, `${method} ${path}: tanpa CSRF`);
    const cross = await call(e, path, {
      method,
      headers: {
        cookie: s.cookie,
        'x-admin-csrf': s.csrf,
        'content-type': 'application/json',
        origin: 'https://evil.example'
      },
      body: '{}'
    });
    assert.equal(cross.status, 403, `${method} ${path}: lintas origin`);
  }
});

test('cookie sesi admin: HttpOnly, Secure (online, prefiks __Host-), SameSite=Strict, Path=/', async () => {
  const e = env();
  e.ADMIN_PASSWORD = 'sangat-rahasia-untuk-testing-online';
  const s = await login(e, 'https://yungroll.com');
  assert.match(
    s.raw,
    /^__Host-yr_admin=[a-f0-9-]{36}; Path=\/; HttpOnly; SameSite=Strict; Secure; Max-Age=\d+$/
  );
  const local = await login(env());
  assert.match(
    local.raw,
    /HttpOnly; SameSite=Strict;/,
    'lokal http tetap HttpOnly + Strict (Secure hanya online)'
  );
});

test('body JSON: wajib application/json dan maksimal 64 KiB', async () => {
  const e = env();
  const plain = await call(e, '/api/admin/login', {
    method: 'POST',
    headers: { 'content-type': 'text/plain', origin: base },
    body: '{}'
  });
  assert.equal(plain.status, 415);
  const form = await call(e, '/api/midtrans/notification', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded', origin: base },
    body: 'a=1'
  });
  assert.equal(form.status, 415);
  const big = await call(e, '/api/admin/login', json({ password: 'x'.repeat(17000) }));
  assert.equal(big.status, 413, 'default 16 KB');
  assert.match(src, /max = Math\.min\(max, MAX_JSON\)/, 'batas atas 64 KiB untuk semua pemanggil');
  assert.match(src, /const MAX_JSON = 64 \* 1024;/);
  const s = await login(e);
  const quiz = await call(e, '/api/admin/quiz', {
    method: 'PUT',
    headers: { cookie: s.cookie, 'x-admin-csrf': s.csrf, 'content-type': 'application/json', origin: base },
    body: JSON.stringify({ pad: 'x'.repeat(66 * 1024) })
  });
  assert.equal(quiz.status, 413, 'kuis (60 KB) tetap di bawah 64 KiB');
});

test('unggah foto: tolak SVG/HTML (tipe dan isi), cek magic bytes, maks 4 MiB', async () => {
  const e = env();
  const s = await login(e);
  const up = (type, body) =>
    call(e, '/api/admin/upload', {
      method: 'POST',
      headers: { cookie: s.cookie, 'x-admin-csrf': s.csrf, origin: base, 'content-type': type },
      body
    });
  assert.equal((await up('image/svg+xml', '<svg xmlns="http://www.w3.org/2000/svg"></svg>')).status, 415);
  assert.equal((await up('text/html', '<html></html>')).status, 415);
  assert.equal(
    (await up('image/png', '<svg onload="alert(1)"></svg>')).status,
    415,
    'isi SVG dengan tipe PNG'
  );
  assert.equal(
    (await up('image/jpeg', '<!doctype html><script></script>')).status,
    415,
    'isi HTML dengan tipe JPEG'
  );
  assert.equal((await up('image/png', new Uint8Array(4 * 1024 * 1024 + 1))).status, 413);
  const png = new Uint8Array(64);
  png.set([137, 80, 78, 71, 13, 10, 26, 10]);
  const ok = await up('image/png', png);
  assert.equal(ok.status, 201);
  assert.match((await ok.json()).img, /^uploads\/[a-f0-9-]{36}\.png$/);
});

test('rate limit: login 6 per 15 menit, katalog dan webhook publik dibatasi', async () => {
  const e = env();
  let last;
  for (let i = 0; i < 7; i++)
    last = await call(e, '/api/admin/login', json({ password: 'salah-password-12345' }));
  assert.equal(last.status, 429);
  for (const key of [
    "'catalog'",
    "'midtrans-notify'",
    "'areas'",
    "'rates'",
    "'midtrans-checkout'",
    "'midtrans-status'"
  ])
    assert.ok(src.includes(`limit(req, env, ${key}`), `limit ${key}`);
});

test('robots dan berkas rahasia: admin/API tidak diindeks, .gitignore menutup .dev.vars/.env/.wrangler', () => {
  const robots = read('public/robots.txt');
  assert.match(robots, /^User-agent: \*$/m);
  assert.match(robots, /^Disallow: \/admin$/m);
  assert.match(robots, /^Disallow: \/api\/$/m);
  const ignore = read('.gitignore').split(/\r?\n/);
  for (const p of ['.dev.vars', '.env', '.wrangler/']) assert.ok(ignore.includes(p), `.gitignore: ${p}`);
});

test('flash.html dihapus dan dialihkan permanen (301) ke beranda lewat _redirects', () => {
  assert.ok(
    !readdirSync(new URL('public/', root)).includes('flash.html'),
    'berkas flash.html tidak ada lagi'
  );
  const redirects = read('public/_redirects').replace(/\r\n/g, '\n');
  assert.match(redirects, /^\/flash\.html \/ 301$/m);
  assert.match(redirects, /^\/flash \/ 301$/m);
  assert.doesNotMatch(
    rapatkanCss(read('public/css/style.css')),
    /v3-redirect/,
    'CSS halaman pengalih ikut dihapus'
  );
});
