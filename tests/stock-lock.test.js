/* Tes kunci stok saat checkout dan sakelar Midtrans Sandbox/Production (memakai database dan Midtrans tiruan, bukan layanan live).
   Yang dibuktikan: satu unit tidak bisa dibayar dua pembeli sekaligus, order gagal melepas unit, masa tahan habis melepas unit,
   dan mode Production memakai alamat serta format kunci Production. Kunci di berkas ini hanya nilai uji.
   Sejak SRS Revisi 6 pembelian wajib login Google, jadi setiap checkout tiruan membawa cookie sesi Pembeli dan token CSRF-nya. */
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';
import { HOLD_MINUTES } from '../src/integrations/midtrans.js';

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
// Database tiruan: hanya perintah yang dipakai alur checkout. Aturan "tidak ada order lunas/pending lain" ditiru sama dengan SQL aslinya.
class FakeDB {
  constructor() {
    this.orders = [];
    this.quotes = new Map();
    this.limits = new Map();
  }
  addQuote(id, price = 20000) {
    this.quotes.set(id, {
      id,
      product_id: 'cam-1',
      destination_area_id: 'area-123456',
      price,
      service_name: 'JNE REG',
      expires_at: Date.now() + 180000,
      used_at: null
    });
  }
  held(productId, cutoff) {
    return this.orders.some(
      (o) =>
        o.product_id === productId &&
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
        if (sql.includes('FROM visitor_sessions s JOIN visitors'))
          return args[0] === SID
            ? { id: SID, csrf: CSRF, visitor_id: 'v-1', name: 'Ayu', email: 'ayu@example.com', picture: '' }
            : null;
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
        throw Error('Unknown first ' + sql);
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
          const [order_id, kind, amount, product_id, product_name, , , , , , shipping, status, created_at] =
            args;
          if (db.held(args[14], args[15])) return { meta: { changes: 0 } };
          db.orders.push({ order_id, kind, amount, product_id, product_name, shipping, status, created_at });
          return { meta: { changes: 1 } };
        }
        if (sql.includes('UPDATE orders SET status=?')) {
          const o = db.orders.find((x) => x.order_id === args[2]);
          if (o) o.status = args[0];
          return { meta: { changes: 1 } };
        }
        if (sql.includes('UPDATE orders SET visitor_id=?')) {
          const o = db.orders.find((x) => x.order_id === args[1]);
          if (o) o.visitor_id = args[0];
          return { meta: { changes: 1 } };
        }
        throw Error('Unknown run ' + sql);
      }
    };
  }
}
const ctx = { waitUntil() {} };
// Sesi Pembeli tiruan (cookie lokal yr_visitor_dev) dan token CSRF-nya.
const SID = '11111111-2222-3333-4444-555555555555';
const CSRF = 'csrf-uji-pembeli';
const sandboxKeys = {
  MIDTRANS_SERVER_KEY: 'SB-Mid-server-ujiuji123',
  MIDTRANS_CLIENT_KEY: 'SB-Mid-client-ujiuji123'
};
const liveKeys = {
  MIDTRANS_ENV: 'production',
  MIDTRANS_SERVER_KEY: 'Mid-server-ujiuji123',
  MIDTRANS_CLIENT_KEY: 'Mid-client-ujiuji123'
};
function setup(extra = sandboxKeys) {
  const db = new FakeDB();
  db.addQuote('q1');
  db.addQuote('q2');
  return { db, env: { DB: db, ENABLE_TEST_PAYMENT: 'true', ...extra } };
}
const buyerBody = (quote) => ({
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
const checkout = (env, quote) =>
  worker.fetch(
    new Request('http://localhost:8787/api/midtrans/create-checkout', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin: 'http://localhost:8787',
        cookie: 'yr_visitor_dev=' + SID,
        'x-visitor-csrf': CSRF
      },
      body: JSON.stringify(buyerBody(quote))
    }),
    env,
    ctx
  );
