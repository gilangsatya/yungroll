// Rancangan web YUNGROLL (1440 px) v2: ukuran, font, dan jarak diambil dari CSS website yang berjalan (yungroll.com).
// Hasil: SVG per halaman. Setiap bagian diberi id agar nama layer terbaca di Figma.
import fs from 'node:fs';
const OUT = process.argv[2];
fs.mkdirSync(OUT, { recursive: true });

// ---- Token hasil pengukuran website
const C = { bg: '#FFFFFF', paper: '#F7F6F2', surface: '#EFEEE9', stage: '#F1F1F1', line: '#E3E1DA', ink: '#141414', muted: '#66645D', navlink: '#46443E', accent: '#C2410C', flash: '#FF8A3D', ready: '#1E6B3A', hold: '#8A5A00', sold: '#8C8A83', onDark: '#F4F2EC' };
const F = { serif: 'Instrument Serif', sans: 'Inter', mono: 'DM Mono' };
const W = 1440, M = 112, R = W - M, CW = 1200; // container 1200 px, margin 112 px
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

class Page { constructor(name) { this.name = name; this.parts = []; } g(id, inner, dy = 0) { this.parts.push(`<g id="${esc(id)}"${dy ? ` transform="translate(0 ${dy})"` : ''}>${inner}</g>`); } svg(h) { return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${h}" viewBox="0 0 ${W} ${h}"><rect id="Latar" width="${W}" height="${h}" fill="${C.bg}"/>${this.parts.join('')}</svg>`; } }
const rect = (x, y, w, h, fill, o = {}) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.r ?? 0}" fill="${fill ?? 'none'}"${o.stroke ? ` stroke="${o.stroke}" stroke-width="${o.sw ?? 1}"` : ''}${o.rot ? ` transform="rotate(${o.rot} ${x + w / 2} ${y + h / 2})"` : ''}/>`;
const text = (x, y, s, o = {}) => { const size = o.size ?? 16, font = o.font ?? F.sans, weight = o.weight ?? 400; const ls = o.ls ?? (font === F.sans ? -size * 0.006 : 0); return `<text x="${x}" y="${y + size * 0.8}" font-family="${font}" font-size="${size}" font-weight="${weight}" fill="${o.fill ?? C.ink}" letter-spacing="${ls}"${o.anchor ? ` text-anchor="${o.anchor}"` : ''}>${esc(o.upper ? String(s).toUpperCase() : s)}</text>`; };
const serif = (x, y, s, size, fill = C.ink, anchor) => text(x, y, s, { size, font: F.serif, fill, ls: -size * 0.015, anchor });
const label = (x, y, s, fill = C.muted, anchor) => text(x, y, s, { size: 12, font: F.mono, weight: 500, fill, upper: true, ls: 0.96, anchor });
const wrap = (s, max) => { const out = []; let cur = ''; for (const w of String(s).split(' ')) { if ((cur + ' ' + w).trim().length > max) { out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); } if (cur) out.push(cur); return out; };
const para = (x, y, s, max, o = {}) => { const lh = o.lh ?? 25; const ls = wrap(s, max); return { svg: ls.map((l, i) => text(x, y + i * lh, l, { size: o.size ?? 16, fill: o.fill ?? C.muted, font: o.font, weight: o.weight })).join(''), h: ls.length * lh }; };
const dot = (cx, cy, r, fill) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`;
const camIcon = (cx, cy, s = 1) => `<g transform="translate(${cx - 24 * s} ${cy - 24 * s}) scale(${2 * s})" fill="none" stroke="#8C8A83" stroke-width="1.5" stroke-linejoin="round"><path d="M4 8h3l2-2h6l2 2h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></g>`;
const stage = (x, y, w, h, cap, r = 16, fill = C.stage) => rect(x, y, w, h, fill, { r }) + camIcon(x + w / 2, y + h / 2 - (cap ? 8 : 0), Math.min(1.4, w / 200)) + (cap ? label(x + w / 2, y + h / 2 + 28, cap, C.muted, 'middle') : '');
// Tombol website: pil penuh (radius 999), Inter 700 16 px, tinggi 56 px
const btn = (x, y, w, lab, primary = true, h = 56) => rect(x, y, w, h, primary ? C.accent : 'none', { r: h / 2, stroke: primary ? null : C.ink }) + text(x + w / 2, y + h / 2 - 9, lab, { size: 16, weight: 700, fill: primary ? '#fff' : C.ink, anchor: 'middle', ls: -0.16 });
// Pil filter: tinggi 40, radius 999, Inter 500 14 px; aktif = hitam
const chip = (x, y, lab, on = false) => { const w = Math.round(lab.length * 7.6 + 34); return { w, svg: rect(x, y, w, 40, on ? C.ink : C.bg, { r: 20, stroke: on ? C.ink : C.line }) + text(x + w / 2, y + 12, lab, { size: 14, weight: 500, fill: on ? '#fff' : C.ink, anchor: 'middle', ls: -0.14 }) }; };
const chipRow = (x, y, labs, on = 0) => { let cx = x, s = ''; labs.forEach((l, i) => { const c = chip(cx, y, l, i === on); s += c.svg; cx += c.w + 8; }); return s; };
// Pil filter dengan lebar terukur dari website (tinggi 40, jarak 8 px)
const chipRowW = (x, y, labs, ws, on = 0) => { let cx = x, s = ''; labs.forEach((l, i) => { s += rect(cx, y, ws[i], 40, i === on ? C.ink : C.bg, { r: 20, stroke: i === on ? C.ink : C.line }) + text(cx + ws[i] / 2, y + 12, l, { size: 14, weight: 500, fill: i === on ? '#fff' : C.ink, anchor: 'middle', ls: -0.14 }); cx += ws[i] + 8; }); return s; };
// Kolom deskripsi kanan header seksi (website: grid 748 | 428 px, deskripsi rata bawah dengan judul)
const desc2 = (titleTop, size, s, fill = C.muted) => { const h = para(885, 0, s, 50, { fill }).h; return para(885, titleTop + size - h, s, 50, { fill }).svg; };
// Kepala halaman dalam: eyebrow y 139, judul Instrument Serif 48 px y 164 (terukur di catalog, rental, guide, gallery)
const pageHead = (p, eb, title, desc) => p.g('Kepala halaman', eyebrow(M, 139, eb) + serif(M, 164, title, 48) + (desc ? para(M, 226, desc, 90, {}).svg : ''));
const pill = (x, y, st, lab) => { const t = lab ?? { ready: 'Ready', hold: 'On hold', sold: 'Sold' }[st]; const w = 30 + t.length * 8.6; return rect(x, y, w, 28, C.bg, { r: 14, stroke: C.line }) + dot(x + 14, y + 14, 3.4, C[st]) + label(x + 25, y + 8, t, C.ink); };
const eyebrow = (x, y, s, fill = C.muted) => dot(x + 3, y + 8, 3, C.accent) + label(x + 15, y + 1, s, fill);
// Judul seksi website: DM Mono 12 (eyebrow) + Instrument Serif 72 px, lh 72, ls -1.08
const secHead = (x, y, eb, title, desc, o = {}) => { const size = o.size ?? 72; let h = eyebrow(x, y, eb, o.fill ?? C.muted); h += serif(x, y + 36, title, size, o.ink ?? C.ink); let dy = 36 + size + 16; if (desc) { const p = para(x, y + dy, desc, 78, { fill: o.desc ?? C.muted }); h += p.svg; dy += p.h; } return { svg: h, h: dy }; };
const inputBox = (x, y, w, lab, ph, err) => label(x, y, lab) + rect(x, y + 24, w, 52, C.bg, { r: 10, stroke: err ? C.accent : C.line, sw: err ? 2 : 1 }) + text(x + 16, y + 40, ph, { size: 15, fill: C.muted });
// Kartu produk: foto 384x288 radius 16, status, nama, harga, CTA
const CARD_W = 384, CARD_ART = 288, CARD_H = 288 + 142, GAP = 24;
const card = (x, y, name, price, st) => stage(x, y, CARD_W, CARD_ART, null, 16) + pill(x, y + CARD_ART + 16, st) + text(x, y + CARD_ART + 56, name, { size: 16, weight: 500 }) + text(x, y + CARD_ART + 84, price, { size: 17, weight: 600 }) + text(x, y + CARD_ART + 114, 'View details →', { size: 13, weight: 600, fill: C.navlink });
const colX = (i) => M + i * (CARD_W + GAP);

// Navbar website: tinggi 72, wordmark Inter 700 22 px (ls -1.2) + titik aksen, tautan Inter 500 15 px, ikon akun/X/cari
const icon = (kind, cx, cy) => { const st = `fill="none" stroke="${C.ink}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"`; if (kind === 'user') return `<g ${st}><circle cx="${cx}" cy="${cy - 3}" r="3.6"/><path d="M${cx - 7} ${cy + 8}c1-4 3.500-5.500 7-5.500s6 1.500 7 5.500"/></g>`; if (kind === 'x') return `<g ${st}><path d="M${cx - 6} ${cy - 6}l12 12M${cx + 6} ${cy - 6}l-12 12"/></g>`; return `<g ${st}><circle cx="${cx - 1.500}" cy="${cy - 1.500}" r="5.500"/><path d="m${cx + 2.500} ${cy + 2.500} 5 5"/></g>`; };
const nav = (active) => { let s = rect(0, 0, W, 72, C.bg) + rect(0, 71, W, 1, C.line) + text(M, 24, 'yungroll', { size: 22, weight: 700, ls: -1.21 }) + dot(M + 92, 28, 3.6, C.accent); let x = 884; for (const l of ['Catalog', 'Rental', 'Gallery', 'Guide']) { s += text(x, 29, l, { size: 15, weight: 500, fill: l === active ? C.accent : C.navlink, ls: -0.09 }); x += l.length * 8.3 + 34; } return s + icon('user', 1232, 36) + icon('x', 1272, 36) + icon('search', 1312, 36); };
const footer = (y) => { let s = rect(0, y, W, 416, C.ink) + text(M, y + 96, 'yungroll', { size: 28, weight: 700, fill: C.onDark, ls: -1.5 }) + dot(M + 114, y + 105, 4, C.flash) + text(M, y + 144, 'Curated digicams, new stories.', { size: 16, fill: C.onDark });
  [['Shop', ['Catalog', 'Rental', 'Gallery', 'Guide']], ['Akun', ['My orders', 'Masuk dengan Google', 'Login admin']], ['Hubungi', ['Chat WhatsApp', '@_yungroll di X']]].forEach(([h, ls], i) => { const x = 700 + i * 220; s += label(x, y + 98, h, C.sold); ls.forEach((l, j) => { s += text(x, y + 130 + j * 36, l, { size: 16, weight: 500, fill: C.onDark }); }); });
  return s + rect(M, y + 346, CW, 1, '#2C2C2C') + text(M, y + 366, '© 2026 yungroll', { size: 13, fill: C.sold }); };
const camera = { a: ['Sony Cyber-shot DSC-W810', 'Rp 1.750.000', 'ready'], b: ['Canon Ixus 115 HS', 'Rp 1.450.000', 'ready'], c: ['Canon Powershot A2300 HD', 'Rp 1.600.000', 'hold'], d: ['Sony Cyber-shot DSC-W810 / Unit 02', 'Rp 1.690.000', 'sold'], e: ['Canon Ixus 230 HS', 'Rp 1.500.000', 'ready'], f: ['Canon Powershot S100', 'Rp 1.550.000', 'sold'] };
const pages = []; const done = (p, h) => pages.push({ name: p.name, svg: p.svg(h) });
const header1 = (p, eb, title, desc) => pageHead(p, eb, title, desc);

// ===== 01 BERANDA =====
{
  const p = new Page('01 Beranda (P-001, P-002, P-007, P-009)');
  p.g('Navbar', nav());
  p.g('Hero', eyebrow(M, 252, 'Curated digicams') + serif(M, 281, 'Choose Your', 106.56) + serif(M, 385, 'Own Vibes', 106.56) + para(M, 506, 'Kami kurasi digicam berkualitas, sesuai gaya kamu.', 34, { size: 17, fill: C.navlink, lh: 26 }).svg + btn(M, 596, 222, 'Browse collection') + btn(M + 232, 596, 228, 'Get a recommendation', false)
    + rect(612, 228, 300, 440, C.surface, { r: 16, rot: -5 }) + rect(1090, 228, 280, 440, C.surface, { r: 16, rot: 5 }) + stage(766, 150, 445, 553, null, 16) + rect(918, 656, 140, 36, '#fff', { r: 18 }) + text(988, 664, 'View more', { size: 13, weight: 500, anchor: 'middle' }));
  // Katalog
  let cat = eyebrow(M, 916, 'Dari Jogja ke seluruh Indonesia') + serif(M, 948, 'Find your camera.', 72) + desc2(948, 72, 'Cari berdasarkan merek, warna, dan hasil foto sesuai preferensi.')
    // Baris filter satu baris: pencarian 240 px, pil merek dan warna, lalu Urutkan sejajar di kanan (tinggi 48)
    + rect(M, 1068, 240, 48, C.bg, { r: 24, stroke: C.line }) + text(M + 20, 1082, '⌕  Cari', { size: 14, fill: C.muted }) + chipRowW(363, 1072, ['All brands', 'Amikom', 'Canon', 'Sony'], [100, 87, 77, 67], 0) + chipRowW(739, 1072, ['All colors', 'Black', 'Silver'], [95, 70, 71], -1)
    + text(1074, 1082, 'Urutkan', { size: 14, weight: 500, fill: C.navlink }) + rect(1137, 1068, 176, 48, C.bg, { r: 24, stroke: C.line }) + text(1157, 1082, 'Kurasi', { size: 14 }) + text(1295, 1082, '⌄', { size: 14, anchor: 'end', fill: C.muted });
  [camera.a, camera.b, camera.c, camera.d, camera.e, camera.f].forEach((c, i) => { cat += card(colX(i % 3), 1210 + Math.floor(i / 3) * (CARD_H + 40), ...c); });
  cat += text(M, 2150, '6 kamera ditemukan', { size: 14, fill: C.muted }) + btn(R - 230, 2130, 230, 'See all cameras →', false);
  p.g('Katalog (P-001, P-002)', cat);
  // Trust X
  p.g('Trusted on X', eyebrow(M, 2700, 'Trusted on X') + serif(M, 2726, 'Trusted by buyers on X.', 44) + text(M, 2790, 'yungroll sudah berjualan di X sejak September 2019 · 1K followers · 6K posts', { size: 15, fill: C.muted }) + btn(R - 250, 2742, 250, 'Lihat @_yungroll di X ↗', false), -370);
  // Ulasan
  let rev = rect(0, 2871, W, 1097, C.paper) + eyebrow(M, 2927, 'Buyer reviews') + serif(M, 2963, 'What buyers say.', 72) + desc2(2963, 72, 'Cuplikan ulasan dari pembeli yungroll. Versi lengkapnya ada di utas testimoni kami di X.');
  [['suka, akhirnya hasil fotonya jernih no jamur2, thankss yaa kak', '@lemonaderin', ''], ['Seller amanah, ku kenal di X barang sesuai description, hasil foto dan video juga bagus.', '@_sae28', 'Nikon Coolpix L31'], ['Barang sampe dgn cepat & aman. Packaging super aman, sellernya jg ramah & informatif.', '@zeusyourbae', 'Canon S2500'], ['Pengiriman cepat dan seller nya amanah', '@liyuna09', 'Nikon Coolpix L19'], ['super duper happy with my purchase!!! dari awal kakaknya responsif banget.', '@humaerash', 'Canon IXUS 140 Wifi'], ['overall bagus banget sih inii, seller juga sabarr and its recommended', '@jn70ebyzvp', 'Canon IXUS 145']].forEach(([t, h, c], i) => { const x = colX(i % 3), y = 3170 + Math.floor(i / 3) * 330; rev += rect(x, y, CARD_W, 290, C.bg, { r: 16 }) + text(x + 28, y + 28, '★★★★★', { size: 16, fill: C.accent }) + para(x + 28, y + 68, t, 38, { fill: C.ink, size: 16 }).svg + label(x + 28, y + 232, h) + (c ? label(x + 28, y + 254, c, C.sold) : ''); });
  p.g('Ulasan pembeli (YGR-004)', rev, -370);
  // Galeri gelap
  let gal = rect(0, 3968, W, 934, C.ink) + eyebrow(M, 4072, 'Sample photos', C.sold) + serif(M, 4108, 'Bring into your lifestyle.', 72, C.onDark) + desc2(4108, 72, 'Semua hasil langsung dari kamera, tanpa edit.', C.sold);
  [0, 1, 2, 3].forEach((i) => { gal += rect(M + i * 304, 4300, 280, 380, '#262626', { r: 16 }) + camIcon(M + i * 304 + 140, 4490, 1.2); });
  gal += btn(M, 4760, 120, 'Jeda', false).replace(new RegExp(C.ink, 'g'), C.onDark).replace('fill="#141414"', 'fill="#F4F2EC"') + text(R, 4776, 'Explore more gallery →', { size: 16, weight: 600, fill: C.onDark, anchor: 'end' });
  p.g('Galeri contoh', gal, -370);
  // Rental
  p.g('Rental', eyebrow(M, 5014, 'Rental · Yogyakarta') + serif(M, 5050, 'Sewa digicam harian.', 72) + para(M, 5134, 'Untuk liburan atau acara spesial. Khusus warga Yogyakarta.', 60, {}).svg + text(M, 5192, 'Sony Cyber-shot DSC-W810 · Rp 95.000 / hari', { size: 17, weight: 500 }) + text(M, 5240, 'Lihat unit rental →', { size: 16, weight: 600, fill: C.accent }) + stage(780, 5014, 548, 420, null, 16), -370);
  // Guide
  let gd = eyebrow(M, 5766, 'Guide') + serif(M, 5802, 'New to digicams? Start here.', 72) + desc2(5802, 72, 'Panduan ringkas untuk baterai, kartu memori, sampai memindahkan foto ke HP.');
  [['01 / Baterai', 'Cas baterai dengan charger universal'], ['02 / Kartu memori', 'Format kartu memori tanpa kehilangan foto'], ['03 / Transfer', 'Pindahkan hasil foto ke HP']].forEach(([a, b], i) => { const y = 5990 + i * 84; gd += rect(M, y, CW, 1, C.line) + label(M, y + 30, a, C.accent) + serif(M + 260, y + 18, b, 32) + text(R, y + 26, '→', { size: 20, anchor: 'end' }); });
  gd += rect(M, 6242, CW, 1, C.line) + text(M, 6270, 'Tips umum · cek manual sesuai model kamera', { size: 14 }) + text(R, 6270, 'All guides →', { size: 16, weight: 600, anchor: 'end' });
  p.g('Guide (P-008)', gd, -370);
  p.g('Footer (P-007)', footer(6362), -370);
  done(p, 6408);
}
// ===== 02 CATALOG =====
{
  const p = new Page('02 Catalog (P-001, P-002)');
  p.g('Navbar', nav('Catalog')); header1(p, 'Dari Jogja ke seluruh Indonesia', 'Pick your digicam.');
  // Kontrol katalog (terukur): pencarian 320 px, pil merek, pil warna, "Filter lain"; baris kedua tombol rekomendasi (tinggi 48)
  p.g('Cari, filter, urutan (P-002)', rect(M, 252, 320, 48, C.bg, { r: 24, stroke: C.line }) + text(M + 20, 266, '⌕  Cari merek atau model', { size: 14, fill: C.muted }) + chipRowW(443, 256, ['All brands', 'Amikom', 'Canon', 'Sony'], [100, 87, 77, 67], 0) + chipRowW(808, 256, ['All colors', 'Black', 'Silver'], [95, 70, 71], -1)
    + rect(1201, 252, 111, 48, C.bg, { r: 24, stroke: C.line }) + text(1256, 266, 'Filter lain', { size: 14, weight: 500, anchor: 'middle' }) + btn(M, 310, 226, 'Get a recommendation', false, 48)
    + label(M, 404, '6 unit · jual saja · rental ada di halaman rental') + text(R, 404, 'Urutkan: Kurasi', { size: 14, weight: 500, anchor: 'end', fill: C.navlink }));
  let grid = ''; [camera.a, camera.d, camera.b, camera.c, camera.e, camera.f].forEach((c, i) => { grid += card(colX(i % 3), 460 + Math.floor(i / 3) * (CARD_H + 40), ...c); });
  p.g('Daftar kamera (P-001)', grid); p.g('Footer', footer(1450)); done(p, 1866);
}
// ===== 03 DETAIL =====
{
  const p = new Page('03 Detail Kamera (P-003, P-005)');
  p.g('Navbar', nav('Catalog'));
  let gal = stage(M, 120, 640, 560, 'Foto utama', 16); for (let i = 0; i < 4; i++) gal += stage(M + i * 164, 696, 152, 112, String(i + 1), 12); gal += text(M, 832, '4 foto kondisi · hingga 6 foto hasil jepretan (klik untuk memperbesar)', { size: 14, fill: C.muted });
  p.g('Galeri', gal);
  p.g('Informasi unit', pill(808, 124, 'ready') + serif(808, 168, 'Sony Cyber-shot', 64) + serif(808, 236, 'DSC-W810', 64) + text(808, 330, 'Rp 1.750.000', { size: 28, weight: 600 }) + label(808, 392, 'Deskripsi kondisi') + para(808, 420, 'Kondisi unit dijelaskan admin: fungsi, kelengkapan, dan catatan lecet. Foto kondisi di sebelah kiri adalah foto asli unit yang dijual.', 50, { size: 16, fill: C.ink, lh: 26 }).svg + btn(808, 540, 520, 'Beli unit ini') + btn(808, 612, 520, 'Tanya via WhatsApp', false));
  let oth = rect(0, 920, W, 700, C.paper) + secHead(M, 976, 'Masih tersedia', 'Kamera lain', null, { size: 56 }).svg; [camera.b, camera.e, camera.c].forEach((c, i) => { oth += card(colX(i), 1130, ...c); });
  p.g('Kamera lain', oth); p.g('Footer', footer(1620)); done(p, 2036);
}
// ===== 04 CHECKOUT =====
{
  const p = new Page('04 Checkout (P-005, P-006)');
  p.g('Navbar', nav());
  // Judul website: Instrument Serif 104 px, dua baris, baris kedua miring; formulir 748 px kiri, ringkasan 428 px kanan
  p.g('Kepala halaman', serif(M, 176, 'One camera.', 104) + serif(M, 278, 'One order.', 104).replace('<text ', '<text font-style="italic" '));
  const sec = (y, h, num, title) => rect(M, y, 748, h, C.paper, { r: 16 }) + label(M + 40, y + 46, num, C.accent) + text(M + 76, y + 36, title, { size: 24, weight: 600, ls: -0.3 });
  let f = sec(420, 452, '01', 'Buyer details');
  [['Nama lengkap', 'Nama penerima'], ['Nomor WhatsApp', '08xx xxxx xxxx'], ['Email penerima receipt', 'nama@email.com'], ['Konfirmasi email', 'Ulangi email']].forEach(([l, ph], i) => { f += inputBox(M + 40 + (i % 2) * 346, 500 + Math.floor(i / 2) * 104, 322, l, ph); });
  f += text(M + 40, 716, 'Receipt dikirim ke email ini setelah pembayaran lunas.', { size: 14, fill: C.muted });
  f += sec(896, 543, '02', 'Shipping address');
  f += inputBox(M + 40, 976, 668, 'Alamat lengkap', 'Jalan, nomor, kecamatan') + inputBox(M + 40, 1080, 668, 'Wilayah tujuan', 'Cari kecamatan atau kota') + label(M + 40, 1196, 'Layanan ongkir (contoh tampilan)');
  [['Kurir reguler', 'Rp 20.000', true], ['Kurir cepat', 'Rp 32.000', false]].forEach(([n, pr, on], i) => { const x = M + 40 + i * 346; f += rect(x, 1222, 322, 64, C.bg, { r: 12, stroke: on ? C.accent : C.line, sw: on ? 2 : 1 }) + text(x + 20, 1242, n, { size: 15 }) + text(x + 302, 1242, pr, { size: 15, weight: 600, anchor: 'end' }); });
  f += text(M + 40, 1310, 'Tarif berlaku 3 menit dan hanya sekali pakai.', { size: 14, fill: C.muted });
  f += sec(1463, 213, '03', 'Order notifications') + text(M + 40, 1543, '☑ Kirim receipt ke email penerima', { size: 15 }) + text(M + 40, 1579, 'Status pembayaran dan receipt dicatat terpisah.', { size: 14, fill: C.muted });
  f += sec(1700, 299, '04', 'Pembayaran') + para(M + 40, 1780, 'Pembayaran lewat Midtrans (mode uji). Unit ditahan 15 menit setelah pembayaran dimulai; lunas diverifikasi server ke Midtrans.', 70, { size: 15, fill: C.ink }).svg + btn(M + 40, 1880, 668, 'Bayar dengan Midtrans');
  p.g('Formulir pembeli', f);
  let s = rect(885, 420, 428, 480, C.paper, { r: 16 }) + serif(917, 452, 'Order summary', 32) + stage(917, 508, 72, 72, null, 10) + text(1005, 516, 'Sony Cyber-shot DSC-W810', { size: 15, weight: 500 }) + text(1005, 544, 'Rp 1.750.000', { size: 17, weight: 600 });
  [['Harga unit', 'Rp 1.750.000'], ['Ongkir', 'Rp 20.000']].forEach(([a, b], i) => { s += text(917, 620 + i * 34, a, { size: 15 }) + text(1281, 620 + i * 34, b, { size: 15, anchor: 'end' }); });
  s += rect(917, 700, 364, 1, C.line) + text(917, 720, 'Total', { size: 18, weight: 600 }) + text(1281, 720, 'Rp 1.770.000', { size: 18, weight: 600, anchor: 'end' }) + para(917, 768, 'Unit ditahan 15 menit setelah pembayaran dimulai. Receipt dikirim ke email.', 46, { size: 12, lh: 18 }).svg;
  p.g('Ringkasan bayar', s); p.g('Footer', footer(2090)); done(p, 2506);
}
// ===== 05 RENTAL =====
{
  const p = new Page('05 Rental (P-004, P-007)');
  p.g('Navbar', nav('Rental')); header1(p, 'Rental · Yogyakarta', 'Rental for Yogyakarta!', 'Khusus warga Yogyakarta. Pilih unit dan tanggal, lalu kirim pengajuan lewat WhatsApp.');
  let u = ''; [['Canon PowerShot A620', 'Rp 110.000 / hari · harga contoh', 'ready', 'Tersedia'], ['Sony Cyber-shot DSC-W810', 'Rp 95.000 / hari · harga contoh', 'ready', 'Tersedia'], ['Nikon COOLPIX S200', 'Rp 90.000 / hari · harga contoh', 'hold', 'Terjadwal']].forEach(([n, pr, st, lab], i) => { const y = 350 + i * 132; u += rect(M, y, 560, 112, C.paper, { r: 16 }) + label(M + 28, y + 22, 'Rental / unit terpisah') + pill(M + 560 - 28 - (30 + lab.length * 8.6), y + 18, st, lab) + serif(M + 28, y + 44, n, 32) + text(M + 28, y + 82, pr, { size: 14, fill: C.muted }); });
  p.g('Daftar unit rental', u);
  let c = rect(R - 600, 350, 600, 640, C.paper, { r: 16 }) + text(R - 300, 376, 'November 2026', { size: 17, weight: 600, anchor: 'middle' }) + text(R - 570, 374, '←', { size: 18 }) + text(R - 30, 374, '→', { size: 18, anchor: 'end' });
  ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].forEach((d, i) => { c += label(R - 548 + i * 82, 428, d, C.muted, 'middle'); });
  for (let n = 1; n <= 30; n++) { const idx = n + 5, col = idx % 7, row = Math.floor(idx / 7); const x = R - 548 + col * 82, y = 458 + row * 52; const sel = [20, 21, 22].includes(n); if (sel) c += dot(x, y + 14, 20, C.accent); c += text(x, y + 6, String(n), { size: 14, anchor: 'middle', fill: sel ? '#fff' : C.ink }); }
  p.g('Kalender', c);
  p.g('Formulir pengajuan', inputBox(M, 770, 270, 'Tanggal ambil', '20 Nov 2026') + inputBox(M + 290, 770, 270, 'Tanggal kembali', '22 Nov 2026') + inputBox(M, 870, 560, 'Kamera', 'Pilih kamera rental') + inputBox(M, 970, 270, 'Nama', 'Nama kamu') + inputBox(M + 290, 970, 270, 'Nomor WhatsApp', '08xx xxxx xxxx') + inputBox(R - 600, 1030, 600, 'Catatan (opsional)', 'Tulis catatan untuk admin') + text(M, 1076, '☑ Saya berada di Yogyakarta dan bisa mengambil kamera di sini.', { size: 14, fill: C.ink }) + btn(M, 1116, 560, 'Send request via WhatsApp'));
  let cr = secHead(M, 1280, 'Cara rental', 'Tiga langkah.', null, { size: 56 }).svg; [['01', 'Pilih unit rental dari daftar di atas.'], ['02', 'Hubungi yungroll untuk menyepakati jadwal dan biaya.'], ['03', 'Ikuti instruksi admin untuk pengambilan unit.']].forEach(([n, t], i) => { cr += label(colX(i), 1420, n, C.accent) + para(colX(i), 1446, t, 36, { size: 16, fill: C.ink }).svg; });
  p.g('Cara rental', cr); p.g('Footer', footer(1560)); done(p, 1976);
}
// ===== 06 GUIDE =====
{
  const p = new Page('06 Guide (P-008)');
  p.g('Navbar', nav('Guide')); header1(p, 'Guide', 'Get to know your camera.', 'Panduan ringkas untuk baterai, kartu memori, sampai memindahkan foto ke HP.');
  let g = ''; [['01 / Baterai', 'Cas baterai dengan charger universal', ['Lepas baterai dari kamera.', 'Pasang ke charger sesuai tanda + dan −.', 'Tunggu lampu indikator menyala penuh.']], ['02 / Kartu memori', 'Format kartu memori tanpa kehilangan foto', ['Salin dulu foto penting ke HP atau komputer.', 'Buka menu format di kamera.', 'Konfirmasi, lalu cek kapasitas kosong.']], ['03 / Transfer', 'Pindahkan hasil foto ke HP', ['Cabut kartu memori dari kamera.', 'Masukkan ke pembaca kartu untuk HP.', 'Salin foto ke galeri HP.']]].forEach(([a, b, st], i) => { const x = colX(i); g += rect(x, 380, CARD_W, 440, C.paper, { r: 16 }) + label(x + 32, 412, a, C.accent) + para(x + 32, 442, b, 22, { size: 34, font: F.serif, fill: C.ink, lh: 38 }).svg + st.map((s, j) => text(x + 32, 560 + j * 64, (j + 1) + '. ' + s, { size: 15, fill: C.ink })).join(''); });
  p.g('Panduan', g + text(M, 860, 'Tips umum · cek manual sesuai model kamera', { size: 14, fill: C.muted })); p.g('Footer', footer(940)); done(p, 1356);
}
// ===== 07 GALLERY =====
{
  const p = new Page('07 Gallery (P-003)');
  p.g('Navbar', nav('Gallery')); header1(p, 'Sample photos', 'Small camera for every moments', 'Semua hasil langsung dari kamera, tanpa edit.');
  let g = ''; const hs = [[300, 380, 340], [360, 300, 400], [320, 360, 300]]; hs.forEach((col, ci) => { let y = 350; col.forEach((h) => { g += stage(colX(ci), y, CARD_W, h, null, 16); y += h + 24; }); });
  p.g('Galeri foto contoh', g + text(M, 1450, 'Klik foto untuk memperbesar (lightbox).', { size: 14, fill: C.muted })); p.g('Footer', footer(1530)); done(p, 1946);
}
// ===== 08 MY ORDERS =====
{
  const p = new Page('08 My orders (P-006, P-009)');
  p.g('Navbar', nav()); header1(p, 'My orders', 'Riwayat pesananmu.', 'Hanya menampilkan pesanan milik akun yang sedang masuk.');
  p.g('Akun Google (P-009)', rect(M, 340, CW, 76, C.paper, { r: 16 }) + label(M + 28, 370, 'Masuk sebagai') + text(M + 190, 368, 'nama@gmail.com', { size: 16 }) + btn(R - 28 - 140, 354, 140, 'Keluar', false, 48));
  let o = label(M, 460, 'Order ID') + label(M + 260, 460, 'Unit') + label(M + 700, 460, 'Total') + label(M + 880, 460, 'Pembayaran') + label(M + 1060, 460, 'Receipt') + rect(M, 486, CW, 1, C.line);
  [['YGR-2026-0001', 'Sony Cyber-shot DSC-W810', 'Rp 1.770.000', 'ready', 'Lunas', 'Terkirim'], ['YGR-2026-0002', 'Canon Ixus 115 HS', 'Rp 1.470.000', 'hold', 'Pending', 'Belum dikirim']].forEach(([id, n, t, st, lab, rc], i) => { const y = 512 + i * 76; o += text(M, y, id, { size: 14, font: F.mono }) + text(M + 260, y, n, { size: 16, weight: 500 }) + text(M + 700, y, t, { size: 16, weight: 600 }) + pill(M + 880, y - 6, st, lab) + text(M + 1060, y, rc, { size: 14 }) + rect(M, y + 44, CW, 1, C.line); });
  p.g('Daftar pesanan', o); p.g('Footer', footer(760)); done(p, 1176);
}
// ===== 09 LOGIN ADMIN =====
{
  const p = new Page('09 Login Admin (YGR-001)');
  p.g('Latar', rect(0, 0, W, 960, C.paper));
  p.g('Kartu login', rect(500, 150, 440, 650, C.bg, { r: 20, stroke: C.line }) + text(540, 190, 'yungroll', { size: 30, weight: 700, ls: -1.6 }) + dot(655, 202, 4, C.accent) + eyebrow(540, 254, 'Backstage') + serif(540, 280, 'Login admin', 56) + para(540, 360, 'Masuk untuk mengelola katalog, stok, pesanan, dan ulasan.', 40, { size: 15, lh: 22 }).svg + inputBox(540, 426, 360, 'Password', 'Password admin') + rect(540, 530, 360, 72, C.bg, { r: 10, stroke: C.accent }) + text(556, 542, 'Password tidak sesuai.', { size: 13, fill: C.accent }) + text(556, 564, 'Batas percobaan: 6 kali per 15 menit.', { size: 12, fill: C.muted }) + btn(540, 630, 360, 'Masuk ke dashboard') + para(540, 706, 'Sesi admin berlaku 8 jam. Perubahan data dilindungi sesi, token CSRF, dan same-origin.', 52, { size: 11, lh: 17 }).svg);
  done(p, 960);
}
// ===== Dashboard =====
const dash = (name, tab, bodyFn, h) => { const p = new Page(name); p.g('Header', rect(0, 0, W, 64, C.ink) + text(M, 20, 'yungroll · backstage', { size: 17, weight: 600, fill: '#fff' }) + label(R, 24, 'Keluar', C.flash, 'end')); let side = rect(0, 64, 240, h - 64, C.paper); [['Kamera dan stok', 'k'], ['Pesanan dan receipt', 'p'], ['Ulasan pembeli', 'u'], ['Foto hero', 'h'], ['Kuis', 'q']].forEach(([l, k], i) => { const on = k === tab; if (on) side += rect(16, 96 + i * 52, 208, 44, C.ink, { r: 22 }); side += text(36, 108 + i * 52, l, { size: 14, weight: on ? 600 : 500, fill: on ? '#fff' : C.navlink }); }); p.g('Menu samping', side); bodyFn(p); done(p, h); };
dash('10 Dashboard · Kamera dan Stok (YGR-002)', 'k', (p) => {
  p.g('Judul', serif(280, 92, 'Kamera dan stok', 48) + btn(R - 190, 98, 190, '+ Tambah kamera', true, 48));
  let t = label(280, 190, 'Kamera') + label(590, 190, 'Harga') + label(720, 190, 'Stok') + label(830, 190, 'Publikasi') + label(930, 190, 'Aksi') + rect(280, 216, 740, 1, C.line);
  [['Sony Cyber-shot DSC-W810', 'Rp 1.750.000', 'ready', 'Publish'], ['Canon Ixus 115 HS', 'Rp 1.450.000', 'hold', 'Publish'], ['Canon Powershot S100', 'Rp 1.550.000', 'sold', 'Draft'], ['Canon Ixus 230 HS', 'Rp 1.500.000', 'ready', 'Publish']].forEach(([n, pr, st, pub], i) => { const y = 242 + i * 64; t += text(280, y, n, { size: 15, weight: 500 }) + text(590, y, pr, { size: 15, weight: 600 }) + pill(720, y - 6, st) + text(830, y, pub === 'Publish' ? '● Publish' : '○ Draft', { size: 12, font: F.mono, fill: pub === 'Publish' ? C.ready : C.muted }) + text(930, y, 'Edit', { size: 12, font: F.mono, fill: C.accent }) + rect(280, y + 38, 740, 1, C.line); });
  p.g('Daftar kamera', t);
  let e = rect(R - 280, 180, 280, 660, C.paper, { r: 16 }) + eyebrow(R - 256, 206, 'Editor') + serif(R - 256, 230, 'Tambah kamera', 30); [['Merek', 'Sony'], ['Model / unit', 'Cyber-shot DSC-W810'], ['Harga jual (IDR)', '1750000'], ['Status stok', 'Ready · On hold · Sold'], ['Status publikasi', 'Draft · Publish']].forEach(([l, v], i) => { e += inputBox(R - 256, 280 + i * 88, 232, l, v); }); e += btn(R - 256, 736, 232, 'Simpan ke database', true, 52);
  p.g('Editor kamera', e);
  p.g('Slot foto', label(280, 540, 'Foto: cover (opsional), 4 foto kondisi, hingga 6 hasil jepretan') + [0, 1, 2, 3].map((i) => rect(280 + i * 100, 568, 88, 88, C.stage, { r: 12 }) + text(324 + i * 100, 600, '+', { size: 24, anchor: 'middle', fill: C.muted })).join('') + text(280, 676, 'JPG/PNG/WebP maks 4 MiB; pratinjau muncul sebelum diunggah.', { size: 13, fill: C.muted }));
}, 900);
dash('11 Dashboard · Pesanan dan Receipt (YGR-003)', 'p', (p) => {
  p.g('Judul', serif(280, 92, 'Pesanan dan receipt', 48));
  let t = label(280, 190, 'Order ID') + label(480, 190, 'Unit') + label(800, 190, 'Total') + label(940, 190, 'Pembayaran') + label(1080, 190, 'Receipt') + rect(280, 216, 1048, 1, C.line);
  [['YGR-2026-0001', 'Sony Cyber-shot DSC-W810', 'Rp 1.770.000', 'ready', 'Paid', 'accepted'], ['YGR-2026-0002', 'Canon Ixus 115 HS', 'Rp 1.470.000', 'hold', 'Pending', 'not_sent'], ['YGR-2026-0003', 'Canon Powershot A2300 HD', 'Rp 1.620.000', 'sold', 'Gagal', 'failed']].forEach(([id, n, tot, st, lab, rc], i) => { const y = 242 + i * 76; t += text(280, y, id, { size: 13, font: F.mono }) + text(480, y, n, { size: 15, weight: 500 }) + text(800, y, tot, { size: 15, weight: 600 }) + pill(940, y - 6, st, lab) + text(1080, y, rc, { size: 13, font: F.mono }) + (rc !== 'accepted' ? btn(1180, y - 14, 148, 'Kirim ulang', false, 40) : '') + rect(280, y + 46, 1048, 1, C.line); });
  p.g('Daftar pesanan', t + para(280, 540, 'Status pembayaran diverifikasi server ke Midtrans dan dicatat terpisah dari status receipt. Receipt tidak dikirim sebelum order paid dan tidak boleh terkirim ganda.', 110, { size: 14, lh: 22 }).svg);
}, 720);
dash('12 Dashboard · Ulasan Pembeli (YGR-004)', 'u', (p) => {
  p.g('Judul', serif(280, 92, 'Ulasan pembeli', 48) + btn(R - 190, 98, 190, '+ Tambah ulasan', true, 48));
  let t = ''; [['@lemonaderin', 'suka, akhirnya hasil fotonya jernih no jamur2, thankss yaa kak', true], ['@_sae28', 'Seller amanah, barang sesuai description.', true], ['@liyuna09', 'Pengiriman cepat dan seller nya amanah', false]].forEach(([n, tx, on], i) => { const y = 190 + i * 130; t += rect(280, y, 1048, 110, C.paper, { r: 16 }) + text(308, y + 20, '★★★★★', { size: 15, fill: C.accent }) + text(308, y + 48, tx, { size: 15 }) + label(308, y + 82, n) + text(1300, y + 20, on ? '● Tampil' : '○ Disembunyikan', { size: 12, font: F.mono, fill: on ? C.ready : C.muted, anchor: 'end' }) + ['Naikkan', 'Turunkan', on ? 'Sembunyikan' : 'Tampilkan', 'Edit', 'Hapus'].map((a, j) => text([870, 950, 1030, 1150, 1210][j], y + 80, a, { size: 11, font: F.mono, fill: a === 'Hapus' ? C.accent : C.muted })).join(''); });
  p.g('Daftar ulasan', t);
}, 660);
// ===== 13 KONDISI UI =====
{
  const p = new Page('13 Kondisi UI (memuat, kosong, gagal, validasi)');
  p.g('Navbar', nav());
  let s = label(M, 130, '1 · Memuat', C.accent); for (let i = 0; i < 3; i++) s += rect(colX(i), 160, CARD_W, 200, C.surface, { r: 16 }) + rect(colX(i), 378, 220, 14, C.surface, { r: 7 }) + rect(colX(i), 404, 130, 18, C.surface, { r: 9 });
  s += label(M, 470, '2 · Kosong / tidak ditemukan', C.accent) + serif(M, 496, 'Tidak ada kamera yang cocok', 44) + text(M, 560, 'Coba ubah merek, warna, atau rentang harga.', { size: 16, fill: C.muted }) + btn(M, 604, 200, 'Reset filter', false);
  s += label(M, 710, '3 · Layanan gagal', C.accent) + rect(M, 740, 640, 96, C.bg, { r: 12, stroke: C.accent }) + text(M + 24, 758, 'Layanan ongkir sedang tidak tersedia.', { size: 16, fill: C.accent, weight: 500 }) + text(M + 24, 788, 'Order belum dibuat dan pembayaran tidak dinyatakan berhasil.', { size: 14, fill: C.muted });
  s += label(780, 710, '4 · Validasi formulir', C.accent) + inputBox(780, 740, 380, 'Konfirmasi email', 'nama@email.co', true) + text(780, 836, 'Konfirmasi email berbeda. Perbaiki bagian yang ditandai.', { size: 13, fill: C.accent });
  s += label(M, 900, '5 · Status unit', C.accent) + pill(M, 926, 'ready') + pill(M + 110, 926, 'hold') + pill(M + 230, 926, 'sold') + text(M, 976, 'Status stok (Ready, On hold, Sold) dibedakan dari status publikasi Draft/Publish di dashboard.', { size: 14, fill: C.muted });
  p.g('Kondisi antarmuka', s); done(p, 1060);
}
fs.writeFileSync(OUT + '/_index.json', JSON.stringify(pages.map((p) => p.name)));
for (const p of pages) fs.writeFileSync(`${OUT}/${p.name.replace(/[^\w ()·,\-]/g, '').replace(/·/g, '-')}.svg`, p.svg);
console.log(pages.length, 'halaman SVG ->', OUT);
