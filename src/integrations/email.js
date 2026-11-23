// MVC: LAYANAN LUAR — dipanggil oleh Controller; bukan Model, View, atau Controller.
/* Email receipt lewat Resend: cek config, kirim, dan alur kirim receipt setelah order lunas.
   Biar email nggak dobel: maybeReceipt() "merebut" order dulu lewat UPDATE ... WHERE receipt_status IN (...), baru kirim pakai Idempotency-Key.
   Status bayar (orders.status) dan status receipt (orders.receipt_status) dipisah. */
import { err, id, now } from '../lib/http.js';
import { receiptHTML, validWANumber } from '../core.js';

// Format email yang wajar (6-120 karakter, ada @ dan domain).
export function isValidEmail(value) {
  return (
    typeof value === 'string' &&
    value.length <= 120 &&
    value.length >= 6 &&
    /^[^\s@<>]+@(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}$/.test(value)
  );
}
// Cek email siap kirim atau belum: API key, pengirim, nomor WA, dan saklar ENABLE_SANDBOX_EMAIL.
export function emailConfig(env) {
  const api =
    typeof env.RESEND_API_KEY === 'string' &&
    /^re_[A-Za-z0-9_-]{10,}$/.test(env.RESEND_API_KEY) &&
    !/ISI_|GANTI_|TEMPEL_|YOUR_/i.test(env.RESEND_API_KEY);
  const from =
    typeof env.RECEIPT_FROM === 'string' &&
    /^[^<>\r\n]*<[^\s<>@]+@[^\s<>@]+\.[A-Za-z]{2,}>$/.test(env.RECEIPT_FROM);
  const wa = validWANumber(env.YUNGROLL_WA_NUMBER);
  const enabled = env.ENABLE_SANDBOX_EMAIL === 'true';
  const missing = [
    !api && 'RESEND_API_KEY',
    !from && 'RECEIPT_FROM',
    !wa && 'YUNGROLL_WA_NUMBER',
    !enabled && 'ENABLE_SANDBOX_EMAIL'
  ].filter(Boolean);
  return { ready: missing.length === 0, missing, enabled, waConfigured: wa, senderConfigured: from };
}
// Kirim satu email lewat Resend pakai Idempotency-Key; error dijelaskan pakai bahasa Indonesia.
export async function sendResend(env, { to, subject, html, idempotencyKey }) {
  let res;
  try {
    res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + env.RESEND_API_KEY,
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey
      },
      body: JSON.stringify({ from: env.RECEIPT_FROM, to: [to], subject, html }),
      signal: AbortSignal.timeout(14000)
    });
  } catch {
    throw err('Resend tidak bisa dihubungi. Cek dashboard Resend sebelum mencoba lagi.', 502);
  }
  let data = {};
  try {
    data = await res.json();
  } catch {}
  if (!res.ok || typeof data.id !== 'string' || !data.id) {
    const code = String(data.name || data.error?.name || '').slice(0, 50);
    const detail =
      res.status === 403
        ? 'Pengirim/domain belum diizinkan atau penerima dibatasi oleh Resend. Periksa Resend Domains dan email akun Resend.'
        : res.status === 401
          ? 'API key Resend ditolak. Buat dan pasang API key yang valid.'
          : res.status === 422
            ? 'Alamat pengirim/penerima atau domain belum memenuhi aturan Resend. Cek Resend Logs.'
            : res.status === 429
              ? 'Batas kirim Resend tercapai. Jangan mengulang berkali-kali.'
              : 'Periksa Resend Emails/Logs.';
    throw err(
      'Resend HTTP ' + res.status + (code ? ' (' + code + ')' : '') + '. ' + detail,
      res.status >= 400 && res.status < 500 ? 422 : 502
    );
  }
  return data.id;
}
// Kirim receipt kalau order LUNAS: rebut dulu (status sending) biar nggak terkirim dobel, baru catat hasilnya.
export async function maybeReceipt(env, orderId, force = false) {
  const order = await env.DB.prepare('SELECT * FROM orders WHERE order_id=?').bind(orderId).first();
  if (!order || order.kind !== 'checkout' || order.status !== 'paid' || !order.buyer_email) return;
  const config = emailConfig(env);
  if (!config.ready) {
    if (order.receipt_status === 'not_sent')
      await env.DB.prepare(
        "UPDATE orders SET receipt_message=? WHERE order_id=? AND receipt_status='not_sent'"
      )
        .bind('Email belum siap: ' + config.missing.join(', '), orderId)
        .run();
    return;
  }
  const current = force ? ['not_sent', 'failed', 'accepted'] : ['not_sent'];
  const placeholders = current.map(() => '?').join(',');
  const claim = await env.DB.prepare(
    `UPDATE orders SET receipt_status='sending' WHERE order_id=? AND status='paid' AND receipt_status IN (${placeholders})`
  )
    .bind(orderId, ...current)
    .run();
  if (!claim.meta?.changes) return;
  const attemptId = id('mail-');
  try {
    const html = receiptHTML(order, env.YUNGROLL_WA_NUMBER, true);
    const providerId = await sendResend(env, {
      to: order.buyer_email,
      subject: `yungroll — Pembayaran Sandbox Terverifikasi | ${order.order_id}`,
      html,
      idempotencyKey: attemptId
    });
    await env.DB.prepare("UPDATE orders SET receipt_status='accepted',receipt_message=? WHERE order_id=?")
      .bind('Diterima Resend (belum tentu masuk Inbox).', orderId)
      .run();
    await env.DB.prepare(
      'INSERT INTO receipt_attempts(id,order_id,email,attempted_at,status,provider_id,message) VALUES(?,?,?,?,?,?,?)'
    )
      .bind(attemptId, orderId, order.buyer_email, now(), 'accepted', providerId, 'accepted')
      .run();
  } catch (e) {
    console.error('Resend receipt error', String(e.message).slice(0, 160));
    const failureMessage = String(e?.message || 'Pengiriman email gagal.')
      .replace(/[\r\n]+/g, ' ')
      .slice(0, 220);
    await env.DB.prepare("UPDATE orders SET receipt_status='failed',receipt_message=? WHERE order_id=?")
      .bind(failureMessage, orderId)
      .run();
    await env.DB.prepare(
      'INSERT INTO receipt_attempts(id,order_id,email,attempted_at,status,message) VALUES(?,?,?,?,?,?)'
    )
      .bind(attemptId, orderId, order.buyer_email, now(), 'failed', failureMessage)
      .run();
  }
}
