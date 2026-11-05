import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';
import { validateHero } from '../src/core.js';

// Mock D1 minimal: sesi admin, rate limit, katalog kosong, dan tabel hero_config.
class DB {
  constructor(withHeroTable = true) {
    this.sessions = new Map();
    this.limits = new Map();
    this.hero = null;
    this.withHeroTable = withHeroTable;
  }
  prepare(sql) {
    const db = this,
      args = [];
    const needHero = () => {
      if (!db.withHeroTable) throw Error('no such table: hero_config');
    };
    return {
      bind(...v) {
        args.push(...v);
        return this;
      },
      async all() {
        if (sql.includes('FROM cameras')) return { results: [] };
        throw Error('Unexpected SQL all: ' + sql);
      },
      async first() {
        if (sql.includes('FROM admin_sessions')) {
          const s = db.sessions.get(args[0]);
          return s && s.expires_at > args[1] ? s : null;
        }
        if (sql.includes('SELECT cnt FROM rate_limits')) return { cnt: db.limits.get(args[0]) || 0 };
        if (sql.includes('FROM hero_config')) {
          needHero();
          return db.hero ? { data_json: db.hero } : null;
        }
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
        if (sql.includes('INSERT INTO hero_config')) {
          needHero();
          db.hero = args[0];
          return { meta: { changes: 1 } };
        }
        if (sql.includes('DELETE FROM hero_config')) {
          needHero();
          db.hero = null;
          return { meta: { changes: 1 } };
        }
        throw Error('Unexpected SQL run: ' + sql);
      }
    };
  }
}
const ctx = { waitUntil() {} };
const base = 'http://127.0.0.1:8787';
const env = (withTable = true) => ({
  DB: new DB(withTable),
  PHOTOS: { head: async () => ({}) },
  ADMIN_PASSWORD: 'UnikTest-10',
  ASSETS: { fetch: async () => new Response('<html></html>', { headers: { 'content-type': 'text/html' } }) }
});
const req = (path, method, payload, headers = {}) =>
  new Request(base + path, {
    method,
    headers: { 'content-type': 'application/json', origin: base, ...headers },
    body: payload === undefined ? undefined : JSON.stringify(payload)
  });
async function login(e) {
  const r = await worker.fetch(req('/api/admin/login', 'POST', { password: 'UnikTest-10' }), e, ctx);
  return { csrf: (await r.json()).csrf, cookie: r.headers.get('set-cookie').split(';')[0] };
}
const goodHero = {
  photos: [
    'photos/hasil-01.jpeg',
    'photos/hasil-02.jpeg',
    'photos/hasil-03.jpeg',
    'photos/hasil-04.jpeg',
    'photos/hasil-05.jpeg'
  ]
};

test('validateHero: tepat 5 foto diterima', () => {
  assert.deepEqual(validateHero(goodHero).photos, goodHero.photos);
});

test('validateHero: menolak jumlah selain 5 dan jalur foto berbahaya', () => {
  assert.throws(() => validateHero({ photos: goodHero.photos.slice(0, 4) }), /tepat 5/);
  assert.throws(() => validateHero({ photos: [...goodHero.photos, 'photos/hasil-06.jpeg'] }), /tepat 5/);
  assert.throws(() => validateHero({ photos: ['../x.png', 'b.jpg', 'c.jpg', 'd.jpg', 'e.jpg'] }), /tepat 5/);
  assert.throws(() => validateHero({}), /tepat 5/);
});

test('API hero admin: tanpa sesi ditolak, tanpa CSRF ditolak, dengan keduanya tersimpan dan tampil di data.js', async () => {
  const e = env();
  let r = await worker.fetch(req('/api/admin/hero', 'PUT', goodHero), e, ctx);
  assert.ok([401, 403].includes(r.status));
  const { csrf, cookie } = await login(e);
  r = await worker.fetch(req('/api/admin/hero', 'PUT', goodHero, { cookie }), e, ctx);
  assert.equal(r.status, 403, 'tanpa CSRF harus ditolak');
  assert.equal(e.DB.hero, null);
  r = await worker.fetch(req('/api/admin/hero', 'PUT', goodHero, { cookie, 'x-admin-csrf': csrf }), e, ctx);
  assert.equal(r.status, 200);
  assert.deepEqual(JSON.parse(e.DB.hero).photos, goodHero.photos);
  r = await worker.fetch(new Request(base + '/data.js'), e, ctx);
  assert.match(await r.text(), /window\.YR_HERO = \[/);
  r = await worker.fetch(
    req('/api/admin/hero', 'DELETE', undefined, { cookie, 'x-admin-csrf': csrf }),
    e,
    ctx
  );
  assert.equal(r.status, 200);
  assert.doesNotMatch(await (await worker.fetch(new Request(base + '/data.js'), e, ctx)).text(), /YR_HERO/);
});

test('API hero admin: foto upload yang tidak ada di Storage ditolak dan tabel belum dimigrasi tidak merusak data.js', async () => {
  const e = env();
  e.PHOTOS.head = async () => null;
  const { csrf, cookie } = await login(e);
  const missing = {
    photos: ['uploads/123e4567-e89b-12d3-a456-426614174000.jpg', 'b.jpg', 'c.jpg', 'd.jpg', 'e.jpg']
  };
  const r = await worker.fetch(
    req('/api/admin/hero', 'PUT', missing, { cookie, 'x-admin-csrf': csrf }),
    e,
    ctx
  );
  assert.equal(r.status, 400);
  const e2 = env(false);
  const d = await worker.fetch(new Request(base + '/data.js'), e2, ctx);
  assert.equal(d.status, 200, 'tanpa tabel hero, data.js tetap jalan');
  const { csrf: c2, cookie: k2 } = await login(e2);
  const put = await worker.fetch(
    req('/api/admin/hero', 'PUT', goodHero, { cookie: k2, 'x-admin-csrf': c2 }),
    e2,
    ctx
  );
  assert.equal(put.status, 503);
});
