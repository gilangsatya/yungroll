import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { bacaPublik } from './helpers/baca-publik.js';

const publicDir = new URL('../public/', import.meta.url);
const readPublic = (name) => bacaPublik(name, publicDir);

test('public HTML buttons have explicit type and hero markup has no invalid img closing tag', () => {
  const htmlFiles = readdirSync(new URL('.', publicDir)).filter((name) => name.endsWith('.html'));
  for (const name of htmlFiles) {
    const html = readPublic(name);
    assert.doesNotMatch(html, /<button\b(?![^>]*\btype\s*=)[^>]*>/i, `${name}: button should declare type`);
  }
  assert.doesNotMatch(readPublic('index.html'), /<\/img\s*>/i);
});

test('mobile navigation exposes its control relationship', () => {
  for (const name of [
    'index.html',
    'shop.html',
    'rent.html',
    'gallery.html',
    'guide.html',
    'camera.html',
    'checkout.html'
  ]) {
    const html = readPublic(name);
    assert.match(
      html,
      /aria-controls="mainNav"[^>]*data-mobile-toggle=""/,
      `${name}: mobile menu needs aria-controls`
    );
  }
});

test('rental UI does not imply a simulated booking calendar', () => {
  for (const name of ['index.html', 'rent.html']) {
    const html = readPublic(name);
    if (name === 'rent.html') assert.match(html, /rental-manual-note/);
    assert.doesNotMatch(html, /id="(?:homeCalendar|rentalCalendar)"/);
    assert.doesNotMatch(html, /data-cal-(?:prev|next)/);
  }
  const js = readPublic('js/app.js');
  assert.doesNotMatch(js, /makeCalendar|simulatedBooked|#rentalCalendar/);
  assert.match(js, /data-rent-pick/, 'kartu rental mengisi unit di formulir pengajuan');
  assert.match(js, /Ketersediaan dikonfirmasi admin/);
});

// Keputusan pemilik 2026-11-02: keterangan "aset demo" pada galeri dan detail kamera dihapus dan diganti teks buatan pemilik.
// Tes lama (wajib ada kalimat demo) diganti penjaga struktur: teks harus berada di dalam <p>, bukan terselip atau kosong.
test('teks galeri dan detail buatan pemilik berada di dalam paragraf (tidak terselip atau kosong)', () => {
  const gallery = readPublic('gallery.html');
  assert.match(
    gallery,
    /<h1 class="v3-h1" id="pageTitle">Small camera for every moment<\/h1><p class="v3-lead">Momen terbaik kamu, cukup dengan satu kamera kecil\.<\/p>/
  );
  const camera = readPublic('camera.html');
  assert.match(
    camera,
    /id="sampleTitle">Results\.<\/h2><\/div><p>Tone warna hasil foto bisa disesuaikan lewat pengaturan white balance di kamera\.<\/p>/
  );
  for (const [name, html] of [
    ['gallery.html', gallery],
    ['camera.html', camera]
  ])
    assert.doesNotMatch(html, /<p[^>]*><\/p>/, `${name}: paragraf kosong`);
});
