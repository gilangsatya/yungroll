// Pakai: node scripts/gambar-class-diagram.mjs <awalan-berkas-keluaran>. Menggambar Class Diagram YGR-002 sesuai ketentuan dosen (satu controller pusat, dependency tanpa angka, hanya Model dan Controller yang terhubung ke Database, tanpa relasi antar tabel):
// satu class per file (nama class mengikuti nama file), controller memakai bentuk Interface (<<Interface>>), class lain memakai bentuk Class 5
// tanpa teks stereotype, compartment kosong dihapus, panah dependency (putus-putus) dan relasi db (association, garis penuh) dengan multiplicity.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const sharp = require('sharp');

const W = 2140,
  LH = 37.5,
  PAD = 18;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
let svg = '';
const text = (x, y, s, o = {}) =>
  (svg += `<text x="${x}" y="${y}" font-family="Arial, Helvetica, sans-serif" font-size="${o.size || 25}" ${o.bold ? 'font-weight="bold"' : ''} ${o.italic ? 'font-style="italic"' : ''} ${o.anchor ? `text-anchor="${o.anchor}"` : ''} fill="#000">${esc(s)}</text>`);
const line = (x1, y1, x2, y2, o = {}) =>
  (svg += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#000" stroke-width="2.5" ${o.dash ? 'stroke-dasharray="14 10"' : ''}/>`);
const rect = (x, y, w, h) =>
  (svg += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff" stroke="#000" stroke-width="3"/>`);
const arrow = (x, y, dir) => {
  // kepala panah terbuka; dir = 'r' | 'l' | 'd'
  const d = {
    r: `M${x - 22},${y - 12} L${x},${y} L${x - 22},${y + 12}`,
    l: `M${x + 22},${y - 12} L${x},${y} L${x + 22},${y + 12}`,
    d: `M${x - 12},${y - 22} L${x},${y} L${x + 12},${y - 22}`
  }[dir];
  svg += `<path d="${d}" fill="none" stroke="#000" stroke-width="2.5"/>`;
};
const mult = (x, y, s) => text(x, y, s, { bold: true, size: 26 });

// Kotak class: interface = header <<Interface>> + nama; class biasa = nama saja. Compartment yang kosong tidak digambar.
function box(x, y, w, name, attrs, methods, iface = false) {
  const head = iface ? 96 : 62,
    parts = [attrs, methods].filter((p) => p.length);
  const h = head + parts.reduce((s, p) => s + p.length * LH + 18, 0);
  rect(x, y, w, h);
  if (iface) {
    text(x + w / 2, y + 38, '<<Interface>>', { anchor: 'middle', size: 24, italic: true });
    text(x + w / 2, y + 76, name, { anchor: 'middle', size: 30, bold: true });
  } else text(x + w / 2, y + 42, name, { anchor: 'middle', size: 30, bold: true });
  let cy = y + head;
  parts.forEach((p) => {
    line(x, cy, x + w, cy);
    p.forEach((s, i) => text(x + PAD, cy + 36 + i * LH, s));
    cy += p.length * LH + 18;
  });
  return { x, y, w, h, cx: x + w / 2, right: x + w, bottom: y + h };
}

const form = box(
  30,
  30,
  680,
  'CameraForm',
  ['+state: object', '+MAX_PHOTO_BYTES: number', '+PHOTO_TYPES: Set'],
  [
    '+load()',
    '+render()',
    '+openEditor(id)',
    '+makePreview(file)',
    '+photoProblem(file)',
    '+upload(file)',
    '+api(path, method, body)',
    '+editorMessage(message)',
    '+submit(event)'
  ]
);
// Satu controller sebagai pusat seluruh aktivitas (rute API, admin, sesi, CSRF, batas percobaan, dan pemeriksaan isi foto).
const routes = box(
  880,
  30,
  760,
  'ApiRoutes',
  [],
  [
    '+api(req, env, ctx, path, url)',
    '+adminRoutes(req, env, path)',
    '+requireAdmin(req, env, write)',
    '+requireSameOrigin(req)',
    '+limit(req, env, key, max, ms)',
    '+validImage(buffer, type)'
  ],
  true
);
const ROW = 760;
const validator = box(
  30,
  ROW,
  620,
  'CameraValidator',
  [],
  ['+validateProduct(body, prior)', '+string(value, max)', '+fail(message, status)']
);
const model = box(
  1360,
  ROW,
  680,
  'CameraModel',
  [
    '+id: string',
    '+brand: string',
    '+model: string',
    '+price: number',
    '+status: string',
    '+published: boolean',
    '+condition: string',
    '+img: string',
    '+conditionPhotos: string[4]',
    '+shots: string[1..6]',
    '+isDemo: boolean'
  ],
  [
    '+listProducts(env, all)',
    '+getProduct(env, productId)',
    '+updateProduct(env, p, isNew)',
    '+validatePhotoRefs(env, p)'
  ]
);
const db = box(
  880,
  model.bottom + 150,
  model.right - 880,
  'Database',
  ['+DB: D1Database', '+PHOTOS: R2Bucket'],
  []
);
const H = db.bottom + 30;

// CameraForm ..> ApiRoutes: tombol pada view memanggil rute controller lewat HTTP (dependency, tanpa angka).
line(form.right, 125, routes.x, 125, { dash: true });
arrow(routes.x, 125, 'r');
text(790, 160, 'Dependency', { size: 23, anchor: 'middle' });
// ApiRoutes ..> CameraValidator dan CameraModel: satu batang lalu bercabang (dependency, tanpa angka).
const BUS = 690;
line(routes.cx, routes.bottom, routes.cx, BUS, { dash: true });
line(validator.cx, BUS, model.cx, BUS, { dash: true });
text(routes.cx + 14, 560, 'Dependency', { size: 23 });
for (const c of [validator, model]) {
  line(c.cx, BUS, c.cx, ROW, { dash: true });
  arrow(c.cx, ROW, 'd');
}
// Relasi db (garis penuh, 1 ke *): hanya CameraModel dan ApiRoutes yang terhubung ke Database; CameraValidator tidak.
line(model.cx, model.bottom, model.cx, db.y);
arrow(model.cx, db.y, 'd');
mult(model.cx + 12, model.bottom + 34, '1');
mult(model.cx + 14, db.y - 22, '*');
// ApiRoutes -> Database: sesi admin, batas percobaan, dan unggah foto ke R2 (PHOTOS).
const CH = W - 40,
  DY = db.y + 120;
line(routes.right, 150, CH, 150);
line(CH, 150, CH, DY);
line(CH, DY, db.right, DY);
arrow(db.right, DY, 'l');
mult(routes.right + 12, 138, '1');
mult(db.right + 30, DY - 14, '*');

const out = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="100%" height="100%" fill="#fff"/>${svg}</svg>`;
fs.writeFileSync(process.argv[2] + '.svg', out);
await sharp(Buffer.from(out))
  .png()
  .toFile(process.argv[2] + '.png');
console.log('selesai', W, 'x', H);
