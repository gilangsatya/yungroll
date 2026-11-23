// ERD Chen versi memanjang ke bawah (portrait) agar terbaca saat dimuat selebar halaman Word.
// Tiap tabel = kotak entitas di tengah; atributnya (elips) dibagi dua kolom kiri dan kanan; relasi (belah ketupat) menyambung antar kotak ke bawah.
// Notasi: * = Primary Key (digarisbawahi), ** = Foreign Key, 1 dan N = kardinalitas. Relasi bersifat logis (migration tanpa FOREIGN KEY).
// Pakai: node scripts/gambar-erd-vertikal.mjs docs/diagram   (menulis erd-toko.* dan erd-akun.*)
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const sharp = require('sharp');

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const EW = 200,
  EH = 44,
  ROW = 60,
  COLX = 300,
  BW = 190,
  BH = 60,
  GAP = 150,
  CX0 = 520;
const P = ['*', 'id'];
const attr = (name, mark = '') => [mark, name];

// Gambar 1: tabel inti toko. Gambar 2: akun Pengunjung dan tabel pendukung.
const FIGS = {
  toko: {
    chain: [
      {
        name: 'shipping_quotes',
        attrs: [
          P,
          attr('product_id', '**'),
          attr('destination_area_id'),
          attr('price'),
          attr('service_name'),
          attr('expires_at'),
          attr('used_at')
        ]
      },
      {
        name: 'cameras',
        attrs: [
          P,
          attr('brand'),
          attr('model'),
          attr('price'),
          attr('status'),
          attr('published'),
          attr('data_json'),
          attr('created_at'),
          attr('updated_at')
        ]
      },
      {
        name: 'orders',
        attrs: [
          P,
          attr('kind'),
          attr('amount'),
          attr('product_id', '**'),
          attr('product_name'),
          attr('buyer_name'),
          attr('buyer_phone'),
          attr('buyer_email'),
          attr('address'),
          attr('destination_area_id'),
          attr('shipping'),
          attr('status'),
          attr('receipt_status'),
          attr('receipt_message'),
          attr('created_at'),
          attr('updated_at'),
          attr('visitor_id', '**')
        ]
      },
      {
        name: 'receipt_attempts',
        attrs: [
          P,
          attr('order_id', '**'),
          attr('email'),
          attr('attempted_at'),
          attr('status'),
          attr('provider_id'),
          attr('message')
        ]
      }
    ],
    rels: [
      // [indeks atas, indeks bawah, label, kardinalitas atas, kardinalitas bawah]
      [0, 1, 'diberi ongkir', 'N', '1'],
      [1, 2, 'memiliki', '1', 'N'],
      [2, 3, 'mengirim receipt', '1', 'N']
    ],
    note: 'Relasi bersifat logis (migration D1 tidak mendeklarasikan FOREIGN KEY).'
  },
  akun: {
    chain: [
      { name: 'orders', stub: true },
      {
        name: 'visitors',
        attrs: [P, attr('google_sub'), attr('email'), attr('name'), attr('created_at'), attr('last_login_at')]
      },
      { name: 'visitor_sessions', attrs: [P, attr('visitor_id', '**'), attr('csrf'), attr('expires_at')] },
      {
        name: 'reviews',
        attrs: [
          P,
          attr('name'),
          attr('stars'),
          attr('body'),
          attr('product'),
          attr('published'),
          attr('position'),
          attr('created_at'),
          attr('updated_at')
        ]
      },
      { name: 'admin_sessions', attrs: [P, attr('csrf'), attr('expires_at')] },
      { name: 'rate_limits', attrs: [P, attr('cnt'), attr('expires_at')] },
      { name: 'quiz_config', attrs: [P, attr('data_json'), attr('updated_at')] }
    ],
    rels: [
      [0, 1, 'memiliki', 'N', '1'],
      [1, 2, 'memiliki', '1', 'N']
    ],
    note: 'orders hanya rujukan (atributnya ada pada Gambar 16). reviews, admin_sessions, rate_limits, dan quiz_config berdiri sendiri.'
  }
};

