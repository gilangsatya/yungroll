/* Tes kontrak toast "kamera berhasil dipesan" di halaman checkout (membaca teks public/js/app.js; tanpa browser).
   Yang dijaga: toast hanya muncul setelah server memverifikasi LUNAS, tidak memakai innerHTML, dan tujuan pindah
   mengikuti status login (sudah login → Pesanan, belum login → info email lalu Beranda). */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const app = fs.readFileSync(new URL('../public/js/app.js', import.meta.url), 'utf8');
const popup = /async function showPaidPopup\(orderId\) \{[\s\S]*?\n    \}\n/.exec(app)?.[0] || '';
test('toast berhasil didefinisikan, aksesibel, dan memakai textContent (bukan innerHTML)', () => {
  assert.ok(popup, 'fungsi showPaidPopup ada');
  assert.match(popup, /setAttribute\('role', 'status'\)/);
  assert.match(popup, /aria-live/);
  assert.doesNotMatch(popup, /innerHTML/);
  assert.match(popup, /textContent/);
  assert.match(popup, /Kamera berhasil dipesan/);
});
test('tujuan pindah mengikuti status login: sudah login ke Pesanan, belum login ke Beranda dengan info email', () => {
  assert.match(popup, /await meReady/);
  assert.match(popup, /loggedIn \? 'orders\.html' : '\/'/);
  assert.match(popup, /location\.assign\(dest\)/);
  assert.match(popup, /setTimeout\(/);
  assert.match(popup, /halaman Pesanan/);
  assert.match(popup, /dikirim lewat email/);
});
test('toast hanya dipanggil pada cabang status paid hasil verifikasi server, tidak pada pending/gagal', () => {
  const calls = app.match(/showPaidPopup\(/g) || [];
  assert.equal(calls.length, 2, 'satu definisi + satu pemanggilan');
  const branch =
    /if \(st === 'paid'\) \{[\s\S]*?showPaidPopup\(orderId\);[\s\S]*?\}\s*else if \(st === 'pending'/.exec(
      app
    );
  assert.ok(branch, "pemanggilan berada di dalam cabang st==='paid' sebelum cabang pending");
});
test('toast hanya muncul sekali walau status diperiksa berulang', () => {
  assert.match(popup, /if \(paidShown\) return/);
});
test('gaya toast: tengah-bawah, tanpa bayangan dan blur', () => {
  const css = fs.readFileSync(new URL('../public/css/style.css', import.meta.url), 'utf8');
  const block = /\.paid-toast \{[\s\S]*?\n\}/.exec(css)?.[0] || '';
  assert.ok(block, 'aturan .paid-toast ada');
  assert.match(block, /left: 50%/);
  assert.match(block, /bottom:/);
  assert.doesNotMatch(block, /shadow|blur/);
});
