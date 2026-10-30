/* Kuis "Bantu saya memilih kamera" di beranda (ES module, tanpa dependency).
   Data dari window.YR_QUIZ (nanti dari dashboard admin) atau contoh di quiz-data.js; skor di quiz-logic.js.
   Jawaban hanya hidup di halaman ini; tidak dikirim ke server. */
import defaults from './quiz-data.js';
import { recommend } from './quiz-logic.js';

const cfg = window.YR_QUIZ || defaults;
const T = { ...defaults.texts, ...(cfg.texts || {}) };
const products = window.YR_PRODUCTS || [];
const rupiah = (n) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);
const assetUrl = (name) => 'assets/' + encodeURIComponent(name).replace(/%2F/gi, '/');
const shell = () => [...document.querySelectorAll('body > header, body > main, body > footer')];
const markSeen = () => { try { sessionStorage.setItem('yr-quiz', '1'); } catch (_) { /* tanpa penyimpanan: tampil lagi */ } };
const wasSeen = () => { try { return Boolean(sessionStorage.getItem('yr-quiz')); } catch (_) { return true; } };

const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
};
const button = (cls, text, onClick) => {
  const b = el('button', cls, text);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
};

let root = null;
let opener = null;

function close() {
  if (!root) return;
  markSeen();
  root.remove();
  root = null;
  document.documentElement.classList.remove('quiz-open');
  shell().forEach((n) => n.removeAttribute('inert'));
  (opener || document.querySelector('#heroTitle'))?.focus?.({ preventScroll: true });
}

function open(from) {
  if (root) return;
  opener = from || null;
  const picked = new Set();
  let brand = '';

  root = el('div', 'quiz');
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', 'quizTitle');
  const top = el('div', 'quiz-top');
  top.append(el('span', 'quiz-mark', 'YUNGROLL'), button('quiz-skip', 'Lewati', close));
  const body = el('div', 'quiz-body');
  root.append(top, body);
  document.body.append(root);
  document.documentElement.classList.add('quiz-open');
  shell().forEach((n) => n.setAttribute('inert', ''));

  const heading = (text, tag = 'h2') => { const h = el(tag, 'quiz-h', text); return h; };

  function stepIntro() {
    body.replaceChildren();
    const h = heading(T.title);
    h.id = 'quizTitle';
    const row = el('div', 'quiz-choices');
    const first = button('quiz-choice', T.firstTime, stepPick);
    row.append(first, button('quiz-choice quiz-choice--quiet', T.experienced, close));
    body.append(h, row);
    first.focus({ preventScroll: true });
  }

  function stepPick() {
    body.replaceChildren();
    const h = heading(T.pickTitle);
    h.id = 'quizTitle';
    const layout = el('div', 'quiz-layout');
    const left = el('div', 'quiz-left');
    left.append(h, el('p', 'quiz-hint', T.pickHint));
    const grid = el('div', 'quiz-photos');
    const go = button('quiz-go', 'Lihat rekomendasi', stepResult);
    const sync = () => { go.disabled = picked.size === 0 && !brand; };
    (cfg.photos || []).forEach((ph) => {
      const b = el('button', 'quiz-photo');
      b.type = 'button';
      b.setAttribute('aria-pressed', 'false');
      const img = el('img');
      img.src = assetUrl(ph.src);
      img.alt = '';
      img.loading = 'lazy';
      b.append(img, el('span', '', ph.label));
      b.addEventListener('click', () => {
        if (picked.has(ph.id)) picked.delete(ph.id);
        else if (picked.size < 3) picked.add(ph.id);
        b.setAttribute('aria-pressed', String(picked.has(ph.id)));
        grid.querySelectorAll('.quiz-photo').forEach((x) => { x.disabled = picked.size >= 3 && x.getAttribute('aria-pressed') !== 'true'; });
        sync();
      });
      grid.append(b);
    });
    left.append(grid);
    const side = el('div', 'quiz-side');
    side.append(heading(T.brandTitle, 'h3'));
    const list = el('div', 'quiz-brands');
    [['', 'Tidak masalah'], ...(cfg.brands || []).map((x) => [x, x])].forEach(([value, label]) => {
      const b = el('button', 'quiz-brand', label);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(value === brand));
      b.addEventListener('click', () => {
        brand = value;
        list.querySelectorAll('.quiz-brand').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        sync();
      });
      list.append(b);
    });
    side.append(list);
    const foot = el('div', 'quiz-foot');
    foot.append(button('quiz-back', 'Kembali', stepIntro), go);
    side.append(foot);
    layout.append(left, side);
    body.append(layout);
    sync();
  }

  function stepResult() {
    body.replaceChildren();
    const h = heading(T.resultTitle);
    h.id = 'quizTitle';
    body.append(h);
    const results = recommend(cfg.photos || [], products, [...picked], brand);
    if (!results.length) {
      body.append(el('p', 'quiz-hint', T.emptyText));
    } else {
      const list = el('div', 'quiz-results');
      results.forEach(({ product: p }) => {
        const a = el('a', 'quiz-result');
        a.href = 'camera.html?id=' + encodeURIComponent(p.id);
        const img = el('img');
        img.src = assetUrl(p.img || 'camera-fallback.svg');
        img.alt = '';
        const t = el('span', 'quiz-result-text');
        t.append(el('small', '', p.brand), el('strong', '', p.model), el('em', '', rupiah(p.price)));
        a.append(img, t, el('span', 'quiz-result-cta', 'Lihat unit →'));
        list.append(a);
      });
      body.append(list);
    }
    if (cfg.demo) body.append(el('p', 'quiz-note', 'Pemetaan foto ke kamera masih contoh, belum klaim karakter kamera sebenarnya.'));
    const foot = el('div', 'quiz-foot');
    const all = el('a', 'quiz-back', 'Lihat katalog lengkap');
    all.href = 'shop.html';
    foot.append(button('quiz-back', 'Ulangi', stepPick), all, button('quiz-go', 'Tutup', close));
    body.append(foot);
  }

  root.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  stepIntro();
}

document.querySelectorAll('[data-quiz-open]').forEach((b) => b.addEventListener('click', () => open(b)));
if (document.documentElement.classList.contains('intro-on')) {
  document.addEventListener('yr:intro-done', () => { if (!wasSeen()) open(); }, { once: true });
} else if (!wasSeen() && !location.hash) {
  open();
}
