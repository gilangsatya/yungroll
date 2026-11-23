// Kontrak webhook Midtrans (teks sumber, tanpa layanan live): tanda tangan diperiksa sebelum apa pun,
// order yang tidak dikenal dibalas 200 (supaya tes dashboard Midtrans lolos dan tidak diulang), dan nominal yang tidak cocok tetap ditolak.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const api = readFileSync(new URL('src/routes/api.js', root), 'utf8');
// Potongan handler webhook saja, dari pencocokan path sampai rute cek status di bawahnya.
const webhook = api.slice(
  api.indexOf("path === '/api/midtrans/notification'"),
  api.indexOf('// Ambil Order ID dari URL')
);

test('webhook: tanda tangan SHA-512 diverifikasi sebelum order dicari atau status diubah', () => {
  const sig = webhook.indexOf("throw err('Signature webhook tidak cocok.', 403)");
  const cari = webhook.indexOf('SELECT * FROM orders WHERE order_id=?');
  const ubah = webhook.indexOf('checkAndSetPaid(env, order)');
  assert.ok(sig > 0 && cari > sig && ubah > cari, 'urutan: tanda tangan, lalu cari order, lalu ubah status');
});

test('webhook: order yang tidak dikenal dibalas 200 tanpa mengubah data', () => {
  assert.match(webhook, /if \(!order\) \{[\s\S]*?return json\(\{ success: true, matched: false \}\);\s*\}/);
  const blok = webhook.slice(
    webhook.indexOf('if (!order) {'),
    webhook.indexOf('// Order dikenal tapi nominal')
  );
  assert.doesNotMatch(
    blok,
    /checkAndSetPaid|UPDATE|INSERT|DELETE/,
    'cabang order tidak dikenal tidak boleh mengubah data'
  );
});

test('webhook: nominal tidak cocok untuk order yang dikenal tetap ditolak 404', () => {
  assert.match(
    webhook,
    /if \(Number\(b\.gross_amount\) !== order\.amount\) throw err\('Nominal webhook tidak cocok\.', 404\)/
  );
});
