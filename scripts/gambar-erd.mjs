// Menggambar ERD database YUNGROLL (Gambar 11). Notasi dosen: * = Primary Key (PK), ** = Foreign Key (FK).
// Kolom dan tipe diambil dari migrations/0001_schema.sql dan 0003_quiz.sql. Relasi bersifat logis (migration tidak memakai FOREIGN KEY).
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const sharp = require('sharp');

const W = 1950, H = 1635, RH = 31, HEAD = 52, FS = 22;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
let svg = '';
const text = (x, y, s, o = {}) => (svg += `<text x="${x}" y="${y}" font-family="Arial, Helvetica, sans-serif" font-size="${o.size || FS}" ${o.bold ? 'font-weight="bold"' : ''} ${o.anchor ? `text-anchor="${o.anchor}"` : ''} fill="#000">${esc(s)}</text>`);
const line = (x1, y1, x2, y2, o = {}) => (svg += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#000" stroke-width="${o.w || 2.5}" ${o.dash ? 'stroke-dasharray="12 9"' : ''}/>`);

// kolom: [tanda, nama, tipe]; tanda '*' = PK, '**' = FK, '' = kolom biasa
function table(x, y, w, name, cols) {
  const h = HEAD + cols.length * RH + 14;
  svg += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff" stroke="#000" stroke-width="3"/>`;
  svg += `<rect x="${x}" y="${y}" width="${w}" height="${HEAD}" fill="#EEEEEE" stroke="#000" stroke-width="3"/>`;
  text(x + w / 2, y + 35, name, { anchor: 'middle', size: 27, bold: true });
  cols.forEach(([mark, col, type], i) => {
    const ty = y + HEAD + 28 + i * RH;
    if (mark) text(x + 14, ty, mark, { bold: true });
    text(x + 70, ty, col);
    text(x + w - 16, ty, type, { anchor: 'end' });
  });
  return { x, y, w, h, right: x + w, bottom: y + h, midX: x + w / 2 };
}

const cameras = table(60, 50, 700, 'cameras', [['*', 'id', 'TEXT'], ['', 'brand', 'TEXT'], ['', 'model', 'TEXT'], ['', 'price', 'INTEGER'], ['', 'status', 'TEXT'], ['', 'published', 'INTEGER'], ['', 'data_json', 'TEXT'], ['', 'created_at', 'TEXT'], ['', 'updated_at', 'TEXT']]);
const orders = table(1090, 50, 790, 'orders', [['*', 'order_id', 'TEXT'], ['', 'kind', 'TEXT'], ['', 'amount', 'INTEGER'], ['**', 'product_id', 'TEXT'], ['', 'product_name', 'TEXT'], ['', 'buyer_name', 'TEXT'], ['', 'buyer_phone', 'TEXT'], ['', 'buyer_email', 'TEXT'], ['', 'address', 'TEXT'], ['', 'destination_area_id', 'TEXT'], ['', 'shipping', 'INTEGER'], ['', 'status', 'TEXT'], ['', 'receipt_status', 'TEXT'], ['', 'receipt_message', 'TEXT'], ['', 'created_at', 'TEXT'], ['', 'updated_at', 'TEXT']]);
const quotes = table(60, 560, 700, 'shipping_quotes', [['*', 'id', 'TEXT'], ['**', 'product_id', 'TEXT'], ['', 'destination_area_id', 'TEXT'], ['', 'price', 'INTEGER'], ['', 'service_name', 'TEXT'], ['', 'expires_at', 'INTEGER'], ['', 'used_at', 'INTEGER']]);
const attempts = table(1090, 760, 790, 'receipt_attempts', [['*', 'id', 'TEXT'], ['**', 'order_id', 'TEXT'], ['', 'email', 'TEXT'], ['', 'attempted_at', 'TEXT'], ['', 'status', 'TEXT'], ['', 'provider_id', 'TEXT'], ['', 'message', 'TEXT']]);
const admin = table(60, 1180, 580, 'admin_sessions', [['*', 'id', 'TEXT'], ['', 'csrf', 'TEXT'], ['', 'expires_at', 'INTEGER']]);
const limits = table(685, 1180, 580, 'rate_limits', [['*', 'id', 'TEXT'], ['', 'cnt', 'INTEGER'], ['', 'expires_at', 'INTEGER']]);
const quiz = table(1310, 1180, 570, 'quiz_config', [['*', 'id', 'INTEGER'], ['', 'data_json', 'TEXT'], ['', 'updated_at', 'TEXT']]);

// Relasi logis (garis putus-putus): cameras 1 — 0..* orders, cameras 1 — 0..* shipping_quotes, orders 1 — 0..* receipt_attempts
const yRel = 140;
line(cameras.right, yRel, orders.x, yRel, { dash: true });
text(cameras.right + 12, yRel - 12, '1', { bold: true }); text(orders.x - 12, yRel - 12, '0..*', { bold: true, anchor: 'end' });
text((cameras.right + orders.x) / 2, yRel + 32, 'product_id', { anchor: 'middle', size: 20 });
const xq = 330;
line(xq, cameras.bottom, xq, quotes.y, { dash: true });
text(xq + 14, cameras.bottom + 32, '1', { bold: true }); text(xq + 14, quotes.y - 14, '0..*', { bold: true });
text(xq + 90, (cameras.bottom + quotes.y) / 2 + 6, 'product_id', { size: 20 });
const xo = 1480;
line(xo, orders.bottom, xo, attempts.y, { dash: true });
text(xo + 14, orders.bottom + 32, '1', { bold: true }); text(xo + 14, attempts.y - 14, '0..*', { bold: true });
text(xo + 90, (orders.bottom + attempts.y) / 2 + 6, 'order_id', { size: 20 });

// Keterangan notasi
const ly = 1430;
svg += `<rect x="60" y="${ly}" width="1820" height="170" fill="#fff" stroke="#000" stroke-width="2"/>`;
text(80, ly + 38, 'Keterangan notasi', { bold: true, size: 24 });
text(80, ly + 78, '*     = Primary Key (PK)');
text(80, ly + 112, '**    = Foreign Key (FK); relasi logis berdasarkan nilai ID, migration tidak mendeklarasikan FOREIGN KEY');
text(80, ly + 146, '1 dan 0..* = kardinalitas (satu ke nol atau banyak); garis putus-putus = relasi logis. Tabel admin_sessions, rate_limits, dan quiz_config berdiri sendiri.');

const out = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="100%" height="100%" fill="#fff"/>${svg}</svg>`;
fs.writeFileSync(process.argv[2] + '.svg', out);
await sharp(Buffer.from(out)).png().toFile(process.argv[2] + '.png');
console.log('selesai', W, 'x', H, '| orders bottom', orders.bottom, '| attempts bottom', attempts.bottom, '| tabel bawah bottom', admin.bottom, '| legenda mulai', ly);
