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

test('hero dua panel: copy rata kiri + satu CTA berpanah; kanan lima foto melayang berputar otomatis, tanpa kotak/keterangan, tak interaktif, dijeda di luar layar', () => {
  const html = readPublic('index.html');
  const hero = html.match(/<section aria-labelledby="heroTitle"[^]*?<\/section>/)?.[0] || '';
  assert.match(hero, /<h1 class="v3-display v3-enter" id="heroTitle">Find Your Own Vibes<\/h1>/);
  assert.match(hero, /<p class="v3-hero-sub v3-enter">Menyediakan kurasi digicam terbaik berdasarkan preferensi mu\.<\/p>/);
  assert.match(hero, /<a class="v3-btn v3-btn-primary" href="shop\.html">Browse collection <span aria-hidden="true" class="v3-arrow">→<\/span><\/a>/, 'satu CTA dengan panah');
  assert.doesNotMatch(hero, /v3-hero-usp|v3-hero-panel|v3-hero-reel|v3-reel|figcaption|v3-hero-note/, 'baris keunggulan, kamera lama, kartu bersampul, keterangan, dan catatan dihapus');
  const float = hero.match(/<div aria-hidden="true" class="v3-hero-float" data-hero-float="" inert="">[^]*?<\/figure><\/div>/)?.[0];
  assert.ok(float, 'panel aria-hidden + inert');
  const cards = float.match(/<figure class="v3-float-card" data-pos="(center|next|prev|off)"/g) || [];
  assert.equal(cards.length, 5, 'lima foto');
  assert.deepEqual(cards.map((c) => c.match(/data-pos="(\w+)"/)[1]), ['center', 'next', 'off', 'off', 'prev'], 'posisi awal coverflow');
  assert.doesNotMatch(float, /<(button|a)\b|tabindex/, 'tanpa tombol, tautan, atau tab stop');
  assert.doesNotMatch(float, /\ssrc=/, 'tanpa foto bawaan: diisi acak oleh JS (tidak berkedip foto tetap)');
  const css = readPublic('css/style.css');
  assert.match(css, /\.v3 \.v3-hero-copy\{[^}]*align-items:flex-start;text-align:left/, 'copy rata kiri');
  assert.match(css, /\.v3 \.v3-hero-cta \.v3-btn\{min-height:(5[6-9]|[6-9]\d)px;[^}]*font:700/, 'CTA ≥56px dan tebal');
  const card = css.match(/\.v3 \.v3-float-card\{[^}]*\}/)[0];
  assert.doesNotMatch(card, /border:|box-shadow/, 'foto tanpa bingkai dan bayangan');
  assert.match(card, /transition:transform [\d]+ms [^,]*,opacity /, 'pergeseran hanya transform + opacity');
  for (const pos of ['center', 'prev', 'next']) assert.match(css, new RegExp(`\\.v3 \\.v3-float-card\\[data-pos="${pos}"\\]\\{`), `posisi ${pos}`);
  assert.match(css, /\[data-pos="prev"\]\{[^}]*rotate\(-6deg\) scale\(\.76\)/);
  assert.match(css, /\.v3 \.v3-float-bob\{[^}]*animation:v3-bob [\d.]+s ease-in-out infinite alternate/, 'melayang bolak-balik di lapisan dalam');
  const bob = css.match(/@keyframes v3-bob\{([^]*?)\}\}/)?.[1];
  assert.ok(bob && !/transform|top|left|margin|width|height/.test(bob), 'melayang hanya lewat translate');
  for (const px of bob.match(/-?[\d.]+px/g)) assert.ok(Math.abs(parseFloat(px)) <= 8, `gerak maks 8px, didapat ${px}`);
  assert.match(css, /\.v3 \.v3-hero\.is-paused \.v3-float-bob\{animation-play-state:paused\}/);
  assert.match(css, /\.v3-js \.v3 \.v3-hero-float:not\(\.is-ready\) \.v3-float-card\{opacity:0\}/, 'slide-in: keadaan awal hanya bila JS aktif');
  for (const pos of ['center', 'prev', 'next']) assert.match(css, new RegExp(`\\.v3-hero-float:not\\(\\.is-ready\\) \\.v3-float-card\\[data-pos="${pos}"\\]\\{transform:`), `slide-in posisi awal ${pos}`);
  assert.ok(Number(css.match(/\.v3 \.v3-hero-float\{[^}]*height:min\((\d+)svh/)[1]) <= 56, 'HP ≤56svh');
  assert.match(css, /prefers-reduced-motion:reduce\)\{[^]*?\.v3 \*,\.v3 \*::before,\.v3 \*::after\{animation:none!important;transition:none!important/, 'reduced motion mematikan animasi dan transisi');
  const js = readPublic('js/effects/hero-float.js');
  assert.match(js, /pickHeroPhotos\(\)/, 'foto diacak per kategori tiap muat halaman');
  assert.doesNotMatch(js, /YR_PRODUCTS/, 'tidak lagi tergantung data unit');
  assert.match(js, /classList\.add\('is-ready'\)/, 'slide-in dipicu is-ready');
  assert.match(js, /IntersectionObserver/, 'dijeda saat di luar layar');
  assert.match(js, /visibilitychange/, 'dijeda saat tab tersembunyi');
  assert.match(js, /motionOk\(\)/, 'reduced motion: tidak berputar');
  assert.match(js, /4500/, 'ganti tiap 4,5 detik');
  assert.doesNotMatch(js, /innerHTML/, 'tanpa innerHTML');
});

