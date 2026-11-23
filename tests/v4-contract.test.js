import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { bacaPublik } from './helpers/baca-publik.js';

// Kontrak tampilan publik. Sejak redesign "Flash Diary" (branch redesign-claude) bagian CSS mengikuti desain baru:
// bilah navigasi menempel, mobile-first (HP bertumpuk, bukan komposisi desktop yang dikecilkan), kartu bisa diklik penuh.
// Kontrak markup, JS efek, aksesibilitas, dan data tetap sama dengan V4/V5.
const publicDir = new URL('../public/', import.meta.url);
const readPublic = (name) => bacaPublik(name, publicDir);
const pages = [
  'index.html',
  'shop.html',
  'camera.html',
  'checkout.html',
  'rent.html',
  'gallery.html',
  'guide.html'
];

test('navbar: atribut aksesibilitas wajib, urutan DOM = urutan visual, bilah menempel dan menu HP lembar penuh', () => {
  for (const name of pages) {
    const html = readPublic(name);
    const nav = html.match(/<header class="navbar" id="siteTop">([^]*?)<\/header>/)?.[1];
    assert.ok(nav, `${name}: navbar tidak ditemukan`);
    assert.match(
      nav,
      /<button aria-controls="mainNav" aria-expanded="false" aria-label="Buka menu" class="nav-menu-toggle" data-mobile-toggle="" type="button">/,
      `${name}: tombol menu`
    );
    assert.match(
      nav,
      /<nav aria-label="Navigasi utama" class="nav-main" id="mainNav">/,
      `${name}: nav utama`
    );
    assert.match(
      nav,
      /<a aria-label="yungroll — beranda" class="wordmark" href="index\.html">yungroll</,
      `${name}: wordmark huruf kecil`
    );
    assert.match(
      nav,
      /<button aria-label="Buka pencarian" class="search-button" data-search-open="" type="button">/,
      `${name}: tombol cari`
    );
    const order = ['class="wordmark"', 'id="mainNav"', 'data-search-open', 'data-mobile-toggle'].map((s) =>
      nav.indexOf(s)
    );
    assert.deepEqual(
      [...order].sort((a, b) => a - b),
      order,
      `${name}: urutan tab harus wordmark → tautan → cari → menu`
    );
    assert.doesNotMatch(nav, /wordmark-star|✳/, `${name}: tanpa bintang pada logo`);
    assert.match(
      nav,
      /<a[^>]*href="shop\.html">Catalog<\/a><a[^>]*href="rent\.html">Rental<\/a><a[^>]*href="gallery\.html">Gallery<\/a><a[^>]*href="guide\.html">Guide<\/a>/,
      `${name}: menu berbahasa Inggris`
    );
    assert.match(
      html,
      /<dialog aria-label="Cari kamera" class="search-modal" id="site-search">/,
      `${name}: dialog cari`
    );
  }
  const css = readPublic('css/style.css');
  assert.match(
    css,
    /\.v3 \.navbar\{position:sticky;top:0;[^}]*background:var\(--bg\)/,
    'bilah menempel berlatar solid (tanpa blur)'
  );
  assert.match(
    css,
    /\.v3 \.navbar\.is-compact\{border-bottom-color:var\(--line\)\}/,
    'garis bawah muncul setelah scroll'
  );
  assert.match(
    css,
    /@media \(max-width:959\.98px\)\{\.v3 \.nav-main\{position:fixed;inset:0;/,
    'menu HP: lembar penuh layar'
  );
});

test('hero: copy rata kiri, CTA utama + rekomendasi; kanan lima foto melayang otomatis, tanpa kotak/keterangan, tak interaktif', () => {
  const html = readPublic('index.html');
  const hero = html.match(/<section aria-labelledby="heroTitle"[^]*?<\/section>/)?.[0] || '';
  assert.match(hero, /<h1 class="v3-display v3-enter" id="heroTitle">Choose Your Own Vibes<\/h1>/);
  assert.match(
    hero,
    /<p class="v3-hero-sub v3-enter">Kami kurasi digicam bekas berkualitas, sesuai gaya kamu\.<\/p>/,
    'teks hero direvisi pemilik (2026-11-06): judul Inggris, deskripsi Indonesia tanpa campur bahasa'
  );
  assert.match(
    hero,
    /<a class="v3-btn v3-btn-primary" href="shop\.html">Browse collection <span aria-hidden="true" class="v3-arrow">[^<]+<\/span><\/a><button class="v3-btn v3-btn-ghost" data-quiz-open="" type="button">Get a recommendation<\/button>/,
    'CTA utama berpanah + CTA kedua membuka kuis'
  );
  assert.doesNotMatch(
    hero,
    /v3-hero-points|v3-hero-usp|v3-hero-panel|v3-hero-reel|v3-reel|figcaption|v3-hero-note/,
    'tanpa daftar poin (keputusan pemilik 2026-11-01), kamera lama, kartu bersampul, keterangan, dan catatan'
  );
  const float = hero.match(
    /<div aria-hidden="true" class="v3-hero-float" data-hero-float="" inert="">[^]*?<\/figure><\/div>/
  )?.[0];
  assert.ok(float, 'panel aria-hidden + inert');
  const cards = float.match(/<figure class="v3-float-card" data-pos="(center|next|prev|off)"/g) || [];
  assert.equal(cards.length, 5, 'lima foto');
  assert.deepEqual(
    cards.map((c) => c.match(/data-pos="(\w+)"/)[1]),
    ['center', 'next', 'off', 'off', 'prev'],
    'posisi awal coverflow'
  );
  assert.doesNotMatch(float, /<(button|a)\b|tabindex/, 'tanpa tombol, tautan, atau tab stop');
  assert.doesNotMatch(float, /\ssrc=/, 'tanpa foto bawaan: diisi acak oleh JS (tidak berkedip foto tetap)');
  const css = readPublic('css/style.css');
  assert.match(css, /\.v3 \.v3-hero-copy\{[^}]*align-items:flex-start;text-align:left/, 'copy rata kiri');
  assert.match(
    css,
    /\.v3 \.v3-hero-cta \.v3-btn\{[^}]*min-height:(5[6-9]|[6-9]\d)px;[^}]*font:700/,
    'CTA hero ≥56px dan tebal'
  );
  const card = css.match(/\.v3 \.v3-float-card\{[^}]*\}/)[0];
  assert.doesNotMatch(card, /border:|box-shadow/, 'foto tanpa bingkai dan bayangan');
  assert.match(card, /transition:transform [\d]+ms [^,]*,opacity /, 'pergeseran hanya transform + opacity');
  for (const pos of ['center', 'prev', 'next'])
    assert.match(css, new RegExp(`\\.v3 \\.v3-float-card\\[data-pos="${pos}"\\]\\{`), `posisi ${pos}`);
  assert.match(css, /\[data-pos="prev"\]\{[^}]*rotate\(-6deg\) scale\(\.76\)/);
  assert.match(
    css,
    /\.v3 \.v3-float-bob\{[^}]*animation:v3-bob [\d.]+s ease-in-out infinite alternate/,
    'melayang bolak-balik di lapisan dalam'
  );
  const bob = css.match(/@keyframes v3-bob\{([^]*?)\}\}/)?.[1];
  assert.ok(bob && !/transform|top|left|margin|width|height/.test(bob), 'melayang hanya lewat translate');
  for (const px of bob.match(/-?[\d.]+px/g))
    assert.ok(Math.abs(parseFloat(px)) <= 8, `gerak maks 8px, didapat ${px}`);
  assert.match(css, /\.v3 \.v3-hero\.is-paused \.v3-float-bob\{animation-play-state:paused\}/);
  assert.match(
    css,
    /\.v3-js \.v3 \.v3-hero-float:not\(\.is-ready\) \.v3-float-card\{opacity:0\}/,
    'slide-in: keadaan awal hanya bila JS aktif'
  );
  for (const pos of ['center', 'prev', 'next'])
    assert.match(
      css,
      new RegExp(
        `\\.v3-hero-float:not\\(\\.is-ready\\) \\.v3-float-card\\[data-pos="${pos}"\\]\\{transform:`
      ),
      `slide-in posisi awal ${pos}`
    );
  assert.match(
    css,
    /\.v3 \.v3-hero-float\{position:relative;height:min\(\d+vw,\d+px\)/,
    'HP: tinggi foto mengikuti lebar layar dan dibatasi'
  );
  assert.match(
    css,
    /prefers-reduced-motion:reduce\)\{[^]*?\.v3 \*,\.v3 \*::before,\.v3 \*::after\{animation:none!important;transition:none!important/,
    'reduced motion mematikan animasi dan transisi'
  );
  const js = readPublic('js/effects/hero-float.js');
  assert.match(js, /pickHeroPhotos\(\)/, 'foto diacak per kategori tiap muat halaman');
  assert.doesNotMatch(js, /YR_PRODUCTS/, 'tidak lagi tergantung data unit');
  assert.match(js, /classList\.add\('is-ready'\)/, 'slide-in dipicu is-ready');
  assert.match(js, /IntersectionObserver/, 'dijeda saat di luar layar');
  assert.match(js, /visibilitychange/, 'dijeda saat tab tersembunyi');
  assert.match(js, /motionOk\(\)/, 'reduced motion: tidak berputar');
  assert.match(js, /4000/, 'ganti tiap 4 detik');
  assert.doesNotMatch(js, /innerHTML/, 'tanpa innerHTML');
});

test('urutan beranda: hero → katalog → galeri → rental; hanya galeri berpita gelap; tanpa keterangan tertulis di gambar', () => {
  const html = readPublic('index.html');
  const order = [
    'aria-labelledby="heroTitle"',
    'id="homeCatalog"',
    'aria-labelledby="galleryTitle"',
    'aria-labelledby="rentalTitle"'
  ].map((m) => html.indexOf(m));
  assert.ok(
    order.every((n) => n > 0),
    'semua seksi ada'
  );
  assert.deepEqual(
    [...order].sort((x, y) => x - y),
    order,
    'urutan hero, katalog, galeri, rental'
  );
  const gal = html.match(/<section aria-labelledby="galleryTitle"[^]*?<\/section>/)[0];
  assert.doesNotMatch(
    gal,
    /carousel-caption|carousel-note|data-label|ASET DEMO/,
    'galeri beranda tanpa caption/catatan'
  );
  const main = html.match(/<main>([^]*)<\/main>/)[1];
  assert.equal(
    (main.match(/<section[^>]*v3-band-dark/g) || []).length,
    1,
    'satu pita gelap di beranda (galeri); rental terang/kartu'
  );
  const app = readPublic('js/app.js');
  const wall = app.match(/const wall = [\s\S]*?\n  \/\/ =====/)[0];
  assert.doesNotMatch(wall, /figcaption/, 'tembok galeri tanpa figcaption');
  assert.doesNotMatch(app, /HASIL FOTO|<span>0\$\{i\+1\} — /, 'foto detail unit tanpa label teks');
  const gallery = readPublic('gallery.html');
  assert.doesNotMatch(gallery, /lightbox-caption|data-gl-caption/, 'lightbox galeri tanpa caption');
  assert.doesNotMatch(readPublic('js/effects/gallery-lightbox.js'), /contoh foto`|boxCaption/);
  assert.doesNotMatch(html, /v3-stage-tag/, 'foto kamera rental tanpa label teks');
  for (const sel of [
    'v3-hero-note',
    'v3-carousel-caption',
    'v3-carousel-note',
    'lightbox-caption',
    'gallery-cell figcaption',
    'v3-stage-tag'
  ])
    assert.ok(!readPublic('css/style.css').includes(sel), `CSS ${sel} dihapus`);
});

test('galeri beranda: pita gelap, tiga foto tanpa panah/titik, tombol bergaris ke gallery.html, tombol Jeda', () => {
  const html = readPublic('index.html');
  const gal = html.match(/<section aria-labelledby="galleryTitle"[^]*?<\/section>/)?.[0] || '';
  assert.match(gal, /class="v3-section v3-band-dark v3-home-gallery"/);
  assert.doesNotMatch(gal, /data-gallery-(prev|next)|data-carousel-dots/, 'tanpa panah dan titik');
  assert.match(
    gal,
    /<a class="v3-box-btn" href="gallery\.html">Explore more gallery <span aria-hidden="true" class="v3-arrow">→<\/span><\/a>/
  );
  assert.match(
    gal,
    /<button aria-pressed="false" class="v3-carousel-toggle" data-carousel-toggle="" hidden="" type="button">Jeda<\/button>/,
    'tombol jeda tetap ada (WCAG 2.2.2)'
  );
  const css = readPublic('css/style.css');
  assert.match(css, /\.v3 \.v3-home-gallery\{padding-block:clamp\(/);
  assert.match(
    css,
    /\.v3 \.v3-cslide\[data-pos="prev"\],\.v3 \.v3-cslide\[data-pos="next"\]\{opacity:\.\d+;scale:\.\d+\}/,
    'samping kecil dan pudar'
  );
  assert.match(
    css,
    /\.v3 \.v3-box-btn\{[^}]*min-height:48px;[^}]*border:1\.5px solid currentColor;border-radius:999px/,
    'tombol bergaris berbentuk pil, ≥48px'
  );
  const js = readPublic('js/effects/home-carousel.js');
  assert.match(js, /2000/, 'ganti tiap 2 detik (permintaan pemilik 2026-11-05)');
  assert.match(js, /motionOk\(\)/);
  assert.match(js, /IntersectionObserver/);
  assert.match(js, /visibilitychange/);
  assert.doesNotMatch(
    readPublic('js/effects/slide-in.js'),
    /\.v3-carousel/,
    'slide-in tidak bentrok dengan translate carousel'
  );
});

test('kartu produk: panggung foto seragam (contain), badge status Inggris bertitik warna, satu tautan "View details" yang membuat seluruh kartu bisa diklik', () => {
  const js = readPublic('js/app.js');
  const card = js.match(/const productCard = \(p\) =>\s*`([^`]*)`/)?.[1];
  assert.ok(card, 'template productCard ada');
  assert.equal(
    (card.match(/href="camera\.html\?id=\$\{encodeURIComponent\(p\.id\)\}"/g) || []).length,
    2,
    'foto dan tombol menaut ke camera.html?id=...'
  );
  assert.match(
    card,
    /<a class="item-art" href="[^"]+" tabindex="-1" aria-hidden="true"><img [^>]*alt=""><\/a>/,
    'tautan foto disembunyikan dari pembaca layar dan urutan tab'
  );
  assert.match(
    card,
    /<span class="state-label" data-status="\$\{esc\(p\.status\)\}">\$\{p\.status === 'Ready' \? 'Ready' : p\.status === 'Sold' \? 'Sold' : 'On hold'\}<\/span>/,
    'status Ready / On hold / Sold, data-status tetap'
  );
  assert.match(
    card,
    /<a class="v3-box-btn card-cta" href="[^"]+">View details<span class="visually-hidden"> \$\{esc\(p\.brand\)\} \$\{esc\(p\.model\)\}<\/span><\/a>/,
    'tautan dengan nama unit untuk pembaca layar'
  );
  assert.doesNotMatch(card, /<a [^>]*><h3>/, 'judul bukan tautan kedua');
  assert.match(js, /function mountProducts\(node, arr\) \{\s*if \(node\) node\.innerHTML = arr\.map\(productCard\)/);
  const css = readPublic('css/style.css');
  assert.match(css, /\.v3 \.item-card\{position:relative;/, 'kartu menjadi acuan tautan penuh');
  assert.match(
    css,
    /\.v3 \.item-art\{[^}]*aspect-ratio:1\/1;[^}]*background:var\(--stage\)/,
    'panggung foto seragam'
  );
  assert.match(
    css,
    /\.v3 \.item-art img\{position:absolute;[^}]*object-fit:contain;object-position:50% 50%/,
    'foto contain rata tengah'
  );
  assert.match(
    css,
    /\.v3 \.card-data \.card-cta::after\{content:"";position:absolute;inset:0;/,
    'seluruh kartu bisa diklik (area sentuh besar di HP)'
  );
  assert.match(
    css,
    /\.v3 \.item-card:has\(\.card-cta:focus-visible\)\{outline:/,
    'fokus keyboard terlihat di seluruh kartu'
  );
  assert.match(
    css,
    /\.v3 \.state-label\{position:absolute;[^}]*pointer-events:none\}/,
    'badge tidak menghalangi klik'
  );
  for (const [status, token] of [
    ['On hold', 'hold'],
    ['Sold', 'sold']
  ])
    assert.match(
      css,
      new RegExp(
        `\\.v3 \\.state-label\\[data-status="${status}"\\]::before\\{background:var\\(--${token}\\)\\}`
      )
    );
  for (const [page, re] of [
    ['index.html', /class="v3-section" id="homeCatalog"/],
    ['shop.html', /class="v3-section v3-catalog page-catalog"/]
  ])
    assert.match(readPublic(page), re, `${page}: seksi katalog berlatar putih`);
});

// Kontras WCAG: teks putih di atas warna status/aksen, dan teks abu-abu di atas putih.
test('kontras token: ≥ 4,5:1 untuk teks putih di atas aksen/status dan teks abu-abu di atas putih', () => {
  const css = readPublic('css/style.css');
  const lum = (hex) => {
    const c = hex.match(/\w\w/g).map((h) => {
      const v = parseInt(h, 16) / 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  for (const name of ['ok', 'hold', 'muted-strong', 'muted', 'accent', 'accent-strong']) {
    const hex = css.match(new RegExp(`--${name}:#([0-9A-Fa-f]{6})`))[1];
    const ratio = 1.05 / (lum(hex) + 0.05);
    assert.ok(ratio >= 4.5, `--${name} #${hex}: kontras ${ratio.toFixed(2)}`);
  }
});

// Dimensi JPEG dibaca dari segmen SOF.
const jpegSize = (buf) => {
  for (let i = 2; i < buf.length; ) {
    if (buf[i] !== 0xff) {
      i++;
      continue;
    }
    const m = buf[i + 1];
    if (m >= 0xc0 && m <= 0xc3) return [buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5)];
    i += 2 + buf.readUInt16BE(i + 2);
  }
  return null;
};

test('foto contoh hasil jepretan: galeri dan seed merujuk berkas yang ada, dimensi cocok, nama lolos validasi', () => {
  const js = readPublic('js/app.js');
  const list = [
    ...js.matchAll(/\{\s*f: '(photos\/[a-z0-9-]+\.jpeg)',\s*w: (\d+),\s*h: (\d+),\s*label: '([^']+)',\s*alt: '([^']+)'\s*\}/g)
  ];
  assert.equal(list.length, 23, '23 foto di galeri');
  for (const [, file, w, h, label, alt] of list) {
    const size = jpegSize(readFileSync(new URL(`assets/${file}`, publicDir)));
    assert.deepEqual(
      size,
      [Number(w), Number(h)],
      `${file}: dimensi di app.js harus sama dengan berkas (agar tanpa layout shift)`
    );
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
  assert.doesNotMatch(
    sql,
    /photo-(coast|sunset|street|flower|portrait)\.svg/,
    'seed SQL tidak lagi memakai SVG demo untuk contoh foto'
  );
});

test('filter merek/warna tanpa pil status, rental berkalender + pengajuan WhatsApp, kepala halaman terang, font judul serif', () => {
  for (const [page, ids] of [
    ['shop.html', ['shopBrandPills', 'shopColorPills']],
    ['index.html', ['homeBrandPills', 'homeColorPills']]
  ]) {
    const html = readPublic(page);
    for (const id of ids) assert.ok(html.includes(`id="${id}"`), `${page}: ${id}`);
    assert.doesNotMatch(
      html,
      /data-(shop|home|rent)-status/,
      `${page}: pil status Tersedia/On hold/Terjual dihapus`
    );
  }
  const rent = readPublic('rent.html');
  assert.doesNotMatch(
    rent,
    /id="rentBrandPills"|id="rentalSearch"/,
    'rent.html: tanpa filter merek/pencarian, katalog rental tampil polos'
  );
  assert.ok(
    rent.indexOf('id="rentCal"') < rent.indexOf('id="rentForm"'),
    'kalender dulu, formulir sesudahnya'
  );
  assert.match(rent, /Rental for Yogyakarta!/);
  const js = readPublic('js/rent-request.js');
  assert.match(js, /wa\.me/, 'pengajuan lewat tautan WhatsApp');
  assert.doesNotMatch(
    js,
    /fetch\(|XMLHttpRequest|sendBeacon/,
    'rental tetap informatif: tanpa kirim ke server'
  );
  const css = readPublic('css/style.css');
  assert.doesNotMatch(css, /yellow/, 'tanpa aksen kuning');
  assert.doesNotMatch(css, /\.v3::before\{content:""[^}]*position:fixed/, 'tanpa latar titik');
  assert.match(css, /\.v3 \.v3-page-head\{[^}]*background:var\(--bg\)/, 'judul halaman dalam terang');
  assert.match(css, /--display-font:"Instrument Serif"/, 'font judul serif');
  assert.ok(
    !/\.v3 \.home-catalog-grid>\.item-card:first-child:nth-last-child/.test(css),
    'tanpa kartu unggulan: semua kartu sama besar'
  );
});

test('efek tampilan: tidak ada $( tunggal yang dipanggil seperti daftar (bug $$ → $ yang mematikan seluruh efek)', () => {
  for (const f of readdirSync(new URL('js/effects/', publicDir)).filter((n) => n.endsWith('.js'))) {
    const js = readFileSync(new URL(`js/effects/${f}`, publicDir), 'utf8');
    assert.doesNotMatch(js, /(?<![$\w])\$\([^)]*\)\.forEach|\[\.\.\.\$\(/, `${f}: $( dipakai sebagai daftar`);
  }
});

test('responsif mobile-first: HP bertumpuk (bukan desktop dikecilkan), huruf ≥12px, area sentuh 44px, input 16px, svh, safe-area', () => {
  const css = readPublic('css/style.css');
  const base = readPublic('css/base.css');
  assert.match(
    css,
    /[\s}\/]html\{[^}]*overflow-x:clip\}/,
    'html juga clip: slide-in yang belum masuk tidak melebarkan layout viewport HP'
  );
  assert.doesNotMatch(
    css,
    /@media \(min-width:360px\)/,
    'tanpa komposisi desktop yang dipaksakan mulai 360px'
  );
  assert.doesNotMatch(
    css,
    /@media \(max-width:\d+(\.\d+)?px\)\{\.v3 \.v3-hero/,
    'aturan dasar = HP; layar lebar lewat min-width'
  );
  assert.match(
    css,
    /\.v3 \.home-catalog-grid\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\);/,
    'katalog 2 kolom di HP'
  );
  assert.match(
    css,
    /@media \(min-width:720px\)\{\.v3 \.home-catalog-grid\{grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/,
    '3 kolom mulai 720px'
  );
  for (const sel of [
    '.v3 .v3-hero-grid{',
    '.v3 .detail-shell{',
    '.v3 .checkout-layout{',
    '.v3 .v3-guide-layout{',
    '.v3 .rent-request{'
  ]) {
    const start = css.indexOf(sel);
    const cols = css.slice(start, css.indexOf('}', start)).match(/grid-template-columns:([^;}]*)/)?.[1];
    assert.ok(!cols || cols === 'minmax(0,1fr)', `${sel} satu kolom di HP, didapat ${cols}`);
  }
  assert.match(
    css,
    /@media \(min-width:960px\)\{[^]*?\.v3 \.v3-hero-grid\{grid-template-columns:minmax\(0,5fr\) minmax\(0,7fr\)/,
    'hero dua kolom mulai 960px'
  );
  for (const m of css.matchAll(/font(?:-size)?:\s*(?:\d{3}\s+)?(-?\d+(?:\.\d+)?)px/g)) {
    const px = Number(m[1]);
    assert.ok(px === 0 || px >= 12, `ukuran huruf ${px}px terlalu kecil: ${m[0]}`);
  }
  for (const m of css.matchAll(/font(?:-size)?:[^;}]*clamp\((\d+(?:\.\d+)?)px/g))
    assert.ok(Number(m[1]) >= 12, `clamp huruf minimal ${m[1]}px`);
  assert.match(css, /\.v3 \.pill,\.v3 \.filter-more\{[^}]*min-height:40px/);
  assert.match(
    css,
    /\.v3 \.pill::after,\.v3 \.filter-more::after\{content:"";position:absolute;inset:-2px 0\}/,
    'pil 40px + 2×2px = area sentuh 44px'
  );
  assert.match(css, /\.v3 \.home-sort select\{[^}]*font:500 16px/, 'select urut 16px (cegah zoom iOS)');
  assert.match(
    css,
    /\.v3 \.checkout-panel input:not\(\[type="?radio"?\]\):not\(\[type="?checkbox"?\]\),[^{]*\{[^}]*min-height:52px;[^}]*font:400 16px/,
    'kolom form 16px, tinggi 52px'
  );
  assert.match(css, /\.v3 \.nav-main a\{[^}]*min-width:44px;min-height:44px/, 'tautan navbar desktop ≥44×44');
  assert.match(
    css,
    /\.v3 \.filter-pills\{display:flex;flex-wrap:nowrap;[^}]*overflow-x:auto/,
    'pil filter HP satu baris yang bisa digeser'
  );
  assert.doesNotMatch(css, /\d(\.\d+)?vh\b/, 'style.css memakai svh/dvh, bukan vh');
  assert.match(css, /\.v3 \.quiz-bar\{[^}]*env\(safe-area-inset-bottom\)/);
  assert.match(css, /\.v3 \.buy-bar\{[^}]*env\(safe-area-inset-bottom\)/);
  assert.doesNotMatch(base, /@media\s*\(max-width/, 'base.css tanpa aturan HP lama yang bocor');
  assert.match(
    readPublic('admin-panel.css'),
    /\.admin-app input:not\(\[type="?file"?\]\)[^{]*\{font-size:16px\}/,
    'input admin 16px'
  );
});
