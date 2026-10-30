import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const publicDir = new URL('../public/', import.meta.url);
const readPublic = (name) => readFileSync(new URL(name, publicDir), 'utf8');
const pages = ['index.html', 'shop.html', 'camera.html', 'checkout.html', 'rent.html', 'gallery.html', 'guide.html'];

test('navbar kapsul: atribut aksesibilitas wajib dan urutan DOM = urutan visual (menu, wordmark, cari)', () => {
  for (const name of pages) {
    const html = readPublic(name);
    const nav = html.match(/<header class="navbar" id="siteTop">([^]*?)<\/header>/)?.[1];
    assert.ok(nav, `${name}: navbar tidak ditemukan`);
    assert.match(nav, /<button aria-controls="mainNav" aria-expanded="false" aria-label="Buka menu" class="nav-menu-toggle" data-mobile-toggle="" type="button">/, `${name}: tombol menu`);
    assert.match(nav, /<nav aria-label="Navigasi utama" class="nav-main" id="mainNav">/, `${name}: nav utama`);
    assert.match(nav, /<a aria-label="yungroll — beranda" class="wordmark" href="index\.html">yungroll</, `${name}: wordmark huruf kecil`);
    assert.match(nav, /<button aria-label="Buka pencarian" class="search-button" data-search-open="" type="button">/, `${name}: tombol cari`);
    const order = ['data-mobile-toggle', 'id="mainNav"', 'class="wordmark"', 'data-search-open'].map((s) => nav.indexOf(s));
    assert.deepEqual([...order].sort((a, b) => a - b), order, `${name}: urutan tab harus menu → tautan → wordmark → cari`);
    assert.match(html, /<dialog aria-label="Cari kamera" class="search-modal" id="site-search">/, `${name}: dialog cari`);
  }
  const css = readPublic('css/style.css');
  assert.match(css, /\.v3 \.nav-inner\{[^}]*width:min\(100%,720px\)[^}]*border:1px solid var\(--line\)[^}]*border-radius:999px[^}]*background:var\(--bg\)/, 'kapsul: lebar maks 720px, border 1px --line, latar --bg');
  assert.match(css, /\.v3-menu-open \.v3 \.nav-inner\{transform:none;transition:none\}/, 'menu HP: transform kapsul dilepas agar lembar fixed menutup layar');
});
