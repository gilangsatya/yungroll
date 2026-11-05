// Menggambar Sequence Diagram SRS gaya acuan dosen (login musyrif): aktor, boundary (form), control, entity (model), kotak Database
// dan layanan luar, pesan panggilan bergaris penuh, balasan putus-putus, pesan ke diri sendiri, serta kotak alt. Nama fungsi mengikuti source.
// Pakai: node scripts/gambar-sequence.mjs docs/diagram   (menulis sequence-P-005.* dan sequence-P-006.*)
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const sharp = require('sharp');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const DIAGRAMS = {
  'P-005': {
    life: [
      ['Pengunjung', 'actor'],
      ['CheckoutForm', 'boundary'],
      ['ApiRoutes', 'control'],
      ['ProductModel', 'entity'],
      ['Database', 'box'],
      ['Biteship API', 'box'],
      ['Midtrans API', 'box']
    ],
    msgs: [
      [0, 1, 'isi data pembeli dan cari wilayah'],
      [1, 2, 'GET /api/areas?q='],
      [2, 5, 'biteship(): cari wilayah'],
      [5, 2, 'daftar wilayah', 'ret'],
      [2, 1, 'hasil wilayah', 'ret'],
      [0, 1, 'pilih wilayah tujuan'],
      [1, 2, 'POST /api/shipping/rates'],
      [2, 3, 'getProduct(id)'],
      [3, 4, 'SELECT cameras'],
      [4, 3, 'data kamera', 'ret'],
      [3, 2, 'kamera Publish dan Ready', 'ret'],
      [2, 5, 'biteship(): minta tarif'],
      [5, 2, 'tarif ongkir', 'ret'],
      [2, 4, 'INSERT shipping_quotes (3 menit)'],
      [2, 1, 'pilihan ongkir dan quoteId', 'ret'],
      [0, 1, 'klik tombol Bayar'],
      [1, 2, 'POST /api/midtrans/create-checkout'],
      [2, 2, 'validasi data, kamera, quote', 'self'],
      [2, 4, 'tandai quote terpakai, INSERT order pending'],
      [2, 6, 'createSnap()'],
      {
        alt: [
          [
            '[token berhasil]',
            [
              [6, 2, 'token transaksi', 'ret'],
              [2, 1, 'token pembayaran', 'ret'],
              [1, 0, 'tampilkan pembayaran Midtrans', 'ret']
            ]
          ],
          [
            '[gagal]',
            [
              [2, 4, "UPDATE orders status 'failed'"],
              [2, 1, 'pesan gagal', 'ret'],
              [1, 1, 'form_error()', 'self']
            ]
          ]
        ]
      }
    ]
  },
  'P-006': {
    life: [
      ['Pengunjung', 'actor'],
      ['CheckoutForm', 'boundary'],
      ['ApiRoutes', 'control'],
      ['PaymentService', 'control'],
      ['Database', 'box'],
      ['Midtrans API', 'box'],
      ['Resend API', 'box']
    ],
    msgs: [
      [0, 1, 'klik Periksa status pembayaran'],
      [1, 2, 'checkStatus(): GET /api/midtrans/orders/{id}/status'],
      [2, 4, 'SELECT orders'],
      [4, 2, 'data order', 'ret'],
      [2, 3, 'checkAndSetPaid(order)'],
      [3, 5, 'getMidtransStatus(): GET /v2/{id}/status'],
      [5, 3, 'status dan nominal', 'ret'],
      [3, 3, 'cocokkan order_id dan nominal', 'self'],
      [3, 4, 'UPDATE orders status'],
      [3, 2, 'status pembayaran', 'ret'],
      {
        alt: [
          [
            '[paid]',
            [
              [3, 4, "UPDATE cameras status 'Sold'"],
              [2, 3, 'maybeReceipt(orderId)'],
              [3, 6, 'sendResend(): kirim receipt'],
              [6, 3, 'accepted / failed', 'ret'],
              [3, 4, 'UPDATE orders receipt_status']
            ]
          ],
          ['[belum lunas]', [[2, 2, 'receipt tidak dikirim', 'self']]]
        ]
      },
      [2, 1, 'status pembayaran dan status receipt', 'ret'],
      [1, 0, 'tampilkan status', 'ret']
    ]
  }
};

