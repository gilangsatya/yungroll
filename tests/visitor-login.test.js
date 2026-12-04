/* Tes login Google OPSIONAL untuk pengunjung (memakai database dan Google/Midtrans tiruan, bukan layanan live).
   Yang dibuktikan: checkout tanpa login tetap jalan; login memverifikasi state/nonce/audiens/email; pesanan tertaut ke akun;
   riwayat pesanan hanya milik sendiri dan tanpa data pribadi; logout dan hapus akun butuh CSRF. Nilai kunci di sini hanya contoh uji. */
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';

const base = 'http://localhost:8787',
  ctx = { waitUntil() {} };
const cam = {
  id: 'cam-1',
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
    conditionPhotos: []
  }),
  created_at: '2026-10-20T00:00:00.000Z',
  updated_at: '2026-10-20T00:00:00.000Z'
};
// Database tiruan: hanya perintah yang dipakai checkout dan akun pengunjung.
class FakeDB {
  constructor() {
    this.orders = [];
    this.quotes = new Map();
    this.limits = new Map();
    this.visitors = [];
    this.sessions = new Map();
  }
  addQuote(id) {
    this.quotes.set(id, {
      id,
      product_id: 'cam-1',
      destination_area_id: 'area-123456',
      price: 20000,
      service_name: 'JNE REG',
      expires_at: Date.now() + 180000,
      used_at: null
    });
  }
  held(pid, cutoff) {
    return this.orders.some(
      (o) =>
        o.product_id === pid &&
        o.kind === 'checkout' &&
        (o.status === 'paid' || (o.status === 'pending' && o.created_at > cutoff))
    );
  }
  prepare(sql) {
    const db = this,
      args = [];
    return {
      bind(...a) {
        args.push(...a);
        return this;
      },
      async first() {
        if (sql.includes('SELECT cnt FROM rate_limits')) return { cnt: db.limits.get(args[0]) || 0 };
        if (sql.includes('FROM cameras')) return args[0] === 'cam-1' ? cam : null;
        if (sql.includes('FROM shipping_quotes')) {
          const q = db.quotes.get(args[0]);
          return q &&
            q.product_id === args[1] &&
            q.destination_area_id === args[2] &&
            q.expires_at > args[3] &&
            q.used_at === null
            ? q
            : null;
        }
        if (sql.includes('SELECT 1 FROM orders')) return db.held(args[0], args[1]) ? { 1: 1 } : null;
        if (sql.includes('FROM visitor_sessions s JOIN visitors v')) {
          const s = db.sessions.get(args[0]);
          const v = s && db.visitors.find((x) => x.id === s.visitor_id);
          return s && v && s.expires_at > args[1]
            ? { id: s.id, csrf: s.csrf, visitor_id: v.id, name: v.name, email: v.email, picture: v.picture }
            : null;
        }
        if (sql.includes('SELECT id FROM visitors WHERE google_sub'))
          return db.visitors.find((x) => x.google_sub === args[0]) || null;
        throw Error('Unknown first ' + sql);
      },
      async all() {
        if (sql.includes('FROM orders WHERE visitor_id'))
          return {
            results: db.orders
              .filter((o) => o.visitor_id === args[0])
              .sort((a, b) => b.created_at.localeCompare(a.created_at))
          };
        throw Error('Unknown all ' + sql);
      },
      async run() {
        if (sql.includes('INSERT INTO rate_limits')) {
          db.limits.set(args[0], (db.limits.get(args[0]) || 0) + 1);
          return { meta: { changes: 1 } };
        }
        if (sql.includes('UPDATE shipping_quotes SET used_at=NULL')) {
          db.quotes.get(args[0]).used_at = null;
          return { meta: { changes: 1 } };
        }
        if (sql.includes('UPDATE shipping_quotes SET used_at')) {
          const q = db.quotes.get(args[1]);
          if (q && q.used_at === null && q.expires_at > args[2]) {
            q.used_at = args[0];
            return { meta: { changes: 1 } };
          }
          return { meta: { changes: 0 } };
        }
        if (sql.includes('INSERT INTO orders')) {
          const [
            order_id,
            kind,
            amount,
            product_id,
            product_name,
            buyer_name,
            buyer_phone,
            buyer_email,
            address,
            ,
            shipping,
            status,
            created_at
          ] = args;
          if (db.held(args[14], args[15])) return { meta: { changes: 0 } };
          db.orders.push({
            order_id,
            kind,
            amount,
            product_id,
            product_name,
            buyer_name,
            buyer_phone,
            buyer_email,
            address,
            shipping,
            status,
            created_at,
            receipt_status: 'not_sent',
            receipt_message: null
          });
          return { meta: { changes: 1 } };
        }
        if (sql.includes('SET visitor_id=NULL')) {
          db.orders
            .filter((o) => o.visitor_id === args[0])
            .forEach((o) => {
              o.visitor_id = null;
            });
          return { meta: { changes: 1 } };
        }
        if (sql.includes('UPDATE orders SET visitor_id=?')) {
          const o = db.orders.find((x) => x.order_id === args[1]);
          if (o) o.visitor_id = args[0];
          return { meta: { changes: 1 } };
        }
        if (sql.includes('INSERT INTO visitors')) {
          const [id, google_sub, email, name, picture, created_at, last_login_at] = args;
          const ex = db.visitors.find((x) => x.google_sub === google_sub);
          if (ex) Object.assign(ex, { email, name, picture, last_login_at });
          else db.visitors.push({ id, google_sub, email, name, picture, created_at, last_login_at });
          return { meta: { changes: 1 } };
        }
        if (sql.includes('INSERT INTO visitor_sessions')) {
          db.sessions.set(args[0], { id: args[0], visitor_id: args[1], csrf: args[2], expires_at: args[3] });
          return { meta: { changes: 1 } };
        }
        if (sql.includes('DELETE FROM visitor_sessions WHERE id')) {
          db.sessions.delete(args[0]);
          return { meta: { changes: 1 } };
        }
        if (sql.includes('DELETE FROM visitor_sessions WHERE visitor_id')) {
          for (const [k, s] of db.sessions) if (s.visitor_id === args[0]) db.sessions.delete(k);
          return { meta: { changes: 1 } };
        }
        if (sql.includes('DELETE FROM visitors WHERE id')) {
          db.visitors = db.visitors.filter((x) => x.id !== args[0]);
          return { meta: { changes: 1 } };
        }
        throw Error('Unknown run ' + sql);
      }
    };
  }
  async batch(list) {
    const out = [];
    for (const s of list) out.push(await s.run());
    return out;
  }
}
const google = {
  GOOGLE_CLIENT_ID: 'cid-uji.apps.googleusercontent.com',
  GOOGLE_CLIENT_SECRET: 'rahasia-uji'
};
const keys = {
  MIDTRANS_SERVER_KEY: 'SB-Mid-server-ujiuji123',
  MIDTRANS_CLIENT_KEY: 'SB-Mid-client-ujiuji123'
};
function setup(extra = {}) {
  const db = new FakeDB();
  db.addQuote('q1');
  db.addQuote('q2');
  return { db, env: { DB: db, ENABLE_TEST_PAYMENT: 'true', ...keys, ...extra } };
}
const get = (env, path, headers = {}) => worker.fetch(new Request(base + path, { headers }), env, ctx);
const post = (env, path, headers = {}, body) =>
  worker.fetch(
    new Request(base + path, {
      method: 'POST',
      headers: { origin: base, 'content-type': 'application/json', ...headers },
      body: body ? JSON.stringify(body) : undefined
    }),
    env,
    ctx
  );
