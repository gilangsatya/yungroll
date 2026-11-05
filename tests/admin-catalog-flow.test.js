import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';

const seedCamera = {
  id: 'a620-silver-01',
  brand: 'Canon',
  model: 'PowerShot A620',
  price: 2350000,
  status: 'Ready',
  published: 0,
  data_json: JSON.stringify({
    id: 'a620-silver-01',
    brand: 'Canon',
    model: 'PowerShot A620',
    price: 2350000,
    status: 'Ready',
    category: 'Pocket classic',
    img: 'product-canon-float.png',
    shots: ['photo-coast.svg'],
    conditionPhotos: [],
    isDemo: true
  }),
  created_at: '2026-10-24T00:00:00.000Z',
  updated_at: '2026-10-24T00:00:00.000Z'
};
class DB {
  constructor() {
    this.cameras = [{ ...seedCamera }];
    this.sessions = new Map();
    this.limits = new Map();
  }
  prepare(sql) {
    const db = this,
      args = [];
    return {
      bind(...values) {
        args.push(...values);
        return this;
      },
      async all() {
        if (sql.includes('FROM cameras'))
          return { results: db.cameras.filter((x) => !sql.includes('WHERE published=1') || x.published) };
        if (sql.includes('FROM orders')) return { results: [] };
        throw Error('Unexpected SQL all: ' + sql);
      },
      async first() {
        if (sql.includes('FROM admin_sessions')) {
          const s = db.sessions.get(args[0]);
          return s && s.expires_at > args[1] ? s : null;
        }
        if (sql.includes('SELECT cnt FROM rate_limits')) return { cnt: db.limits.get(args[0]) || 0 };
        if (sql.includes('FROM cameras')) return db.cameras.find((x) => x.id === args[0]) || null;
        throw Error('Unexpected SQL first: ' + sql);
      },
      async run() {
        if (sql.includes('INSERT INTO rate_limits')) {
          db.limits.set(args[0], (db.limits.get(args[0]) || 0) + 1);
          return { meta: { changes: 1 } };
        }
        if (sql.includes('DELETE FROM admin_sessions')) {
          if (args.length === 1) db.sessions.delete(args[0]);
          return { meta: { changes: 1 } };
        }
        if (sql.includes('INSERT INTO admin_sessions')) {
          db.sessions.set(args[0], { id: args[0], csrf: args[1], expires_at: args[2] });
          return { meta: { changes: 1 } };
        }
        if (sql.startsWith('UPDATE cameras SET brand=')) {
          const p = db.cameras.find((x) => x.id === args[7]);
          if (p) {
            Object.assign(p, {
              brand: args[0],
              model: args[1],
              price: args[2],
              status: args[3],
              published: args[4],
              data_json: args[5],
              updated_at: args[6]
            });
            return { meta: { changes: 1 } };
          }
          return { meta: { changes: 0 } };
        }
        if (sql === 'DELETE FROM cameras WHERE id=?') {
          const before = db.cameras.length;
          db.cameras = db.cameras.filter((x) => x.id !== args[0]);
          return { meta: { changes: before - db.cameras.length } };
        }
        throw Error('Unexpected SQL run: ' + sql);
      }
    };
  }
}
const ctx = { waitUntil() {} };
const env = () => ({
  DB: new DB(),
  ADMIN_PASSWORD: 'UnikTest-10',
  ASSETS: {
    fetch: async () => new Response('<html>Page</html>', { headers: { 'content-type': 'text/html' } })
  }
});
const base = 'http://127.0.0.1:8787';
const get = (path, headers) => new Request(base + path, { headers });
const post = (path, payload, headers = {}) =>
  new Request(base + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: base, ...headers },
    body: JSON.stringify(payload)
  });

