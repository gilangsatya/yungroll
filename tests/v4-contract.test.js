import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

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
    const order = ['class="wordmark"', 'id="mainNav"', 'data-search-open', 'data-mobile-toggle'].map((s) => nav.indexOf(s));
    assert.deepEqual([...order].sort((a, b) => a - b), order, `${name}: urutan tab harus wordmark → tautan → cari → menu`);
    assert.doesNotMatch(nav, /wordmark-star|✳/, `${name}: tanpa bintang pada logo`);
    assert.match(nav, /<a[^>]*href="shop\.html">Catalog<\/a><a[^>]*href="rent\.html">Rental<\/a><a[^>]*href="gallery\.html">Gallery<\/a><a[^>]*href="guide\.html">Guide<\/a>/, `${name}: menu berbahasa Inggris`);
    assert.match(html, /<dialog aria-label="Cari kamera" class="search-modal" id="site-search">/, `${name}: dialog cari`);
  }
  const css = readPublic('css/style.css');
  assert.match(css, /\.v3 \.nav-inner\{[^}]*width:min\(100%,760px\)[^}]*border:1px solid var\(--line\)[^}]*border-radius:999px[^}]*background:var\(--bg\)/, 'kapsul: lebar maks 760px, border 1px --line, latar --bg');
  assert.match(css, /\.v3-menu-open \.v3 \.nav-inner\{transform:none;transition:none\}/, 'menu HP: transform kapsul dilepas agar lembar fixed menutup layar');
});

