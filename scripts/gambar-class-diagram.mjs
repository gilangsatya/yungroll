// Pakai: node scripts/gambar-class-diagram.mjs <awalan-berkas-keluaran>. Menggambar ulang Gambar 12 (Class Diagram YGR-009) dengan peran class yang jelas: view, controller, model, database.
// Nama class, atribut, dan fungsi SAMA dengan gambar lama (sesuai source); hanya stereotype diperjelas.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const sharp = require('sharp');

const W = 1950, H = 1592, LH = 37.5, HEAD = 100, PAD = 18;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
let svg = '';
const text = (x, y, s, o = {}) => (svg += `<text x="${x}" y="${y}" font-family="Arial, Helvetica, sans-serif" font-size="${o.size || 25}" ${o.bold ? 'font-weight="bold"' : ''} ${o.anchor ? `text-anchor="${o.anchor}"` : ''} fill="#000">${esc(s)}</text>`);
const line = (x1, y1, x2, y2, o = {}) => (svg += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#000" stroke-width="${o.w || 2.5}" ${o.dash ? 'stroke-dasharray="14 10"' : ''}/>`);
const rect = (x, y, w, h, fill = 'none', sw = 3) => (svg += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="#000" stroke-width="${sw}"/>`);
const arrow = (x, y, dir) => { // kepala panah terbuka; dir = 'r' | 'l' | 'd'
  const d = { r: `M${x - 22},${y - 12} L${x},${y} L${x - 22},${y + 12}`, l: `M${x + 22},${y - 12} L${x},${y} L${x + 22},${y + 12}`, d: `M${x - 12},${y - 22} L${x},${y} L${x + 12},${y - 22}` }[dir];
  svg += `<path d="${d}" fill="none" stroke="#000" stroke-width="2.5"/>`;
};

function box(x, y, w, name, stereotype, attrs, methods) {
  const attrH = attrs.length ? attrs.length * LH + 16 : 36, methH = methods.length ? methods.length * LH + 16 : 36;
  const h = HEAD + attrH + methH;
  rect(x, y, w, h);
  rect(x, y, w, HEAD, '#EEEEEE');
  text(x + w / 2, y + 40, `<<${stereotype}>>`, { anchor: 'middle', size: 24 });
  text(x + w / 2, y + 80, name, { anchor: 'middle', size: 31, bold: true });
  line(x, y + HEAD + attrH, x + w, y + HEAD + attrH);
  attrs.forEach((a, i) => text(x + PAD, y + HEAD + 36 + i * LH, a));
  methods.forEach((m, i) => text(x + PAD, y + HEAD + attrH + 36 + i * LH, m));
  return { x, y, w, h, right: x + w, bottom: y + h };
}

const form = box(32, 32, 735, 'FormKamera', 'view',
  ['+state: object', '+MAX_PHOTO_BYTES: number', '+PHOTO_TYPES: Set'],
  ['+load()', '+render()', '+openEditor(id)', '+makePreview(file)', '+photoProblem(file)', '+upload(file)', '+api(path, method, body)', '+editorMessage(message)', '+submit(event)']);
const routes = box(1040, 32, 818, 'AdminRoutes', 'controller', [],
  ['+adminRoutes(req, env, path)', '+requireAdmin(req, env, write)', '+requireSameOrigin(req)', '+limit(req, env, key, max, ms)', '+validImage(buffer, type)']);
const valid = box(32, 790, 735, 'ValidasiKamera', 'model', [],
  ['+validateProduct(body, prior)', '+string(value, max)', '+fail(message, status)']);
const model = box(1040, 533, 818, 'ModelKamera', 'model',
  ['+id: string', '+brand: string', '+model: string', '+price: number', '+status: string', '+published: boolean', '+condition: string', '+img: string', '+conditionPhotos: string[4]', '+shots: string[1..6]', '+isDemo: boolean'],
  ['+listProducts(env, all)', '+getProduct(env, productId)', '+updateProduct(env, p, isNew)', '+validatePhotoRefs(env, p)']);
const db = box(1040, 1340, 818, 'Database', 'database', ['+DB: D1Database', '+PHOTOS: R2Bucket'], []);

// FormKamera ..> AdminRoutes
line(form.right, 165, routes.x, 165, { dash: true }); arrow(routes.x, 165, 'r'); text(830, 137, 'Dependency');
// AdminRoutes ..> ValidasiKamera
line(routes.x, 280, 905, 280, { dash: true }); line(905, 280, 905, 915, { dash: true }); line(905, 915, valid.right, 915, { dash: true }); arrow(valid.right, 915, 'l'); text(742, 660, 'Dependency');
// AdminRoutes ..> ModelKamera
const midx = 1458; line(midx, routes.bottom, midx, model.y, { dash: true }); arrow(midx, model.y, 'd'); text(1480, 475, 'Dependency');
// ModelKamera -> Database (1 .. *)
line(1250, model.bottom, 1250, db.y, {}); arrow(1250, db.y, 'd'); text(1270, model.bottom + 38, '1', { bold: true }); text(1270, db.y - 28, '*', { bold: true });
// AdminRoutes -> Database (1 .. *)
line(routes.right, 298, 1908, 298, {}); line(1908, 298, 1908, 1470, {}); line(1908, 1470, db.right, 1470, {}); arrow(db.right, 1470, 'l'); text(1868, 280, '1', { bold: true }); text(1880, 1450, '*', { bold: true });

const out = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="100%" height="100%" fill="#fff"/>${svg}</svg>`;
fs.writeFileSync(process.argv[2] + '.svg', out);
await sharp(Buffer.from(out)).png().toFile(process.argv[2] + '.png');
console.log('selesai', W, 'x', H, '| FormKamera h', form.h, '| ModelKamera bottom', model.bottom, '| Database bottom', db.bottom);