// Midtrans tiruan: mencatat alamat dan isi permintaan, membalas token; mode=gagal membalas HTTP 500.
function fakeMidtrans(mode = 'ok') {
  const calls = [];
  globalThis.fetch = async (url, init) => {
    const u = String(url);
    calls.push({ url: u, body: init?.body ? JSON.parse(init.body) : null });
    if (mode === 'gagal') return new Response('{}', { status: 500 });
    const host = new URL(u).origin;
    return new Response(
      JSON.stringify({ token: 'tok-uji', redirect_url: host + '/snap/v4/redirection/tok-uji' }),
      { status: 201 }
    );
  };
  return calls;
}

test('dua pembeli: pembeli kedua ditolak 409 selama unit masih ditahan, kuota ongkir dikembalikan', async () => {
  const realFetch = globalThis.fetch;
  const calls = fakeMidtrans();
  const { env, db } = setup();
  try {
    const a = await checkout(env, 'q1');
    assert.equal(a.status, 201);
    const b = await checkout(env, 'q2');
    assert.equal(b.status, 409);
    assert.match((await b.json()).error, /proses pembayaran pembeli lain/);
    assert.equal(db.orders.length, 1, 'hanya satu order yang tercatat');
    assert.equal(db.orders[0].visitor_id, 'v-1', 'order tertaut ke akun Pembeli yang login');
    assert.equal(db.quotes.get('q2').used_at, null, 'kuota ongkir pembeli kedua tidak hangus');
    assert.equal(calls.length, 1, 'Midtrans hanya dipanggil sekali');
  } finally {
    globalThis.fetch = realFetch;
  }
});
test('transaksi Midtrans gagal: order ditandai failed dan unit terlepas untuk pembeli berikutnya', async () => {
  const realFetch = globalThis.fetch;
  const { env, db } = setup();
  try {
    fakeMidtrans('gagal');
    const a = await checkout(env, 'q1');
    assert.equal(a.status, 502);
    assert.equal(db.orders[0].status, 'failed');
    fakeMidtrans();
    const b = await checkout(env, 'q2');
    assert.equal(b.status, 201);
  } finally {
    globalThis.fetch = realFetch;
  }
});
test('order pending yang melewati masa tahan tidak lagi menahan unit', async () => {
  const realFetch = globalThis.fetch;
  fakeMidtrans();
  const { env, db } = setup();
  try {
    db.orders.push({
      order_id: 'YR-LAMA',
      kind: 'checkout',
      amount: 520000,
      product_id: 'cam-1',
      status: 'pending',
      created_at: new Date(Date.now() - (HOLD_MINUTES + 5) * 60000).toISOString()
    });
    assert.equal((await checkout(env, 'q1')).status, 201);
  } finally {
    globalThis.fetch = realFetch;
  }
});
test('order lunas menahan unit tanpa batas waktu', async () => {
  const realFetch = globalThis.fetch;
  fakeMidtrans();
  const { env, db } = setup();
  try {
    db.orders.push({
      order_id: 'YR-LUNAS',
      kind: 'checkout',
      amount: 520000,
      product_id: 'cam-1',
      status: 'paid',
      created_at: '2020-01-01T00:00:00.000Z'
    });
    assert.equal((await checkout(env, 'q1')).status, 409);
  } finally {
    globalThis.fetch = realFetch;
  }
});
test('Sandbox (bawaan): alamat Snap Sandbox, order YR-SBX-, kedaluwarsa sama dengan masa tahan', async () => {
  const realFetch = globalThis.fetch;
  const calls = fakeMidtrans();
  const { env } = setup();
  try {
    const r = await checkout(env, 'q1'),
      j = await r.json();
    assert.equal(r.status, 201);
    assert.match(j.orderId, /^YR-SBX-/);
    assert.equal(calls[0].url, 'https://app.sandbox.midtrans.com/snap/v1/transactions');
    assert.deepEqual(calls[0].body.expiry, { unit: 'minutes', duration: HOLD_MINUTES });
  } finally {
    globalThis.fetch = realFetch;
  }
});
test('Production: alamat Snap Production dan order YR-LIVE- hanya bila MIDTRANS_ENV=production', async () => {
  const realFetch = globalThis.fetch;
  const calls = fakeMidtrans();
  const { env } = setup(liveKeys);
  try {
    const r = await checkout(env, 'q1'),
      j = await r.json();
    assert.equal(r.status, 201);
    assert.match(j.orderId, /^YR-LIVE-/);
    assert.equal(calls[0].url, 'https://app.midtrans.com/snap/v1/transactions');
  } finally {
    globalThis.fetch = realFetch;
  }
});
test('kunci tidak cocok lingkungan ditolak: kunci Sandbox di mode Production dan sebaliknya', async () => {
  const realFetch = globalThis.fetch;
  fakeMidtrans();
  try {
    const salahLive = setup({ MIDTRANS_ENV: 'production', ...sandboxKeys }).env;
    assert.equal((await checkout(salahLive, 'q1')).status, 503);
    const salahSandbox = setup({
      MIDTRANS_SERVER_KEY: 'Mid-server-ujiuji123',
      MIDTRANS_CLIENT_KEY: 'Mid-client-ujiuji123'
    }).env;
    assert.equal((await checkout(salahSandbox, 'q1')).status, 503);
  } finally {
    globalThis.fetch = realFetch;
  }
});
test('/api/midtrans/config melaporkan mode dan alamat Snap sesuai lingkungan', async () => {
  const get = (env) =>
    worker.fetch(new Request('http://localhost:8787/api/midtrans/config'), env, ctx).then((r) => r.json());
  const sb = await get(setup().env),
    live = await get(setup(liveKeys).env);
  assert.equal(sb.sandbox, true);
  assert.equal(sb.snapScript, 'https://app.sandbox.midtrans.com/snap/snap.js');
  assert.equal(live.sandbox, false);
  assert.equal(live.snapScript, 'https://app.midtrans.com/snap/snap.js');
  assert.equal(live.configured, true);
});
// Permintaan ongkir tiruan (langkah sebelum checkout); aturan unit yang boleh dibeli harus sama dengan checkout.
const rates = (env) =>
  worker.fetch(
    new Request('http://localhost:8787/api/shipping/rates', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin: 'http://localhost:8787',
        cookie: 'yr_visitor_dev=' + SID,
        'x-visitor-csrf': CSRF
      },
      body: JSON.stringify({ productId: 'cam-1', destinationAreaId: 'area-123456' })
    }),
    env,
    ctx
  );
