// Pakai: node scripts/gambar-class-diagram-checkout.mjs <awalan-berkas-keluaran>. Class Diagram fitur Checkout (P-005/P-006),
// supaya sejajar dengan Sequence Diagram yang sudah ada (keduanya menyebut CheckoutModel dan PaymentModel). Aturan sama dengan
// gambar-class-diagram.mjs: satu controller pusat (ApiRoutes, <<Interface>>), dependency tanpa angka, cuma Model dan Controller
// yang terhubung ke Database, tanpa relasi antar tabel.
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
  const d = {
    r: `M${x - 22},${y - 12} L${x},${y} L${x - 22},${y + 12}`,
    l: `M${x + 22},${y - 12} L${x},${y} L${x + 22},${y + 12}`,
    d: `M${x - 12},${y - 22} L${x},${y} L${x + 12},${y - 22}`
  }[dir];
  svg += `<path d="${d}" fill="none" stroke="#000" stroke-width="2.5"/>`;
};
const mult = (x, y, s) => text(x, y, s, { bold: true, size: 26 });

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
  660,
  'CheckoutForm',
  ['+selectedArea: object', '+selectedRate: object'],
  ['+startPayment(route, body)', '+checkStatus(orderId)', '+apiJson(response)', '+submit(event)']
);
// Satu controller sebagai pusat (sama dengan Class Diagram YGR-002): seluruh endpoint publik checkout lewat ApiRoutes.
const routes = box(
  860,
  30,
  760,
  'ApiRoutes',
  [],
  [
    '+api(req, env, ctx, path, url)',
    '+createSnap(env, orderId, amount, items, buyer)',
    '+checkAndSetPaid(env, order)',
    '+requireSameOrigin(req)',
    '+limit(req, env, key, max, ms)'
  ],
  true
);
const ROW = 760;
// CheckoutModel (konseptual): fungsi data/store.js + query order dan shipping_quotes pada routes/api.js (sama dengan Sequence Diagram Gambar 20).
const checkoutModel = box(
  30,
  ROW,
  700,
  'CheckoutModel',
  ['+productId: string', '+destinationAreaId: string', '+shippingQuoteId: string'],
  [
    '+getProduct(env, productId)',
    '+validateBuyer(body)',
    '+listProducts(env)',
    '+saveQuote(env, quote)',
    '+useQuote(env, quoteId)',
    '+saveOrder(env, order)',
    '+markFailed(env, orderId)'
  ]
);
// PaymentModel (konseptual): query orders/cameras pada routes/api.js, integrations/midtrans.js, integrations/email.js (sama dengan Sequence Diagram Gambar 21).
const paymentModel = box(
  1340,
  ROW,
  700,
  'PaymentModel',
  ['+orderId: string', '+status: string', '+receiptStatus: string'],
  [
    '+orderPublic(o)',
    '+maybeReceipt(env, orderId, force)',
    '+sendResend(env, mail)',
    '+getOrder(env, orderId)',
    '+updateStatus(env, orderId, status)',
    '+setSold(env, productId)',
    '+updateReceipt(env, orderId, status)'
  ]
);
const db = box(
  checkoutModel.x,
  Math.max(checkoutModel.bottom, paymentModel.bottom) + 150,
  paymentModel.right - checkoutModel.x,
  'Database',
  ['+DB: D1Database'],
  []
);
const H = db.bottom + 30;

// CheckoutForm ..> ApiRoutes: formulir checkout memanggil rute controller lewat HTTP (dependency, tanpa angka).
line(form.right, 125, routes.x, 125, { dash: true });
arrow(routes.x, 125, 'r');
text(780, 160, 'Dependency', { size: 23, anchor: 'middle' });
// ApiRoutes ..> CheckoutModel dan PaymentModel: satu batang lalu bercabang (dependency, tanpa angka).
const BUS = 690;
line(routes.cx, routes.bottom, routes.cx, BUS, { dash: true });
line(checkoutModel.cx, BUS, paymentModel.cx, BUS, { dash: true });
text(routes.cx + 14, 560, 'Dependency', { size: 23 });
for (const c of [checkoutModel, paymentModel]) {
  line(c.cx, BUS, c.cx, ROW, { dash: true });
  arrow(c.cx, ROW, 'd');
}
// Relasi db (garis penuh, 1 ke *): hanya kedua Model dan ApiRoutes yang terhubung ke Database; View tidak.
for (const m of [checkoutModel, paymentModel]) {
  line(m.cx, m.bottom, m.cx, db.y);
  arrow(m.cx, db.y, 'd');
  mult(m.cx + 12, m.bottom + 34, '1');
  mult(m.cx + 14, db.y - 22, '*');
}
// ApiRoutes -> Database: pembuatan dan pembaruan order dicatat lewat ApiRoutes juga (rute webhook/status).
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
