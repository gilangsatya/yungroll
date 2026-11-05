/* Tes kontrak popup "pembayaran berhasil" di halaman checkout (membaca teks public/js/app.js; tanpa browser).
   Yang dijaga: popup hanya muncul setelah server memverifikasi LUNAS, tidak memakai innerHTML, dan mengarahkan ke Beranda. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const app = fs.readFileSync(new URL('../public/js/app.js', import.meta.url), 'utf8');
const popup = /function showPaidPopup\(orderId\) \{[\s\S]*?\n    \}\n/.exec(app)?.[0] || '';
test('popup berhasil didefinisikan, aksesibel, dan memakai textContent (bukan innerHTML)', () => {
  assert.ok(popup, 'fungsi showPaidPopup ada');
  assert.match(popup, /role['"],\s*'alertdialog'/);
  assert.match(popup, /aria-modal/);
  assert.match(popup, /aria-labelledby/);
  assert.doesNotMatch(popup, /innerHTML/);
  assert.match(popup, /textContent/);
});
test('popup mengarahkan ke Beranda otomatis dan lewat tombol', () => {
  assert.match(popup, /location\.assign\('\/'\)/);
  assert.match(popup, /setTimeout\(/);
  assert.match(popup, /href = '\/'/);
});
test('popup hanya dipanggil pada cabang status paid hasil verifikasi server, tidak pada pending/gagal', () => {
  const calls = app.match(/showPaidPopup\(/g) || [];
  assert.equal(calls.length, 2, 'satu definisi + satu pemanggilan');
  const branch =
    /if \(st === 'paid'\) \{[\s\S]*?showPaidPopup\(orderId\);[\s\S]*?\}\s*else if \(st === 'pending'/.exec(app);
  assert.ok(branch, "pemanggilan berada di dalam cabang st==='paid' sebelum cabang pending");
});
test('popup hanya muncul sekali walau status diperiksa berulang', () => {
  assert.match(popup, /if \(paidShown\) return/);
});
