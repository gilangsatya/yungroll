// Pakai: node scripts/gambar-class-diagram.mjs <awalan-berkas-keluaran>. Menggambar Class Diagram YGR-002 sesuai ketentuan dosen:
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
  'FormAdminPanel',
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
const routes = box(
  880,
  30,
  680,
  'AdminRoutes',
  [],
  ['+adminRoutes(req, env, path)', '+validImage(buffer, type)'],
  true
);
const ROW = 740;
const core = box(30, ROW, 400, 'Core', [], ['+validateProduct(body, prior)']);
const auth = box(490, ROW, 420, 'Auth', [], ['+adminSession(req, env)', '+requireAdmin(req, env, write)']);
const http = box(970, ROW, 470, 'Http', [], ['+requireSameOrigin(req)', '+limit(req, env, key, max, ms)']);
const store = box(
  1500,
  ROW,
  560,
  'Store',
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
  490,
  store.bottom + 150,
  store.right - 490,
  'Database',
  ['+DB: D1Database', '+PHOTOS: R2Bucket'],
  []
);
const H = db.bottom + 30;

// FormAdminPanel ..> AdminRoutes (1 ke 1): tombol pada view memanggil rute controller lewat HTTP.
line(form.right, 125, routes.x, 125, { dash: true });
arrow(routes.x, 125, 'r');
mult(form.right + 12, 112, '1');
mult(routes.x - 36, 112, '1');
text(745, 160, 'Dependency', { size: 23 });
// AdminRoutes ..> Core, Auth, Http, Store (1 ke 1): satu batang lalu bercabang ke tiap class.
const BUS = 670;
line(routes.cx, routes.bottom, routes.cx, BUS, { dash: true });
line(core.cx, BUS, store.cx, BUS, { dash: true });
mult(routes.cx + 12, routes.bottom + 34, '1');
text(routes.cx + 14, 560, 'Dependency', { size: 23 });
for (const c of [core, auth, http, store]) {
  line(c.cx, BUS, c.cx, ROW, { dash: true });
  arrow(c.cx, ROW, 'd');
  mult(c.cx + 12, ROW - 16, '1');
}
// Relasi db (garis penuh, 1 ke *): Auth (admin_sessions), Http (rate_limits), Store (cameras dan foto R2) ke Database.
for (const c of [auth, http, store]) {
  line(c.cx, c.bottom, c.cx, db.y);
  arrow(c.cx, db.y, 'd');
  mult(c.cx + 12, c.bottom + 34, '1');
  mult(c.cx + 14, db.y - 22, '*');
}
// AdminRoutes -> Database (1 ke *): unggah foto ke R2 (PHOTOS).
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