test('alur lengkap: login 10 karakter lokal -> terbitkan demo dengan CSRF -> tampil di katalog & data.js', async () => {
  const e = env();
  let response = await worker.fetch(get('/api/catalog/products'), e, ctx);
  assert.equal((await response.json()).products.length, 0);
  response = await worker.fetch(post('/api/admin/login', { password: 'UnikTest-10' }), e, ctx);
  assert.equal(response.status, 200);
  const csrf = (await response.json()).csrf,
    cookie = response.headers.get('set-cookie').split(';')[0];
  assert.match(response.headers.get('set-cookie'), /HttpOnly/);
  const admin = await worker.fetch(get('/api/admin/products', { cookie }), e, ctx);
  assert.equal(admin.status, 200);
  assert.equal((await admin.json()).products.length, 1);
  const denied = await worker.fetch(
    post('/api/admin/demo/publish-one', { productId: 'a620-silver-01' }, { cookie }),
    e,
    ctx
  );
  assert.equal(denied.status, 403, 'tanpa CSRF harus ditolak');
  response = await worker.fetch(
    post('/api/admin/demo/publish-one', { productId: 'a620-silver-01' }, { cookie, 'x-admin-csrf': csrf }),
    e,
    ctx
  );
  assert.equal(response.status, 200);
  assert.equal((await response.json()).product.published, true);
  response = await worker.fetch(get('/api/catalog/products'), e, ctx);
  assert.equal((await response.json()).products.length, 1);
  response = await worker.fetch(get('/data.js'), e, ctx);
  assert.match(await response.text(), /PowerShot A620/);
});

test('hapus permanen kamera: 404 untuk id tidak ada, 200 menghapus sungguhan dari daftar admin', async () => {
  const e = env();
  const login = await worker.fetch(post('/api/admin/login', { password: 'UnikTest-10' }), e, ctx);
  const csrf = (await login.json()).csrf,
    cookie = login.headers.get('set-cookie').split(';')[0];
  const missing = await worker.fetch(
    new Request(base + '/api/admin/products/tidak-ada', {
      method: 'DELETE',
      headers: { cookie, origin: base, 'x-admin-csrf': csrf }
    }),
    e,
    ctx
  );
  assert.equal(missing.status, 404);
  const del = await worker.fetch(
    new Request(base + '/api/admin/products/a620-silver-01', {
      method: 'DELETE',
      headers: { cookie, origin: base, 'x-admin-csrf': csrf }
    }),
    e,
    ctx
  );
  assert.equal(del.status, 200);
  const after = await worker.fetch(get('/api/admin/products', { cookie }), e, ctx);
  assert.equal(
    (await after.json()).products.length,
    0,
    'kamera benar-benar hilang, bukan sekadar di-unpublish'
  );
});
test('sesi tidak valid menghasilkan 401 tanpa membocorkan daftar admin', async () => {
  const e = env();
  const response = await worker.fetch(get('/api/admin/products'), e, ctx);
  assert.equal(response.status, 401);
  assert.match((await response.json()).error, /Sesi habis/);
});

test('demo publish helper ditolak pada domain publik sekalipun login sah', async () => {
  const e = env();
  e.ADMIN_PASSWORD = 'passphrase-kuat-panjang-2026';
  const domain = 'https://yungroll.com';
  const response = await worker.fetch(
    new Request(domain + '/api/admin/login', {
      method: 'POST',
      headers: { origin: domain, 'content-type': 'application/json' },
      body: JSON.stringify({ password: e.ADMIN_PASSWORD })
    }),
    e,
    ctx
  );
  assert.equal(response.status, 200);
  const csrf = (await response.json()).csrf;
  const cookie = response.headers.get('set-cookie').split(';')[0];
  const attempt = await worker.fetch(
    new Request(domain + '/api/admin/demo/publish-one', {
      method: 'POST',
      headers: { cookie, origin: domain, 'content-type': 'application/json', 'x-admin-csrf': csrf },
      body: JSON.stringify({ productId: 'a620-silver-01' })
    }),
    e,
    ctx
  );
  assert.equal(attempt.status, 403);
});

test('password pendek diterima hanya untuk testing lokal, ditolak di domain publik', async () => {
  const e = env();
  const local = await worker.fetch(get('/api/admin/session'), e, ctx);
  assert.equal((await local.json()).configured, true);
  const remote = await worker.fetch(new Request('https://yungroll.com/api/admin/session'), e, ctx);
  assert.equal((await remote.json()).configured, false);
});