const b64u = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const buyer = (quote) => ({
  productId: 'cam-1',
  shippingQuoteId: quote,
  destinationAreaId: 'area-123456',
  name: 'Ayu Lestari',
  phone: '081234567890',
  email: 'ayu@example.com',
  emailConfirm: 'ayu@example.com',
  address: 'Jl. Contoh No. 5 RT 01 RW 02',
  postalCode: '55281',
  province: 'Daerah Istimewa Yogyakarta',
  city: 'Kabupaten Sleman',
  district: 'Depok',
  village: 'Caturtunggal'
});
// Midtrans tiruan untuk checkout; Google tiruan untuk pertukaran code (dipasang lewat globalThis.fetch).
function fakeFetch(handlers) {
  const real = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    const u = String(url);
    if (u.startsWith('https://oauth2.googleapis.com/token')) return handlers.google(init);
    return new Response(
      JSON.stringify({
        token: 'tok-uji',
        redirect_url: 'https://app.sandbox.midtrans.com/snap/v4/redirection/tok-uji'
      }),
      { status: 201 }
    );
  };
  return () => {
    globalThis.fetch = real;
  };
}
const cookieOf = (res) =>
  (res.headers.getSetCookie ? res.headers.getSetCookie() : []).map((c) => c.split(';')[0]);
