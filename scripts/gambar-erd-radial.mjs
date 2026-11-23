// ERD YUNGROLL gaya "radial" (atribut menyebar di sekeliling kotak entitas, bukan dua kolom) — mengikuti contoh dosen
// (lihat referensi tim lain yang memakai pola sama). Notasi tetap sama dengan gambar-erd.mjs: kotak = entitas,
// elips = atribut, belah ketupat = relasi, * = Primary Key (digarisbawahi), ** = Foreign Key, 1/N = kardinalitas.
// Satu gambar utuh (bukan dipecah dua) karena sepuluh tabel YUNGROLL masih muat dalam satu kanvas dengan tata letak ini.
// Pakai: node scripts/gambar-erd-radial.mjs docs/diagram/erd-radial
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const sharp = require('sharp');

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
let lines = '',
  shapes = '';
const EW = 164,
  EH = 42; // ukuran elips atribut
const text = (x, y, s, o = {}) =>
  (shapes += `<text x="${x}" y="${y}" font-family="Arial, Helvetica, sans-serif" font-size="${o.size || 15}" text-anchor="middle" ${o.bold ? 'font-weight="bold"' : ''} ${o.ul ? 'text-decoration="underline"' : ''} fill="#000">${esc(s)}</text>`);
const line = (x1, y1, x2, y2, w = 1.5) =>
  (lines += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#000" stroke-width="${w}"/>`);

// Titik potong garis dari pusat kotak (lebar bw, tinggi bh) ke arah sudut theta — dipakai biar garis atribut/relasi nempel pas di tepi kotak.
function boxEdge(cx, cy, bw, bh, theta) {
  const dx = Math.cos(theta),
    dy = Math.sin(theta);
  const tx = dx !== 0 ? bw / 2 / Math.abs(dx) : Infinity;
  const ty = dy !== 0 ? bh / 2 / Math.abs(dy) : Infinity;
  const t = Math.min(tx, ty);
  return [cx + dx * t, cy + dy * t];
}

const entities = [];
// Entitas: kotak persegi panjang dengan nama tabel.
function entity(name, cx, cy, w = 130, h = 56) {
  shapes += `<rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" fill="#fff" stroke="#000" stroke-width="2.5"/>`;
  text(cx, cy + 6, name, { bold: true, size: 16 });
  const e = { name, cx, cy, w, h };
  entities.push(e);
  return e;
}
// Batas kotak gambar (bounding box) dikumpulkan selama menggambar, lalu dipakai untuk menghitung ukuran kanvas otomatis.
const box = { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity };
const grow = (x, y, rx, ry) => {
  box.x1 = Math.min(box.x1, x - rx);
  box.x2 = Math.max(box.x2, x + rx);
  box.y1 = Math.min(box.y1, y - ry);
  box.y2 = Math.max(box.y2, y + ry);
};
// Daftar relasi dicatat dulu supaya sektor atribut tiap entitas bisa menghindari arah garis relasinya.
const rels = [];
const relate = (a, b, label, cardA, cardB) => rels.push({ a, b, label, cardA, cardB });
const angleTo = (a, b) => (Math.atan2(b.cy - a.cy, b.cx - a.cx) * 180) / Math.PI;
// Selisih sudut terkecil (derajat) antara dua arah.
const angDiff = (p, q) => Math.abs(((((p - q) % 360) + 540) % 360) - 180);

// Atribut menyebar radial di sekeliling entitas. Slot sudut yang searah dengan relasi (±margin) dibuang, sisanya dibagi rata;
// jarak berselang-seling dekat/jauh (array r) supaya elips bersebelahan tidak bertumpuk.
function attrs(e, list, { r = [165, 240], margin = 30, offset = 0 } = {}) {
  const avoid = rels.flatMap((x) => (x.a === e ? [angleTo(e, x.b)] : x.b === e ? [angleTo(e, x.a)] : []));
  const n = list.length;
  let slots = [];
  for (let N = n; N <= n * 6; N++) {
    slots = Array.from({ length: N }, (_, i) => offset + (360 * i) / N).filter((d) =>
      avoid.every((a) => angDiff(d, a) > margin)
    );
    if (slots.length >= n) break;
  }
  const pick =
    n === 1 ? [slots[0]] : list.map((_, i) => slots[Math.round((i * (slots.length - 1)) / (n - 1))]);
  list.forEach(([mark, name], i) => {
    const theta = (pick[i] * Math.PI) / 180;
    const rr = r[i % r.length];
    const ax = e.cx + Math.cos(theta) * rr,
      ay = e.cy + Math.sin(theta) * rr;
    const [bx, by] = boxEdge(e.cx, e.cy, e.w, e.h, theta);
    line(bx, by, ax, ay);
    shapes += `<ellipse cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" rx="${EW / 2}" ry="${EH / 2}" fill="#fff" stroke="#000" stroke-width="1.5"/>`;
    text(ax, ay + 5, (mark ? mark + ' ' : '') + name, { size: 14, ul: mark === '*' });
    grow(ax, ay, EW / 2, EH / 2);
  });
}
// Relasi: belah ketupat di tengah garis antar dua entitas, label di dalamnya, kardinalitas 1/N dekat masing-masing entitas.
function drawRelation({ a, b, label, cardA, cardB }) {
  const theta = Math.atan2(b.cy - a.cy, b.cx - a.cx);
  const [ax, ay] = boxEdge(a.cx, a.cy, a.w, a.h, theta);
  const [bx, by] = boxEdge(b.cx, b.cy, b.w, b.h, theta + Math.PI);
  const mx = (ax + bx) / 2,
    my = (ay + by) / 2,
    dw = 84,
    dh = 30;
  line(ax, ay, mx, my);
  line(mx, my, bx, by);
  const dxp = dh * Math.cos(theta + Math.PI / 2),
    dyp = dh * Math.sin(theta + Math.PI / 2);
  shapes += `<polygon points="${mx - Math.cos(theta) * dw},${my - Math.sin(theta) * dw} ${mx - dxp},${my - dyp} ${mx + Math.cos(theta) * dw},${my + Math.sin(theta) * dw} ${mx + dxp},${my + dyp}" fill="#fff" stroke="#000" stroke-width="1.8"/>`;
  text(mx, my + 4, label, { size: 12 });
  // Kardinalitas digeser ke samping garis (tegak lurus) supaya tidak menimpa garis.
  const nx = Math.cos(theta + Math.PI / 2) * 16,
    ny = Math.sin(theta + Math.PI / 2) * 16;
  text(ax + Math.cos(theta) * 28 + nx, ay + Math.sin(theta) * 28 + ny + 7, cardA, { bold: true, size: 22 });
  text(bx - Math.cos(theta) * 28 + nx, by - Math.sin(theta) * 28 + ny + 7, cardB, { bold: true, size: 22 });
}

const P = ['*', 'id'];
// ---- Posisi entitas: berjauhan supaya atribut radial tiap entitas tidak bertabrakan ----
const cameras = entity('cameras', 750, 750, 150, 56);
const shippingQ = entity('shipping_quotes', 750, 1850, 180, 56);
const orders = entity('orders', 2050, 1100, 150, 56);
const receiptA = entity('receipt_attempts', 3400, 650, 200, 56);
const visitors = entity('visitors', 2050, 2450, 150, 56);
const visitorS = entity('visitor_sessions', 750, 2850, 190, 56);
const reviews = entity('reviews', 3400, 2250, 150, 56);
const adminS = entity('admin_sessions', 4100, 1250, 180, 56);
const rateL = entity('rate_limits', 4100, 1700, 160, 56);
const quizC = entity('quiz_config', 4100, 2150, 160, 56);

relate(cameras, shippingQ, 'diberi ongkir', '1', 'N');
relate(cameras, orders, 'memiliki', '1', 'N');
relate(orders, receiptA, 'mengirim receipt', '1', 'N');
relate(visitors, visitorS, 'memiliki', '1', 'N');
relate(visitors, orders, 'memiliki', '1', 'N');

attrs(
  cameras,
  [
    P,
    ['', 'brand'],
    ['', 'model'],
    ['', 'price'],
    ['', 'status'],
    ['', 'published'],
    ['', 'data_json'],
    ['', 'created_at'],
    ['', 'updated_at']
  ],
  { r: [175, 255] }
);
attrs(
  shippingQ,
  [
    P,
    ['**', 'product_id'],
    ['', 'destination_area_id'],
    ['', 'price'],
    ['', 'service_name'],
    ['', 'expires_at'],
    ['', 'used_at']
  ],
  { r: [180, 260] }
);
attrs(
  orders,
  [
    P,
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
  ],
  { r: [250, 345, 440, 535], margin: 20, offset: 9 }
);
attrs(
  receiptA,
  [
    P,
    ['**', 'order_id'],
    ['', 'email'],
    ['', 'attempted_at'],
    ['', 'status'],
    ['', 'provider_id'],
    ['', 'message']
  ],
  { r: [185, 265] }
);
attrs(
  visitors,
  [P, ['', 'google_sub'], ['', 'email'], ['', 'name'], ['', 'created_at'], ['', 'last_login_at']],
  { r: [175, 255] }
);
attrs(visitorS, [P, ['**', 'visitor_id'], ['', 'csrf'], ['', 'expires_at']], { r: [170, 250] });
attrs(
  reviews,
  [
    P,
    ['', 'name'],
    ['', 'stars'],
    ['', 'body'],
    ['', 'product'],
    ['', 'published'],
    ['', 'position'],
    ['', 'created_at'],
    ['', 'updated_at']
  ],
  { r: [190, 270] }
);
attrs(adminS, [P, ['', 'csrf'], ['', 'expires_at']], { r: [160, 230] });
attrs(rateL, [P, ['', 'cnt'], ['', 'expires_at']], { r: [160, 230] });
attrs(quizC, [P, ['', 'data_json'], ['', 'updated_at']], { r: [160, 230] });
rels.forEach(drawRelation);
entities.forEach((e) => grow(e.cx, e.cy, e.w / 2, e.h / 2));

// Keterangan notasi di bawah gambar, selebar isi gambar.
const pad = 60;
const lw = box.x2 - box.x1,
  lx = box.x1,
  ly = box.y2 + 80;
shapes += `<rect x="${lx}" y="${ly}" width="${lw}" height="160" fill="#fff" stroke="#000" stroke-width="2"/>`;
const lt = (dy, s, b) =>
  (shapes += `<text x="${lx + 24}" y="${ly + dy}" font-family="Arial, Helvetica, sans-serif" font-size="${b ? 22 : 18}" ${b ? 'font-weight="bold"' : ''} fill="#000">${esc(s)}</text>`);
lt(36, 'Keterangan notasi', true);
lt(70, 'Persegi panjang = entitas (tabel); elips = atribut (kolom); belah ketupat = relasi.');
lt(
  100,
  '*  = Primary Key (PK, digarisbawahi);  **  = Foreign Key (FK);  1 dan N = kardinalitas (satu atau banyak).'
);
lt(
  130,
  'Relasi bersifat logis (migration D1 tidak mendeklarasikan FOREIGN KEY). admin_sessions, rate_limits, quiz_config, dan reviews berdiri sendiri (tidak punya kolom penghubung ke tabel lain).'
);

const W = Math.round(box.x2 - box.x1 + pad * 2),
  H = Math.round(ly + 160 - box.y1 + pad * 2);
const vx = Math.round(box.x1 - pad),
  vy = Math.round(box.y1 - pad);
const out = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${vx} ${vy} ${W} ${H}"><rect x="${vx}" y="${vy}" width="${W}" height="${H}" fill="#fff"/>${lines}${shapes}</svg>`;
fs.writeFileSync(process.argv[2] + '.svg', out);
await sharp(Buffer.from(out), { density: 96 })
  .png()
  .toFile(process.argv[2] + '.png');
console.log('selesai', W, 'x', H);
