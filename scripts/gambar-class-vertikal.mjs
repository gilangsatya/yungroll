// Class Diagram (revisi dosen, pola contoh yang sudah lolos revisi): semua alur terpusat pada SATU controller (ApiRoutes).
//   baris 1: View (kiri) --dependency--> Controller (kanan, <<Interface>>)
//   baris 2: Model dan layanan luar (BiteshipAPI, MidtransAPI) --dependency, panah naik--> Controller
//   baris 3: Database (class koneksi, hanya variabel) <-- asosiasi (garis penuh, 1 di model, * di Database) -- Model
// Hanya Model yang terhubung ke Database; layanan luar tidak.
// Pakai: node scripts/gambar-class-vertikal.mjs docs/diagram   (menulis class-diagram-checkout.* dan class-diagram-YGR-002.*)
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const sharp = require('sharp');

const LH = 34,
  PAD = 16,
  FS = 23,
  MARGIN = 40;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Ukuran kotak dari jumlah baris dan teks terpanjang.
function measure({ name, attrs = [], methods = [], stereo }) {
  const head = stereo ? 96 : 62,
    parts = [attrs, methods].filter((p) => p.length);
  const h = head + parts.reduce((s, p) => s + p.length * LH + 18, 0);
  const w = Math.max(...[...attrs, ...methods].map((s) => s.length * 14), name.length * 17, 280) + PAD * 2;
  return { w: Math.ceil(w / 10) * 10, h };
}

function build(cfg) {
  let svg = '';
  const text = (x, y, s, o = {}) =>
    (svg += `<text x="${x}" y="${y}" font-family="Arial, Helvetica, sans-serif" font-size="${o.size || FS}" ${o.bold ? 'font-weight="bold"' : ''} ${o.italic ? 'font-style="italic"' : ''} ${o.anchor ? `text-anchor="${o.anchor}"` : ''} fill="#000">${esc(s)}</text>`);
  const line = (x1, y1, x2, y2, dash = true) =>
    (svg += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#000" stroke-width="2.5" ${dash ? 'stroke-dasharray="14 10"' : ''}/>`);
  // kepala panah terbuka; arah: u (atas), d (bawah), r (kanan)
  const head = (x, y, dir) => {
    const d = {
      u: `M${x - 12},${y + 22} L${x},${y} L${x + 12},${y + 22}`,
      d: `M${x - 12},${y - 22} L${x},${y} L${x + 12},${y - 22}`,
      r: `M${x - 22},${y - 12} L${x},${y} L${x - 22},${y + 12}`
    }[dir];
    svg += `<path d="${d}" fill="none" stroke="#000" stroke-width="2.5"/>`;
  };
  function draw(b, x, y) {
    const m = b.m;
    svg += `<rect x="${x}" y="${y}" width="${m.w}" height="${m.h}" fill="#fff" stroke="#000" stroke-width="3"/>`;
    if (b.stereo) {
      text(x + m.w / 2, y + 38, `<<${b.stereo}>>`, { anchor: 'middle', size: 22, italic: true });
      text(x + m.w / 2, y + 76, b.name, { anchor: 'middle', size: 29, bold: true });
    } else text(x + m.w / 2, y + 42, b.name, { anchor: 'middle', size: 29, bold: true });
    let cy = y + (b.stereo ? 96 : 62);
    [b.attrs || [], b.methods || []]
      .filter((p) => p.length)
      .forEach((p) => {
        line(x, cy, x + m.w, cy, false);
        p.forEach((s, i) => text(x + PAD, cy + 27 + i * LH, s));
        cy += p.length * LH + 18;
      });
    return { x, y, w: m.w, h: m.h, cx: x + m.w / 2, top: y, bottom: y + m.h, left: x, right: x + m.w };
  }
  const withM = (b) => ({ ...b, m: measure(b) });
  const t2 = cfg.tier2.map(withM),
    view = withM(cfg.view),
    ctl = withM(cfg.ctl),
    db = withM(cfg.db);
  // baris 2 dari kiri ke kanan
  let x = MARGIN;
  const pos2 = t2.map((b) => {
    const p = x;
    x += b.m.w + 60;
    return p;
  });
  const row2W = x - 60 + MARGIN;
  const mid2 = (pos2[0] + pos2[pos2.length - 1] + t2[t2.length - 1].m.w) / 2;
  // baris 1: Controller di atas tengah baris 2, View di kirinya
  const ctlX = Math.max(mid2 - ctl.m.w / 2, MARGIN + view.m.w + 220);
  const W = Math.max(row2W, ctlX + ctl.m.w + MARGIN);
  const y1 = 30,
    h1 = Math.max(view.m.h, ctl.m.h);
  const y2 = y1 + h1 + 200,
    h2 = Math.max(...t2.map((b) => b.m.h));
  const y3 = y2 + h2 + 170,
    H = y3 + db.m.h + 40;
  const C = draw(ctl, ctlX, y1),
    V = draw(view, MARGIN, y1);
  const P2 = t2.map((b, i) => ({ ...draw(b, pos2[i], y2), b }));
  // View --> Controller (dependency, mendatar)
  const vy = y1 + 70;
  line(V.right, vy, C.left, vy);
  head(C.left, vy, 'r');
  text((V.right + C.left) / 2, vy - 14, 'Dependency', { anchor: 'middle' });
  // Model/layanan luar --> Controller (dependency, panah naik ke Controller lewat satu batang)
  const bus = y2 - 90;
  P2.forEach((p) => line(p.cx, p.top, p.cx, bus));
  const xs = P2.map((p) => p.cx);
  line(Math.min(...xs, C.cx), bus, Math.max(...xs, C.cx), bus);
  line(C.cx, bus, C.cx, C.bottom);
  head(C.cx, C.bottom, 'u');
  text(C.cx + 14, (bus + C.bottom) / 2 + 8, 'Dependency');
  // Database di bawah model yang terhubung (asosiasi, garis penuh, 1 di model dan * di Database)
  const dbm = P2.filter((p) => p.b.db);
  const dx1 = dbm[0].left,
    dx2 = dbm[dbm.length - 1].right;
  const D = draw({ ...db, m: { w: Math.max(db.m.w, dx2 - dx1), h: db.m.h } }, dx1, y3);
  dbm.forEach((p) => {
    line(p.cx, p.bottom, p.cx, D.top, false);
    head(p.cx, D.top, 'd');
    text(p.cx + 12, p.bottom + 34, '1', { bold: true, size: 26 });
    text(p.cx + 14, D.top - 16, '*', { bold: true, size: 26 });
  });
  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#fff"/>${svg}</svg>`,
    W,
    H
  };
}

