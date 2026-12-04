import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { bacaPublik } from './helpers/baca-publik.js';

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

test('halaman publik v3 tetap memuat data.js dinamis dan aset v3 dengan urutan benar', () => {
  for (const name of pages) {
    const html = readPublic(name);
    assert.match(html, /<body class="v3"[^>]*data-theme="v3"/, `${name}: body harus v3`);
    assert.doesNotMatch(html, /data-shared/, `${name}: data-shared mengaktifkan tema lama`);
    // /data.js dibuat worker (run_worker_first); tanpa tag ini katalog, detail, dan checkout kosong.
    assert.match(
      html,
      /<script src="data\.js"><\/script><script src="js\/app\.js"><\/script><script src="js\/effects\/main\.js" type="module"><\/script>/,
      `${name}: urutan skrip data.js → js/app.js → js/effects/main.js`
    );
    assert.ok(
      html.indexOf('href="css/base.css"') < html.indexOf('href="css/style.css"'),
      `${name}: style.css dimuat setelah base.css`
    );
    assert.doesNotMatch(html, /v2\.css|motion\.css|motion\.js/, `${name}: lapisan lama tidak dimuat`);
  }
});

test('CSS dan HTML publik tanpa gradient, blur, atau backdrop-filter', () => {
  const files = [
    ...readdirSync(publicDir).filter((f) => /\.html$/.test(f) && !f.startsWith('admin')),
    ...readdirSync(new URL('css/', publicDir)).map((f) => `css/${f}`)
  ];
  for (const name of files) {
    const text = readPublic(name);
    assert.doesNotMatch(text, /gradient/i, `${name}: gradient dilarang`);
    assert.doesNotMatch(text, /backdrop-filter|blur\(/i, `${name}: blur dilarang`);
  }
});

test('halaman admin tidak memuat lapisan tampilan publik', () => {
  for (const name of ['admin.html', 'admin-login.html']) {
    const html = readPublic(name);
    assert.doesNotMatch(
      html,
      /css\/style\.css|css\/base\.css|js\/effects\/|js\/app\.js/,
      `${name}: admin memakai admin-panel.css saja`
    );
  }
});

test('kuis "Which result do you like?": tidak tampil otomatis, hanya dibuka dari tombol rekomendasi, bisa ditutup, tetap di halaman yang sama', () => {
  const html = readPublic('index.html');
  assert.doesNotMatch(html, /id="intro"/, 'carousel berkotak lama dihapus');
  assert.doesNotMatch(html, /intro-flag\.js/, 'tanpa skrip pembuka di head');
  assert.ok(!readdirSync(new URL('js/', publicDir)).includes('intro-flag.js'), 'intro-flag.js dihapus');
  const js = readPublic('js/quiz.js');
  assert.doesNotMatch(js, /\bopen\(\);|sessionStorage|intro-on/, 'tanpa buka otomatis atau penanda sesi');
  assert.match(js, /closest\('\[data-quiz-open\]'\)[^]*open\(t\)/, 'hanya dibuka dari [data-quiz-open]');
  assert.match(js, /button\('quiz-skip', 'Close', close\)/, 'tombol tutup');
  assert.match(
    js,
    /setBar\(\{ label: 'Done', onBack: stepPick, onNext: close \}\)/,
    'setelah rekomendasi cukup menutup kuis, tanpa pindah halaman'
  );
  assert.doesNotMatch(js, /location\.href/, 'kuis tidak memindahkan halaman');
  assert.doesNotMatch(
    readPublic('css/style.css'),
    /intro-on|yr-unhide/,
    'CSS penyembunyi beranda saat pembuka dihapus'
  );
  assert.doesNotMatch(
    js,
    /.label[^;]*textContent|quiz-photo-label/,
    'keterangan foto tidak ditampilkan ke pengunjung'
  );
  const css = readPublic('css/style.css');
  assert.match(css, /.v3 .quiz-photo.is-sliding{animation:quiz-in/, 'foto masuk dari kiri/kanan');
  assert.match(
    css,
    /prefers-reduced-motion:reduce\)\{[^]*animation:none!important/,
    'reduced motion mematikan animasi'
  );
  assert.doesNotMatch(readPublic('camera.html'), /id="intro"/);
});

test('detail kamera: bar beli dan unit lain tersedia tanpa mengubah tautan checkout', () => {
  assert.match(readPublic('camera.html'), /id="moreUnits"/);
  const js = readPublic('js/effects/buy-bar.js');
  assert.match(js, /buy-bar/);
  assert.match(js, /cta\.getAttribute\('href'\)/, 'tautan checkout disalin dari tombol asli');
});

test('efek tampilan: main.js mengimpor setiap file fitur di js/effects/ dan semua import lokal ada', () => {
  const files = readdirSync(new URL('js/effects/', publicDir)).filter((f) => f.endsWith('.js'));
  const main = readPublic('js/effects/main.js');
  for (const f of files.filter((n) => n !== 'main.js'))
    assert.ok(main.includes(`'./${f}'`), `${f}: belum diimpor main.js`);
  for (const f of files) {
    for (const m of readPublic(`js/effects/${f}`).matchAll(/from '\.\/([\w-]+\.js)'/g))
      assert.ok(files.includes(m[1]), `${f}: import ${m[1]} tidak ada`);
  }
});

test('kuis: dimuat sebagai modul di beranda dan katalog, tanpa request jaringan, dibuka dari tombol rekomendasi di hero dan katalog', () => {
  const html = readPublic('index.html');
  assert.match(html, /<script src="js\/quiz\.js" type="module"><\/script>/);
  assert.match(
    html,
    /class="v3-btn v3-btn-ghost[^"]*" data-quiz-open=""[^>]*>Get a recommendation</,
    'beranda: tombol rekomendasi ada di kepala katalog (dekat tempat pengunjung memilih), bukan di hero'
  );
  const shop = readPublic('shop.html');
  assert.match(shop, /<script src="js\/quiz\.js" type="module"><\/script>/);
  assert.match(shop, /data-quiz-open[^>]*>Get a recommendation</);
  assert.equal(
    (html.match(/class="v3-btn v3-btn-primary"/g) || []).filter(Boolean).length,
    1,
    'satu CTA merah di hero'
  );
  assert.doesNotMatch(
    readPublic('js/quiz.js'),
    /fetch\(|XMLHttpRequest|sendBeacon/,
    'jawaban kuis tidak boleh dikirim ke server'
  );
  assert.doesNotMatch(readPublic('js/quiz.js'), /innerHTML/, 'isi kuis dibuat lewat DOM, bukan innerHTML');
});
