// Menggambar Physical Model ERD database YUNGROLL (pelengkap ERD konseptual Chen pada gambar-erd.mjs/gambar-erd-pengunjung.mjs):
// setiap tabel = satu kotak berisi daftar kolom dan tipe data langsung (bukan elips terpisah), PK digarisbawahi+tebal
// di baris paling atas, FK ditandai "(FK)". Garis relasi memakai notasi crow's foot (satu di induk, cabang tiga di anak).
// Data kolom diambil dari migrations D1 (sama dengan Rancangan Struktur Tabel pada SRS).
// Pakai: node scripts/gambar-erd-fisik.mjs docs/diagram/erd-fisik
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const sharp = require('sharp');

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
let shapes = '',
  lines = '';
const text = (x, y, s, o = {}) =>
  (shapes += `<text x="${x}" y="${y}" font-family="Arial, Helvetica, sans-serif" font-size="${o.size || 15}" text-anchor="${o.anchor || 'start'}" ${o.bold ? 'font-weight="bold"' : ''} ${o.ul ? 'text-decoration="underline"' : ''} fill="${o.fill || '#000'}">${esc(s)}</text>`);

// Satu tabel = kotak dengan judul (header abu-abu) dan daftar kolom "nama : tipe"; PK tebal+garis bawah, FK diberi "(FK)".
const ROWH = 24,
  HEAD = 34,
  PAD = 10,
  W_BOX = 230;
function table(x, y, name, cols) {
  const h = HEAD + cols.length * ROWH + PAD;
  shapes += `<rect x="${x}" y="${y}" width="${W_BOX}" height="${h}" fill="#fff" stroke="#000" stroke-width="2.5"/>`;
  shapes += `<rect x="${x}" y="${y}" width="${W_BOX}" height="${HEAD}" fill="#2b2b2b"/>`;
  text(x + W_BOX / 2, y + 23, name, { bold: true, size: 17, anchor: 'middle', fill: '#fff' });
  cols.forEach(([mark, col, type], i) => {
    const ry = y + HEAD + i * ROWH + 17;
    if (i)
      shapes += `<line x1="${x}" y1="${y + HEAD + i * ROWH}" x2="${x + W_BOX}" y2="${y + HEAD + i * ROWH}" stroke="#ccc" stroke-width="1"/>`;
    const label = col + (mark === 'FK' ? ' (FK)' : '') + ' : ' + type;
    text(x + PAD, ry, label, { bold: mark === 'PK', ul: mark === 'PK', size: 14.5 });
  });
  return { x, y, w: W_BOX, h, rows: cols, headH: HEAD };
}
// Titik tengah sisi kanan/kiri/bawah/atas sebuah kotak, buat nyambungin garis relasi.
const side = (t, s) =>
  s === 'r'
    ? [t.x + t.w, t.y + t.h / 2]
    : s === 'l'
      ? [t.x, t.y + t.h / 2]
      : s === 'b'
        ? [t.x + t.w / 2, t.y + t.h]
        : [t.x + t.w / 2, t.y];
// Garis relasi crow's foot: ujung "satu" diberi palang pendek, ujung "banyak" diberi tiga cabang (kaki gagak).
function rel(p1, p2, satuDi) {
  const [x1, y1] = p1,
    [x2, y2] = p2;
  lines += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#000" stroke-width="2"/>`;
  const horiz = Math.abs(x2 - x1) >= Math.abs(y2 - y1);
  const tick = (x, y, dirX) => {
    const d = 11;
    lines += horiz
      ? `<line x1="${x + dirX * d}" y1="${y - d}" x2="${x + dirX * d}" y2="${y + d}" stroke="#000" stroke-width="2.5"/>`
      : `<line x1="${x - d}" y1="${y + dirX * d}" x2="${x + d}" y2="${y + dirX * d}" stroke="#000" stroke-width="2.5"/>`;
  };
  const crow = (x, y, dirX) => {
    const d = 24,
      s = 14;
    [-s, 0, s].forEach((o) => {
      lines += horiz
        ? `<line x1="${x}" y1="${y + o}" x2="${x + dirX * d}" y2="${y}" stroke="#000" stroke-width="2"/>`
        : `<line x1="${x + o}" y1="${y}" x2="${x}" y2="${y + dirX * d}" stroke="#000" stroke-width="2"/>`;
    });
  };
  const dir1 = horiz ? (x2 > x1 ? 1 : -1) : y2 > y1 ? 1 : -1;
  if (satuDi === 1) tick(x1, y1, dir1 * -1);
  else crow(x1, y1, dir1 * -1);
  if (satuDi === 2) tick(x2, y2, dir1);
  else crow(x2, y2, dir1);
}

const PK = (n, t) => ['PK', n, t];
const FK = (n, t) => ['FK', n, t];
const C = (n, t) => ['', n, t];

