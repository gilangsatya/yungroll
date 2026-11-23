// Menggambar Use Case Diagram website YUNGROLL per pengguna (Gambar 1 dan 2 SRS), mengikuti contoh dosen "use case diagram pengguna musyrif":
// satu aktor di kiri, use case berbentuk elips, tanpa kotak sistem, dan relasi <<include>> (garis putus-putus dengan kepala panah terbuka, sesuai UML) ke Login bila fitur memerlukan login.
// Pengunjung tidak wajib login (P-009 opsional), sehingga diagramnya tanpa Login. Daftar fitur diambil dari scripts/srs-spec.json.
// Pakai: node scripts/gambar-usecase.mjs docs/diagram   (menulis usecase-pengunjung.* dan usecase-admin.*)
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const sharp = require('sharp');
const spec = JSON.parse(fs.readFileSync(new URL('./srs-spec.json', import.meta.url), 'utf8'));
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const F = (c) => spec.features.find((f) => f.code === c);

// Memecah nama use case menjadi beberapa baris sesuai lebar elips.
const wrapName = (t, max) => {
  const out = [];
  let cur = '';
  for (const w of t.split(' ')) {
    if ((cur + ' ' + w).trim().length > max) {
      out.push(cur);
      cur = w;
    } else cur = (cur + ' ' + w).trim();
  }
  out.push(cur);
  return out;
};

function render({ actorLabel, left, right, includes, size }) {
  const [W, H] = size;
  let body = '';
  const line = (x1, y1, x2, y2, ex = '') =>
    (body += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#000" ${ex.includes('stroke-width') ? '' : 'stroke-width="2"'} ${ex}/>`);
  const text = (x, y, s, o = {}) =>
    (body += `<text x="${x}" y="${y}" font-family="Arial,Helvetica,sans-serif" font-size="${o.size || 22}" text-anchor="${o.anchor || 'middle'}" ${o.bold ? 'font-weight="bold"' : ''}>${esc(s)}</text>`);
  body += `<defs><marker id="ah" viewBox="0 0 12 12" refX="11" refY="6" markerWidth="12" markerHeight="12" orient="auto"><path d="M1 1.5 L11 6 L1 10.5" fill="none" stroke="#000" stroke-width="1.5"/></marker></defs><rect width="${W}" height="${H}" fill="#fff"/>`;
  const ell = (u) => {
    body += `<ellipse cx="${u.x}" cy="${u.y}" rx="${u.rx}" ry="${u.ry}" fill="#fff" stroke="#000" stroke-width="2"/>`;
    u.lines.forEach((l, i) => text(u.x, u.y + 7 - (u.lines.length - 1) * 13 + i * 26, l));
  };
  const actor = (x, y, label) => {
    body += `<circle cx="${x}" cy="${y - 55}" r="28" fill="#fff" stroke="#000" stroke-width="3"/>`;
    line(x, y - 27, x, y + 35, 'stroke-width="3"');
    line(x - 45, y, x + 45, y, 'stroke-width="3"');
    line(x, y + 35, x - 38, y + 95, 'stroke-width="3"');
    line(x, y + 35, x + 38, y + 95, 'stroke-width="3"');
    label.split('\n').forEach((l, i) => text(x, y + 135 + i * 30, l, { bold: true, size: 26 }));
  };
  // Garis aktor ke tepi kiri setiap use case, lalu relasi include (putus-putus, kepala panah terbuka) ke use case tujuan.
  left.forEach((u) => line(actorLabel.x + 45, actorLabel.y, u.x - u.rx, u.y));
  const edge = (u, tx, ty) => {
    const dx = tx - u.x,
      dy = ty - u.y,
      t = 1 / Math.sqrt((dx / u.rx) ** 2 + (dy / u.ry) ** 2);
    return [u.x + dx * t, u.y + dy * t];
  };
  includes.forEach(([a, b]) => {
    const p = left.find((u) => u.code === a),
      q = right.find((u) => u.code === b);
    const [x1, y1] = edge(p, q.x, q.y),
      [x2, y2] = edge(q, p.x, p.y);
    line(x1, y1, x2, y2, 'stroke-dasharray="9 7" marker-end="url(#ah)"');
    text((x1 + x2) / 2, (y1 + y2) / 2 + (p.y < q.y ? -14 : 30), '<<include>>', { size: 20 });
  });
  [...left, ...right].forEach(ell);
  actor(actorLabel.x, actorLabel.y, actorLabel.label);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${body}</svg>`;
}
const uc = (code, x, y, rx, ry, max) => {
  const f = F(code);
  return { code, x, y, rx, ry, lines: [...wrapName(f.name, max), `(${code})`] };
};

const diagrams = {
  pengunjung: () => {
    const codes = ['P-001', 'P-002', 'P-003', 'P-004', 'P-005', 'P-006', 'P-007', 'P-008', 'P-009'];
    const left = codes.map((c, i) => uc(c, 640, 90 + i * 120, 330, 52, 40));
    return render({
      actorLabel: { x: 130, y: 450, label: 'Pengunjung' },
      left,
      right: [],
      includes: [],
      size: [1050, 90 + 8 * 120 + 90]
    });
  },
  admin: () => {
    const left = [
      uc('YGR-002', 600, 130, 300, 62, 34),
      uc('YGR-003', 600, 330, 300, 62, 34),
      uc('YGR-004', 600, 530, 300, 62, 34)
    ];
    const right = [{ ...uc('YGR-001', 1130, 330, 150, 62, 20), lines: ['Login Admin', '(YGR-001)'] }];
    return render({
      actorLabel: { x: 130, y: 330, label: 'Admin\nYUNGROLL' },
      left,
      right,
      includes: [
        ['YGR-002', 'YGR-001'],
        ['YGR-003', 'YGR-001'],
        ['YGR-004', 'YGR-001']
      ],
      size: [1330, 700]
    });
  }
};
const out = process.argv[2] || 'docs/diagram';
for (const [k, fn] of Object.entries(diagrams)) {
  const svg = fn();
  fs.writeFileSync(`${out}/usecase-${k}.svg`, svg);
  await sharp(Buffer.from(svg), { density: 200 }).png().toFile(`${out}/usecase-${k}.png`);
}
console.log('selesai: usecase-pengunjung dan usecase-admin');
