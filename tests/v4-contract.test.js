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

test('hero bandul: satu kamera, ayunan halus hanya lewat rotate, mati pada reduced motion, dijeda di luar layar', () => {
  const html = readPublic('index.html');
  const stage = html.match(/<div class="v3-hero-stage[^]*?<\/section>/)?.[0] || '';
  assert.equal((stage.match(/class="v3-hero-layer/g) || []).length, 1, 'hanya satu lapisan: kamera utama');
  assert.match(stage, /class="v3-hero-layer v3-hero-main"[^>]*src="assets\/hero-canon-cutout\.png"/);
  const css = readPublic('css/style.css');
  const swing = css.match(/@keyframes v3-swing\{([^]*?)\}\}/)?.[1];
  assert.ok(swing, 'keyframes v3-swing ada');
  assert.doesNotMatch(swing, /transform|top|left|margin|width|height/, 'ayunan hanya memakai rotate');
  for (const deg of swing.match(/-?[\d.]+deg/g)) assert.ok(Math.abs(parseFloat(deg)) <= 2, `ayunan maks ±2°, didapat ${deg}`);
  const [, dur, dir] = css.match(/\.v3 \.v3-hero-main\{[^}]*animation:v3-swing ([\d.]+)s ease-in-out [^}]*?infinite (alternate)/) || [];
  assert.ok(dur && dir, 'animasi bolak-balik ease-in-out');
  assert.ok(dur * 2 >= 5 && dur * 2 <= 7, `periode ayunan 5–7 s, didapat ${dur * 2} s`);
  const reduced = [...css.matchAll(/@media \(prefers-reduced-motion:reduce\)\{([^]*?)\n\}/g)].map((m) => m[1]).join('\n');
  assert.match(reduced, /\.v3 \.v3-hero-main\{animation:none;rotate:none\}/, 'reduced motion: ayunan mati, kamera statis');
  assert.match(css, /\.v3 \.v3-hero\.is-paused \.v3-hero-main\{animation-play-state:paused\}/);
  const js = readPublic('js/effects/hero-3d.js');
  assert.match(js, /IntersectionObserver/, 'ayunan dijeda saat hero di luar layar');
  assert.match(js, /visibilitychange/, 'ayunan dijeda saat tab tersembunyi');
  assert.match(js, /rotateX\(\$\{\(-s\.y \* 3\)[^]*rotateY\(\$\{\(s\.x \* 5\)/, 'tilt kursor tetap maks 5°/3°');
});

test('katalog tanpa kartu: tautan, aria-label, dan label status tetap; tanpa kotak; foto absolut di kotak aspect-ratio', () => {
  const js = readPublic('js/app.js');
  const card = js.match(/const productCard=p=>`([^`]*)`/)?.[1];
  assert.ok(card, 'template productCard ada');
  assert.equal((card.match(/href="camera\.html\?id=\$\{encodeURIComponent\(p\.id\)\}"/g) || []).length, 2, 'foto dan nama menaut ke camera.html?id=...');
  assert.match(card, /class="item-art"[^>]*aria-label="Lihat detail \$\{esc\(p\.brand\)\} \$\{esc\(p\.model\)\}"/);
  assert.match(card, /<span class="state-label" data-status="\$\{esc\(p\.status\)\}">\$\{p\.status==='Ready'\?'TERSEDIA':p\.status==='Sold'\?'TERJUAL':'ON HOLD'\}<\/span>/, 'label status TERSEDIA/TERJUAL/ON HOLD');
  assert.match(js, /mountProducts\(node,arr\)\{if\(node\)node\.innerHTML=arr\.map\(productCard\)/);
  const css = readPublic('css/style.css');
  assert.match(css, /\.v3 \.item-card\{[^}]*border:0;[^}]*background:transparent/, 'kartu tanpa border/latar');
  assert.match(css, /\.v3 \.item-art\{[^}]*aspect-ratio:4\/3;[^}]*border:0;[^}]*background:transparent/, 'kotak foto tanpa latar abu');
  assert.match(css, /\.v3 \.item-art img\{position:absolute;/, 'foto absolut agar proporsi unggahan tidak menggeser tata letak');
  assert.match(css, /@media \(hover:hover\) and \(pointer:fine\)\{\.v3 \.item-card:hover \.item-art img\{--lift:-3px\}\}/, 'hover hanya untuk kursor halus, naik ≤ 3px');
  assert.match(css, /\.v3 \.state-label\{position:static;[^}]*border:0;[^}]*background:none/, 'status berupa teks, bukan kotak');
  for (const [page, re] of [['index.html', /class="v3-section" id="homeCatalog"/], ['shop.html', /class="v3-section v3-catalog page-catalog"/]]) assert.match(readPublic(page), re, `${page}: seksi katalog berlatar putih`);
});