const cameras = table(60, 60, 'cameras', [
  PK('id', 'text'),
  C('brand', 'text'),
  C('model', 'text'),
  C('price', 'integer'),
  C('status', 'text'),
  C('published', 'integer'),
  C('data_json', 'text'),
  C('created_at', 'text'),
  C('updated_at', 'text')
]);
const orders = table(430, 60, 'orders', [
  PK('order_id', 'text'),
  C('kind', 'text'),
  C('amount', 'integer'),
  FK('product_id', 'text'),
  C('product_name', 'text'),
  C('buyer_name', 'text'),
  C('buyer_phone', 'text'),
  C('buyer_email', 'text'),
  C('address', 'text'),
  C('destination_area_id', 'text'),
  C('shipping', 'integer'),
  C('status', 'text'),
  C('receipt_status', 'text'),
  C('receipt_message', 'text'),
  C('created_at', 'text'),
  C('updated_at', 'text'),
  FK('visitor_id', 'text')
]);
const shippingQ = table(60, 340, 'shipping_quotes', [
  PK('id', 'text'),
  FK('product_id', 'text'),
  C('destination_area_id', 'text'),
  C('price', 'integer'),
  C('service_name', 'text'),
  C('expires_at', 'integer'),
  C('used_at', 'integer')
]);
const receiptA = table(800, 60, 'receipt_attempts', [
  PK('id', 'text'),
  FK('order_id', 'text'),
  C('email', 'text'),
  C('attempted_at', 'text'),
  C('status', 'text'),
  C('provider_id', 'text'),
  C('message', 'text')
]);
const visitors = table(430, 560, 'visitors', [
  PK('id', 'text'),
  C('google_sub', 'text'),
  C('email', 'text'),
  C('name', 'text'),
  C('created_at', 'text'),
  C('last_login_at', 'text')
]);
const visitorS = table(60, 630, 'visitor_sessions', [
  PK('id', 'text'),
  FK('visitor_id', 'text'),
  C('csrf', 'text'),
  C('expires_at', 'integer')
]);
const reviews = table(800, 460, 'reviews', [
  PK('id', 'text'),
  C('name', 'text'),
  C('stars', 'integer'),
  C('body', 'text'),
  C('product', 'text'),
  C('published', 'integer'),
  C('position', 'integer'),
  C('created_at', 'text'),
  C('updated_at', 'text')
]);
const adminS = table(1070, 460, 'admin_sessions', [
  PK('id', 'text'),
  C('csrf', 'text'),
  C('expires_at', 'integer')
]);
const rateL = table(1070, 630, 'rate_limits', [
  PK('id', 'text'),
  C('cnt', 'integer'),
  C('expires_at', 'integer')
]);
const quizC = table(1070, 760, 'quiz_config', [
  PK('id', 'integer'),
  C('data_json', 'text'),
  C('updated_at', 'text')
]);

// Relasi (sama dengan ERD konseptual pada Gambar 16-17): 1 di induk (tick), N di anak (crow's foot).
rel(side(cameras, 'r'), side(orders, 'l'), 1);
rel(side(cameras, 'b'), side(shippingQ, 'r'), 1);
rel(side(orders, 'r'), side(receiptA, 'l'), 1);
rel(side(visitors, 'l'), side(visitorS, 'r'), 1);
rel([visitors.x + visitors.w / 2, visitors.y], [orders.x + orders.w / 2, orders.y + orders.h], 1);

// Keterangan notasi.
const ly = 940;
shapes += `<rect x="60" y="${ly}" width="1240" height="140" fill="#fff" stroke="#000" stroke-width="2"/>`;
const lt = (dy, s, b) =>
  (shapes += `<text x="82" y="${ly + dy}" font-family="Arial, Helvetica, sans-serif" font-size="${b ? 20 : 16}" ${b ? 'font-weight="bold"' : ''} fill="#000">${esc(s)}</text>`);
lt(28, 'Keterangan notasi (Physical Model ERD)', true);
lt(
  58,
  'Kotak = tabel fisik berisi daftar kolom dan tipe data D1 (SQLite). PK tebal+garis bawah; FK ditandai (FK).'
);
lt(
  88,
  'Garis relasi memakai notasi crow’s foot: satu palang = "satu", tiga cabang = "banyak". Relasi bersifat logis (migration tanpa FOREIGN KEY).'
);
lt(
  118,
  'Melengkapi ERD konseptual (notasi Chen, Gambar 16-17): level sama dengan Rancangan Struktur Tabel, atribut ditulis langsung di dalam kotak tabel.'
);

const W = 1360,
  H = ly + 140 + 40;
const out = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="100%" height="100%" fill="#fff"/>${lines}${shapes}</svg>`;
fs.writeFileSync(process.argv[2] + '.svg', out);
await sharp(Buffer.from(out), { density: 200 })
  .png()
  .toFile(process.argv[2] + '.png');
console.log('selesai', W, 'x', H);
