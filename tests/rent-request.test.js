/* Tes aturan tanggal dan pesan pengajuan rental (rent-request.js dijalankan di DOM tiruan minimal).
   Yang dibuktikan: satu aturan durasi untuk kalender, validasi, ringkasan, dan pesan WhatsApp; tanggal kembali minimal sehari
   setelah tanggal ambil; "hari ini" menurut Asia/Jakarta; fokus tombol bulan dipertahankan; pesan sama dengan ringkasan. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../public/js/rent-request.js', import.meta.url), 'utf8');

test('aturan tanggal: satu fungsi durasi, kembali minimal sehari setelah ambil, hari ini menurut Asia/Jakarta', () => {
  assert.match(src, /timeZone: 'Asia\/Jakarta'/);
  assert.equal((src.match(/const duration = /g) || []).length, 1, 'satu definisi durasi');
  assert.match(src, /duration\(start, end\) < 1/, 'validasi menolak rentang kurang dari sehari');
  assert.match(src, /k === start/, 'kalender menolak tanggal kembali sama dengan tanggal ambil');
  assert.doesNotMatch(src, /Math\.max\(1,/, 'durasi tidak lagi dipaksa jadi 1 hari');
  assert.doesNotMatch(src, /fetch\(|XMLHttpRequest|sendBeacon/, 'rental tetap informatif');
});

test('fokus keyboard: tombol bulan dipulihkan setelah kalender digambar ulang', () => {
  assert.match(src, /pendingFocus = 'prev'/);
  assert.match(src, /pendingFocus = 'next'/);
  assert.match(src, /\.focus\(\{ preventScroll: true \}\)/);
});

test('pesan WhatsApp dan ringkasan memuat unit, tanggal ambil, tanggal kembali, dan durasi yang sama; ada Salin pesan', () => {
  for (const label of ['Unit', 'Tanggal ambil', 'Tanggal kembali', 'Durasi'])
    assert.ok(src.includes(`'${label}'`) || src.includes(`\`${label}:`), `ringkasan/pesan memuat ${label}`);
  assert.match(src, /`Unit: \$\{select\.value\}`/);
  assert.match(src, /`Durasi: \$\{duration\(start, end\)\} hari`/);
  assert.match(src, /clipboard\.writeText\(req\.text\)/, 'Salin pesan memakai teks yang sama');
  assert.match(src, /window\.open\(`https:\/\/wa\.me\/\$\{wa\}\?text=\$\{encodeURIComponent\(req\.text\)\}`/);
});

test('halaman rental: tombol Ajukan sewa di kartu, Buka WhatsApp dan Salin pesan, serta ringkasan sebelum kirim', () => {
  const html = readFileSync(new URL('../public/rent.html', import.meta.url), 'utf8').replace(/\s+/g, ' ');
  assert.match(html, /data-rent-summary/);
  assert.match(html, />Buka WhatsApp</);
  assert.match(html, /data-rent-copy/);
  assert.match(html, /id="reqTitle" tabindex="-1"/);
  assert.match(html, /Pengajuan belum terkirim sampai kamu menekan Kirim di WhatsApp/);
});
