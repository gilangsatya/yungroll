// Menggambar ERD database YUNGROLL gaya tabel (acuan dosen): kotak tabel dengan kolom PK/FK, nama kolom + tipe + NOT NULL,
// dan relasi berwarna dengan ujung crow's foot pada sisi FK. Skema dari scripts/srs-db.json (mengikuti migrations/0001 dan 0003).
// Pakai: node scripts/gambar-erd-tabel.mjs docs/diagram/erd-yungroll-tabel
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const sharp = require('sharp');
const db = JSON.parse(fs.readFileSync(new URL('./srs-db.json', import.meta.url), 'utf8'));
const W = 1030,
  H = 1070,
  RH = 30,
  HH = 34,
  KW = 44;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// Posisi kiri-atas tiap tabel dan lebarnya.
const POS = {
  cameras: [60, 40, 330],
  shipping_quotes: [60, 430, 330],
  orders: [560, 40, 400],
  receipt_attempts: [560, 640, 400],
  admin_sessions: [20, 930, 310],
  rate_limits: [345, 930, 310],
  quiz_config: [670, 930, 310]
};
let g = '',
  lines = '';
const pos = {};
for (const t of db.tables) {
  const [x, y, w] = POS[t.name],
    h = HH + t.cols.length * RH;
  pos[t.name] = { x, y, w, h, rows: {} };
  g += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff" stroke="#000" stroke-width="1.5"/>`;
  g += `<text x="${x + w / 2}" y="${y + 23}" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="18" font-weight="bold">${esc(t.name)}</text>`;
  g += `<line x1="${x}" y1="${y + HH}" x2="${x + w}" y2="${y + HH}" stroke="#000"/><line x1="${x + KW}" y1="${y + HH}" x2="${x + KW}" y2="${y + h}" stroke="#000"/>`;
  t.cols.forEach(([n, ty, nl, , , key], i) => {
    const cy = y + HH + i * RH + RH / 2;
    pos[t.name].rows[n] = cy;
    if (i === 0) g += `<line x1="${x}" y1="${y + HH + RH}" x2="${x + w}" y2="${y + HH + RH}" stroke="#000"/>`; // garis di bawah baris PK
    if (key)
      g += `<text x="${x + KW / 2}" y="${cy + 6}" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="18" font-weight="bold">${key === 'PK' ? '*' : '**'}</text>`;
    const label = `${n} ${ty}${nl === 'NOT NULL' ? ' NOT NULL' : ''}`;
    g += `<text x="${x + KW + 12}" y="${cy + 6}" font-family="Arial,Helvetica,sans-serif" font-size="16" ${key === 'PK' ? 'font-weight="bold" text-decoration="underline"' : ''}>${esc(label)}</text>`;
  });
}
// Crow's foot di ujung (x,y) menghadap ke arah dir (+1 = garis datang dari kiri, -1 = dari kanan): batang tegak lalu tiga kaki.
const foot = (x, y, dir, c) =>
  `<g stroke="${c}" stroke-width="2" fill="none"><line x1="${x - dir * 14}" y1="${y}" x2="${x}" y2="${y - 9}"/><line x1="${x - dir * 14}" y1="${y}" x2="${x}" y2="${y + 9}"/><line x1="${x - dir * 14}" y1="${y}" x2="${x}" y2="${y}"/><line x1="${x - dir * 18}" y1="${y - 9}" x2="${x - dir * 18}" y2="${y + 9}"/></g>`;
// Label kardinalitas (1 di sisi PK, N di sisi FK) dan nama relasi, memakai warna relasi agar mudah dipasangkan.
const lbl = (x, y, s, c, anchor = 'middle') =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="Arial,Helvetica,sans-serif" font-size="15" font-weight="bold" fill="${c}">${s}</text>`;
const lblV = (x, y, s, c) =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="15" font-weight="bold" fill="${c}" transform="rotate(-90 ${x} ${y})">${s}</text>`; // nama relasi tegak di lorong garis sempit, agar tidak terpotong tepi kanvas
db.relations.forEach((r, k) => {
  const [ft, fc] = r.from.split('.'),
    [tt, tc] = r.to.split('.'),
    a = pos[ft],
    b = pos[tt],
    ay = a.rows[fc],
    by = b.rows[tc],
    c = r.color;
  let d, endx, dir, startx, nameAt;
  if (ft === 'cameras' && tt === 'shipping_quotes') {
    // keluar dari kiri cameras, turun di tepi kiri, masuk dari kiri shipping_quotes
    d = `M${a.x} ${ay} L${26} ${ay} L${26} ${by} L${b.x} ${by}`;
    endx = b.x;
    dir = 1;
    startx = a.x;
    nameAt = lblV(26, (ay + by) / 2, r.name, c);
  } else if (b.x === a.x) {
    // satu kolom: keluar dari kanan tabel asal, turun di tepi kanan, masuk dari kanan tabel tujuan
    d = `M${a.x + a.w} ${ay} L${a.x + a.w + 26} ${ay} L${a.x + a.w + 26} ${by} L${b.x + b.w} ${by}`;
    endx = b.x + b.w;
    dir = -1;
    startx = a.x + a.w;
    nameAt = lblV(a.x + a.w + 26, (ay + by) / 2, r.name, c);
  } else if (b.x > a.x + a.w) {
    // keluar dari kanan, belok di tengah celah, masuk dari kiri
    const mx = a.x + a.w + (b.x - a.x - a.w) / 2 + (k === 0 ? -10 : 10);
    d = `M${a.x + a.w} ${ay} L${mx} ${ay} L${mx} ${by} L${b.x} ${by}`;
    endx = b.x;
    dir = 1;
    startx = a.x + a.w;
    nameAt = lbl((startx + endx) / 2, Math.min(ay, by) - 14, r.name, c);
  }
  lines += `<path d="${d}" fill="none" stroke="${c}" stroke-width="2"/>` + foot(endx, by, dir, c);
  lines +=
    lbl(startx + dir * 10, ay - 8, '1', c, dir === 1 ? 'start' : 'end') +
    lbl(endx - dir * 14, by - 8, 'N', c, dir === 1 ? 'end' : 'start');
  lines += nameAt;
});
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#fff"/>${lines}${g}</svg>`;
const out = process.argv[2] || 'docs/diagram/erd-yungroll-tabel';
fs.writeFileSync(out + '.svg', svg);
await sharp(Buffer.from(svg), { density: 150 })
  .png()
  .toFile(out + '.png');
console.log('selesai:', out);
