import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire('file:///C:/Users/gilan/Documents/YUNGROLL/YUNGROLL/scripts/x.js');
const sharp = require('sharp');
const T = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const FK = { shipping_quotes: ['product_id'], orders: ['product_id', 'visitor_id'], receipt_attempts: ['order_id'], visitor_sessions: ['visitor_id'] };
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const BW = 350, HH = 32, RH = 29, KW = 46;
const pos = {
  shipping_quotes: [40, 40], cameras: [470, 40], orders: [900, 40], receipt_attempts: [1330, 40],
  reviews: [40, 360], admin_sessions: [470, 440], rate_limits: [470, 610], visitors: [900, 700], visitor_sessions: [1330, 700],
  quiz_config: [40, 700], hero_config: [40, 880]
};
let boxes = {}, shapes = '', lines = '';
for (const [name, [x, y]] of Object.entries(pos)) {
  const rows = T[name];
  const h = HH + rows.length * RH + 6;
  boxes[name] = { x, y, w: BW, h, rows };
  shapes += `<rect x="${x}" y="${y}" width="${BW}" height="${h}" fill="#fff" stroke="#000" stroke-width="1.6"/>`;
  shapes += `<text x="${x + BW / 2}" y="${y + 21}" text-anchor="middle" font-family="Arial" font-size="15" font-weight="bold">${esc(name)}</text>`;
  shapes += `<line x1="${x}" y1="${y + HH}" x2="${x + BW}" y2="${y + HH}" stroke="#000" stroke-width="1.6"/>`;
  shapes += `<line x1="${x + KW}" y1="${y + HH}" x2="${x + KW}" y2="${y + h}" stroke="#000" stroke-width="1.2"/>`;
  shapes += `<line x1="${x}" y1="${y + HH + RH}" x2="${x + BW}" y2="${y + HH + RH}" stroke="#000" stroke-width="1.2"/>`;
  rows.forEach(([col, type, nul], i) => {
    const ry = y + HH + i * RH + 20;
    const pk = i === 0, fk = (FK[name] || []).includes(col);
    if (pk || fk) shapes += `<text x="${x + KW / 2}" y="${ry}" text-anchor="middle" font-family="Arial" font-size="13.5">${pk ? 'PK' : 'FK'}</text>`;
    const t = col + ' ' + (type === 'integer' ? 'int' : type) + (nul === 'NOT NULL' ? ' NOT NULL' : '');
    shapes += `<text x="${x + KW + 10}" y="${ry}" font-family="Arial" font-size="13.5" ${pk ? 'font-weight="bold" text-decoration="underline"' : ''}>${esc(t)}</text>`;
  });
}
const rowY = (n, col) => boxes[n].y + HH + boxes[n].rows.findIndex((r) => r[0] === col) * RH + RH / 2;
// relasi: [induk, kolom PK, anak, kolom FK, warna]
const RELS = [
  ['cameras', 'id', 'shipping_quotes', 'product_id', '#f4a261'],
  ['cameras', 'id', 'orders', 'product_id', '#2a9d8f'],
  ['orders', 'order_id', 'receipt_attempts', 'order_id', '#1d3fbf'],
  ['visitors', 'id', 'orders', 'visitor_id', '#6aa84f'],
  ['visitors', 'id', 'visitor_sessions', 'visitor_id', '#7b4fd0']
];
let i = 0;
for (const [p, pc, c, cc, col] of RELS) {
  const P = boxes[p], C = boxes[c];
  const py = rowY(p, pc), cy = rowY(c, cc);
  // sisi: induk di kiri anak -> keluar kanan induk, masuk kiri anak; sebaliknya
  let px, cx, dirC;
  if (P.x + P.w <= C.x) { px = P.x + P.w; cx = C.x; dirC = -1; } // anak di kanan: garis datang dari kiri
  else if (C.x + C.w <= P.x) { px = P.x; cx = C.x + C.w; dirC = 1; } // anak di kiri
  else { // vertikal: anak di bawah/atas, pakai sisi kiri bersama
    px = P.x; cx = C.x; dirC = -1;
  }
  const off = (i % 3) * 8;
  let pts;
  if (P.x + P.w <= C.x || C.x + C.w <= P.x) {
    const mx = (px + cx) / 2 + (dirC === -1 ? off : -off);
    pts = [[px, py], [mx, py], [mx, cy], [cx, cy]];
  } else {
    const mx = P.x - 30 - off;
    pts = [[px, py], [mx, py], [mx, cy], [cx, cy]];
    dirC = -1; // masuk dari kiri
  }
  lines += `<polyline points="${pts.map((q) => q.join(',')).join(' ')}" fill="none" stroke="${col}" stroke-width="1.8"/>`;
  // induk: palang satu
  const sgnP = pts[1][0] >= px ? 1 : -1;
  lines += `<line x1="${px + sgnP * 14}" y1="${py - 8}" x2="${px + sgnP * 14}" y2="${py + 8}" stroke="${col}" stroke-width="2"/>`;
  // anak: kaki gagak (tiga cabang) + palang
  const sgn = pts[2][0] <= cx ? -1 : 1; // arah dari anak ke tengah garis
  const e = [cx, cy];
  lines += [-9, 0, 9].map((o) => `<line x1="${cx + sgn * 16}" y1="${cy}" x2="${cx}" y2="${cy + o}" stroke="${col}" stroke-width="1.8"/>`).join('');
  lines += `<line x1="${cx + sgn * 22}" y1="${cy - 8}" x2="${cx + sgn * 22}" y2="${cy + 8}" stroke="${col}" stroke-width="2"/>`;
  i++;
}
let maxX = 0, maxY = 0;
Object.values(boxes).forEach((b) => { maxX = Math.max(maxX, b.x + b.w); maxY = Math.max(maxY, b.y + b.h); });
const W = maxX + 40, H = maxY + 40;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#fff"/>${lines}${shapes}</svg>`;
fs.writeFileSync('fis.svg', svg);
await sharp(Buffer.from(svg), { density: 150 }).png().toFile('fis.png');
console.log(W, H);