// Menjalankan login Google penuh (start → callback) dan mengembalikan cookie sesi + token CSRF.
async function login(env, { claims = {}, ret = '/orders.html' } = {}) {
  const start = await get(env, '/api/auth/google/start?return=' + encodeURIComponent(ret));
  const loc = new URL(start.headers.get('location')),
    state = loc.searchParams.get('state'),
    nonce = loc.searchParams.get('nonce'),
    oauth = cookieOf(start)[0];
  const restore = fakeFetch({
    google: () =>
      new Response(
        JSON.stringify({
          id_token:
            'h.' +
            b64u({
              iss: 'https://accounts.google.com',
              aud: google.GOOGLE_CLIENT_ID,
              exp: Math.floor(Date.now() / 1000) + 600,
              nonce,
              sub: 'g-1',
              email: 'ayu@example.com',
              email_verified: true,
              name: 'Ayu Lestari',
              ...claims
            }) +
            '.s'
        })
      )
  });
  try {
    const cb = await get(env, `/api/auth/google/callback?code=abc&state=${state}`, { cookie: oauth });
    const session = cookieOf(cb).find((c) => c.startsWith('yr_visitor_dev='));
    const me = session ? await (await get(env, '/api/me', { cookie: session })).json() : null;
    return { cb, session, me };
  } finally {
    restore();
  }
}

