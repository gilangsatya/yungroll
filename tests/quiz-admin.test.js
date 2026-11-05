import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';
import { validateQuiz } from '../src/core.js';

// Mock D1 minimal: sesi admin, rate limit, katalog kosong, dan tabel quiz_config.
class DB {
  constructor(withQuizTable = true) {
    this.sessions = new Map();
    this.limits = new Map();
    this.quiz = null;
    this.withQuizTable = withQuizTable;
  }
  prepare(sql) {
    const db = this,
      args = [];
    const needQuiz = () => {
      if (!db.withQuizTable) throw Error('no such table: quiz_config');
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
        if (sql.includes('FROM quiz_config')) {
          needQuiz();
          return db.quiz ? { data_json: db.quiz } : null;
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
        if (sql.includes('INSERT INTO quiz_config')) {
          needQuiz();
          db.quiz = args[0];
          return { meta: { changes: 1 } };
        }
        if (sql.includes('DELETE FROM quiz_config')) {
          needQuiz();
          db.quiz = null;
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
const goodQuiz = {
  brands: ['Canon', 'Sony'],
  photos: [
    { id: 'a', src: 'photo-coast.svg', label: 'Pesisir', brand: 'Canon', products: ['a620-silver-01'] }
  ],
  texts: { title: 'Baru pertama kali?' }
};

test('validateQuiz: data sah diterima, tanpa jumlah minimum, dan demo=false', () => {
  const q = validateQuiz(goodQuiz);
  assert.equal(q.demo, false);
  assert.equal(q.photos[0].products[0], 'a620-silver-01');
  assert.deepEqual(validateQuiz({}).photos, []);
});

test('validateQuiz: menolak jalur foto berbahaya, batas jumlah, dan id unit tidak wajar', () => {
  assert.throws(() => validateQuiz({ photos: [{ src: '../x.png', label: 'a' }] }), /Foto kuis/);
  assert.throws(
    () => validateQuiz({ photos: [{ src: 'https://evil.test/x.png', label: 'a' }] }),
    /Foto kuis/
  );
  assert.throws(() => validateQuiz({ photos: [{ src: 'photo-coast.svg', label: '' }] }), /Label/);
  assert.throws(
    () => validateQuiz({ photos: Array(13).fill({ src: 'photo-coast.svg', label: 'a' }) }),
    /maksimal 12/
  );
  assert.throws(
    () => validateQuiz({ photos: [{ src: 'photo-coast.svg', label: 'a', products: ['<script>'] }] }),
    /unit/
  );
  assert.throws(() => validateQuiz({ brands: Array(9).fill('x') }), /maksimal 8/);
});

test('validateQuiz: id foto ganda dibuat unik dan teks kosong dibuang', () => {
  const q = validateQuiz({
    photos: [
      { id: 'a', src: 'photo-coast.svg', label: 'x' },
      { id: 'a', src: 'photo-coast.svg', label: 'y' }
    ],
    texts: { title: '', pickTitle: 'Halo' }
  });
  assert.notEqual(q.photos[0].id, q.photos[1].id);
  assert.deepEqual(q.texts, { pickTitle: 'Halo' });
});

test('API kuis admin: tanpa sesi ditolak, tanpa CSRF ditolak, dengan keduanya tersimpan dan tampil di data.js', async () => {
  const e = env();
  let r = await worker.fetch(req('/api/admin/quiz', 'PUT', goodQuiz), e, ctx);
  assert.ok([401, 403].includes(r.status));
  const { csrf, cookie } = await login(e);
  r = await worker.fetch(req('/api/admin/quiz', 'PUT', goodQuiz, { cookie }), e, ctx);
  assert.equal(r.status, 403, 'tanpa CSRF harus ditolak');
  assert.equal(e.DB.quiz, null);
  r = await worker.fetch(req('/api/admin/quiz', 'PUT', goodQuiz, { cookie, 'x-admin-csrf': csrf }), e, ctx);
  assert.equal(r.status, 200);
  assert.equal(JSON.parse(e.DB.quiz).photos[0].label, 'Pesisir');
  r = await worker.fetch(new Request(base + '/data.js'), e, ctx);
  assert.match(await r.text(), /window\.YR_QUIZ = \{/);
  r = await worker.fetch(
    req('/api/admin/quiz', 'DELETE', undefined, { cookie, 'x-admin-csrf': csrf }),
    e,
    ctx
  );
  assert.equal(r.status, 200);
  assert.doesNotMatch(await (await worker.fetch(new Request(base + '/data.js'), e, ctx)).text(), /YR_QUIZ/);
});

test('API kuis admin: foto upload yang tidak ada di Storage ditolak dan tabel belum dimigrasi tidak merusak data.js', async () => {
  const e = env();
  e.PHOTOS.head = async () => null;
  const { csrf, cookie } = await login(e);
  const missing = { photos: [{ src: 'uploads/123e4567-e89b-12d3-a456-426614174000.jpg', label: 'x' }] };
  const r = await worker.fetch(
    req('/api/admin/quiz', 'PUT', missing, { cookie, 'x-admin-csrf': csrf }),
    e,
    ctx
  );
  assert.equal(r.status, 400);
  const e2 = env(false);
  const d = await worker.fetch(new Request(base + '/data.js'), e2, ctx);
  assert.equal(d.status, 200, 'tanpa tabel kuis, data.js tetap jalan');
  const { csrf: c2, cookie: k2 } = await login(e2);
  const put = await worker.fetch(
    req('/api/admin/quiz', 'PUT', goodQuiz, { cookie: k2, 'x-admin-csrf': c2 }),
    e2,
    ctx
  );
  assert.equal(put.status, 503);
});