test('urutan beranda: hero → katalog → galeri → cerita; tanpa keterangan/catatan tertulis di gambar mana pun', () => {
  const html = readPublic('index.html');
  const order = ['aria-labelledby="heroTitle"', 'id="homeCatalog"', 'aria-labelledby="galleryTitle"', 'aria-labelledby="storyHeading"'].map((m) => html.indexOf(m));
  assert.ok(order.every((n) => n > 0), 'semua seksi ada');
  assert.deepEqual([...order].sort((x, y) => x - y), order, 'urutan hero, katalog, galeri, cerita');
  const gal = html.match(/<section aria-labelledby="galleryTitle"[^]*?<\/section>/)[0];
  assert.doesNotMatch(gal, /carousel-caption|carousel-note|data-label|ASET DEMO/, 'galeri beranda tanpa caption/catatan');
  assert.match(readPublic('css/style.css'), /\.v3 \.v3-home-gallery\+\.v3-story\{border-top:1px solid var\(--line-dark\)\}/, 'dua pita hitam berurutan diberi garis pemisah');
  const app = readPublic('js/app.js');
  const wall = app.match(/const wall=[^\n]*/)[0];
  assert.doesNotMatch(wall, /figcaption/, 'tembok galeri tanpa figcaption');
  assert.doesNotMatch(app, /HASIL FOTO|<span>0\$\{i\+1\} — /, 'foto detail unit tanpa label teks');
  const gallery = readPublic('gallery.html');
  assert.doesNotMatch(gallery, /lightbox-caption|data-gl-caption/, 'lightbox galeri tanpa caption');
  assert.doesNotMatch(readPublic('js/effects/gallery-lightbox.js'), /contoh foto`|boxCaption/);
  assert.doesNotMatch(html, /v3-stage-tag/, 'foto kamera rental tanpa label teks');
  for (const sel of ['v3-hero-note', 'v3-carousel-caption', 'v3-carousel-note', 'lightbox-caption', 'gallery-cell figcaption', 'v3-stage-tag']) assert.ok(!readPublic('css/style.css').includes(sel), `CSS ${sel} dihapus`);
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

test('kartu produk: foto kotak seragam (contain), badge status Inggris, satu tautan "View details" per unit untuk pembaca layar', () => {
  const js = readPublic('js/app.js');
  const card = js.match(/const productCard=p=>`([^`]*)`/)?.[1];
  assert.ok(card, 'template productCard ada');
  assert.equal((card.match(/href="camera\.html\?id=\$\{encodeURIComponent\(p\.id\)\}"/g) || []).length, 2, 'foto dan tombol menaut ke camera.html?id=...');
  assert.match(card, /<a class="item-art" href="[^"]+" tabindex="-1" aria-hidden="true"><img [^>]*alt=""><\/a>/, 'tautan foto disembunyikan dari pembaca layar dan urutan tab');
  assert.match(card, /<span class="state-label" data-status="\$\{esc\(p\.status\)\}">\$\{p\.status==='Ready'\?'Ready':p\.status==='Sold'\?'Sold':'On hold'\}<\/span>/, 'status Ready / On hold / Sold, data-status tetap');
  assert.match(card, /<a class="v3-box-btn card-cta" href="[^"]+">View details<span class="visually-hidden"> \$\{esc\(p\.brand\)\} \$\{esc\(p\.model\)\}<\/span><\/a>/, 'tombol berkotak dengan nama unit untuk pembaca layar');
  assert.doesNotMatch(card, /<a [^>]*><h3>/, 'judul bukan tautan kedua');
  assert.match(js, /mountProducts\(node,arr\)\{if\(node\)node\.innerHTML=arr\.map\(productCard\)/);
  const css = readPublic('css/style.css');
  assert.match(css, /\.v3 \.item-art\{[^}]*aspect-ratio:4\/3;[^}]*border:1px solid var\(--line\)/, 'kotak foto seragam');
  assert.match(css, /\.v3 \.item-art img\{position:absolute;[^}]*object-fit:contain;object-position:50% 50%/, 'foto contain rata tengah');
  assert.match(css, /\.v3 \.state-label\{position:absolute;[^}]*background:var\(--ok\);color:#fff;font:700/, 'badge tegas');
  assert.match(css, /\.v3 \.state-label\[data-status="On hold"\]\{background:var\(--hold\)\}/);
  assert.match(css, /\.v3 \.state-label\[data-status="Sold"\]\{background:var\(--muted-strong\)\}/);
  assert.match(css, /\.v3 \.card-data \.card-cta\{[^}]*min-height:34px[^}]*font-size:13px\}/, 'tombol kecil');
  assert.match(css, /\.v3 \.card-data \.card-cta::after\{content:"";position:absolute;inset:-9px -5px\}/, 'area sentuh 44px (30–34px + 2×9px − border) lewat ::after');
  for (const [page, re] of [['index.html', /class="v3-section" id="homeCatalog"/], ['shop.html', /class="v3-section v3-catalog page-catalog"/]]) assert.match(readPublic(page), re, `${page}: seksi katalog berlatar putih`);
});

// Kontras WCAG: teks putih di atas warna badge status.
test('badge status: kontras teks putih ≥ 4,5:1', () => {
  const css = readPublic('css/style.css');
  const lum = (hex) => { const c = hex.match(/\w\w/g).map((h) => { const v = parseInt(h, 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  for (const name of ['ok', 'hold', 'muted-strong']) {
    const hex = css.match(new RegExp(`--${name}:#([0-9A-Fa-f]{6})`))[1];
    const ratio = 1.05 / (lum(hex) + 0.05);
    assert.ok(ratio >= 4.5, `--${name} #${hex}: kontras ${ratio.toFixed(2)}`);
  }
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
  assert.equal(list.length, 23, '23 foto di galeri');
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

test('responsif V5: komposisi web di HP (360–959px) dengan ukuran fluid, tanpa luapan, katalog 2/3 kolom, input 16px, svh, safe-area', () => {
  const css = readPublic('css/style.css');
  assert.match(css, /^html\{[^}]*overflow-x:clip\}/m, 'html juga clip: slide-in yang belum masuk tidak melebarkan layout viewport HP');
  assert.match(css, /\.v3 \.home-catalog-grid\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\);/, '2 kolom di bawah 360px');
  assert.match(css, /@media \(min-width:520px\)\{\n {2}\.v3 \.home-catalog-grid\{grid-template-columns:repeat\(3,minmax\(0,1fr\)\)\}/, '3 kolom mulai 520px, 2 kolom di bawahnya');
  for (const first of ['.v3 .v3-hero-grid{grid-template-columns:minmax(0,5fr)', '.v3 .v3-story-body{display:grid', '.v3 .detail-shell{grid-template-columns:repeat(12', '.v3 .v3-facts-section .content-wrap{display:grid', '.v3 .gallery-wall{columns:3}', '.v3 .footer-top{grid-template-columns:repeat(12']) {
    assert.ok(css.includes('@media (min-width:360px){\n  ' + first), `${first}: komposisi web mulai 360px`);
  }
  const fluid = css.match(/@media \(min-width:360px\) and \(max-width:959\.98px\)\{([^]*?)\n\}\n/)?.[1] || '';
  assert.ok(fluid.length > 2000, 'blok ukuran fluid 360–959px ada');
  for (const sel of ['.v3 .v3-hero h1{font-size:clamp(', '.v3 .card-data h3{font-size:clamp(', '.v3 .v3-story-step h3{font-size:clamp(', '.v3 .detail-info h1{margin-bottom:clamp(8px,2vw,20px);font-size:clamp(']) assert.ok(fluid.includes(sel), `${sel}… fluid`);
  const hero = fluid.match(/\.v3 \.v3-hero-float\{height:min\(clamp\(200px,54vw,440px\),56svh\)/);
  assert.ok(hero, 'tinggi hero mengikuti lebar layar');
  assert.match(css, /\.v3 \.home-sort select\{[^}]*font:500 16px/, 'select urut 16px (cegah zoom iOS)');
  assert.match(css, /\.v3 \.nav-main a\{[^}]*min-width:44px;min-height:44px/, 'tautan navbar ≥44×44');
  assert.match(css, /@media \(max-width:959\.98px\)\{\n {2}\.v3-menu-open/, 'navbar tetap hamburger di bawah 960px');
  assert.doesNotMatch(css, /\d(\.\d+)?vh\b/, 'style.css memakai svh/dvh, bukan vh');
  assert.match(css, /\.v3 \.quiz-bar\{[^}]*env\(safe-area-inset-bottom\)/);
  assert.match(css, /\.v3 \.buy-bar\{[^}]*env\(safe-area-inset-bottom\)/);
  assert.doesNotMatch(css, /@media \(min-width:360px\)\{\n {2}\.v3 \.(checkout-layout|form-grid|rent-request|v3-guide-layout|quiz-photos)/, 'form, kuis, dan panduan padat teks tetap vertikal');
  assert.match(readPublic('admin-panel.css'), /\.admin-app input:not\(\[type=file\]\)[^{]*\{font-size:16px\}/, 'input admin 16px');
});