test('tanpa login: /api/me kosong, tombol Google hanya aktif bila kunci terpasang, dan checkout tamu ditolak 401 (SRS Revisi 6: login wajib)', async () => {
  const off = setup(),
    on = setup(google);
  assert.deepEqual(await (await get(off.env, '/api/me')).json(), {
    success: true,
    googleEnabled: false,
    user: null,
    csrf: null
  });
  assert.equal((await (await get(on.env, '/api/me')).json()).googleEnabled, true);
  assert.equal(
    (await get(off.env, '/api/auth/google/start')).status,
    503,
    'belum dikonfigurasi = pesan jelas, bukan error server'
  );
  const restore = fakeFetch({});
  try {
    const r = await post(on.env, '/api/midtrans/create-checkout', {}, buyer('q1'));
    assert.equal(r.status, 401, 'pembelian wajib masuk dengan Google');
    assert.match((await r.json()).error, /masuk dengan Google/i);
    assert.equal(on.db.orders.length, 0, 'tidak ada order tamu yang tercatat');
  } finally {
    restore();
  }
});
test('start: pengalihan ke Google dengan scope minimal, state+nonce di cookie HttpOnly, dan tujuan di luar situs ditolak', async () => {
  const { env } = setup(google),
    res = await get(env, '/api/auth/google/start?return=' + encodeURIComponent('//evil.example/x'));
  assert.equal(res.status, 302);
  const loc = new URL(res.headers.get('location'));
  assert.equal(loc.origin + loc.pathname, 'https://accounts.google.com/o/oauth2/v2/auth');
  assert.equal(loc.searchParams.get('scope'), 'openid email profile');
  assert.equal(loc.searchParams.get('redirect_uri'), base + '/api/auth/google/callback');
  assert.equal(loc.searchParams.get('client_id'), google.GOOGLE_CLIENT_ID);
  assert.match(res.headers.get('set-cookie'), /yr_oauth_dev=.*HttpOnly.*SameSite=Lax/);
  assert.ok(
    decodeURIComponent(res.headers.get('set-cookie').split(';')[0].split('=')[1]).endsWith('|/'),
    'open redirect diganti ke /'
  );
});
test('callback: sukses membuat akun + sesi dan kembali ke halaman tujuan; state/audiens/nonce/email/penerbit/kedaluwarsa yang salah ditolak', async () => {
  const { env, db } = setup(google),
    ok = await login(env);
  assert.equal(ok.cb.status, 302);
  assert.equal(ok.cb.headers.get('location'), '/orders.html');
  assert.match(
    ok.cb.headers.getSetCookie().join('\n'),
    /yr_visitor_dev=[a-f0-9-]{36}; Path=\/; HttpOnly; SameSite=Lax/
  );
  assert.deepEqual(
    [ok.me.user, db.visitors.length],
    [{ name: 'Ayu Lestari', email: 'ayu@example.com', picture: '' }, 1]
  );
  for (const claims of [
    { aud: 'lain' },
    { nonce: 'lain' },
    { email_verified: false },
    { iss: 'https://evil.example' },
    { exp: 1 }
  ]) {
    const bad = await login(setup(google).env, { claims });
    assert.equal(bad.cb.headers.get('location'), '/orders.html?login=gagal', JSON.stringify(claims));
    assert.equal(bad.session, undefined);
  }
  const noState = await get(setup(google).env, '/api/auth/google/callback?code=abc&state=palsu');
  assert.equal(noState.headers.get('location'), '/?login=gagal');
  const again = await login(env);
  assert.equal(db.visitors.length, 1, 'login kedua akun yang sama tidak menduplikasi');
  assert.ok(again.session);
});
test('Google menolak penukaran code (secret salah / redirect tidak cocok): pengguna kembali dengan pesan, alasan Google dicatat di log tanpa rahasia', async () => {
  const { env, db } = setup(google),
    start = await get(env, '/api/auth/google/start'),
    state = new URL(start.headers.get('location')).searchParams.get('state'),
    logs = [],
    realError = console.error;
  console.error = (...a) => logs.push(a.join(' '));
  const restore = fakeFetch({
    google: () =>
      new Response(JSON.stringify({ error: 'invalid_client', error_description: 'Unauthorized' }), {
        status: 401
      })
  });
  try {
    const cb = await get(env, `/api/auth/google/callback?code=abc&state=${state}`, {
      cookie: cookieOf(start)[0]
    });
    assert.equal(cb.status, 302);
    assert.equal(
      cb.headers.get('location'),
      '/?login=gagal',
      "bukan error mentah 'Layanan sementara bermasalah'"
    );
    assert.equal(db.visitors.length, 0);
    assert.ok(
      logs.some((l) => l.includes('invalid_client')),
      'alasan Google tercatat'
    );
    assert.ok(!logs.join(' ').includes(google.GOOGLE_CLIENT_SECRET), 'secret tidak ikut tercatat');
  } finally {
    restore();
    console.error = realError;
  }
});
test('pembeli login: pesanan tertaut ke akun; riwayat hanya milik sendiri dan tanpa alamat, nomor HP, atau email', async () => {
  const { env, db } = setup(google),
    { session, me } = await login(env),
    restore = fakeFetch({});
  try {
    assert.equal(
      (await post(env, '/api/midtrans/create-checkout', { cookie: session }, buyer('q1'))).status,
      403,
      'checkout tanpa token CSRF pengunjung ditolak'
    );
    assert.equal(
      (
        await post(
          env,
          '/api/midtrans/create-checkout',
          { cookie: session, 'x-visitor-csrf': me.csrf },
          buyer('q1')
        )
      ).status,
      201
    );
    assert.equal(db.orders[0].visitor_id, me.user && db.visitors[0].id, 'order tertaut ke akun yang login');
    db.orders.push({
      order_id: 'YR-ORANG-LAIN',
      kind: 'checkout',
      amount: 1,
      product_name: 'Lain',
      status: 'paid',
      created_at: '2026-10-01T00:00:00.000Z',
      visitor_id: 'bukan-aku',
      receipt_status: 'accepted'
    });
    assert.equal((await get(env, '/api/my/orders')).status, 401, 'tanpa login ditolak');
    const mine = await (await get(env, '/api/my/orders', { cookie: session })).json();
    assert.equal(mine.orders.length, 1);
    assert.equal(mine.orders[0].productName, 'Canon A620');
    assert.equal(mine.orders[0].status, 'pending');
    const text = JSON.stringify(mine);
    for (const secret of ['Jl. Contoh', '0812', 'ayu@example.com', 'visitor_id', 'buyer'])
      assert.ok(!text.includes(secret), 'tidak bocor: ' + secret);
  } finally {
    restore();
  }
});
test('cookie sesi palsu/kedaluwarsa tidak dianggap login: checkout ditolak 401', async () => {
  const { env, db } = setup(google),
    restore = fakeFetch({});
  try {
    const r = await post(
      env,
      '/api/midtrans/create-checkout',
      { cookie: 'yr_visitor_dev=00000000-0000-0000-0000-000000000000' },
      buyer('q1')
    );
    assert.equal(r.status, 401);
    assert.equal(db.orders.length, 0);
  } finally {
    restore();
  }
});
test('logout dan hapus akun: wajib same-origin + CSRF; hapus akun melepas tautan pesanan tanpa menghapus catatan transaksi', async () => {
  const { env, db } = setup(google),
    { session, me } = await login(env),
    restore = fakeFetch({});
  try {
    await post(
      env,
      '/api/midtrans/create-checkout',
      { cookie: session, 'x-visitor-csrf': me.csrf },
      buyer('q1')
    );
    const h = (csrf) => ({ cookie: session, 'x-visitor-csrf': csrf });
    assert.equal((await post(env, '/api/auth/logout', { cookie: session })).status, 403, 'tanpa CSRF');
    assert.equal(
      (await post(env, '/api/auth/logout', { ...h(me.csrf), origin: 'https://evil.example' })).status,
      403,
      'origin asing'
    );
    assert.equal(
      (
        await worker.fetch(
          new Request(base + '/api/me', { method: 'DELETE', headers: { origin: base, cookie: session } }),
          env,
          ctx
        )
      ).status,
      403,
      'hapus akun tanpa CSRF'
    );
    const del = await worker.fetch(
      new Request(base + '/api/me', { method: 'DELETE', headers: { origin: base, ...h(me.csrf) } }),
      env,
      ctx
    );
    assert.equal(del.status, 200);
    assert.match(del.headers.get('set-cookie'), /Max-Age=0/);
    assert.deepEqual(
      [db.visitors.length, db.sessions.size, db.orders.length, db.orders[0].visitor_id],
      [0, 0, 1, null],
      'akun hilang, pesanan tetap ada'
    );
    const second = await login(env);
    assert.equal(
      (
        await post(
          env,
          '/api/auth/logout',
          h(second.me.csrf).cookie ? { cookie: second.session, 'x-visitor-csrf': second.me.csrf } : {}
        )
      ).status,
      200
    );
    assert.equal(
      (await (await get(env, '/api/me', { cookie: second.session })).json()).user,
      null,
      'sesi mati setelah logout'
    );
  } finally {
    restore();
  }
});