test('unit terjual atau ditahan ditolak 409 di ongkir dan checkout, dengan jalan keluar ke katalog dan tanpa transaksi', async () => {
  const realFetch = globalThis.fetch;
  const calls = fakeMidtrans();
  const asli = { data_json: cam.data_json, status: cam.status };
  const kasus = [
    [() => (cam.status = 'Sold'), /sudah terjual/],
    [() => (cam.status = 'On hold'), /sedang tidak tersedia/]
  ];
  try {
    for (const [ubah, pesan] of kasus) {
      Object.assign(cam, asli);
      ubah();
      const { env, db } = setup();
      for (const kirim of [() => checkout(env, 'q1'), () => rates(env)]) {
        const r = await kirim();
        assert.equal(r.status, 409);
        const error = (await r.json()).error;
        assert.match(error, pesan);
        assert.match(error, /Lihat kamera lain di katalog/);
      }
      assert.equal(db.orders.length, 0, 'tidak ada order yang tercatat');
      assert.equal(db.quotes.get('q1').used_at, null, 'kuota ongkir tidak hangus');
    }
    assert.equal(calls.length, 0, 'Midtrans tidak pernah dipanggil');
  } finally {
    Object.assign(cam, asli);
    globalThis.fetch = realFetch;
  }
});
test('tombol bayar ditekan dua kali dengan kuota ongkir yang sama menghasilkan paling banyak satu transaksi', async () => {
  const realFetch = globalThis.fetch;
  const calls = fakeMidtrans();
  const { env, db } = setup();
  try {
    const [a, b] = await Promise.all([checkout(env, 'q1'), checkout(env, 'q1')]);
    assert.deepEqual([a.status, b.status].sort(), [201, 409]);
    assert.equal(db.orders.length, 1, 'hanya satu order');
    assert.equal(calls.length, 1, 'Midtrans hanya dipanggil sekali');
  } finally {
    globalThis.fetch = realFetch;
  }
});
