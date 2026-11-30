import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateBuyer,
  validateProduct,
  receiptHTML,
  paymentState,
  validWANumber,
  escapeHTML
} from '../src/core.js';
const buyer = {
  name: 'Ayu Putri',
  phone: '081234567890',
  email: 'ayu@gmail.com',
  emailConfirm: 'ayu@gmail.com',
  address: 'Jl. Mawar No 12 RT 01',
  postalCode: '16680',
  province: 'Jawa Barat',
  city: 'Kota Bogor',
  district: 'Dramaga',
  village: 'Sukamaju',
  destinationAreaId: 'IDN-123456'
};
const product = {
  brand: 'Canon',
  model: 'PowerShot A620',
  price: 2000000,
  status: 'Ready',
  category: 'Digicam',
  conditionPhotos: [
    'uploads/aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa.jpg',
    'uploads/bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb.jpg',
    'uploads/cccccccc-cccc-cccc-cccc-cccccccccccc.jpg',
    'uploads/dddddddd-dddd-dddd-dddd-dddddddddddd.jpg'
  ],
  shots: ['photo-coast.svg'],
  img: 'camera-fallback.svg',
  published: true
};
test('nama email nomor telepon alamat lengkap valid', () =>
  assert.equal(validateBuyer(buyer).email, 'ayu@gmail.com'));
test('email kosong ditolak', () =>
  assert.throws(() => validateBuyer({ ...buyer, email: '', emailConfirm: '' }), /email/i));
test('email yang berbeda ditolak', () =>
  assert.throws(() => validateBuyer({ ...buyer, emailConfirm: 'ayu@gmial.com' }), /Konfirmasi email/));
test('email HTML injection ditolak', () =>
  assert.throws(
    () => validateBuyer({ ...buyer, email: 'foo@<bar>.com', emailConfirm: 'foo@<bar>.com' }),
    /email/i
  ));
test('alamat terlalu pendek ditolak', () =>
  assert.throws(() => validateBuyer({ ...buyer, address: 'kos 1' }), /Alamat/));
test('alamat dipecah: kode pos 5 angka, wilayah terisi, kelurahan huruf; hasil digabung jadi satu teks alamat', () => {
  assert.equal(
    validateBuyer(buyer).address,
    'Jl. Mawar No 12 RT 01, Kel. Sukamaju, Kec. Dramaga, Kota Bogor, Jawa Barat 16680'
  );
  for (const postalCode of ['1668', '166800', '1668a', '16 680', ''])
    assert.throws(() => validateBuyer({ ...buyer, postalCode }), /Kode pos/, 'ditolak: ' + postalCode);
  for (const [k, pesan] of [
    ['province', /Provinsi belum terisi/],
    ['city', /Kota\/Kabupaten belum terisi/],
    ['district', /Kecamatan belum terisi/]
  ])
    assert.throws(() => validateBuyer({ ...buyer, [k]: '' }), pesan);
  for (const village of ['', 'Su', 'Sukamaju123', 'Suka@maju'])
    assert.throws(() => validateBuyer({ ...buyer, village }), /Kelurahan/, 'ditolak: ' + village);
  assert.equal(
    validateBuyer({ ...buyer, village: 'Kebon Kacang' }).address.includes('Kel. Kebon Kacang'),
    true
  );
});
test('nomor WA bukan Indonesia ditolak', () =>
  assert.throws(() => validateBuyer({ ...buyer, phone: '123456' }), /WhatsApp/));
test('nama hanya huruf dan spasi: angka, simbol, dan emoji ditolak; nama dengan aksen diterima', () => {
  for (const name of [
    'Ayu123',
    'Ayu_Putri',
    'Ayu@Putri',
    'Ayu-Putri',
    "Ayu O'Neil",
    'Ayu.',
    'Ayu  Putri',
    '1234',
    'Ayu 😀'
  ])
    assert.throws(() => validateBuyer({ ...buyer, name }), /Nama hanya boleh/, 'ditolak: ' + name);
  assert.equal(validateBuyer({ ...buyer, name: 'Ayu Putri Lestari' }).name, 'Ayu Putri Lestari');
  assert.equal(validateBuyer({ ...buyer, name: 'José Müller' }).name, 'José Müller');
  assert.throws(() => validateBuyer({ ...buyer, name: 'Ay' }), /minimal 3/);
});
test('nomor WhatsApp hanya angka: huruf, spasi, tanda hubung, dan + ditolak', () => {
  for (const phone of [
    '0812-3456-7890',
    '0812 3456 7890',
    '+6281234567890',
    '08123abc7890',
    '081234567890x',
    '(0812)34567890'
  ])
    assert.throws(() => validateBuyer({ ...buyer, phone }), /hanya boleh angka/, 'ditolak: ' + phone);
  assert.equal(validateBuyer({ ...buyer, phone: '6281234567890' }).phone, '6281234567890');
  assert.equal(validateBuyer({ ...buyer, phone: '081234567890' }).phone, '081234567890');
});
test('email wajib memakai @ dan domain; konfirmasi email memakai aturan yang sama dan harus identik', () => {
  for (const email of ['ayugmail.com', 'ayu@', '@gmail.com', 'ayu@gmail', 'ayu@@gmail.com', 'ayu @gmail.com'])
    assert.throws(
      () => validateBuyer({ ...buyer, email, emailConfirm: email }),
      /Email tidak valid/,
      'ditolak: ' + email
    );
  assert.throws(
    () => validateBuyer({ ...buyer, emailConfirm: 'ayugmail.com' }),
    /Konfirmasi email tidak valid/
  );
  assert.throws(
    () => validateBuyer({ ...buyer, emailConfirm: 'ayu@yahoo.com' }),
    /Konfirmasi email tidak sama/
  );
  assert.equal(
    validateBuyer({ ...buyer, email: 'AYU@Gmail.com', emailConfirm: 'ayu@gmail.com' }).email,
    'ayu@gmail.com'
  );
});
test('wilayah tidak dari autocomplete ditolak', () =>
  assert.throws(() => validateBuyer({ ...buyer, destinationAreaId: 'x' }), /wilayah/i));
