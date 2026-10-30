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

test('hero: tiga kamera bersusunan carousel tanpa kotak, tidak bisa digeser, hanya mengambang halus; mati pada reduced motion, dijeda di luar layar', () => {
  const html = readPublic('index.html');
  const scene = html.match(/<div class="v3-hero-scene"[^]*?<\/figure><\/div>/)?.[0] || '';
  assert.equal((scene.match(/<figure class="v3-hero-panel/g) || []).length, 3, 'tiga panel: kiri, kanan, tengah');
  for (const f of ['canon-ixus-silver.png', 'sony-cybershot-violet.webp', 'nikon-coolpix-black.png']) assert.ok(scene.includes(`assets/cameras/${f}`), `${f}: aset yang sama dengan carousel`);
  assert.doesNotMatch(scene, /<(button|a)\b|tabindex|data-intro/, 'tidak interaktif: tanpa tombol, tautan, atau geser');
  assert.doesNotMatch(html, /hero-canon-cutout/, 'kamera cutout lama tidak dipakai lagi di beranda');
  const css = readPublic('css/style.css');
  const float = css.match(/@keyframes v3-float\{([^]*?)\}\}/)?.[1];
  assert.ok(float, 'keyframes v3-float ada');
  assert.doesNotMatch(float, /transform|top|left|margin|width|height/, 'mengambang hanya lewat translate');
  for (const px of float.match(/-?[\d.]+px/g)) assert.ok(Math.abs(parseFloat(px)) <= 8, `gerak maks 8px, didapat ${px}`);
  assert.match(css, /\.v3 \.v3-hero-panel\{[^}]*animation:v3-float [\d.]+s ease-in-out [^}]*infinite alternate/, 'animasi bolak-balik ease-in-out');
  const panel = css.match(/\.v3 \.v3-hero-panel\{[^}]*\}/)[0];
  assert.match(panel, /border:0;background:none;/, 'tanpa kotak: tanpa border dan latar');
  assert.match(panel, /rotateY\(calc\(var\(--d\) \* -16deg\)\)/, 'coverflow: sisi miring ke belakang seperti carousel');
  assert.match(panel, /aspect-ratio:3\/2/, 'potongan 3:2 agar kamera mengisi bingkai');
  assert.doesNotMatch(panel, /box-shadow|border-radius|overflow:hidden/, 'tanpa bayangan, sudut, atau potongan kotak');
  assert.match(css, /\.v3 \.v3-hero-panel img\{[^}]*object-fit:cover/);
  const reduced = [...css.matchAll(/@media \(prefers-reduced-motion:reduce\)\{([^]*?)\n\}/g)].map((m) => m[1]).join('\n');
  assert.match(reduced, /\.v3 \.v3-hero-panel\{animation:none;translate:none\}/, 'reduced motion: panel statis');
  assert.match(css, /\.v3 \.v3-hero\.is-paused \.v3-hero-panel\{animation-play-state:paused\}/);
  const js = readPublic('js/effects/hero-3d.js');
  assert.match(js, /IntersectionObserver/, 'dijeda saat hero di luar layar');
  assert.match(js, /visibilitychange/, 'dijeda saat tab tersembunyi');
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
