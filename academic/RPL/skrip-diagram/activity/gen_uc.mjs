// Menggambar Activity Diagram per fitur SRS (swimlane "Aktor (...)" dan "Website") dari scripts/srs-spec.json.
// Notasi mengikuti acuan dosen: panah UML terbuka (Association 3 draw.io), aktivitas bersudut membulat, decision berbentuk belah ketupat
// dengan guard [Ya]/[Tidak], titik awal lingkaran hitam, titik akhir lingkaran bertitik.
// Pakai: node scripts/gambar-activity.mjs <folder-keluaran>   (menulis activity-<kode>.svg dan .png)
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire('file:///C:/Users/gilan/Documents/YUNGROLL/YUNGROLL/scripts/x.js');
const sharp = require('sharp');
const spec = JSON.parse(fs.readFileSync('C:/Users/gilan/AppData/Local/Temp/claude/939abf2086fa07f7/2a167bed-99e3-4eaf-a8f1-012c6da85acc/scratchpad/sync/spec_uc.json', 'utf8'));

const W = 1050,
  HEAD = 46,
  FS = 17,
  LH = 21,
  GAP = 54;
const COL = { A: { cx: 165, w: 250 }, S: { cx: 600, w: 230 }, T: { cx: 900, w: 210 } };
const LANE_X = 330,
  CH_SA = 380,
  CH_AS = 430,
  MARGIN = 1032; // saluran vertikal untuk panah lintas lajur dan batas kanan untuk panah balik
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Memecah teks menjadi baris sesuai lebar kotak (perkiraan 9,2 px per huruf).
function wrap(text, width) {
  const max = Math.max(8, Math.floor(width / 9.2)),
    out = [];
  let cur = '';
  for (const w of text.split(' ')) {
    if ((cur + ' ' + w).trim().length > max) {
      out.push(cur);
      cur = w;
    } else cur = (cur + ' ' + w).trim();
  }
  if (cur) out.push(cur);
  return out;
}

