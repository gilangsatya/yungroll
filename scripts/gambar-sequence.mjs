// Menggambar Sequence Diagram SRS mengikuti contoh dosen (login musyrif di draw.io).
// Aturan contoh dosen yang diikuti:
//  - lifeline: aktor, View (boundary), Controller (control), Model (entity), Database (kotak); layanan luar juga kotak
//  - rantai pemanggilan View -> Controller -> Model -> Database; hanya Model yang berbicara ke Database
//  - pesan panggilan: garis penuh berkepala terisi, diberi nama fungsi; balasan: garis putus-putus berlabel "return"
//  - activation bar (kotak tipis) pada pesan ke diri sendiri, misalnya index() pada Controller dan "db" pada Database
//  - kotak alt memakai simbol interaction heading (tab segilima di kiri atas) dengan bagian true dan false
// Nama fungsi mengikuti source (routes/api.js, data/store.js, integrations/*); Model bersifat konseptual.
// Pakai: node scripts/gambar-sequence.mjs docs/diagram   (menulis sequence-P-005.*, sequence-P-006.*, dan sequence-YGR-002.*)
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const sharp = require('sharp');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Satu baris pesan: [dari, ke, label, jenis]. jenis: undefined = panggilan, 'ret' = return, 'self' = ke diri sendiri.
const call = (a, b, label) => [a, b, label];
const ret = (a, b, label = 'return') => [a, b, label, 'ret'];
const self = (a, label) => [a, a, label, 'self'];
// Satu akses Database lewat Model: Model memanggil Database, Database memproses (db), lalu return ke Model.
const dbAccess = (model, db, sql) => [call(model, db, sql), self(db, 'db'), ret(db, model)];

