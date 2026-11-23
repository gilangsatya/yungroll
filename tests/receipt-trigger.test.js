import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';

const root = 'http://127.0.0.1:8787';
class ReceiptDB {
  constructor(status = 'pending') {
    this.sessions = new Map();
    this.limits = new Map();
    this.attempts = [];
    this.camera = { status: 'Ready' };
    this.order = {
      order_id: 'YR-SBX-TEST-01',
      kind: 'checkout',
      product_id: 'cam-1',
      status,
      amount: 360000,
      product_name: 'Canon IXUS 185',
      buyer_name: 'Pembeli Uji',
      buyer_email: 'pembeli@example.com',
      shipping: 10000,
      receipt_status: 'not_sent',
      receipt_message: null,
      created_at: '2026-10-25T12:00:00.000Z'
    };
  }
  prepare(sql) {
    const db = this,
      params = [];
    return {
      bind(...values) {
        params.push(...values);
        return this;
      },
      async first() {
        if (sql.includes('FROM admin_sessions')) {
          const s = db.sessions.get(params[0]);
          return s && s.expires_at > params[1] ? s : null;
        }
        if (sql.includes('SELECT cnt FROM rate_limits')) return { cnt: db.limits.get(params[0]) || 0 };
        if (
          sql.includes('SELECT * FROM orders WHERE order_id=?') ||
          sql.includes('SELECT receipt_status,receipt_message FROM orders WHERE order_id=?')
        )
          return db.order.order_id === params[0] ? { ...db.order } : null;
        throw Error('Unexpected first SQL: ' + sql);
      },
      async run() {
        if (sql.includes('INSERT INTO rate_limits')) {
          db.limits.set(params[0], (db.limits.get(params[0]) || 0) + 1);
          return { meta: { changes: 1 } };
        }
        if (sql.includes('INSERT INTO admin_sessions')) {
          db.sessions.set(params[0], { id: params[0], csrf: params[1], expires_at: params[2] });
          return { meta: { changes: 1 } };
        }
        if (sql.includes('DELETE FROM admin_sessions')) return { meta: { changes: 1 } };
        if (sql.startsWith('UPDATE orders SET status=')) {
          db.order.status = params[0];
          return { meta: { changes: 1 } };
        }
        if (sql.startsWith("UPDATE cameras SET status='Sold'")) {
          if (params[1] === 'cam-1' && db.camera.status !== 'Sold') {
            db.camera.status = 'Sold';
            return { meta: { changes: 1 } };
          }
          return { meta: { changes: 0 } };
        }
        if (
          sql.startsWith("UPDATE orders SET receipt_message=? WHERE order_id=? AND receipt_status='not_sent'")
        ) {
          if (db.order.order_id === params[1] && db.order.receipt_status === 'not_sent') {
            db.order.receipt_message = params[0];
            return { meta: { changes: 1 } };
          }
          return { meta: { changes: 0 } };
        }
        if (sql.startsWith("UPDATE orders SET receipt_status='sending'")) {
          if (
            db.order.order_id === params[0] &&
            db.order.status === 'paid' &&
            params.slice(1).includes(db.order.receipt_status)
          ) {
            db.order.receipt_status = 'sending';
            return { meta: { changes: 1 } };
          }
          return { meta: { changes: 0 } };
        }
        if (sql.startsWith("UPDATE orders SET receipt_status='accepted'")) {
          db.order.receipt_status = 'accepted';
          db.order.receipt_message = params[0];
          return { meta: { changes: 1 } };
        }
        if (sql.startsWith("UPDATE orders SET receipt_status='failed'")) {
          db.order.receipt_status = 'failed';
          db.order.receipt_message = params[0];
          return { meta: { changes: 1 } };
        }
        if (sql.startsWith('INSERT INTO receipt_attempts')) {
          db.attempts.push(params);
          return { meta: { changes: 1 } };
        }
        throw Error('Unexpected run SQL: ' + sql);
      }
    };
  }
}
function env(status) {
  return {
    DB: new ReceiptDB(status),
    ADMIN_PASSWORD: 'Password-untuk-test-2026',
    MIDTRANS_SERVER_KEY: 'SB-Mid-server-mock-12345',
    MIDTRANS_CLIENT_KEY: 'SB-Mid-client-mock-12345',
    ENABLE_SANDBOX_EMAIL: 'true',
    RESEND_API_KEY: 're_dummykeytesting12345678',
    RECEIPT_FROM: 'YUNGROLL <receipt@yungroll.com>',
    YUNGROLL_WA_NUMBER: '6281234567890',
    ASSETS: { fetch: async () => new Response('ok') }
  };
}
const ctx = {
  waitUntil(p) {
    void p;
  }
};
async function login(e) {
  const r = await worker.fetch(
    new Request(root + '/api/admin/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: root },
      body: JSON.stringify({ password: e.ADMIN_PASSWORD })
    }),
    e,
    ctx
  );
  assert.equal(r.status, 200);
  return { csrf: (await r.json()).csrf, cookie: r.headers.get('set-cookie').split(';')[0] };
}
async function verify(e, s) {
  return worker.fetch(
    new Request(root + '/api/admin/orders/' + e.DB.order.order_id + '/verify', {
      method: 'POST',
      headers: { origin: root, 'content-type': 'application/json', 'x-admin-csrf': s.csrf, cookie: s.cookie },
      body: '{}'
    }),
    e,
    ctx
  );
}

