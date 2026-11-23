// Membuat file draw.io (.drawio) untuk Use Case Diagram Pengunjung dan Admin (Gambar 1 dan 2 SRS).
// Isinya sama dengan gambar di SRS, tetapi bisa dibuka dan diedit di app.diagrams.net lalu dibagikan lewat tautan "view".
// Pakai: node scripts/gambar-usecase-drawio.mjs docs/diagram
import fs from 'node:fs';
const spec = JSON.parse(fs.readFileSync(new URL('./srs-spec.json', import.meta.url), 'utf8'));
const esc = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const nama = (c) => spec.features.find((f) => f.code === c).name;

// Satu file berisi satu aktor, deretan use case (elips), dan garis asosiasi/include.
function buat({ aktor, ayY, ucs, includes = [] }) {
  let id = 2;
  const sel = [];
  const aId = id++;
  sel.push(
    `<mxCell id="${aId}" value="${esc(aktor)}" style="shape=umlActor;verticalLabelPosition=bottom;verticalAlign=top;html=1;outlineConnect=0;fontStyle=1;fontSize=14;" vertex="1" parent="1"><mxGeometry x="40" y="${ayY}" width="40" height="80" as="geometry"/></mxCell>`
  );
  const ids = {};
  for (const u of ucs) {
    ids[u.code] = id++;
    sel.push(
      `<mxCell id="${ids[u.code]}" value="${esc(u.label)}" style="ellipse;whiteSpace=wrap;html=1;fontSize=13;" vertex="1" parent="1"><mxGeometry x="${u.x}" y="${u.y}" width="${u.w}" height="${u.h}" as="geometry"/></mxCell>`
    );
  }
  for (const u of ucs.filter((u) => u.dariAktor)) {
    sel.push(
      `<mxCell id="${id++}" style="endArrow=none;html=1;rounded=0;" edge="1" parent="1" source="${aId}" target="${ids[u.code]}"><mxGeometry relative="1" as="geometry"/></mxCell>`
    );
  }
  for (const [a, b] of includes) {
    sel.push(
      `<mxCell id="${id++}" value="&lt;&lt;include&gt;&gt;" style="endArrow=none;dashed=1;html=1;rounded=0;fontSize=12;" edge="1" parent="1" source="${ids[a]}" target="${ids[b]}"><mxGeometry relative="1" as="geometry"/></mxCell>`
    );
  }
  return `<mxfile host="app.diagrams.net"><diagram name="Use Case" id="uc"><mxGraphModel dx="1200" dy="800" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="1100" pageHeight="900" math="0" shadow="0"><root><mxCell id="0"/><mxCell id="1" parent="0"/>${sel.join('')}</root></mxGraphModel></diagram></mxfile>`;
}

const kode = ['P-001', 'P-002', 'P-003', 'P-004', 'P-005', 'P-006', 'P-007', 'P-008', 'P-009'];
const pengunjung = buat({
  aktor: 'Pengunjung',
  ayY: 280,
  ucs: kode.map((c, i) => ({
    code: c,
    label: `${nama(c)} (${c})`,
    x: 280,
    y: 30 + i * 70,
    w: 300,
    h: 56,
    dariAktor: true
  }))
});
const admin = buat({
  aktor: 'Admin YUNGROLL',
  ayY: 200,
  ucs: [
    ...['YGR-002', 'YGR-003', 'YGR-004'].map((c, i) => ({
      code: c,
      label: `${nama(c)} (${c})`,
      x: 240,
      y: 60 + i * 140,
      w: 280,
      h: 70,
      dariAktor: true
    })),
    { code: 'YGR-001', label: 'Login Admin (YGR-001)', x: 680, y: 195, w: 200, h: 70, dariAktor: false }
  ],
  includes: [
    ['YGR-002', 'YGR-001'],
    ['YGR-003', 'YGR-001'],
    ['YGR-004', 'YGR-001']
  ]
});
const out = process.argv[2] || 'docs/diagram';
fs.writeFileSync(`${out}/usecase-pengunjung.drawio`, pengunjung);
fs.writeFileSync(`${out}/usecase-admin.drawio`, admin);
console.log('selesai: usecase-pengunjung.drawio dan usecase-admin.drawio');
