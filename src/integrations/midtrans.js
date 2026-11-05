/* Pembayaran Midtrans (Sandbox atau Production): membuat transaksi (Snap) dan memverifikasi status ke server Midtrans.
   Prinsip utama: status LUNAS tidak pernah dipercaya dari browser. checkAndSetPaid() bertanya langsung ke Midtrans
   (server ke server), mencocokkan order_id dan nominal, baru menyimpan status ke database. */
import { err, now } from '../lib/http.js';
import { paymentState } from '../core.js';

// Lingkungan Midtrans: 'sandbox' (bawaan) atau 'production' hanya bila MIDTRANS_ENV=production. Kunci harus cocok dengan lingkungannya.
export const midtransEnv = (env) => (env.MIDTRANS_ENV === 'production' ? 'production' : 'sandbox');
const HOSTS = {
  sandbox: { app: 'https://app.sandbox.midtrans.com', api: 'https://api.sandbox.midtrans.com' },
  production: { app: 'https://app.midtrans.com', api: 'https://api.midtrans.com' }
};
export const midtransHosts = (env) => HOSTS[midtransEnv(env)];
// Lama (menit) satu unit ditahan untuk satu pembeli; transaksi Snap kedaluwarsa pada waktu yang sama.
export const HOLD_MINUTES = 15;
// Apakah kunci Midtrans sudah diisi dengan format yang sesuai lingkungan (SB-Mid-... untuk Sandbox, Mid-... untuk Production).
export function midtransConfigured(env) {
  const prod = midtransEnv(env) === 'production',
    server = env.MIDTRANS_SERVER_KEY || '',
    client = env.MIDTRANS_CLIENT_KEY || '';
  return (
    (prod ? /^Mid-server-.{6,}$/ : /^SB-Mid-server-.{6,}$/).test(server) &&
    (prod ? /^Mid-client-.{6,}$/ : /^SB-Mid-client-.{6,}$/).test(client) &&
    ![server, client].some((x) => /ISI_|TEMPEL_|GANTI_/i.test(x))
  );
}
// Pemanggil dasar API Midtrans (Basic Auth memakai server key, batas waktu 15 detik).
async function midtrans(url, method, env, body) {
  if (!midtransConfigured(env))
    throw err('Isi kedua key Midtrans yang sesuai lingkungan di konfigurasi server.', 503);
  let response;
  try {
    response = await fetch(url, {
      method,
      headers: {
        Authorization: 'Basic ' + btoa(env.MIDTRANS_SERVER_KEY + ':'),
        'content-type': 'application/json',
        accept: 'application/json'
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(15000)
    });
  } catch {
    throw err('Gagal menghubungi Midtrans.', 502);
  }
  let d;
  try {
    d = await response.json();
  } catch {
    throw err('Midtrans mengirim respons tidak valid.', 502);
  }
  if (!response.ok) {
    console.error('Midtrans upstream HTTP', response.status);
    throw err(
      response.status === 401
        ? 'Server Key Midtrans ditolak.'
        : `Midtrans menolak permintaan (HTTP ${response.status}).`,
      502
    );
  }
  return d;
}
// Membuat transaksi Snap: total item harus sama dengan nominal; mengembalikan token untuk popup bayar. Transaksi kedaluwarsa sama dengan masa tahan unit.
export async function createSnap(env, orderId, amount, items, buyer) {
  const total = items.reduce((sum, it) => sum + it.price, 0);
  if (total !== amount || !Number.isSafeInteger(amount) || amount < 1000 || amount > 1000000000)
    throw err('Total transaksi tidak sesuai.');
  const app = midtransHosts(env).app;
  const d = await midtrans(app + '/snap/v1/transactions', 'POST', env, {
    transaction_details: { order_id: orderId, gross_amount: amount },
    expiry: { unit: 'minutes', duration: HOLD_MINUTES },
    item_details: items.map((it) => ({
      id: String(it.id).slice(0, 50),
      price: it.price,
      quantity: 1,
      name: String(it.name).slice(0, 50)
    })),
    ...(buyer ? { customer_details: { first_name: buyer.name, phone: buyer.phone, email: buyer.email } } : {})
  });
  if (!d.token || !String(d.redirect_url || '').startsWith(app + '/'))
    throw err('Token Midtrans tidak lengkap.', 502);
  return { token: d.token, redirectUrl: d.redirect_url };
}
// Menanyakan status transaksi ke Midtrans dan memastikan order_id dan nominalnya cocok.
async function getMidtransStatus(env, order) {
  const p = await midtrans(
    midtransHosts(env).api + '/v2/' + encodeURIComponent(order.order_id) + '/status',
    'GET',
    env
  );
  if (String(p.order_id) !== order.order_id || Number(p.gross_amount) !== order.amount)
    throw err('Status/nominal Midtrans tidak sesuai.', 409);
  return p;
}
// Sumber kebenaran status bayar: tanya Midtrans, ubah ke status internal, simpan ke tabel orders.
export async function checkAndSetPaid(env, order) {
  const status = await getMidtransStatus(env, order);
  const state = paymentState(status.transaction_status, status.fraud_status);
  await env.DB.prepare('UPDATE orders SET status=?,updated_at=? WHERE order_id=?')
    .bind(state, now(), order.order_id)
    .run();
  // Unit tunggal: begitu LUNAS terverifikasi, kamera otomatis Sold (idempoten; unit yang sudah Sold tidak disentuh).
  if (state === 'paid' && order.product_id)
    await env.DB.prepare("UPDATE cameras SET status='Sold',updated_at=? WHERE id=? AND status<>'Sold'")
      .bind(now(), order.product_id)
      .run();
  return { ...order, status: state };
}
