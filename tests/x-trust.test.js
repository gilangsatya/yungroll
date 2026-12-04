/* Kontrak tautan X (Twitter) @_yungroll sebagai bukti kepercayaan: ikon di navbar semua halaman, bagian kepercayaan di beranda,
   tautan di bagian ulasan, dan satu baris di checkout. Semua tautan keluar wajib tab baru dengan rel noopener noreferrer,
   dan teks tidak boleh memuat angka klaim (pengikut/terjual) yang belum dibuktikan. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bacaPublik } from './helpers/baca-publik.js';

const read = (p) => bacaPublik(p, new URL('../public/', import.meta.url));
const pages = [
  'index.html',
  'shop.html',
  'camera.html',
  'checkout.html',
  'rent.html',
  'gallery.html',
  'guide.html',
  'orders.html'
];
const X = 'https://x.com/_yungroll';

test('ikon X ada di navbar semua halaman publik dan footer tidak lagi memuatnya', () => {
  for (const p of pages) {
    const html = read(p),
      nav = html.match(/<header class="navbar" id="siteTop">([^]*?)<\/header>/)?.[1] || '';
    assert.match(
      nav,
      new RegExp(
        `<a aria-label="[^"]+" class="nav-social" href="${X}" rel="noopener noreferrer" target="_blank">`
      ),
      `${p}: ikon X di navbar`
    );
    assert.ok(
      nav.indexOf('nav-social') < nav.indexOf('data-search-open'),
      `${p}: ikon X sebelum tombol cari`
    );
    const footer = html.match(/<footer[^]*?<\/footer>/)?.[0] || '';
    assert.ok(!footer.includes('x.com'), `${p}: footer tanpa tautan X`);
  }
});

test('beranda: bagian kepercayaan X selalu tampil (tidak tersembunyi), tautan di ulasan, dan semua tautan X aman', () => {
  const html = read('index.html');
  const trust = html.match(/<section aria-labelledby="xTrustTitle"[^]*?<\/section>/)?.[0] || '';
  const trustOpen = trust.match(/^<section[^>]*>/)?.[0] || '';
  const trustBox = trust.slice(0, trust.indexOf('<div aria-labelledby="reviewsTitle"'));
  assert.ok(
    trust && !/\shidden/.test(trustOpen) && !/\shidden/.test(trustBox),
    'bagian kepercayaan ada dan tidak hidden (hanya blok ulasan di dalamnya yang boleh tersembunyi)'
  );
  assert.match(trust, /Trusted by buyers on X/);
  const reviews = html.match(/<div aria-labelledby="reviewsTitle"[^]*?<\/section>/)?.[0] || '';
  assert.ok(reviews.includes(X), 'tautan rekam jejak di bagian ulasan (digabung dalam kotak kepercayaan X)');
  assert.ok(
    html.indexOf('id="xTrust"') < html.indexOf('id="reviews"'),
    'kepercayaan X berdampingan sebelum ulasan'
  );
  for (const a of html.matchAll(new RegExp(`<a[^>]*href="${X}"[^>]*>`, 'g')))
    assert.match(a[0], /rel="noopener noreferrer"/), assert.match(a[0], /target="_blank"/);
});

test('checkout: baris rekam jejak X berupa elemen terpisah dari #payHint (yang teksnya diganti JS), dengan tautan aman', () => {
  const html = read('checkout.html');
  assert.match(
    html,
    /<p class="checkout-hint x-trust-note">Ragu sebelum membayar\? <a href="https:\/\/x\.com\/_yungroll" rel="noopener noreferrer" target="_blank">/
  );
  const hint = html.match(/<p class="checkout-hint" id="payHint"[^>]*>[^<]*<\/p>/)?.[0] || '';
  assert.ok(hint && !hint.includes('x.com'), 'payHint tidak memuat tautan (akan tertimpa JS)');
});

test('teks kepercayaan hanya memuat fakta dari pemilik (sejak September 2019, 1.251 followers, 17 following dari profil X asli), tanpa klaim penjualan atau nama lama', () => {
  const trust = read('index.html').match(/<section aria-labelledby="xTrustTitle"[^]*?<\/section>/)?.[0] || '';
  const text = trust.replace(/<[^>]+>/g, ' ');
  assert.match(trust, /alt="Profil X @_yungroll: Yogyakarta, joined September 2019, 17 following, 1,251 followers"/);
  assert.match(trust, /src="assets\/photos\/x-profil-yungroll\.jpg"/);
  assert.doesNotMatch(
    text.replace(/September 2019|1,251|17|@_yungroll/g, ''),
    /\d/,
    'tidak ada angka klaim lain'
  );
  assert.doesNotMatch(text, /yungaus|terjual|\+/i);
});