test('Admin fallback: Midtrans Sandbox paid -> Resend receipt once; second verify does not resend', async () => {
  const e = env();
  const s = await login(e);
  const original = globalThis.fetch;
  let midtrans = 0,
    resend = 0;
  try {
    globalThis.fetch = async (url, options) => {
      if (String(url).includes('api.sandbox.midtrans.com')) {
        midtrans++;
        return new Response(
          JSON.stringify({
            order_id: e.DB.order.order_id,
            gross_amount: '360000.00',
            transaction_status: 'settlement',
            fraud_status: 'accept'
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        );
      }
      if (String(url) === 'https://api.resend.com/emails') {
        resend++;
        const data = JSON.parse(options.body);
        assert.equal(data.to[0], 'pembeli@example.com');
        assert.match(data.html, /Canon IXUS 185/);
        assert.match(data.html, /wa\.me\/6281234567890/);
        assert.match(data.subject, /Sandbox/);
        return new Response(JSON.stringify({ id: 'provider-id-001' }), {
          status: 200,
          headers: { 'content-type': 'application/json' }
        });
      }
      throw Error('Unexpected fetch: ' + url);
    };
    let r = await verify(e, s);
    assert.equal(r.status, 200);
    let d = await r.json();
    assert.equal(d.order.status, 'paid');
    assert.equal(d.order.emailReceipt, 'accepted');
    assert.equal(resend, 1);
    r = await verify(e, s);
    assert.equal(r.status, 200);
    d = await r.json();
    assert.equal(d.order.emailReceipt, 'accepted');
    assert.equal(resend, 1);
    assert.equal(midtrans, 2);
    assert.equal(e.DB.attempts.length, 1);
    assert.equal(e.DB.camera.status, 'Sold');
  } finally {
    globalThis.fetch = original;
  }
});

test('Payment pending -> no email receipt even after admin verify', async () => {
  const e = env();
  const s = await login(e);
  const original = globalThis.fetch;
  let resend = 0;
  try {
    globalThis.fetch = async (url) => {
      if (String(url).includes('api.sandbox.midtrans.com'))
        return new Response(
          JSON.stringify({
            order_id: e.DB.order.order_id,
            gross_amount: '360000',
            transaction_status: 'pending'
          }),
          { status: 200 }
        );
      resend++;
      throw Error('Receipt must not be sent');
    };
    const r = await verify(e, s),
      d = await r.json();
    assert.equal(r.status, 200);
    assert.equal(d.order.status, 'pending');
    assert.equal(d.order.emailReceipt, 'not_sent');
    assert.equal(resend, 0);
    assert.equal(e.DB.camera.status, 'Ready');
  } finally {
    globalThis.fetch = original;
  }
});

async function publicStatus(e, orderId) {
  return worker.fetch(
    new Request(root + '/api/midtrans/orders/' + encodeURIComponent(orderId) + '/status'),
    e,
    ctx
  );
}

test('Checkout status endpoint waits for receipt result and returns accepted instead of stale not_sent', async () => {
  const e = env();
  const original = globalThis.fetch;
  let resend = 0;
  try {
    globalThis.fetch = async (url, options) => {
      if (String(url).includes('api.sandbox.midtrans.com'))
        return new Response(
          JSON.stringify({
            order_id: e.DB.order.order_id,
            gross_amount: '360000.00',
            transaction_status: 'settlement',
            fraud_status: 'accept'
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        );
      if (String(url) === 'https://api.resend.com/emails') {
        resend++;
        return new Response(JSON.stringify({ id: 'provider-id-status-001' }), {
          status: 200,
          headers: { 'content-type': 'application/json' }
        });
      }
      throw Error('Unexpected fetch: ' + url);
    };
    const r = await publicStatus(e, e.DB.order.order_id),
      d = await r.json();
    assert.equal(r.status, 200);
    assert.equal(d.order.status, 'paid');
    assert.equal(d.order.emailReceipt, 'accepted');
    assert.match(d.order.receiptMessage, /Diterima Resend/);
    assert.equal(resend, 1);
  } finally {
    globalThis.fetch = original;
  }
});

test('Checkout status endpoint surfaces missing email configuration after Sandbox payment', async () => {
  const e = env();
  e.RESEND_API_KEY = '';
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async (url) => {
      if (String(url).includes('api.sandbox.midtrans.com'))
        return new Response(
          JSON.stringify({
            order_id: e.DB.order.order_id,
            gross_amount: '360000.00',
            transaction_status: 'settlement',
            fraud_status: 'accept'
          }),
          { status: 200 }
        );
      throw Error('Resend must not be called');
    };
    const r = await publicStatus(e, e.DB.order.order_id),
      d = await r.json();
    assert.equal(r.status, 200);
    assert.equal(d.order.status, 'paid');
    assert.equal(d.order.emailReceipt, 'not_sent');
    assert.match(d.order.receiptMessage, /RESEND_API_KEY/);
    assert.equal(d.emailReady, false);
  } finally {
    globalThis.fetch = original;
  }
});

test('Verify order requires authenticated admin + CSRF; test-only order rejected', async () => {
  const e = env();
  let r = await worker.fetch(
    new Request(root + '/api/admin/orders/' + e.DB.order.order_id + '/verify', {
      method: 'POST',
      headers: { origin: root },
      body: '{}'
    }),
    e,
    ctx
  );
  assert.equal(r.status, 401);
  const s = await login(e);
  r = await worker.fetch(
    new Request(root + '/api/admin/orders/' + e.DB.order.order_id + '/verify', {
      method: 'POST',
      headers: { origin: root, cookie: s.cookie },
      body: '{}'
    }),
    e,
    ctx
  );
  assert.equal(r.status, 403);
  e.DB.order.kind = 'test';
  r = await verify(e, s);
  assert.equal(r.status, 404);
});