const DIAGRAMS = {
  // Checkout dipecah tiga sesuai revisi dosen: ke Database, ke Biteship, dan ke Midtrans. Semua pesan memakai nama function pada Class Diagram.
  'P-005-database': {
    life: [
      ['Pengunjung', 'actor'],
      ['CheckoutForm', 'boundary'],
      ['ApiRoutes', 'control'],
      ['CheckoutModel', 'entity'],
      ['Database', 'box']
    ],
    msgs: [
      call(0, 1, 'Tekan Beli unit ini'),
      self(1, 'openCheckout(productId)'),
      call(1, 2, 'api(req, env, ctx, path, url)'),
      call(2, 3, 'getProduct(env, productId)'),
      ...dbAccess(3, 4, 'DB'),
      ret(3, 2, 'return (data kamera)'),
      {
        alt: [
          [
            'true: Publish, Ready, tidak ditahan',
            [ret(2, 1, 'return (data kamera)'), ret(1, 0, 'Tampilkan formulir checkout')]
          ],
          [
            'false: tidak tersedia',
            [
              ret(2, 1, 'return (pesan tidak tersedia)'),
              self(1, 'apiJson(response)'),
              ret(1, 0, 'Tampilkan pesan unit tidak tersedia')
            ]
          ]
        ]
      },
      call(0, 1, 'Isi data pembeli, klik Bayar'),
      self(1, 'submit(event)'),
      call(1, 2, 'startPayment(route, body)'),
      self(2, 'requireSameOrigin(req)'),
      self(2, 'limit(req, env, key, max, ms)'),
      call(2, 3, 'validateBuyer(body)'),
      ret(3, 2, 'return (data valid / pesan salah)'),
      call(2, 3, 'useQuote(env, quoteId)'),
      ...dbAccess(3, 4, 'DB'),
      ret(3, 2),
      call(2, 3, 'saveOrder(env, order)'),
      ...dbAccess(3, 4, 'DB'),
      ret(3, 2),
      ret(2, 1, 'return (orderId, order pending)')
    ]
  },
  'P-005-biteship': {
    life: [
      ['Pengunjung', 'actor'],
      ['CheckoutForm', 'boundary'],
      ['ApiRoutes', 'control'],
      ['BiteshipAPI', 'box'],
      ['CheckoutModel', 'entity'],
      ['Database', 'box']
    ],
    msgs: [
      call(0, 1, 'Tekan Beli unit ini'),
      self(1, 'openCheckout(productId)'),
      ret(1, 0, 'Tampilkan formulir checkout'),
      call(0, 1, 'Cari wilayah tujuan'),
      self(1, 'searchArea(keyword)'),
      call(1, 2, 'api(req, env, ctx, path, url)'),
      call(2, 3, 'biteship(env, route, method, body)'),
      self(3, 'normalizeArea(a)'),
      ret(3, 2, 'return (daftar wilayah)'),
      ret(2, 1, 'return (wilayah)'),
      ret(1, 0, 'Tampilkan pilihan wilayah'),
      call(0, 1, 'Pilih wilayah, klik Cek ongkir'),
      self(1, 'getRates()'),
      call(1, 2, 'api(req, env, ctx, path, url)'),
      call(2, 4, 'getProduct(env, productId)'),
      ...dbAccess(4, 5, 'DB'),
      ret(4, 2, 'return (data kamera)'),
      call(2, 3, 'biteship(env, route, method, body)'),
      {
        alt: [
          [
            'true: tarif diperoleh',
            [
              ret(3, 2, 'return (tarif ongkir)'),
              call(2, 4, 'saveQuote(env, quote)'),
              ...dbAccess(4, 5, 'DB'),
              ret(4, 2),
              ret(2, 1, 'return (pilihan ongkir dan quoteId)'),
              ret(1, 0, 'Tampilkan pilihan ongkir')
            ]
          ],
          [
            'false: gagal',
            [
              ret(3, 2, 'return (gagal)'),
              ret(2, 1, 'return (pesan gagal layanan)'),
              self(1, 'apiJson(response)'),
              ret(1, 0, 'Tampilkan pesan gagal')
            ]
          ]
        ]
      }
    ]
  },
  'P-005-midtrans': {
    life: [
      ['Pengunjung', 'actor'],
      ['CheckoutForm', 'boundary'],
      ['ApiRoutes', 'control'],
      ['MidtransAPI', 'box'],
      ['CheckoutModel', 'entity'],
      ['Database', 'box']
    ],
    msgs: [
      call(0, 1, 'Tekan Beli unit ini'),
      self(1, 'openCheckout(productId)'),
      ret(1, 0, 'Tampilkan formulir checkout'),
      call(0, 1, 'Klik Bayar'),
      self(1, 'submit(event)'),
      call(1, 2, 'startPayment(route, body)'),
      self(2, 'requireSameOrigin(req)'),
      self(2, 'limit(req, env, key, max, ms)'),
      call(2, 3, 'createSnap(env, orderId, amount, items, buyer)'),
      {
        alt: [
          [
            'true: token berhasil',
            [
              ret(3, 2, 'return (token transaksi)'),
              ret(2, 1, 'return (token pembayaran)'),
              self(1, 'showPayment(token)'),
              ret(1, 0, 'Tampilkan pembayaran Midtrans')
            ]
          ],
          [
            'false: gagal',
            [
              ret(3, 2, 'return (gagal)'),
              call(2, 4, 'markFailed(env, orderId)'),
              ...dbAccess(4, 5, 'DB'),
              ret(4, 2),
              ret(2, 1, 'return (pesan gagal)'),
              self(1, 'apiJson(response)'),
              ret(1, 0, 'Tampilkan pesan gagal')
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
      ['PaymentModel', 'entity'],
      ['Database', 'box'],
      ['MidtransAPI', 'box'],
      ['Resend API', 'box']
    ],
    msgs: [
      call(0, 1, 'Klik Periksa status pembayaran'),
      self(1, 'checkStatus(orderId)'),
      call(1, 2, 'api(req, env, ctx, path, url)'),
      call(2, 3, 'getOrder(env, orderId)'),
      ...dbAccess(3, 4, 'DB'),
      ret(3, 2, 'return (data order)'),
      self(2, 'checkAndSetPaid(env, order)'),
      call(2, 5, 'getMidtransStatus(env, order)'),
      ret(5, 2, 'return (status dan nominal)'),
      call(2, 3, 'updateStatus(env, orderId, status)'),
      ...dbAccess(3, 4, 'DB'),
      ret(3, 2),
      {
        alt: [
          [
            'true: paid',
            [
              call(2, 3, 'setSold(env, productId)'),
              ...dbAccess(3, 4, 'DB'),
              ret(3, 2),
              call(2, 3, 'maybeReceipt(env, orderId, force)'),
              call(3, 6, 'sendResend(env, mail)'),
              ret(6, 3, 'return (accepted / failed)'),
              self(3, 'updateReceipt(env, orderId, status)'),
              ...dbAccess(3, 4, 'DB'),
              ret(3, 2)
            ]
          ],
          ['false: belum lunas', [self(2, 'receipt tidak dikirim')]]
        ]
      },
      ret(2, 1, 'return (status pembayaran dan receipt)'),
      ret(1, 0, 'Tampilkan status')
    ]
  },
  // YGR-002: lima class yang sama dengan Class Diagram YGR-002 (CameraForm, ApiRoutes, CameraValidator, CameraModel, Database).
  // Foto diunggah dulu ke R2 (ApiRoutes -> Database, sesuai relasi db pada Class Diagram), lalu data kamera divalidasi dan disimpan.
  'YGR-002': {
    life: [
      ['Admin YUNGROLL', 'actor'],
      ['CameraForm', 'boundary'],
      ['ApiRoutes', 'control'],
      ['CameraModel', 'entity'],
      ['Database', 'box']
    ],
    msgs: [
      call(0, 1, 'Isi data kamera, pilih foto, klik Simpan'),
      self(1, 'photoProblem(file)'),
      call(1, 2, 'upload(file)'),
      self(2, 'requireAdmin(req, env, true)'),
      self(2, 'validImage(buffer, type)'),
      call(2, 3, 'savePhoto(env, file)'),
      ...dbAccess(3, 4, 'PHOTOS'),
      ret(3, 2, 'return (object key foto)'),
      ret(2, 1, 'return (object key foto)'),
      call(1, 2, 'api(path, method, body)'),
      self(2, 'requireAdmin(req, env, true)'),
      call(2, 3, 'validateProduct(body, prior)'),
      ret(3, 2, 'return (data valid / kesalahan)'),
      {
        alt: [
          [
            'true: data valid',
            [
              call(2, 3, 'validatePhotoRefs(env, p)'),
              ...dbAccess(3, 4, 'PHOTOS'),
              ret(3, 2, 'return (foto ada)'),
              call(2, 3, 'updateProduct(env, p, isNew)'),
              ...dbAccess(3, 4, 'DB'),
              ret(3, 2),
              ret(2, 1, 'return (data kamera tersimpan)'),
              ret(1, 0, 'Tampilkan daftar kamera terbaru')
            ]
          ],
          [
            'false: tidak valid',
            [
              ret(2, 1, 'return (pesan kesalahan)'),
              self(1, 'editorMessage(message)'),
              ret(1, 0, 'Tampilkan pesan kesalahan')
            ]
          ]
        ]
      }
    ]
  }
};

function draw({ life, msgs }) {
  const GAP = 200,
    X0 = 100,
    TOP = 110,
    STEP = 38,
    SELF_H = 28,
    W = X0 * 2 + GAP * (life.length - 1);
  const xs = life.map((_, i) => X0 + i * GAP);
  let y = TOP + 50,
    s = '',
    frames = '',
    bars = '',
    act = '';
  // Batang aktivasi (activation bar) pada Controller dan Model selama memproses, seperti contoh yang sudah lolos revisi.
  const ACT = new Set(
    life.map((l, i) => (['control', 'entity'].includes(l[1]) ? i : -1)).filter((i) => i >= 0)
  );
  const span = {};
  const touch = (i, yy) => {
    if (!ACT.has(i)) return;
    const r = (span[i] = span[i] || [yy, yy]);
    r[0] = Math.min(r[0], yy);
    r[1] = Math.max(r[1], yy);
  };
  // Teks dengan latar putih tipis di belakangnya supaya garis lifeline tidak menimpa tulisan.
  const T = (x, yy, t, o = {}) => {
    const w = t.length * 7.4 + 8,
      anchor = o.anchor || 'middle',
      left = anchor === 'middle' ? x - w / 2 : x - 4;
    s += `<rect x="${left}" y="${yy - 14}" width="${w}" height="19" fill="#fff"/>`;
    s += `<text x="${x}" y="${yy}" font-family="Arial,Helvetica,sans-serif" font-size="${o.size || 14}" text-anchor="${anchor}">${esc(t)}</text>`;
  };
  const arrow = (a, b, label, kind) => {
    if (kind === 'self') {
      // Pesan ke diri sendiri: activation bar di lifeline, panah keluar dan kembali ke bar (seperti index() dan db pada contoh dosen).
      const x = xs[a];
      touch(a, y - 10);
      touch(a, y + SELF_H - 10);
      bars += `<rect x="${x - 6}" y="${y - 10}" width="12" height="${SELF_H}" fill="#fff" stroke="#000" stroke-width="1.4"/>`;
      s += `<path d="M${x + 6} ${y - 4} H${x + 40} V${y + 16} H${x + 8}" fill="none" stroke="#000" stroke-width="1.4" marker-end="url(#fill)"/>`;
      T(x + 48, y + 8, label, { anchor: 'start' });
      y += SELF_H + 12;
      return;
    }
    const x1 = xs[a],
      x2 = xs[b],
      dir = x2 > x1 ? 1 : -1,
      isRet = kind === 'ret',
      o1 = ACT.has(a) ? 7 : 2,
      o2 = ACT.has(b) ? 7 : 2;
    touch(a, y);
    touch(b, y);
    s += `<line x1="${x1 + dir * o1}" y1="${y}" x2="${x2 - dir * o2}" y2="${y}" stroke="#000" stroke-width="1.4" ${isRet ? 'stroke-dasharray="7 5"' : ''} marker-end="url(#${isRet ? 'open' : 'fill'})"/>`;
    T((x1 + x2) / 2, y - 7, label);
    y += STEP;
  };
  for (const m of msgs) {
    if (!m.alt) {
      arrow(...m);
      continue;
    }
    // Kotak alt dengan interaction heading (tab segilima kiri atas), bagian true di atas dan false di bawah garis putus-putus.
    const fx = X0 - 80,
      fw = W - 2 * X0 + 160,
      y0 = y - 24,
      parts = [];
    y += 24;
    m.alt.forEach(([guard, list], k) => {
      parts.push(y - 28);
      T(fx + 14, y - 4, guard, { anchor: 'start', size: 14 });
      y += 22;
      list.forEach((mm) => arrow(...mm));
      y += 6;
    });
    const y1 = y - 14;
    frames += `<rect x="${fx}" y="${y0}" width="${fw}" height="${y1 - y0}" fill="none" stroke="#000" stroke-width="1.4"/>`;
    frames += `<path d="M${fx} ${y0} H${fx + 86} V${y0 + 14} L${fx + 72} ${y0 + 28} H${fx} Z" fill="#fff" stroke="#000" stroke-width="1.4"/>`;
    frames += `<text x="${fx + 34}" y="${y0 + 20}" font-family="Arial,Helvetica,sans-serif" font-size="15" text-anchor="middle">alt</text>`;
    parts
      .slice(1)
      .forEach(
        (py) =>
          (frames += `<line x1="${fx}" y1="${py}" x2="${fx + fw}" y2="${py}" stroke="#000" stroke-width="1.2" stroke-dasharray="6 5"/>`)
      );
    y += 8;
  }
  const H = y + 24;
  for (const [i, [a0, a1]] of Object.entries(span))
    act += `<rect x="${xs[i] - 7}" y="${a0 - 8}" width="14" height="${a1 - a0 + 16}" fill="#fff" stroke="#000" stroke-width="1.4"/>`;
  // Kepala lifeline: simbol sesuai jenis (aktor, boundary, control, entity, kotak), lalu garis hidup putus-putus.
  let head = '';
  life.forEach(([name, type], i) => {
    const x = xs[i],
      cy = 52;
    if (type === 'actor')
      head += `<circle cx="${x}" cy="${cy - 22}" r="9" fill="#fff" stroke="#000" stroke-width="1.5"/><path d="M${x} ${cy - 13} V${cy + 10} M${x - 14} ${cy - 4} H${x + 14} M${x} ${cy + 10} L${x - 11} ${cy + 26} M${x} ${cy + 10} L${x + 11} ${cy + 26}" fill="none" stroke="#000" stroke-width="1.5"/>`;
    if (type === 'boundary')
      head += `<circle cx="${x + 6}" cy="${cy}" r="18" fill="#fff" stroke="#000" stroke-width="1.5"/><path d="M${x - 22} ${cy - 18} V${cy + 18} M${x - 22} ${cy} H${x - 12}" stroke="#000" stroke-width="1.5"/>`;
    if (type === 'control')
      head += `<circle cx="${x}" cy="${cy}" r="18" fill="#fff" stroke="#000" stroke-width="1.5"/><path d="M${x + 2} ${cy - 24} L${x - 5} ${cy - 18} L${x + 2} ${cy - 12}" stroke="#000" stroke-width="1.5" fill="none"/>`;
    if (type === 'entity')
      head += `<circle cx="${x}" cy="${cy}" r="18" fill="#fff" stroke="#000" stroke-width="1.5"/><line x1="${x - 18}" y1="${cy + 20}" x2="${x + 18}" y2="${cy + 20}" stroke="#000" stroke-width="1.5"/>`;
    if (type === 'box')
      head += `<rect x="${x - 58}" y="${cy - 20}" width="116" height="40" fill="#fff" stroke="#000" stroke-width="1.5"/>`;
    head += `<text x="${x}" y="${type === 'box' ? cy + 5 : cy + 50}" font-family="Arial,Helvetica,sans-serif" font-size="15" text-anchor="middle">${esc(name)}</text>`;
    head += `<line x1="${x}" y1="${type === 'box' ? cy + 20 : cy + 58}" x2="${x}" y2="${H - 10}" stroke="#000" stroke-dasharray="4 4"/>`;
  });
  const defs =
    `<defs>` +
    `<marker id="fill" viewBox="0 0 12 12" refX="11" refY="6" markerWidth="11" markerHeight="11" orient="auto"><path d="M1 1.5 L11 6 L1 10.5 Z" fill="#000" stroke="#000" stroke-width="1"/></marker>` +
    `<marker id="open" viewBox="0 0 12 12" refX="11" refY="6" markerWidth="10" markerHeight="10" orient="auto"><path d="M1 1.5 L11 6 L1 10.5" fill="none" stroke="#000" stroke-width="1.5"/></marker>` +
    `</defs>`;
  // Urutan gambar: lifeline, kotak alt, panah dan teks, terakhir activation bar agar berada di atas garis hidup.
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${defs}<rect width="${W}" height="${H}" fill="#fff"/>${head}${frames}${s}${act}${bars}</svg>`;
}

const out = process.argv[2] || 'docs/diagram';
fs.mkdirSync(out, { recursive: true });
for (const [code, d] of Object.entries(DIAGRAMS)) {
  const svg = draw(d);
  fs.writeFileSync(`${out}/sequence-${code}.svg`, svg);
  await sharp(Buffer.from(svg), { density: 200 }).png().toFile(`${out}/sequence-${code}.png`);
}
console.log(
  'selesai:',
  Object.keys(DIAGRAMS)
    .map((c) => `sequence-${c}`)
    .join(', ')
);
