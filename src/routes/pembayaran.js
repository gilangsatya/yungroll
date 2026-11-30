// MVC: CONTROLLER — alur verifikasi pembayaran dan pengiriman receipt (bagian dari ApiRoutes).
/* Dipakai rute publik (routes/api.js: cek status dan webhook) dan rute admin (routes/admin.js: verifikasi dan kirim ulang).
   Urutannya mengikuti Sequence Diagram SRS Revisi 6:
   ApiRoutes → MidtransAPI.getMidtransStatus() → OrderModel.updatePayment(), lalu
   ApiRoutes → OrderModel.claimReceipt() → ResendAPI.sendResend() → OrderModel.updateReceipt().
   Status bayar (orders.status) dan status receipt (orders.receipt_status) tetap dipisah. */
import { id } from '../lib/http.js';
import { getMidtransStatus, midtransEnv } from '../integrations/midtrans.js';
import { emailConfig, sendResend } from '../integrations/email.js';
import { claimReceipt, getOrder, updatePayment, updateReceipt } from '../data/store.js';
import { paymentState, receiptHTML } from '../core.js';

// Sumber kebenaran status bayar: tanya Midtrans (server ke server), ubah ke status internal, lalu simpan lewat OrderModel.
export async function checkAndSetPaid(env, order) {
  const status = await getMidtransStatus(env, order);
  const state = paymentState(status.transaction_status, status.fraud_status);
  await updatePayment(env, order, state);
  return { ...order, status: state };
}

// Kirim receipt kalau order LUNAS: rebut hak kirim dulu (status sending) biar tidak terkirim dobel, baru catat hasilnya.
// force=true dipakai admin untuk mengirim ulang receipt yang sudah accepted/failed.
export async function sendReceipt(env, orderId, force = false) {
  const order = await getOrder(env, orderId);
  if (!order || order.kind !== 'checkout' || order.status !== 'paid' || !order.buyer_email) return;
  const config = emailConfig(env);
  if (!config.ready) {
    if (order.receipt_status === 'not_sent')
      await updateReceipt(env, orderId, {
        status: 'not_ready',
        message: 'Email belum siap: ' + config.missing.join(', ')
      });
    return;
  }
  const allowed = force ? ['not_sent', 'failed', 'accepted'] : ['not_sent'];
  if (!(await claimReceipt(env, orderId, allowed))) return;
  const attemptId = id('mail-');
  const sandbox = midtransEnv(env) !== 'production';
  try {
    const providerId = await sendResend(env, {
      to: order.buyer_email,
      subject: sandbox
        ? `yungroll — Pembayaran Sandbox Terverifikasi | ${order.order_id}`
        : `yungroll — Pembayaran Terverifikasi | ${order.order_id}`,
      html: receiptHTML(order, env.YUNGROLL_WA_NUMBER, sandbox),
      idempotencyKey: attemptId
    });
    await updateReceipt(env, orderId, {
      status: 'accepted',
      message: 'Diterima Resend (belum tentu masuk Inbox).',
      email: order.buyer_email,
      attemptId,
      providerId
    });
  } catch (e) {
    console.error('Resend receipt error', String(e.message).slice(0, 160));
    await updateReceipt(env, orderId, {
      status: 'failed',
      message: String(e?.message || 'Pengiriman email gagal.')
        .replace(/[\r\n]+/g, ' ')
        .slice(0, 220),
      email: order.buyer_email,
      attemptId
    });
  }
}
