// Menggambar ERD database YUNGROLL (Gambar 11) dengan notasi Chen: entitas = persegi panjang, atribut = elips ("anakan"),
// relasi = belah ketupat. Notasi dosen: * = Primary Key (PK, juga digarisbawahi), ** = Foreign Key (FK).
// Atribut diambil dari migrations/0001_schema.sql dan 0003_quiz.sql. Relasi bersifat logis (migration tidak memakai FOREIGN KEY).
// Pakai: node scripts/gambar-erd.mjs docs/diagram/erd-database
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const sharp = require('sharp');

const W = 1350,
  FS = 21,
  DY = 62,
  EH = 46,
  BW = 300,
  BH = 64;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
let lines = '',
  shapes = '';
const text = (x, y, s, o = {}) =>
  (shapes += `<text x="${x}" y="${y}" font-family="Arial, Helvetica, sans-serif" font-size="${o.size || FS}" text-anchor="middle" ${o.bold ? 'font-weight="bold"' : ''} ${o.ul ? 'text-decoration="underline"' : ''} fill="#000">${esc(s)}</text>`);
const line = (x1, y1, x2, y2, w = 2) =>
  (lines += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#000" stroke-width="${w}"/>`);

// Satu atribut: elips putih berisi nama; PK ('*') digarisbawahi, FK ('**') diberi tanda dua bintang.
function attr(cx, cy, w, [mark, name]) {
  shapes += `<ellipse cx="${cx}" cy="${cy}" rx="${w / 2}" ry="${EH / 2}" fill="#fff" stroke="#000" stroke-width="2"/>`;
  text(cx, cy + 7, (mark ? mark + ' ' : '') + name, { ul: mark === '*' });
}
// Entitas: persegi panjang tebal dengan nama tabel.
function entity(cx, cy, name, bw = BW) {
  shapes += `<rect x="${cx - bw / 2}" y="${cy - BH / 2}" width="${bw}" height="${BH}" fill="#EEEEEE" stroke="#000" stroke-width="3.5"/>`;
  text(cx, cy + 9, name, { bold: true, size: 26 });
}
// Entitas dengan atribut di kiri dan kanan (tumpukan vertikal). Konektor siku: elips -> garis tulang punggung vertikal -> sisi persegi panjang,
// sehingga tidak ada garis yang melintasi elips lain.
function sided(cx, cy, name, left, right) {
  const AW = 300,
    off = 410;
  [
    [left, -1],
    [right, 1]
  ].forEach(([list, s]) => {
    const sx = cx + s * 205,
      ys = list.map((_, i) => cy + (i - (list.length - 1) / 2) * DY);
    list.forEach((a, i) => {
      line(cx + s * (off - AW / 2), ys[i], sx, ys[i]);
      attr(cx + s * off, ys[i], AW, a);
    });
    line(sx, Math.min(cy, ...ys), sx, Math.max(cy, ...ys));
    line(sx, cy, cx + (s * BW) / 2, cy);
  });
  entity(cx, cy, name);
}
// Relasi: belah ketupat bertuliskan kata kerja, dihubungkan ke dua entitas dengan kardinalitas 1 dan N.
function relation(cx, yTop, yBot, label, oneAtTop) {
  const my = (yTop + yBot) / 2,
    dh = 62,
    dw = 112;
  line(cx, yTop, cx, yBot, 2.5);
  shapes += `<polygon points="${cx},${my - dh} ${cx + dw},${my} ${cx},${my + dh} ${cx - dw},${my}" fill="#fff" stroke="#000" stroke-width="2.5"/>`;
  const parts = label.split(' ');
  parts.forEach((p, i) => text(cx, my + 7 + (i - (parts.length - 1) / 2) * 22, p, { size: 19 }));
  text(cx + 22, yTop + 28, oneAtTop ? '1' : 'N', { bold: true, size: 24 });
  text(cx + 22, yBot - 14, oneAtTop ? 'N' : '1', { bold: true, size: 24 });
}

const P = ['*', 'id'];
const quotes = [
  ['**', 'product_id'],
  ['', 'destination_area_id'],
  ['', 'price'],
  ['', 'service_name'],
  ['', 'expires_at'],
  ['', 'used_at']
];
const cameras = [
  ['', 'brand'],
  ['', 'model'],
  ['', 'price'],
  ['', 'status'],
  ['', 'published'],
  ['', 'data_json'],
  ['', 'created_at'],
  ['', 'updated_at']
];
const orders = [
  ['*', 'order_id'],
  ['', 'kind'],
  ['', 'amount'],
  ['**', 'product_id'],
  ['', 'product_name'],
  ['', 'buyer_name'],
  ['', 'buyer_phone'],
  ['', 'buyer_email'],
  ['', 'address'],
  ['', 'destination_area_id'],
  ['', 'shipping'],
  ['', 'status'],
  ['', 'receipt_status'],
  ['', 'receipt_message'],
  ['', 'created_at'],
  ['', 'updated_at'],
  ['**', 'visitor_id']
];
const attempts = [
  ['**', 'order_id'],
  ['', 'email'],
  ['', 'attempted_at'],
  ['', 'status'],
  ['', 'provider_id'],
  ['', 'message']
];
const half = (n) => ((n - 1) * DY) / 2 + EH / 2;
const cx = W / 2;

// Rantai vertikal: shipping_quotes — cameras — orders — receipt_attempts. Jarak antar entitas mengikuti tinggi tumpukan atributnya.
const chain = [
  ['shipping_quotes', [P, ...quotes.slice(0, 3)], quotes.slice(3)],
  ['cameras', [P, ...cameras.slice(0, 4)], cameras.slice(4)],
  ['orders', orders.slice(0, 8), orders.slice(8)],
  ['receipt_attempts', [P, ...attempts.slice(0, 3)], attempts.slice(3)]
];
const rel = [
  ['diberi ongkir', false],
  ['dipesan', true],
  ['dicatat receipt', true]
];
let y = 60 + Math.max(half(4), half(4));
const pos = [];
chain.forEach(([name, l, r], i) => {
  const h = Math.max(half(l.length), half(r.length));
  if (i) {
    const hp = Math.max(half(chain[i - 1][1].length), half(chain[i - 1][2].length));
    y += Math.max(270, hp + h + 40);
  }
  pos.push(y);
  sided(cx, y, name, l, r);
});
// Relasi antar entitas (garis di tengah, di antara dua persegi panjang).
for (let i = 0; i < 3; i++) relation(cx, pos[i] + BH / 2, pos[i + 1] - BH / 2, rel[i][0], i ? true : false);

// Kelompok admin: admin_sessions di bawah receipt_attempts (admin mengirim ulang receipt), rate_limits dan quiz_config di kiri-kanannya.
const yS = pos[3] + 290,
  BWS = 220,
  X = [300, 675, 1050];
relation(cx, pos[3] + BH / 2, yS - BH / 2, 'mengirim ulang', false);
const hrel = (xa, xb, y, label, l, r) => {
  const mx = (xa + xb) / 2,
    dw = 70,
    dh = 48;
  line(xa, y, xb, y, 2.5);
  shapes += `<polygon points="${mx - dw},${y} ${mx},${y - dh} ${mx + dw},${y} ${mx},${y + dh}" fill="#fff" stroke="#000" stroke-width="2.5"/>`;
  text(mx, y + 6, label, { size: 17 });
  text(xa + 24, y - 12, l, { bold: true, size: 22 });
  text(xb - 24, y - 12, r, { bold: true, size: 22 });
};
hrel(X[0] + BWS / 2, X[1] - BWS / 2, yS, 'membatasi', 'N', '1');
hrel(X[1] + BWS / 2, X[2] - BWS / 2, yS, 'mengatur', '1', '1');
[
  ['rate_limits', X[0], [P, ['', 'cnt'], ['', 'expires_at']]],
  ['admin_sessions', X[1], [P, ['', 'csrf'], ['', 'expires_at']]],
  ['quiz_config', X[2], [P, ['', 'data_json'], ['', 'updated_at']]]
].forEach(([name, x, list]) => {
  const sx = x - 95,
    ys = list.map((_, i) => yS + 100 + i * DY);
  list.forEach((a, i) => {
    line(sx, ys[i], x - 25, ys[i]);
    attr(x + 60, ys[i], 170, a);
  });
  line(sx, yS + BH / 2, sx, ys[ys.length - 1]);
  entity(x, yS, name, BWS);
});

// Keterangan notasi.
const ly = yS + 100 + 2 * DY + 70;
shapes += `<rect x="60" y="${ly}" width="${W - 120}" height="190" fill="#fff" stroke="#000" stroke-width="2"/>`;
const lt = (dy, s, b) =>
  (shapes += `<text x="82" y="${ly + dy}" font-family="Arial, Helvetica, sans-serif" font-size="${b ? 23 : 20}" ${b ? 'font-weight="bold"' : ''} fill="#000">${esc(s)}</text>`);
lt(36, 'Keterangan notasi', true);
lt(72, 'Persegi panjang = entitas (tabel); elips = atribut (kolom); belah ketupat = relasi.');
lt(102, '*  = Primary Key (PK, digarisbawahi);  **  = Foreign Key (FK).');
lt(
  132,
  '1 dan N = kardinalitas (satu atau banyak). Relasi bersifat logis: migration tidak mendeklarasikan FOREIGN KEY.'
);
lt(
  162,
  'Relasi rate_limits, admin_sessions, quiz_config, dan receipt_attempts dijalankan oleh logika aplikasi (bukan FOREIGN KEY).'
);

const H = ly + 190 + 40;
const out = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="100%" height="100%" fill="#fff"/>${lines}${shapes}</svg>`;
fs.writeFileSync(process.argv[2] + '.svg', out);
await sharp(Buffer.from(out), { density: 216 })
  .png()
  .toFile(process.argv[2] + '.png');
console.log('selesai', W, 'x', H);
