import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { rapatkanHtml } from './helpers/baca-publik.js';
const html = rapatkanHtml(await readFile(new URL('../public/admin.html', import.meta.url), 'utf8'));
const js = await readFile(new URL('../public/admin-panel.js', import.meta.url), 'utf8');
const site = await readFile(new URL('../public/js/app.js', import.meta.url), 'utf8');
test('editor hanya menampilkan bidang produk yang dipakai YUNGROLL', () => {
  assert.match(html, /name="brand"/);
  assert.match(html, /name="model"/);
  assert.match(html, /Harga jual \(IDR\)/);
  assert.match(html, /name="status"/);
  assert.match(html, /name="condition"[^>]*rows="6" maxlength="4000"/);
  for (const name of ['category', 'memory', 'mp', 'lcd'])
    assert.doesNotMatch(html, new RegExp(`name="${name}"`));
});
test('batas foto 4 MB dan preview lokal tersedia untuk file yang dipilih', () => {
  assert.match(js, /4 \* 1024 \* 1024/);
  assert.match(js, /URL\.createObjectURL/);
  assert.match(js, /Preview foto utama siap/);
  assert.match(js, /conditionPhotoInput/);
  assert.match(js, /menunggu disimpan/);
  assert.match(html, /id="conditionPhotoInput"[^>]*multiple/, 'foto kondisi bisa pilih beberapa sekaligus');
  assert.match(html, /maks\. 4 MB|Maksimal 4 MB|Maksimal 4 MB per foto/i);
});
test('halaman detail tidak lagi menampilkan spesifikasi kategori, resolusi, LCD, dan memory card', () => {
  assert.doesNotMatch(site, /RESOLUSI<strong>/);
  assert.doesNotMatch(site, /MEMORY<strong>/);
  assert.doesNotMatch(site, /KATEGORI<strong>/);
  assert.doesNotMatch(site, /LCD<strong>/);
});