const CHECKOUT = {
  view: {
    name: 'CheckoutForm',
    attrs: ['+selectedArea: object', '+selectedRate: object'],
    methods: [
      '+openCheckout(productId)',
      '+searchArea(keyword)',
      '+getRates()',
      '+showPayment(token)',
      '+startPayment(route, body)',
      '+checkStatus(orderId)',
      '+apiJson(response)',
      '+submit(event)'
    ]
  },
  ctl: {
    name: 'ApiRoutes',
    stereo: 'Interface',
    methods: [
      '+api(req, env, ctx, path, url)',
      '+checkAndSetPaid(env, order)',
      '+requireSameOrigin(req)',
      '+limit(req, env, key, max, ms)'
    ]
  },
  tier2: [
    {
      name: 'BiteshipAPI',
      stereo: 'Service',
      methods: ['+biteship(env, route,', '   method, body)', '+normalizeArea(a)']
    },
    {
      name: 'CheckoutModel',
      db: true,
      attrs: ['+productId: string', '+destinationAreaId: string', '+shippingQuoteId: string'],
      methods: [
        '+getProduct(env, productId)',
        '+validateBuyer(body)',
        '+listProducts(env)',
        '+saveQuote(env, quote)',
        '+useQuote(env, quoteId)',
        '+saveOrder(env, order)',
        '+markFailed(env, orderId)'
      ]
    },
    {
      name: 'PaymentModel',
      db: true,
      attrs: ['+orderId: string', '+status: string', '+receiptStatus: string'],
      methods: [
        '+orderPublic(o)',
        '+maybeReceipt(env, orderId, force)',
        '+sendResend(env, mail)',
        '+getOrder(env, orderId)',
        '+updateStatus(env, orderId, status)',
        '+setSold(env, productId)',
        '+updateReceipt(env, orderId, status)'
      ]
    },
    {
      name: 'MidtransAPI',
      stereo: 'Service',
      methods: ['+createSnap(env, orderId,', '   amount, items, buyer)', '+getMidtransStatus(env, order)']
    }
  ],
  db: { name: 'Database', attrs: ['+DB: D1Database'] }
};
const YGR002 = {
  view: {
    name: 'CameraForm',
    attrs: ['+state: object', '+MAX_PHOTO_BYTES: number', '+PHOTO_TYPES: Set'],
    methods: [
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
  },
  ctl: {
    name: 'ApiRoutes',
    stereo: 'Interface',
    methods: [
      '+api(req, env, ctx, path, url)',
      '+adminRoutes(req, env, path)',
      '+requireAdmin(req, env, write)',
      '+requireSameOrigin(req)',
      '+limit(req, env, key, max, ms)',
      '+validImage(buffer, type)'
    ]
  },
  tier2: [
    {
      name: 'CameraModel',
      db: true,
      attrs: [
        '+id: string',
        '+brand: string',
        '+model: string',
        '+price: number',
        '+status: string',
        '+published: number',
        '+condition: string',
        '+img: string',
        '+conditionPhotos: array',
        '+shots: array',
        '+isDemo: boolean'
      ],
      methods: [
        '+listProducts(env, all)',
        '+getProduct(env, productId)',
        '+validateProduct(body, prior)',
        '+savePhoto(env, file)',
        '+validatePhotoRefs(env, p)',
        '+updateProduct(env, p, isNew)'
      ]
    }
  ],
  db: { name: 'Database', attrs: ['+DB: D1Database', '+PHOTOS: R2Bucket'] }
};

const out = process.argv[2] || 'docs/diagram';
fs.mkdirSync(out, { recursive: true });
for (const [name, cfg] of [
  ['checkout', CHECKOUT],
  ['YGR-002', YGR002]
]) {
  const { svg, W, H } = build(cfg);
  fs.writeFileSync(`${out}/class-diagram-${name}.svg`, svg);
  await sharp(Buffer.from(svg), { density: 192 }).png().toFile(`${out}/class-diagram-${name}.png`);
  console.log(`class-diagram-${name}`, W, 'x', H);
}