test('foto profil Google: hanya alamat googleusercontent yang disimpan; /api/me/picture mengambil foto lewat Worker dan butuh sesi', async () => {
  const { env, db } = setup(google);
  const foto = 'https://lh3.googleusercontent.com/a/ayu=s96-c';
  const ok = await login(env, { claims: { picture: foto } });
  assert.equal(ok.me.user.picture, '/api/me/picture');
  assert.equal(db.visitors[0].picture, foto);
  const asing = await login(setup(google).env, { claims: { picture: 'https://evil.example/x.png' } });
  assert.equal(asing.me.user.picture, '', 'alamat dari luar host Google tidak disimpan');
  const real = globalThis.fetch,
    dilihat = [];
  globalThis.fetch = async (url) => {
    dilihat.push(String(url));
    return new Response(new Uint8Array([255, 216, 255]), { headers: { 'content-type': 'image/jpeg' } });
  };
  try {
    const gambar = await get(env, '/api/me/picture', { cookie: ok.session });
    assert.equal(gambar.status, 200);
    assert.equal(gambar.headers.get('content-type'), 'image/jpeg');
    assert.deepEqual(dilihat, [foto]);
    assert.equal((await get(env, '/api/me/picture')).status, 404, 'tanpa sesi tidak ada foto');
  } finally {
    globalThis.fetch = real;
  }
});
