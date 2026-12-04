/* Kontrak tampilan untuk status unit: unit contoh dikenali sejak kartu dan detail, slot foto kondisi kosong tidak
   ditampilkan sebagai gambar pengganti, dan teks login sama di detail, checkout, dan pesanan. Aturan transaksinya diuji di stock-lock.test.js. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { bacaPublik } from './helpers/baca-publik.js';

const read = (p) => bacaPublik(p, new URL('../public/', import.meta.url));

test('kartu dan detail menandai unit contoh, tetapi alur beli Sandbox tetap bisa dicoba (situs belum dibuka untuk umum)', () => {
  const js = read('js/app.js');
  assert.match(js, /const cardLabel = \(\) => 'View details'/);
  assert.match(js, /<span class="card-flag">Unit contoh<\/span>/);
  assert.match(js, /demo\s*\? 'Unit contoh'/, 'status detail unit contoh');
  assert.match(
    js,
    /p\.status === 'Ready'\s*\?\s*`<a class="pill-dark full-cta"/,
    'tombol beli untuk unit Ready'
  );
  assert.match(js, /pembayaran hanya simulasi Sandbox/, 'catatan jujur untuk unit contoh');
});

test('foto kondisi: slot kosong tidak diganti gambar pengganti, diganti keterangan singkat', () => {
  const js = read('js/app.js');
  assert.doesNotMatch(js, /camera-angle-placeholder/, 'tidak memuat gambar pengganti');
  assert.match(js, /Foto kondisi unit ini belum diunggah\./);
  assert.match(js, /Unit contoh tidak memiliki foto kondisi\./);
});

test('login: aturan sama di detail, checkout, dan pesanan; login gagal punya jalan mencoba lagi dan kembali', () => {
  const js = read('js/app.js');
  assert.match(js, /Membeli perlu masuk dengan Google\. Setelah masuk, kamu kembali ke checkout unit ini\./);
  assert.match(js, /Coba masuk lagi/);
  assert.match(js, /Kembali ke detail unit/);
  assert.match(js, /const sellable = !!p && p\.status === 'Ready';/);
  assert.doesNotMatch(read('orders.html'), /tanpa\s+login/);
  assert.doesNotMatch(js, /tanpa login/);
});

test('checkout: penjelasan Sandbox ada di atas formulir dan hanya tampil saat mode Sandbox', () => {
  const html = read('checkout.html');
  assert.ok(html.indexOf('id="sandboxTop"') < html.indexOf('id="checkoutForm"'), 'catatan sebelum formulir');
  assert.match(html, /<p class="sandbox-top" id="sandboxTop" hidden>/);
  const js = read('js/app.js');
  assert.match(js, /sandboxTop\.hidden = true/);
  assert.match(js, /sandboxTop\.hidden = false/);
});