function draw({ life, msgs }) {
  const GAP = 165,
    X0 = 85,
    TOP = 120,
    STEP = 44,
    W = X0 * 2 + GAP * (life.length - 1);
  const xs = life.map((_, i) => X0 + i * GAP);
  let y = TOP + 40,
    s = '',
    frames = '';
  const T = (x, y, t, o = {}) =>
    (s += `<text x="${x}" y="${y}" font-family="Arial,Helvetica,sans-serif" font-size="${o.size || 14}" text-anchor="${o.anchor || 'middle'}">${esc(t)}</text>`);
  const arrow = (a, b, label, kind) => {
    if (kind === 'self') {
      const x = xs[a];
      s += `<path d="M${x} ${y - 8} H${x + 34} V${y + 10} H${x + 4}" fill="none" stroke="#000" stroke-width="1.4" marker-end="url(#op)"/>`;
      T(x + 40, y + 5, label, { anchor: 'start' });
      y += STEP;
      return;
    }
    const x1 = xs[a],
      x2 = xs[b],
      dash = kind === 'ret' ? 'stroke-dasharray="7 5"' : '';
    s += `<line x1="${x1}" y1="${y}" x2="${x2 + (x2 > x1 ? -3 : 3)}" y2="${y}" stroke="#000" stroke-width="1.4" ${dash} marker-end="url(#op)"/>`;
    T((x1 + x2) / 2, y - 7, label);
    y += STEP;
  };
  for (const m of msgs) {
    if (!m.alt) {
      arrow(...m);
      continue;
    }
    const y0 = y - 26;
    const parts = [];
    m.alt.forEach(([guard, list], k) => {
      parts.push(y - 26);
      T(X0 - 55, y - 6 + (k ? 0 : 14), guard, { anchor: 'start', size: 13 });
      if (!k) y += 14;
      list.forEach((mm) => arrow(...mm));
    });
    const y1 = y - 20;
    frames += `<rect x="${X0 - 62}" y="${y0}" width="${W - 2 * X0 + 124}" height="${y1 - y0}" fill="none" stroke="#000" stroke-width="1.2"/><path d="M${X0 - 62} ${y0 + 20} H${X0 - 22} L${X0 - 14} ${y0 + 12} V${y0}" fill="none" stroke="#000" stroke-width="1.2"/><text x="${X0 - 56}" y="${y0 + 15}" font-family="Arial" font-size="13">alt</text>`;
    parts
      .slice(1)
      .forEach(
        (py) =>
          (frames += `<line x1="${X0 - 62}" y1="${py}" x2="${W - X0 + 62}" y2="${py}" stroke="#000" stroke-dasharray="6 5"/>`)
      );
    y += 6;
  }
  const H = y + 20;
  // Kepala lifeline: simbol BCE sesuai jenis, lalu garis hidup putus-putus.
  let head = '';
  life.forEach(([name, type], i) => {
    const x = xs[i],
      cy = 48;
    if (type === 'actor')
      head += `<circle cx="${x}" cy="${cy - 22}" r="9" fill="#fff" stroke="#000" stroke-width="1.5"/><path d="M${x} ${cy - 13} V${cy + 10} M${x - 14} ${cy - 4} H${x + 14} M${x} ${cy + 10} L${x - 11} ${cy + 26} M${x} ${cy + 10} L${x + 11} ${cy + 26}" stroke="#000" stroke-width="1.5" fill="none"/>`;
    if (type === 'boundary')
      head += `<circle cx="${x + 6}" cy="${cy}" r="18" fill="#fff" stroke="#000" stroke-width="1.5"/><path d="M${x - 22} ${cy - 18} V${cy + 18} M${x - 22} ${cy} H${x - 12}" stroke="#000" stroke-width="1.5"/>`;
    if (type === 'control')
      head += `<circle cx="${x}" cy="${cy}" r="18" fill="#fff" stroke="#000" stroke-width="1.5"/><path d="M${x + 2} ${cy - 24} L${x - 5} ${cy - 18} L${x + 2} ${cy - 12}" stroke="#000" stroke-width="1.5" fill="none"/>`;
    if (type === 'entity')
      head += `<circle cx="${x}" cy="${cy}" r="18" fill="#fff" stroke="#000" stroke-width="1.5"/><line x1="${x - 18}" y1="${cy + 20}" x2="${x + 18}" y2="${cy + 20}" stroke="#000" stroke-width="1.5"/>`;
    if (type === 'box')
      head += `<rect x="${x - 58}" y="${cy - 20}" width="116" height="40" fill="#fff" stroke="#000" stroke-width="1.5"/>`;
    head += `<text x="${x}" y="${type === 'box' ? cy + 5 : cy + 46}" font-family="Arial,Helvetica,sans-serif" font-size="15" text-anchor="middle">${esc(name)}</text>`;
    head += `<line x1="${x}" y1="${type === 'box' ? cy + 20 : cy + 54}" x2="${x}" y2="${H - 10}" stroke="#000" stroke-dasharray="4 4"/>`;
  });
  const defs = `<defs><marker id="op" viewBox="0 0 12 12" refX="11" refY="6" markerWidth="10" markerHeight="10" orient="auto"><path d="M1 1.5 L11 6 L1 10.5" fill="none" stroke="#000" stroke-width="1.5"/></marker></defs>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${defs}<rect width="${W}" height="${H}" fill="#fff"/>${head}${frames}${s}</svg>`;
}
const out = process.argv[2] || 'docs/diagram';
for (const [code, d] of Object.entries(DIAGRAMS)) {
  const svg = draw(d);
  fs.writeFileSync(`${out}/sequence-${code}.svg`, svg);
  await sharp(Buffer.from(svg), { density: 200 }).png().toFile(`${out}/sequence-${code}.png`);
}
console.log('selesai: sequence-P-005 dan sequence-P-006');
