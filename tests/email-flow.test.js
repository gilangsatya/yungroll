import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';
import { testEmailHTML, receiptHTML } from '../src/core.js';

class FakeDB {
  constructor() {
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
      async first() {
        if (sql.includes('FROM admin_sessions')) {
          const s = db.sessions.get(args[0]);
          return s?.expires_at > args[1] ? s : null;
        }
        if (sql.includes('SELECT cnt FROM rate_limits')) return { cnt: db.limits.get(args[0]) || 0 };
        throw Error('Unexpected first query ' + sql);
      },
      async run() {
        if (sql.includes('INSERT INTO rate_limits')) {
          db.limits.set(args[0], (db.limits.get(args[0]) || 0) + 1);
          return { meta: { changes: 1 } };
        }
        if (sql.includes('DELETE FROM admin_sessions')) return { meta: { changes: 1 } };
        if (sql.includes('INSERT INTO admin_sessions')) {
          db.sessions.set(args[0], { id: args[0], csrf: args[1], expires_at: args[2] });
          return { meta: { changes: 1 } };
        }
        throw Error('Unexpected run query ' + sql);
      }
    };
  }
}
const root = 'http://127.0.0.1:8787';
const ctx = { waitUntil() {} };
function makeEnv() {
  return {
    DB: new FakeDB(),
    ADMIN_PASSWORD: 'Password-unik-untuk-test',
    RESEND_API_KEY: 're_testkeywithtenmorecharacters',
    RECEIPT_FROM: 'YUNGROLL <receipt@yungroll.com>',
    YUNGROLL_WA_NUMBER: '6281234567890',
    ENABLE_SANDBOX_EMAIL: 'true',
    ASSETS: { fetch: async () => new Response('ok') }
  };
}
async function login(env, base = root) {
  const res = await worker.fetch(
    new Request(base + '/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', origin: base },
      body: JSON.stringify({ password: env.ADMIN_PASSWORD })
    }),
    env,
    ctx
  );
  assert.equal(res.status, 200);
  return { cookie: res.headers.get('set-cookie').split(';')[0], csrf: (await res.json()).csrf };
}
function request(path, payload, session = {}, base = root) {
  return new Request(base + path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      origin: base,
      ...(session.cookie ? { cookie: session.cookie } : {}),
      ...(session.csrf ? { 'x-admin-csrf': session.csrf } : {})
    },
    body: JSON.stringify(payload)
  });
}

test('template percobaan eksplisit BUKAN receipt/pembayaran asli dan tautan WA encoded', () => {
  const html = testEmailHTML('6281234567890');
  assert.match(html, /TEST MODE · NO PAYMENT/);
  assert.match(html, /bukan receipt/i);
  assert.match(html, /wa\.me\/6281234567890\?text=/);
  assert.doesNotMatch(html, /Pembayaran Berhasil/);
  const receipt = receiptHTML(
    {
      buyer_name: 'Santi',
      product_name: 'Canon A620',
      order_id: 'YR-SBX-01',
      amount: 350000,
      shipping: 10000
    },
    '6281234567890',
    true
  );
  assert.match(receipt, /YR-SBX-01/);
  assert.match(receipt, /SANDBOX/);
});

test('email test ditolak tanpa login atau tanpa CSRF', async () => {
  const e = makeEnv();
  const payload = { email: 'penerima@example.com', confirmEmail: 'penerima@example.com' };
  assert.equal((await worker.fetch(request('/api/admin/email/test', payload), e, ctx)).status, 401);
  const session = await login(e);
  assert.equal(
    (await worker.fetch(request('/api/admin/email/test', payload, { cookie: session.cookie }), e, ctx))
      .status,
    403
  );
});

test('email configuration hanya menampilkan status tanpa API key', async () => {
  const e = makeEnv();
  const s = await login(e);
  const res = await worker.fetch(
    new Request(root + '/api/admin/email/config', { headers: { cookie: s.cookie } }),
    e,
    ctx
  );
  assert.equal(res.status, 200);
  const text = await res.text();
  assert.equal(JSON.parse(text).ready, true);
  assert.ok(!text.includes(e.RESEND_API_KEY));
  e.ENABLE_SANDBOX_EMAIL = 'false';
  const res2 = await worker.fetch(
    new Request(root + '/api/admin/email/config', { headers: { cookie: s.cookie } }),
    e,
    ctx
  );
  assert.deepEqual((await res2.json()).missing, ['ENABLE_SANDBOX_EMAIL']);
});

test('email tidak terkirim kalau fitur belum aktif, tanpa panggil provider', async () => {
  const e = makeEnv();
  e.ENABLE_SANDBOX_EMAIL = 'false';
  const s = await login(e);
  const res = await worker.fetch(
    request(
      '/api/admin/email/test',
      { email: 'penerima@example.com', confirmEmail: 'penerima@example.com' },
      s
    ),
    e,
    ctx
  );
  assert.equal(res.status, 503);
});

test('email test: hanya dikirim setelah validasi alamat, provider menerima test tanpa receipt', async () => {
  const e = makeEnv(),
    s = await login(e);
  const wrong = await worker.fetch(
    request('/api/admin/email/test', { email: 'penerima@example.com', confirmEmail: 'lain@example.com' }, s),
    e,
    ctx
  );
  assert.equal(wrong.status, 400);
  const original = globalThis.fetch;
  let count = 0;
  try {
    globalThis.fetch = async (url, init) => {
      count++;
      assert.equal(url, 'https://api.resend.com/emails');
      const msg = JSON.parse(init.body);
      assert.match(msg.subject, /TEST SAJA/);
      assert.match(msg.html, /bukan receipt/i);
      assert.equal(msg.to[0], 'penerima@example.com');
      assert.match(init.headers.Authorization, /^Bearer re_/);
      return new Response(JSON.stringify({ id: 'resend-test-provider-id' }), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      });
    };
    const res = await worker.fetch(
      request(
        '/api/admin/email/test',
        { email: 'penerima@example.com', confirmEmail: 'penerima@example.com' },
        s
      ),
      e,
      ctx
    );
    assert.equal(res.status, 200);
    assert.equal((await res.json()).status, 'accepted');
    assert.equal(count, 1);
  } finally {
    globalThis.fetch = original;
  }
});

