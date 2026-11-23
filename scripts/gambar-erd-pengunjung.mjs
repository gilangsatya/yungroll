// Menggambar ERD tambahan (notasi Chen, sama dengan scripts/gambar-erd.mjs) untuk akun pengunjung opsional dan ulasan:
// tabel visitors, visitor_sessions, reviews, serta orders (hanya kolom penaut) agar relasi visitors - orders terlihat.
// Notasi dosen: * = Primary Key (digarisbawahi), ** = Foreign Key. Relasi bersifat logis (migration tanpa FOREIGN KEY).
// Pakai: node scripts/gambar-erd-pengunjung.mjs docs/diagram/erd-pengunjung
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const sharp = require('sharp');

const W = 1350,
  FS = 21,
  DY = 62,
  EH = 46,
  BH = 64,
  BWS = 220;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
let lines = '',
  shapes = '';
const text = (x, y, s, o = {}) =>
  (shapes += `<text x="${x}" y="${y}" font-family="Arial, Helvetica, sans-serif" font-size="${o.size || FS}" text-anchor="middle" ${o.bold ? 'font-weight="bold"' : ''} ${o.ul ? 'text-decoration="underline"' : ''} fill="#000">${esc(s)}</text>`);
const line = (x1, y1, x2, y2, w = 2) =>
  (lines += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#000" stroke-width="${w}"/>`);
// Atribut: elips berisi nama; PK digarisbawahi, FK diberi dua bintang.
function attr(cx, cy, w, [mark, name]) {
  shapes += `<ellipse cx="${cx}" cy="${cy}" rx="${w / 2}" ry="${EH / 2}" fill="#fff" stroke="#000" stroke-width="2"/>`;
  text(cx, cy + 7, (mark ? mark + ' ' : '') + name, { ul: mark === '*' });
}
function entity(cx, cy, name, bw = BWS) {
  shapes += `<rect x="${cx - bw / 2}" y="${cy - BH / 2}" width="${bw}" height="${BH}" fill="#EEEEEE" stroke="#000" stroke-width="3.5"/>`;
  text(cx, cy + 9, name, { bold: true, size: 26 });
}
// Entitas dengan tumpukan atribut di bawahnya (garis tulang punggung di kiri).
function small(yy, name, x, list) {
  const sx = x - 95,
    ys = list.map((_, i) => yy + 100 + i * DY);
  list.forEach((a, i) => {
    line(sx, ys[i], x - 25, ys[i]);
    attr(x + 60, ys[i], 170, a);
  });
  line(sx, yy + BH / 2, sx, ys[ys.length - 1]);
  entity(x, yy, name);
}
// Relasi horizontal: belah ketupat berkata kerja dengan kardinalitas di kedua ujung.
function hrel(xa, xb, y, label, l, r) {
  const mx = (xa + xb) / 2,
    dw = 70,
    dh = 48;
  line(xa, y, xb, y, 2.5);
  shapes += `<polygon points="${mx - dw},${y} ${mx},${y - dh} ${mx + dw},${y} ${mx},${y + dh}" fill="#fff" stroke="#000" stroke-width="2.5"/>`;
  text(mx, y + 6, label, { size: 17 });
  text(xa + 24, y - 12, l, { bold: true, size: 22 });
  text(xb - 24, y - 12, r, { bold: true, size: 22 });
}

const P = ['*', 'id'];
const X = [225, 675, 1125];
const y1 = 90;
// Baris atas: visitor_sessions N - membuka - 1 visitors, visitors 1 - memiliki - N orders.
hrel(X[0] + BWS / 2, X[1] - BWS / 2, y1, 'membuka', 'N', '1');
hrel(X[1] + BWS / 2, X[2] - BWS / 2, y1, 'memiliki', '1', 'N');
small(y1, 'visitor_sessions', X[0], [P, ['**', 'visitor_id'], ['', 'csrf'], ['', 'expires_at']]);
small(y1, 'visitors', X[1], [P, ['', 'google_sub'], ['', 'email'], ['', 'name'], ['', 'created_at'], ['', 'last_login_at']]);
small(y1, 'orders', X[2], [['*', 'order_id'], ['**', 'visitor_id']]);
// Baris bawah: reviews dikelola admin dan tidak berelasi dengan tabel lain.
const y2 = y1 + 100 + 5 * DY + 120;
small(y2, 'reviews', X[1], [P, ['', 'name'], ['', 'stars'], ['', 'body'], ['', 'product'], ['', 'published'], ['', 'position'], ['', 'created_at'], ['', 'updated_at']]);

const ly = y2 + 100 + 8 * DY + 60;
shapes += `<rect x="60" y="${ly}" width="${W - 120}" height="190" fill="#fff" stroke="#000" stroke-width="2"/>`;
const lt = (dy, s, b) =>
  (shapes += `<text x="82" y="${ly + dy}" font-family="Arial, Helvetica, sans-serif" font-size="${b ? 23 : 20}" ${b ? 'font-weight="bold"' : ''} fill="#000">${esc(s)}</text>`);
lt(36, 'Keterangan notasi', true);
lt(72, 'Persegi panjang = entitas (tabel); elips = atribut (kolom); belah ketupat = relasi.');
lt(102, '*  = Primary Key (PK, digarisbawahi);  **  = Foreign Key (FK).');
lt(132, '1 dan N = kardinalitas. Relasi bersifat logis: migration tidak mendeklarasikan FOREIGN KEY.');
lt(162, 'orders hanya menampilkan kolom penaut; kolom lain ada pada ERD sebelumnya. orders.visitor_id boleh kosong.');

const H = ly + 190 + 40;
const out = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="100%" height="100%" fill="#fff"/>${lines}${shapes}</svg>`;
fs.writeFileSync(process.argv[2] + '.svg', out);
await sharp(Buffer.from(out), { density: 216 })
  .png()
  .toFile(process.argv[2] + '.png');
console.log('selesai', W, 'x', H);
