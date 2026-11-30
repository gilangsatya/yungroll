// MVC: LAYANAN LUAR — dipanggil oleh Controller; bukan Model, View, atau Controller.
/* Email receipt lewat Resend: cek config dan kirim satu email (pakai Idempotency-Key).
   File ini tidak menyentuh database. Alur kirim receipt (rebut hak kirim, kirim, catat hasil) ada di controller
   routes/pembayaran.js dan datanya disimpan OrderModel (data/store.js). */
import { err } from '../lib/http.js';
import { validWANumber } from '../core.js';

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