test('hero dua panel: copy rata kiri + satu CTA berpanah; carousel kanan tidak interaktif, dijeda di luar layar, statis pada reduced motion', () => {
  const html = readPublic('index.html');
  const hero = html.match(/<section aria-labelledby="heroTitle"[^]*?<\/section>/)?.[0] || '';
  assert.match(hero, /<h1 class="v3-display v3-enter" id="heroTitle">Photos with character\.<\/h1>/);
  assert.match(hero, /<p class="v3-hero-sub v3-enter">Menyediakan kurasi digicam terbaik, sesuaikan dengan preferensimu!<\/p>/);
  assert.match(hero, /<a class="v3-btn v3-btn-primary" href="shop\.html">Browse collection <span aria-hidden="true" class="v3-arrow">→<\/span><\/a>/, 'satu CTA dengan panah');
  assert.doesNotMatch(hero, /v3-hero-usp|v3-hero-panel|data-hero-stage/, 'baris keunggulan dan tiga kamera lama dihapus');
  const reel = hero.match(/<div aria-hidden="true" class="v3-hero-reel" data-hero-reel="" inert="">[^]*?<\/figure><\/div><\/div>/)?.[0];
  assert.ok(reel, 'carousel aria-hidden + inert');
  assert.doesNotMatch(reel, /<(button|a)\b|tabindex/, 'tanpa tombol, tautan, atau tab stop');
  const css = readPublic('css/style.css');
  assert.match(css, /\.v3 \.v3-hero-copy\{[^}]*align-items:flex-start;text-align:left/, 'copy rata kiri');
  assert.match(css, /\.v3 \.v3-hero-cta \.v3-btn\{min-height:(6\d|[7-9]\d)px;[^}]*font:700/, 'CTA ≥60px dan tebal');
  assert.match(css, /\.v3 \.v3-hero-reel\{[^}]*height:min\((\d+)svh/, 'tinggi carousel HP dibatasi svh');
  assert.ok(Number(css.match(/\.v3 \.v3-hero-reel\{[^}]*height:min\((\d+)svh/)[1]) <= 56, 'HP ≤56svh');
  const slide = css.match(/\.v3 \.v3-reel-slide\{[^}]*\}/)[0];
  assert.match(slide, /transition:opacity [^;]*,translate /, 'geser hanya opacity + translate');
  assert.doesNotMatch(css, /v3-hero-panel|v3-float|v3-hero-usp/, 'CSS hero lama dihapus');
  const js = readPublic('js/effects/hero-carousel.js');
  assert.match(js, /IntersectionObserver/, 'dijeda saat di luar layar');
  assert.match(js, /visibilitychange/, 'dijeda saat tab tersembunyi');
  assert.match(js, /motionOk\(\)/, 'reduced motion: tidak berputar');
  assert.match(js, /4500/, 'ganti tiap 4,5 detik');
  assert.doesNotMatch(js, /innerHTML/, 'nama unit dari data diisi lewat textContent');
});

test('galeri beranda: pita hitam dipadatkan, tiga foto tanpa panah/titik, tombol berkotak ke gallery.html', () => {
  const html = readPublic('index.html');
  const gal = html.match(/<section aria-labelledby="galleryTitle"[^]*?<\/section>/)?.[0] || '';
  assert.match(gal, /class="v3-section v3-band-dark v3-home-gallery"/);
  assert.doesNotMatch(gal, /data-gallery-(prev|next)|data-carousel-dots/, 'tanpa panah dan titik');
  assert.match(gal, /<a class="v3-box-btn" href="gallery\.html">Explore more gallery <span aria-hidden="true" class="v3-arrow">→<\/span><\/a>/);
  assert.match(gal, /<button aria-pressed="false" class="v3-carousel-toggle" data-carousel-toggle="" hidden="" type="button">Jeda<\/button>/, 'tombol jeda tetap ada (WCAG 2.2.2)');
  const css = readPublic('css/style.css');
  const pad = css.match(/\.v3 \.v3-home-gallery\{padding-block:clamp\((\d+)px,[^,]+,(\d+)px\)\}/);
  assert.ok(pad && Number(pad[1]) <= 40 && Number(pad[2]) <= 56, 'padding pita ≤56px desktop / 40px HP');
  assert.match(css, /\.v3 \.v3-cslide\[data-pos="prev"\],\.v3 \.v3-cslide\[data-pos="next"\]\{opacity:\.\d+;scale:\.\d+\}/, 'samping kecil dan pudar');
  assert.match(css, /\.v3 \.v3-box-btn\{[^}]*border:2px solid currentColor;border-radius:6px/, 'tombol berkotak tegas');
  const js = readPublic('js/effects/home-carousel.js');
  assert.match(js, /4000/, 'ganti tiap 4 detik');
  assert.match(js, /motionOk\(\)/);
  assert.match(js, /IntersectionObserver/);
  assert.match(js, /visibilitychange/);
  assert.doesNotMatch(readPublic('js/effects/slide-in.js'), /\.v3-carousel/, 'slide-in tidak bentrok dengan translate carousel');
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

// Dimensi JPEG dibaca dari segmen SOF.
const jpegSize = (buf) => {
  for (let i = 2; i < buf.length;) {
    if (buf[i] !== 0xff) { i++; continue; }
    const m = buf[i + 1];
    if (m >= 0xc0 && m <= 0xc3) return [buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5)];
    i += 2 + buf.readUInt16BE(i + 2);
  }
  return null;
};

test('foto contoh hasil jepretan: galeri dan seed merujuk berkas yang ada, dimensi cocok, nama lolos validasi', () => {
  const js = readPublic('js/app.js');
  const list = [...js.matchAll(/\{f:'(photos\/[a-z0-9-]+\.jpeg)',w:(\d+),h:(\d+),label:'([^']+)',alt:'([^']+)'\}/g)];
  assert.equal(list.length, 24, '24 foto di galeri');
  for (const [, file, w, h, label, alt] of list) {
    const size = jpegSize(readFileSync(new URL(`assets/${file}`, publicDir)));
    assert.deepEqual(size, [Number(w), Number(h)], `${file}: dimensi di app.js harus sama dengan berkas (agar tanpa layout shift)`);
    assert.ok(label.length > 2 && alt.length > 20, `${file}: label dan alt deskriptif`);
  }
  const seed = JSON.parse(readFileSync(new URL('../src/seed-cameras.json', import.meta.url), 'utf8'));
  for (const cam of seed) {
    assert.ok(cam.shots.length >= 1 && cam.shots.length <= 6, `${cam.id}: 1–6 contoh foto`);
    for (const s of cam.shots) {
      assert.match(s, /^photos\/hasil-\d\d\.jpeg$/, `${cam.id}: contoh foto memakai foto baru`);
      assert.ok(readFileSync(new URL(`assets/${s}`, publicDir)).length > 1000, `${cam.id}: ${s} ada`);
    }
  }
  const sql = readFileSync(new URL('../migrations/0002_demo_seed.sql', import.meta.url), 'utf8');
  assert.doesNotMatch(sql, /photo-(coast|sunset|street|flower|portrait)\.svg/, 'seed SQL tidak lagi memakai SVG demo untuk contoh foto');
});

test('revisi 2026-10-30: filter merek/warna tanpa pil status, rental berkalender + pengajuan WhatsApp, pita hitam sebagai pemisah, tanpa aksen kuning', () => {
  for (const [page, ids] of [['shop.html', ['shopBrandPills', 'shopColorPills']], ['index.html', ['homeBrandPills', 'homeColorPills']], ['rent.html', ['rentBrandPills']]]) {
    const html = readPublic(page);
    for (const id of ids) assert.ok(html.includes(`id="${id}"`), `${page}: ${id}`);
    assert.doesNotMatch(html, /data-(shop|home|rent)-status/, `${page}: pil status Tersedia/On hold/Terjual dihapus`);
  }
  const rent = readPublic('rent.html');
  assert.ok(rent.indexOf('id="rentCal"') < rent.indexOf('id="rentForm"'), 'kalender dulu, formulir sesudahnya');
  assert.match(rent, /Rental for Yogyakarta!/);
  const js = readPublic('js/rent-request.js');
  assert.match(js, /wa\.me/, 'pengajuan lewat tautan WhatsApp');
  assert.doesNotMatch(js, /fetch\(|XMLHttpRequest|sendBeacon/, 'rental tetap informatif: tanpa kirim ke server');
  const css = readPublic('css/style.css');
  assert.doesNotMatch(css, /yellow/, 'tanpa aksen kuning (keputusan pemilik)');
  assert.doesNotMatch(css, /\.v3::before\{content:""[^}]*position:fixed/, 'tanpa latar titik (keputusan pemilik)');
  assert.match(css, /\.v3 \.v3-page-head\{[^}]*background:var\(--dark\)/, 'judul halaman dalam = pita hitam');
  assert.match(css, /--display-font:'Instrument Serif'/, 'font judul serif');
  assert.ok(!/\.v3 \.home-catalog-grid>\.item-card:first-child:nth-last-child/.test(css), 'kartu unggulan dihapus: semua kartu sama besar');
});

test('efek tampilan: tidak ada $( tunggal yang dipanggil seperti daftar (bug $$ → $ yang mematikan seluruh efek)', () => {
  for (const f of readdirSync(new URL('js/effects/', publicDir)).filter((n) => n.endsWith('.js'))) {
    const js = readFileSync(new URL(`js/effects/${f}`, publicDir), 'utf8');
    assert.doesNotMatch(js, /(?<![$\w])\$\([^)]*\)\.forEach|\[\.\.\.\$\(/, `${f}: $( dipakai sebagai daftar`);
  }
});