function draw(f) {
  const { nodes: raw, edges, endcol } = f.activity;
  const aktor = f.actor;
  // Susun node: setiap node punya kolom (A/S/T), baris, ukuran, dan teks terbungkus.
  const nodes = {};
  const list = [{ id: 'st', col: 'A', type: 'start', row: 0 }];
  let row = 0;
  raw.forEach(([id, col, text, pos, type]) => {
    if (pos === 'new') row++;
    list.push({ id, col, text, type: type || 'act', row });
  });
  row++;
  list.push({ id: 'en', col: endcol || 'S', type: 'end', row });
  const decRows = new Set(), barRows = new Set();
  list.forEach((n) => (n.row *= 2));
  for (const d of []) {
    const bar = { id: 'b_' + d.id, col: d.col, type: 'bar', row: d.row + 1 };
    list.push(bar);
    decRows.add(d.row);
    barRows.add(bar.row);
    const outs = edges.filter((e) => e[0] === d.id);
    outs.forEach((e) => {
      const t = list.find((n) => n.id === e[1]);
      if (t.row === d.row) t.row = d.row + 2;
    });
    outs.forEach((e) => (e[0] = bar.id));
    edges.push([d.id, bar.id]);
  }
  list.sort((a, b) => a.row - b.row);
  for (const n of list) {
    nodes[n.id] = n;
    if (n.type === 'bar') {
      n.w = 130;
      n.h = 9;
      continue;
    }
    if (n.type === 'start' || n.type === 'end') {
      n.w = 30;
      n.h = 30;
      continue;
    }
    const w = n.type === 'dec' ? 310 : COL[n.col].w;
    n.lines = wrap(n.text, n.type === 'dec' ? 175 : w - 22);
    n.w = w;
    n.h = n.type === 'dec' ? Math.max(100, 56 + n.lines.length * LH) : Math.max(46, 20 + n.lines.length * LH);
  }
  // Tinggi baris = node tertinggi pada baris itu; posisi y dihitung kumulatif.
  const rowH = {};
  list.forEach((n) => {
    rowH[n.row] = Math.max(rowH[n.row] || 0, n.h);
  });
  let y = HEAD + 40;
  const rowY = {};
  Object.keys(rowH)
    .map(Number)
    .sort((a, b) => a - b)
    .forEach((r) => {
      rowY[r] = y + rowH[r] / 2;
      y += rowH[r] + (decRows.has(r) ? 22 : barRows.has(r) ? 40 : GAP);
    });
  const H = y - GAP + 50;
  list.forEach((n) => {
    n.cx = COL[n.col].cx;
    n.cy = rowY[n.row];
    n.l = n.cx - n.w / 2;
    n.r = n.cx + n.w / 2;
    n.t = n.cy - n.h / 2;
    n.b = n.cy + n.h / 2;
  });

  let s = `<defs><marker id="ah" viewBox="0 0 12 12" refX="11" refY="6" markerWidth="11" markerHeight="11" orient="auto-start-reverse"><path d="M1 1.5 L11 6 L1 10.5" fill="none" stroke="#000" stroke-width="1.5"/></marker></defs>`;
  s += `<rect width="${W}" height="${H}" fill="#fff"/>`;
  // Swimlane: dua lajur dengan judul di atas.
  s += `<rect x="1" y="1" width="${W - 2}" height="${H - 2}" fill="none" stroke="#000" stroke-width="2"/>`;
  s += `<line x1="1" y1="${HEAD}" x2="${W - 1}" y2="${HEAD}" stroke="#000" stroke-width="2"/><line x1="${LANE_X}" y1="1" x2="${LANE_X}" y2="${H - 1}" stroke="#000" stroke-width="2"/>`;
  s += `<text x="${LANE_X / 2}" y="${HEAD / 2 + 6}" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="18" font-weight="bold">${esc('Aktor (' + aktor + ')')}</text>`;
  s += `<text x="${(LANE_X + W) / 2}" y="${HEAD / 2 + 6}" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="18" font-weight="bold">Website</text>`;

  // Panah: jalur siku sesuai aturan lajur (lihat komentar di bawah), kepala panah terbuka "V".
  const loopK = {};
  const path = (p, q, label) => {
    let pts;
    const sameRow = p.row === q.row;
    if (p.type === 'bar' && q.row > p.row) {
      if (Math.abs(q.cx - p.cx) < 1)
        pts = [
          [p.cx, p.b],
          [q.cx, q.t]
        ];
      else if (q.cx > p.cx)
        pts = [
          [p.r, p.cy],
          [q.cx, p.cy],
          [q.cx, q.t]
        ];
      else
        pts = [
          [p.l, p.cy],
          [q.cx, p.cy],
          [q.cx, q.t]
        ];
    } else if (sameRow)
      pts =
        q.cx > p.cx
          ? [
              [p.r, p.cy],
              [q.l, q.cy]
            ]
          : [
              [p.l, p.cy],
              [q.r, q.cy]
            ];
    else if (q.row > p.row) {
      if (p.col === q.col)
        pts = [
          [p.cx, p.b],
          [q.cx, q.t]
        ];
      else if (p.col === 'A' && q.col === 'S')
        pts = [
          [p.r, p.cy],
          [CH_AS, p.cy],
          [CH_AS, q.cy],
          [q.l, q.cy]
        ];
      else if (p.col === 'S' && q.col === 'A') {
        const gy = Math.max(p.b, rowY[p.row] + rowH[p.row] / 2) + 24;
        pts = [
          [p.cx, p.b],
          [p.cx, gy],
          [q.cx, gy],
          [q.cx, q.t]
        ];
      } // keluar dari bawah, lewat celah antar baris, masuk dari atas aktor
      else if (p.col === 'T') {
        const k = (loopK._n = (loopK._n ?? -1) + 1);
        const mx = MARGIN - 6 - k * 16;
        pts = [
          [p.r, p.cy],
          [mx, p.cy],
          [mx, q.cy],
          [q.r, q.cy]
        ];
      } else
        pts = [
          [p.cx, p.b],
          [p.cx, q.cy],
          [q.l, q.cy]
        ];
    } else {
      // panah balik ke atas: keluar dari sisi kanan node T, naik lewat batas kanan, masuk dari kanan target
      const k = (loopK._n = (loopK._n ?? -1) + 1);
      const mx = MARGIN - 6 - k * 16;
      pts = [
        [p.r, p.cy],
        [mx, p.cy],
        [mx, q.cy],
        [q.r, q.cy]
      ];
    }
    // Endpoint decision/belah ketupat mengikuti sisi yang dituju (kiri/kanan/bawah).
    const d = pts.map((pt, i) => (i ? 'L' : 'M') + pt[0] + ' ' + pt[1]).join(' ');
    s += `<path d="${d}" fill="none" stroke="#000" stroke-width="1.6" marker-end="url(#ah)"/>`;
    if (label) {
      const a = pts[0],
        b = pts[1];
      const horiz = a[1] === b[1];
      s += horiz
        ? `<text x="${(a[0] + b[0]) / 2}" y="${a[1] - 7}" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="15">${label}</text>`
        : `<text x="${a[0] + 8}" y="${a[1] + 20}" text-anchor="start" font-family="Arial,Helvetica,sans-serif" font-size="15">${label}</text>`;
    }
  };
  // Penyesuaian titik keluar decision: panah ke bawah keluar dari titik bawah, ke samping dari titik kanan.
  edges.forEach(([a, b, label]) => {
    const p = nodes[a],
      q = nodes[b];
    if (p.type === 'dec' && q.row > p.row && p.col === q.col) {
      /* lurus ke bawah dari titik bawah */
    }
    path(p, q, label);
  });

  // Node digambar setelah panah agar kepala panah tidak tertutup garis.
  for (const n of list) {
    if (n.type === 'bar') {
      s += `<rect x="${n.l}" y="${n.t}" width="${n.w}" height="${n.h}" fill="#000"/>`;
      continue;
    }
    if (n.type === 'start') {
      s += `<circle cx="${n.cx}" cy="${n.cy}" r="15" fill="#000"/>`;
      continue;
    }
    if (n.type === 'end') {
      s += `<circle cx="${n.cx}" cy="${n.cy}" r="15" fill="#fff" stroke="#000" stroke-width="2"/><circle cx="${n.cx}" cy="${n.cy}" r="9" fill="#000"/>`;
      continue;
    }
    if (n.type === 'dec')
      s += `<polygon points="${n.cx},${n.t} ${n.r},${n.cy} ${n.cx},${n.b} ${n.l},${n.cy}" fill="#fff" stroke="#000" stroke-width="1.6"/>`;
    else
      s += `<rect x="${n.l}" y="${n.t}" width="${n.w}" height="${n.h}" rx="12" fill="#fff" stroke="#000" stroke-width="1.6"/>`;
    const y0 = n.cy - ((n.lines.length - 1) * LH) / 2 + 6;
    n.lines.forEach(
      (ln, i) =>
        (s += `<text x="${n.cx}" y="${y0 + i * LH}" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="${FS}">${esc(ln)}</text>`)
    );
  }
  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${s}</svg>`,
    w: W,
    h: H
  };
}

const out = process.argv[2] || 'docs/diagram/activity-baru';
fs.mkdirSync(out, { recursive: true });
const sizes = {};
for (const f of spec.features) {
  const { svg, w, h } = draw(f);
  fs.writeFileSync(`${out}/activity-${f.code}.svg`, svg);
  await sharp(Buffer.from(svg), { density: 200 }).png().toFile(`${out}/activity-${f.code}.png`);
  sizes[f.code] = [w, h];
}
fs.writeFileSync(`${out}/ukuran.json`, JSON.stringify(sizes));
console.log('selesai:', Object.keys(sizes).join(', '));