test('kamera baru dapat dipublish dengan foto lengkap', () =>
  assert.equal(validateProduct(product).published, true));
test('publish fleksibel: tanpa foto kondisi dan hasil tetap boleh (keputusan pemilik 2026-10-30)', () =>
  assert.equal(validateProduct({ ...product, conditionPhotos: [], shots: [] }).published, true));
test('gambar statis di assets/cameras/ diterima, jalur lain di luar pola tetap ditolak', () => {
  assert.equal(
    validateProduct({ ...product, img: 'cameras/canon-ixus-silver.png' }).img,
    'cameras/canon-ixus-silver.png'
  );
  assert.throws(() => validateProduct({ ...product, img: 'cameras/../x.png' }), /gambar/);
});
test('draft kamera boleh tanpa foto', () =>
  assert.equal(
    validateProduct({ ...product, published: false, conditionPhotos: [], shots: [] }).published,
    false
  ));
test('maksimal 6 hasil kamera', () =>
  assert.throws(() => validateProduct({ ...product, shots: Array(7).fill('photo-coast.svg') }), /maksimal/i));
test('input foto path traversal ditolak', () =>
  assert.throws(() => validateProduct({ ...product, img: '../.dev.vars' }), /gambar/i));
test('harga negatif, desimal dan besar ditolak', () => {
  for (const price of [-1, 3.14, 2000000000])
    assert.throws(() => validateProduct({ ...product, price }), /harga/i);
});
test('status kamera liar ditolak', () =>
  assert.throws(() => validateProduct({ ...product, status: 'BACKDOOR' }), /status/i));
test('backend escapes nama customer HTML di receipt', () => {
  const html = receiptHTML(
    {
      buyer_name: '<img src=x onerror=alert(1)>',
      order_id: 'YR-SBX-TEST',
      product_name: 'Canon',
      amount: 300000
    },
    '6281234567890'
  );
  assert.ok(html.includes('&lt;img'));
  assert.ok(!html.includes('<img src=x'));
});
test('template receipt berisi status Sandbox + WhatsApp link encoded', () => {
  const html = receiptHTML(
    { buyer_name: 'Ayu', order_id: 'YR-SBX-123', product_name: 'Canon', amount: 123000 },
    '6281234567890'
  );
  assert.match(html, /SANDBOX/);
  assert.match(html, /https:\/\/wa\.me\/6281234567890\?text=/);
  assert.match(html, /YR-SBX-123/);
});
test('hanya nomor WhatsApp benar diterima', () => {
  assert.equal(validWANumber('6281234567890'), true);
  assert.equal(validWANumber('0812345678'), false);
});
test('status settlement dibaca lunas, pending tidak', () => {
  assert.equal(paymentState('settlement'), 'paid');
  assert.equal(paymentState('capture', 'deny'), 'review');
  assert.equal(paymentState('pending'), 'pending');
});
test('escapeHTML tidak membocorkan tag dan petik', () =>
  assert.equal(escapeHTML('<"&>'), '&lt;&quot;&amp;&gt;'));

test('deskripsi kondisi mendukung hingga 4000 karakter', () => {
  const full = { ...product, condition: 'C'.repeat(4000) };
  assert.equal(validateProduct(full).condition.length, 4000);
  assert.throws(() => validateProduct({ ...product, condition: 'C'.repeat(4001) }), /kondisi/i);
});
test('kategori dan spesifikasi lama tidak wajib diisi untuk produk baru', () => {
  const minimal = { ...product };
  delete minimal.category;
  delete minimal.mp;
  delete minimal.lcd;
  delete minimal.memory;
  const result = validateProduct(minimal);
  assert.equal(result.brand, 'Canon');
  assert.equal(result.model, 'PowerShot A620');
  assert.equal(result.category, 'Digicam');
});
test('receipt memakai nama merek huruf kecil "yungroll" (keputusan pemilik 2026-10-30)', () => {
  const html = receiptHTML(
    { buyer_name: 'Ayu', order_id: 'YR-SBX-1', product_name: 'Canon', amount: 123000 },
    '6281234567890'
  );
  assert.match(html, /yungroll/);
  assert.doesNotMatch(html, /YUNGROLL/);
});
test('foto contoh di assets/photos/ diterima untuk hasil jepretan; traversal dan folder lain tetap ditolak', () => {
  assert.deepEqual(validateProduct({ ...product, shots: ['photos/hasil-02.jpeg'] }).shots, [
    'photos/hasil-02.jpeg'
  ]);
  for (const bad of ['photos/../x.jpeg', 'other/hasil-02.jpeg', 'photos/sub/hasil-02.jpeg'])
    assert.throws(() => validateProduct({ ...product, shots: [bad] }), /gambar/);
});
