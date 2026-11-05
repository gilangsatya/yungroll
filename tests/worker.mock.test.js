import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';
const row = {
  id: 'demo-1',
  brand: 'Canon',
  model: 'A620',
  price: 500000,
  status: 'Ready',
  published: 1,
  data_json: JSON.stringify({
    brand: 'Canon',
    model: 'A620',
    price: 500000,
    status: 'Ready',
    img: 'camera-fallback.svg',
    shots: [],
    conditionPhotos: [],
    isDemo: true
  }),
  created_at: '2026-10-24T00:00:00Z',
  updated_at: '2026-10-24T00:00:00Z'
};
class FakeDB {
  constructor() {
    this.cameras = [row];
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
        if (sql.includes('FROM cameras'))
          return { results: db.cameras.filter((x) => !sql.includes('WHERE published=1') || x.published) };
        if (sql.includes('FROM orders')) return { results: [] };
        throw Error('Unknown all ' + sql);
      },
      async first() {
        if (sql.includes('FROM admin_sessions')) {
          const row = db.sessions.get(args[0]);
          return row?.expires_at > args[1] ? row : null;
        }
        if (sql.includes('SELECT cnt FROM rate_limits')) return { cnt: db.limits.get(args[0]) || 0 };
        if (sql.includes('FROM cameras')) return db.cameras.find((x) => x.id === args[0]) || null;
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
function setup() {
  const db = new FakeDB();
  return {
    env: {
      DB: db,
      ADMIN_PASSWORD: 'sangat-rahasia-untuk-testing',
      ASSETS: {
        fetch: async () =>
          new Response('<!doctype html><title>Admin</title>', { headers: { 'content-type': 'text/html' } })
      }
    },
    db
  };
}
test('GET public catalog returns published data only', async () => {
  const { env } = setup();
  let resp = await worker.fetch(new Request('http://localhost:8787/api/catalog/products'), env, ctx);
  assert.equal(resp.status, 200);
  const j = await resp.json();
  assert.equal(j.products.length, 1);
  assert.equal(j.products[0].price, 500000);
});
test('GET /data.js contains dynamic product data', async () => {
  const { env } = setup();
  let resp = await worker.fetch(new Request('http://localhost:8787/data.js'), env, ctx);
  assert.equal(resp.status, 200);
  assert.match(await resp.text(), /window.YR_PRODUCTS/);
});
test('admin HTML redirects if unauthenticated', async () => {
  const { env } = setup();
  let resp = await worker.fetch(new Request('http://localhost:8787/admin.html'), env, ctx);
  assert.equal(resp.status, 302);
  assert.match(resp.headers.get('location'), /admin-login.html/);
});
test('admin login creates HttpOnly cookie; admin requires CSRF for write', async () => {
  const { env } = setup();
  let login = await worker.fetch(
    new Request('http://localhost:8787/api/admin/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'http://localhost:8787' },
      body: JSON.stringify({ password: 'sangat-rahasia-untuk-testing' })
    }),
    env,
    ctx
  );
  assert.equal(login.status, 200);
  const cookie = login.headers.get('set-cookie');
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Strict/);
  const ses = await worker.fetch(
    new Request('http://localhost:8787/api/admin/session', { headers: { cookie: cookie.split(';')[0] } }),
    env,
    ctx
  );
  assert.equal((await ses.json()).authenticated, true);
  const write = await worker.fetch(
    new Request('http://localhost:8787/api/admin/products', {
      method: 'POST',
      headers: {
        cookie: cookie.split(';')[0],
        'content-type': 'application/json',
        origin: 'http://localhost:8787'
      },
      body: '{}'
    }),
    env,
    ctx
  );
  assert.equal(write.status, 403);
});
test('cross-origin admin login rejected', async () => {
  const { env } = setup();
  const r = await worker.fetch(
    new Request('http://localhost:8787/api/admin/login', {
      method: 'POST',
      headers: { origin: 'https://evil.example', 'content-type': 'application/json' },
      body: JSON.stringify({ password: 'sangat-rahasia-untuk-testing' })
    }),
    env,
    ctx
  );
  assert.equal(r.status, 403);
});
test('status without Midtrans keys declares sandbox not configured', async () => {
  const { env } = setup();
  const r = await worker.fetch(new Request('http://localhost:8787/api/health'), env, ctx);
  const d = await r.json();
  assert.equal(d.midtransSandboxConfigured, false);
  assert.equal(d.mode, 'SANDBOX ONLY');
});
test('placeholder admin password is NOT considered configured', async () => {
  const { env } = setup();
  env.ADMIN_PASSWORD = 'ISI_PASSWORD_ADMIN_MIN_14_KARAKTER_UNIK';
  const r = await worker.fetch(new Request('http://localhost:8787/api/admin/session'), env, ctx);
  assert.equal((await r.json()).configured, false);
});
test('placeholder Midtrans credentials are NOT considered configured', async () => {
  const { env } = setup();
  env.MIDTRANS_CLIENT_KEY = 'SB-Mid-client-ISI_KEY_SANDBOX';
  env.MIDTRANS_SERVER_KEY = 'SB-Mid-server-ISI_KEY_SANDBOX';
  const r = await worker.fetch(new Request('http://localhost:8787/api/midtrans/config'), env, ctx);
  assert.equal((await r.json()).configured, false);
});