test('email test tetap jalan di domain produksi selama login dan CSRF sah (bukan khusus lokal)', async () => {
  const domain = 'https://yungroll.com',
    e = makeEnv(),
    s = await login(e, domain);
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ id: 'resend-test-provider-id' }), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      });
    const r = await worker.fetch(
      request(
        '/api/admin/email/test',
        { email: 'penerima@example.com', confirmEmail: 'penerima@example.com' },
        s,
        domain
      ),
      e,
      ctx
    );
    assert.equal(r.status, 200);
    assert.equal((await r.json()).status, 'accepted');
  } finally {
    globalThis.fetch = original;
  }
});

test('email receipt dan uji mengikuti gaya "Flash Diary": kartu putih di latar kertas, titik REC oranye, judul serif, tombol oranye, tanpa gradient/blur/bayangan', () => {
  const receipt = receiptHTML(
    { buyer_name: 'Santi', product_name: 'Canon A620', order_id: 'YR-SBX-01', amount: 350000 },
    '6281234567890',
    true
  );
  const test = testEmailHTML('6281234567890');
  for (const html of [receipt, test]) {
    assert.match(
      html,
      /yungroll<span style="display:inline-block;width:7px;height:7px;[^"]*border-radius:50%;background:#C2410C/,
      'wordmark huruf kecil dengan titik REC oranye'
    );
    assert.doesNotMatch(html, />yungroll\.<|✳/, 'wordmark lama (titik atau bintang) hilang');
    assert.doesNotMatch(html, /gradient|blur\(|box-shadow|backdrop-filter/i);
    assert.doesNotMatch(
      html,
      /#9e2821|#b52822|#f5f2ed|#f3f1ec|#B5412F|#1D1D1F|#D2D2D7|DIGICAM ARCHIVE/i,
      'warna dan label gaya lama hilang'
    );
    assert.match(html, /<body style="margin:0;padding:0;background:#F7F6F2/, 'latar kertas');
    assert.match(html, /background:#ffffff;border:1px solid #E3E1DA;border-radius:24px/, 'kartu putih');
    assert.match(
      html,
      /'Instrument Serif',Georgia,'Times New Roman',serif/,
      'judul serif dengan fallback Georgia'
    );
    assert.match(
      html,
      /<td align="center" style="border-radius:999px;background:#C2410C"><a href="https:\/\/wa\.me\/6281234567890\?text=[^"]+" style="display:block;[^"]*color:#ffffff/,
      'tombol WhatsApp oranye berteks putih'
    );
    assert.match(html, /role="presentation"/, 'tata letak tabel presentasi (tahan di klien email)');
  }
  assert.match(receipt, /SANDBOX/);
  assert.match(receipt, /YR-SBX-01/);
  assert.match(receipt, /Rp\s?350\.000/);
  assert.match(test, /bukan receipt/i);
  assert.match(test, /TEST MODE · NO PAYMENT/);
  assert.match(test, /TIDAK ADA TRANSAKSI/);
});

test('receipt merinci harga kamera + ongkir hanya bila ongkir dari server masuk akal; nama pembeli tetap di-escape', () => {
  const split = receiptHTML(
    {
      buyer_name: 'Santi',
      product_name: 'Canon A620',
      order_id: 'YR-SBX-02',
      amount: 2365000,
      shipping: 15000
    },
    '6281234567890',
    true
  );
  assert.match(split, /Harga kamera<\/td><td[^>]*>Rp\s?2\.350\.000</);
  assert.match(split, /Ongkir<\/td><td[^>]*>Rp\s?15\.000</);
  assert.match(
    split,
    /Total pembayaran<\/td><td[^>]*font-size:18px[^>]*>Rp\s?2\.365\.000</,
    'total paling menonjol'
  );
  assert.match(split, /● LUNAS — SANDBOX/);
  for (const shipping of [undefined, 0, -5000, 2365000, 'abc', 1.5]) {
    const html = receiptHTML(
      { buyer_name: 'Santi', product_name: 'Canon A620', order_id: 'YR-SBX-03', amount: 2365000, shipping },
      '6281234567890',
      true
    );
    assert.doesNotMatch(html, /Harga kamera|>Ongkir</, `ongkir ${shipping}: tanpa rincian`);
    assert.match(html, /Total pembayaran/);
  }
  const live = receiptHTML({ buyer_name: 'Santi', order_id: 'YR-1', amount: 100000 }, '6281234567890', false);
  assert.match(live, /● LUNAS<\/span>/);
  assert.doesNotMatch(live, /SANDBOX/);
  const evil = receiptHTML(
    { buyer_name: '<script>x</script>', product_name: '<b>', order_id: 'YR-SBX-04', amount: 100000 },
    '6281234567890',
    true
  );
  assert.ok(!evil.includes('<script>x') && evil.includes('&lt;script&gt;'), 'nama pembeli di-escape');
  assert.ok(!evil.includes('<b></td>'), 'nama produk di-escape');
});
