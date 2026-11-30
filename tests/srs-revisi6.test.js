// Kontrak SRS Revisi 6 (teks sumber, tanpa layanan live): pembelian wajib login Google, dan hanya Model (data/store.js)
// yang mengakses database pada alur pembelian (class diagram P-004) dan kelola katalog (class diagram YGR-002).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as store from '../src/data/store.js';
import { EMAIL_RE, NAME_RE, PHONE_RE } from '../src/core.js';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const api = read('src/routes/api.js');

// Potongan satu rute dari pencocokan path sampai komentar rute berikutnya.
const rute = (mulai, akhir) => api.slice(api.indexOf(mulai), api.indexOf(akhir));

test('ongkir dan checkout wajib login: requireVisitor dengan CSRF dipanggil sebelum body dibaca', () => {
  for (const [mulai, akhir] of [
    ["path === '/api/shipping/rates'", '// Langkah 2 checkout'],
    ["path === '/api/midtrans/create-checkout'", '// Webhook dari Midtrans']
  ]) {
    const r = rute(mulai, akhir);
    const login = r.indexOf('requireVisitor(req, env, true)');
    assert.ok(login > 0, mulai + ': wajib requireVisitor(req, env, true)');
    assert.ok(login < r.indexOf('readJSON(req)'), mulai + ': login dicek sebelum body dibaca');
  }
  assert.match(api, /visitorId: visitor\.visitor_id/, 'order baru selalu tertaut ke akun Pembeli');
});

test('hanya Model yang mengakses database pada controller pembelian dan layanan luar', () => {
  for (const f of [
    'src/routes/api.js',
    'src/routes/pembayaran.js',
    'src/integrations/midtrans.js',
    'src/integrations/email.js'
  ])
    assert.doesNotMatch(read(f), /env\.DB|env\.PHOTOS/, f + ' tidak boleh query database atau R2 langsung');
  const admin = read('src/routes/admin.js');
  assert.doesNotMatch(
    admin,
    /DELETE FROM cameras|PHOTOS\.put/,
    'hapus kamera dan simpan foto lewat CameraModel'
  );
  assert.doesNotMatch(admin, /FROM orders WHERE order_id/, 'ambil order lewat OrderModel.getOrder');
});

test('function Model sesuai class diagram SRS Revisi 6', () => {
  const order = ['isHeld', 'saveQuote', 'useQuote', 'createOrder', 'getOrder', 'updatePayment'];
  const receipt = ['claimReceipt', 'updateReceipt', 'orderPublic'];
  const camera = [
    'listProducts',
    'getProduct',
    'validatePhotoRefs',
    'updateProduct',
    'savePhoto',
    'deleteProduct'
  ];
  for (const f of [...order, ...receipt, ...camera])
    assert.equal(typeof store[f], 'function', 'data/store.js wajib mengekspor ' + f + '()');
});

test('halaman checkout mengirim token CSRF Pembeli dan mengunci formulir untuk tamu', () => {
  const app = read('public/js/app.js');
  assert.equal(
    (app.match(/'x-visitor-csrf': visitorCsrf/g) || []).length,
    2,
    'header CSRF Pembeli dikirim pada ongkir dan bayar'
  );
  assert.match(app, /Masuk dengan Google dulu untuk membeli unit ini\./);
  assert.doesNotMatch(app + read('public/js/orders.js'), /tetap bisa membeli tanpa akun/);
});

test('validasi isian checkout di browser memakai pola yang sama dengan server: nama huruf, nomor angka, email wajib @', () => {
  const app = read('public/js/app.js');
  // Pola di browser diambil dari teks sumber lalu dibandingkan dengan pola yang diekspor core.js (satu aturan, dua tempat).
  const ambil = (nama) => {
    const mulai = app.indexOf(nama + ' =');
    const potong = app.slice(app.indexOf('/', mulai), app.indexOf('\n', app.indexOf('/', mulai)));
    return potong.replace(/[,;]\s*$/, '');
  };
  assert.equal(ambil('NAME_RE'), String(NAME_RE));
  assert.equal(ambil('PHONE_RE'), String(PHONE_RE));
  assert.equal(ambil('EMAIL_RE'), String(EMAIL_RE));
  assert.match(app, /Email harus memakai @/);
  assert.match(app, /Konfirmasi email harus sama dengan email di atas/);
  assert.match(app, /replace\(\/\\D\/g, ''\)/, 'nomor WhatsApp membuang karakter bukan angka saat mengetik');
  const html = read('public/checkout.html');
  assert.match(html, /inputmode="numeric"[\s\S]*?name="phone"/);
  assert.match(html, /name="phone"[\s\S]*?pattern="\(62\|0\)8\[0-9\]\{8,11\}"/);
});

test('pola aturan isian menolak dan menerima kasus yang disebut pemilik', () => {
  assert.ok(NAME_RE.test('Ayu Putri') && !NAME_RE.test('Ayu123') && !NAME_RE.test('Ayu@Putri'));
  assert.ok(PHONE_RE.test('081234567890') && !PHONE_RE.test('0812-3456') && !PHONE_RE.test('08123abc78'));
  assert.ok(EMAIL_RE.test('a@b.co') && !EMAIL_RE.test('ab.co') && !EMAIL_RE.test('a@b'));
});

test('form alamat dipecah: alamat, kode pos (angka), provinsi/kota/kecamatan baca-saja, kelurahan diisi pembeli', () => {
  const html = read('public/checkout.html');
  const app = read('public/js/app.js');
  assert.match(html, /name="address"/);
  assert.match(html, /name="postalCode"[\s\S]*?pattern="\[0-9\]\{5\}"/);
  for (const n of ['province', 'city', 'district'])
    assert.match(
      html,
      new RegExp(`name="${n}"[^>]*readonly`),
      n + ' baca-saja (terisi dari hasil pencarian)'
    );
  assert.match(html, /name="village"/);
  assert.match(html, /id="areaFallback"/, 'cadangan: cari dengan nama kecamatan');
  // Kode pos bukan nilai bebas: dikirim bersama id wilayah, dan nilai kolom wilayah dikirim ke server untuk divalidasi ulang.
  for (const k of ['postalCode', 'province', 'city', 'district', 'village'])
    assert.ok(app.includes(`${k}: String(fd.get('${k}')`), k + ' dikirim ke server');
  assert.ok(app.includes(".replace(/\\D/g, '').slice(0, 5)"), 'kode pos hanya angka, maksimal 5');
});
