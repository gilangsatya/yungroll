/* Tes ulasan pembeli yang dikelola admin (database tiruan): validasi, API admin (sesi + CSRF), tampil di /data.js, urutan, penyembunyian,
   pengamanan teks, tabel belum dimigrasi, dan kontrak tampilan beranda/admin. Data ulasan di sini hanya contoh uji. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from '../src/worker.js';
import { validateReview } from '../src/core.js';

class DB {
  constructor(withTable = true) {
    this.sessions = new Map();
    this.limits = new Map();
    this.reviews = [];
    this.withTable = withTable;
    this.n = 0;
  }
  prepare(sql) {
    const db = this,
      args = [],
      need = () => {
        if (!db.withTable) throw Error('no such table: reviews');
      };
    const sorted = () =>
      [...db.reviews].sort((a, b) => a.position - b.position || b.created_at.localeCompare(a.created_at));
    return {
      bind(...v) {
        args.push(...v);
        return this;
      },
      async all() {
        if (sql.includes('FROM cameras')) return { results: [] };
        if (sql.includes('FROM reviews WHERE published=1')) {
          need();
          return {
            results: sorted()
              .filter((r) => r.published)
              .slice(0, 12)
              .map(({ name, stars, body, product, photo }) => ({ name, stars, body, product, photo }))
          };
        }
        if (sql.includes('FROM reviews ORDER BY')) {
          need();
          return { results: sorted().map((r) => ({ ...r })) };
        }
        throw Error('Unexpected SQL all: ' + sql);
      },
      async first() {
        if (sql.includes('FROM admin_sessions')) {
          const s = db.sessions.get(args[0]);
          return s && s.expires_at > args[1] ? s : null;
        }
        if (sql.includes('SELECT cnt FROM rate_limits')) return { cnt: db.limits.get(args[0]) || 0 };
        if (sql.includes('FROM reviews WHERE id=?')) {
          need();
          const r = db.reviews.find((x) => x.id === args[0]);
          return r ? { ...r } : null;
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
        if (sql.includes('INSERT INTO reviews')) {
          need();
          const [id, name, stars, body, product, photo, published, t] = args;
          db.reviews.push({
            id,
            name,
            stars,
            body,
            product,
            photo,
            published,
            position: Math.max(0, ...db.reviews.map((r) => r.position)) + 1,
            created_at: t + String(++db.n).padStart(3, '0')
          });
          return { meta: { changes: 1 } };
        }
        if (sql.includes('UPDATE reviews SET name=?')) {
          need();
          const [name, stars, body, product, photo, published, , id] = args;
          Object.assign(
            db.reviews.find((x) => x.id === id),
            { name, stars, body, product, photo, published }
          );
          return { meta: { changes: 1 } };
        }
        if (sql.includes('UPDATE reviews SET position=?')) {
          need();
          const r = db.reviews.find((x) => x.id === args[2]);
          if (r) r.position = args[0];
          return { meta: { changes: 1 } };
        }
        if (sql.includes('DELETE FROM reviews')) {
          need();
          db.reviews = db.reviews.filter((x) => x.id !== args[0]);
          return { meta: { changes: 1 } };
        }
        throw Error('Unexpected SQL run: ' + sql);
      }
    };
  }
}
const ctx = { waitUntil() {} },
  base = 'http://127.0.0.1:8787';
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
const good = {
  name: 'Santi A.',
  stars: 5,
  body: 'Kamera datang rapi dan sesuai deskripsi, hasil fotonya bagus.',
  product: 'Canon IXUS 145'
};
const send = (e, a, path, method, payload) =>
  worker.fetch(req(path, method, payload, { cookie: a.cookie, 'x-admin-csrf': a.csrf }), e, ctx);
const dataJs = async (e) => (await worker.fetch(new Request(base + '/data.js'), e, ctx)).text();

test('validateReview: menerima data sah dan menolak nama, bintang, isi, dan unit yang tidak sesuai', () => {
  assert.deepEqual(validateReview(good), { ...good, photo: '', published: true });
  assert.equal(validateReview({ ...good, published: false }).published, false);
  for (const bad of [
    { name: 'A' },
    { name: 'x'.repeat(41) },
    { stars: 0 },
    { stars: 6 },
    { stars: 2.5 },
    { stars: 'lima' },
    { body: 'pendek' },
    { body: 'x'.repeat(301) },
    { product: 'x'.repeat(61) }
  ])
    assert.throws(
      () => validateReview({ ...good, ...bad }),
      /ulasan|Nama|Bintang|Isi|unit/i,
      JSON.stringify(bad).slice(0, 40)
    );
  assert.throws(() => validateReview(null), /tidak valid/);
  assert.throws(() => validateReview([good]), /tidak valid/);
});

test('validateReview: pembaruan sebagian memakai data lama; ulasan yang disembunyikan tetap tersembunyi kecuali diubah', () => {
  const prior = { ...good, published: false };
  assert.equal(validateReview({ stars: 4 }, prior).name, 'Santi A.');
  assert.equal(validateReview({ stars: 4 }, prior).published, false);
  assert.equal(validateReview({ published: true }, prior).published, true);
});

test('API ulasan admin: tanpa sesi ditolak, tanpa CSRF ditolak, tersimpan berurutan, dan hanya yang tampil masuk /data.js', async () => {
  const e = env();
  assert.ok(
    [401, 403].includes((await worker.fetch(req('/api/admin/reviews', 'POST', good), e, ctx)).status)
  );
  const a = await login(e);
  assert.equal(
    (await worker.fetch(req('/api/admin/reviews', 'POST', good, { cookie: a.cookie }), e, ctx)).status,
    403,
    'tanpa CSRF'
  );
  assert.equal(e.DB.reviews.length, 0);
  const r1 = await send(e, a, '/api/admin/reviews', 'POST', good),
    r2 = await send(e, a, '/api/admin/reviews', 'POST', { ...good, name: 'Budi', stars: 4 });
  assert.equal(r1.status, 201);
  const [x1, x2] = [(await r1.json()).review, (await r2.json()).review];
  assert.deepEqual([x1.position, x2.position], [1, 2]);
  assert.equal(x1.published, true);
  assert.match(await dataJs(e), /window\.YR_REVIEWS = \[.*"Santi A\.".*"Budi"/s);
  assert.equal((await send(e, a, '/api/admin/reviews/' + x1.id, 'PATCH', { published: false })).status, 200);
  const after = await dataJs(e);
  assert.doesNotMatch(after, /Santi A\./, 'disembunyikan tidak tampil publik');
  assert.match(after, /Budi/);
  const list = await (
    await worker.fetch(req('/api/admin/reviews', 'GET', undefined, { cookie: a.cookie }), e, ctx)
  ).json();
  assert.equal(list.reviews.length, 2, 'admin tetap melihat yang disembunyikan');
});

test('API ulasan admin: ubah, urutkan ulang, hapus, id tidak dikenal 404, dan input tidak sah 400', async () => {
  const e = env(),
    a = await login(e);
  const ids = [];
  for (const n of ['Ayu', 'Bima', 'Citra'])
    ids.push((await (await send(e, a, '/api/admin/reviews', 'POST', { ...good, name: n })).json()).review.id);
  assert.equal(
    (
      await send(e, a, '/api/admin/reviews/' + ids[0], 'PATCH', {
        stars: 3,
        body: 'Isi ulasan yang sudah diperbarui oleh admin.'
      })
    ).status,
    200
  );
  assert.equal(e.DB.reviews[0].stars, 3);
  const order = await send(e, a, '/api/admin/reviews/order', 'POST', { ids: [ids[2], ids[0], ids[1]] });
  assert.equal(order.status, 200);
  assert.deepEqual(
    (await order.json()).reviews.map((r) => r.name),
    ['Citra', 'Ayu', 'Bima']
  );
  assert.match(await dataJs(e), /"Citra".*"Ayu".*"Bima"/s);
  assert.equal((await send(e, a, '/api/admin/reviews/order', 'POST', { ids: ['bukan-id'] })).status, 400);
  assert.equal((await send(e, a, '/api/admin/reviews/rv-tidak-ada', 'PATCH', { stars: 4 })).status, 404);
  assert.equal((await send(e, a, '/api/admin/reviews/rv-tidak-ada', 'DELETE')).status, 404);
  assert.equal((await send(e, a, '/api/admin/reviews', 'POST', { ...good, stars: 9 })).status, 400);
  assert.equal((await send(e, a, '/api/admin/reviews/' + ids[1], 'DELETE')).status, 200);
  assert.equal(e.DB.reviews.length, 2);
});

test('keamanan: tanda < pada isi ulasan di-escape di /data.js sehingga tidak bisa menutup skrip; tabel belum dimigrasi tidak merusak data.js', async () => {
  const e = env(),
    a = await login(e);
  await send(e, a, '/api/admin/reviews', 'POST', {
    ...good,
    body: 'Bagus sekali </script><script>alert(1)</script> mantap.'
  });
  const js = await dataJs(e);
  assert.ok(!js.includes('</script>') && js.includes('\\u003c/script>'));
  const e2 = env(false),
    d = await worker.fetch(new Request(base + '/data.js'), e2, ctx);
  assert.equal(d.status, 200);
  assert.doesNotMatch(await d.text(), /YR_REVIEWS/);
  const a2 = await login(e2);
  assert.equal((await send(e2, a2, '/api/admin/reviews', 'POST', good)).status, 503);
  assert.equal(
    (await worker.fetch(req('/api/admin/reviews', 'GET', undefined, { cookie: a2.cookie }), e2, ctx)).status,
    503
  );
});

test('kontrak tampilan: bagian ulasan beranda tersembunyi bawaan, memakai esc(), dan tab admin tanpa innerHTML', () => {
  const read = (p) => readFileSync(new URL('../public/' + p, import.meta.url), 'utf8');
  const html = read('index.html');
  assert.match(
    html,
    /<section aria-labelledby="reviewsTitle" class="v3-section v3-section--surface" hidden="" id="reviews">/
  );
  assert.match(html, /id="reviewList"/);
  const app = read('js/app.js');
  assert.match(app, /window\.YR_REVIEWS/);
  const block = app.slice(app.indexOf('window.YR_REVIEWS'), app.indexOf('===== 6. RENTAL'));
  assert.ok(
    block.includes('esc(r.body)') && block.includes('esc(r.name)') && block.includes('esc(r.product)'),
    'semua teks ulasan lewat esc()'
  );
  assert.doesNotMatch(read('admin-reviews.js'), /innerHTML|outerHTML|insertAdjacentHTML/);
  assert.match(read('admin.html'), /id="reviewAdmin"/);
  assert.match(read('admin.html'), /<script src="admin-reviews\.js" defer><\/script>/);
});

test('foto ulasan: jalur aman tersimpan dan tampil di /data.js, jalur berbahaya ditolak, render kartu memakai esc() dan tombol thread X ada', async () => {
  const e = env(),
    a = await login(e);
  const ok = await send(e, a, '/api/admin/reviews', 'POST', {
    ...good,
    photo: 'uploads/0a1b2c3d-0000-4000-8000-0123456789ab.jpg'
  });
  assert.equal(ok.status, 201);
  assert.match(await dataJs(e), /"photo":"uploads\/0a1b2c3d-0000-4000-8000-0123456789ab\.jpg"/);
  for (const bad of ['../etc/passwd', 'https://evil.test/x.jpg', 'uploads/x.svg'])
    assert.equal((await send(e, a, '/api/admin/reviews', 'POST', { ...good, photo: bad })).status, 400, bad);
  const read = (p) => readFileSync(new URL('../public/' + p, import.meta.url), 'utf8');
  const app = read('js/app.js'),
    block = app.slice(app.indexOf('window.YR_REVIEWS'), app.indexOf('===== 6. RENTAL'));
  assert.ok(block.includes('esc(image(r.photo))'), 'foto ulasan lewat esc(image())');
  assert.match(
    read('index.html'),
    /href="https:\/\/x\.com\/_yungroll\/status\/2012454741519761819" rel="noopener noreferrer" target="_blank"/
  );
});