function column({ chain, rels }, CX) {
  let lines = '',
    shapes = '',
    y = 70,
    ymax = 0;
  const text = (x, yy, s, o = {}) =>
    (shapes += `<text x="${x}" y="${yy}" font-family="Arial, Helvetica, sans-serif" font-size="${o.size || 19}" text-anchor="middle" ${o.bold ? 'font-weight="bold"' : ''} ${o.ul ? 'text-decoration="underline"' : ''} fill="#000">${esc(s)}</text>`);
  const line = (x1, y1, x2, y2, w = 1.6) =>
    (lines += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#000" stroke-width="${w}"/>`);
  const pos = [];
  for (const e of chain) {
    const n = e.attrs ? e.attrs.length : 0,
      rows = Math.max(1, Math.ceil(n / 2)),
      h = Math.max(rows * ROW, BH + 20);
    const cy = y + h / 2;
    pos.push({ ...e, cy, top: cy - BH / 2, bot: cy + BH / 2 });
    if (e.attrs) {
      const half = Math.ceil(n / 2);
      e.attrs.forEach(([mark, name], i) => {
        const left = i < half,
          idx = left ? i : i - half,
          side = left ? -1 : 1;
        const ax = CX + side * COLX,
          ay = y + idx * ROW + ROW / 2 + (left || n % 2 === 0 ? 0 : 0);
        // garis dari tepi kotak (kiri/kanan) ke elips atribut
        line(CX + side * (BW / 2), cy, ax - side * (EW / 2), ay);
        shapes += `<ellipse cx="${ax}" cy="${ay.toFixed(1)}" rx="${EW / 2}" ry="${EH / 2}" fill="#fff" stroke="#000" stroke-width="1.6"/>`;
        text(ax, ay + 6, (mark ? mark + ' ' : '') + name, { ul: mark === '*' });
      });
    }
    shapes += `<rect x="${CX - BW / 2}" y="${cy - BH / 2}" width="${BW}" height="${BH}" fill="${e.stub ? '#f2f2f2' : '#fff'}" stroke="#000" stroke-width="2.6"/>`;
    text(CX, cy + 7, e.name, { bold: true, size: 22 });
    y += h + GAP;
    ymax = y - GAP;
  }
  // relasi: belah ketupat di tengah celah antar dua kotak
  for (const [a, b, label, ca, cb] of rels) {
    const A = pos[a],
      B = pos[b],
      my = (A.bot + B.top) / 2;
    line(CX, A.bot, CX, my - 34);
    line(CX, my + 34, CX, B.top);
    shapes += `<polygon points="${CX - 82},${my} ${CX},${my - 34} ${CX + 82},${my} ${CX},${my + 34}" fill="#fff" stroke="#000" stroke-width="1.8"/>`;
    text(CX, my + 6, label, { size: 17 });
    text(CX - 26, A.bot + 32, ca, { bold: true, size: 28 });
    text(CX - 26, B.top - 14, cb, { bold: true, size: 28 });
  }
  return { lines, shapes, ymax };
}

// Keterangan notasi di bawah gambar, selebar kanvas.
function frame(parts, W, note) {
  const ymax = Math.max(...parts.map((p) => p.ymax)),
    ly = ymax + 60;
  let shapes = parts.map((p) => p.shapes).join(''),
    lines = parts.map((p) => p.lines).join('');
  shapes += `<rect x="30" y="${ly}" width="${W - 60}" height="150" fill="#fff" stroke="#000" stroke-width="2"/>`;
  const lt = (dy, s, b) =>
    (shapes += `<text x="48" y="${ly + dy}" font-family="Arial, Helvetica, sans-serif" font-size="${b ? 21 : 18}" ${b ? 'font-weight="bold"' : ''} fill="#000">${esc(s)}</text>`);
  lt(32, 'Keterangan notasi', true);
  lt(62, 'Persegi panjang = entitas (tabel); elips = atribut (kolom); belah ketupat = relasi.');
  lt(90, '*  = Primary Key (PK, digarisbawahi);  **  = Foreign Key (FK);  1 dan N = kardinalitas.');
  const cut = W > 1200 ? 120 : 78;
  lt(118, note.length > cut ? note.slice(0, note.lastIndexOf(' ', cut)) : note);
  if (note.length > cut) lt(142, note.slice(note.lastIndexOf(' ', cut) + 1));
  const H = ly + 150 + 40;
  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#fff"/>${lines}${shapes}</svg>`,
    W,
    H
  };
}

const out = process.argv[2] || 'docs/diagram';
fs.mkdirSync(out, { recursive: true });
async function save(name, { svg, W, H }) {
  fs.writeFileSync(`${out}/erd-${name}.svg`, svg);
  await sharp(Buffer.from(svg), { density: 192 }).png().toFile(`${out}/erd-${name}.png`);
  console.log(`erd-${name}`, W, 'x', H);
}
for (const [name, fig] of Object.entries(FIGS))
  await save(name, frame([column(fig, CX0)], CX0 * 2, fig.note));
// Gabungan: kolom kiri = tabel toko, kolom kanan = akun dan pendukung (1 gambar untuk SRS, sesuai pilihan b tugas: ERD 1 gambar + physical model 1 gambar).
const XL = 440,
  XR = 1340;
await save(
  'semua',
  frame(
    [column(FIGS.toko, XL), column(FIGS.akun, XR)],
    1780,
    'Relasi bersifat logis (migration D1 tanpa FOREIGN KEY). Kolom kanan: orders hanya rujukan dari kolom kiri; reviews, admin_sessions, rate_limits, dan quiz_config berdiri sendiri.'
  )
);
