/* Kuis "Bantu saya memilih kamera" di beranda (ES module, tanpa dependency).
   Satu pertanyaan per layar, tombol Lanjut menempel di bawah. Data dari window.YR_QUIZ (nanti dari admin)
   atau contoh di quiz-data.js; skor di quiz-logic.js. Jawaban hanya hidup di halaman ini; tidak dikirim ke server. */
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
  let firstTime = '';
  const STEPS = 3; // pembuka, foto, merek (hasil tidak dihitung)

  root = el('div', 'quiz');
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', 'quizTitle');
  const dots = el('div', 'quiz-dots');
  dots.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < STEPS; i += 1) dots.append(el('i'));
  const top = el('div', 'quiz-top');
  top.append(el('span', 'quiz-mark', 'yungroll'), dots, button('quiz-skip', 'Lewati', close));
  const body = el('div', 'quiz-body');
  const hint = el('p', 'quiz-bar-hint');
  const back = button('quiz-back', 'Kembali', () => {});
  const next = button('quiz-go', 'Lanjut', () => {});
  const bar = el('div', 'quiz-bar');
  const barRow = el('div', 'quiz-bar-row');
  barRow.append(back, next);
  bar.append(hint, barRow);
  root.append(top, body, bar);
  document.body.append(root);
  document.documentElement.classList.add('quiz-open');
  shell().forEach((n) => n.setAttribute('inert', ''));

  /* Atur bar bawah untuk langkah aktif. */
  const setBar = ({ step, label = 'Lanjut', disabled = false, hintText = '', onBack, onNext }) => {
    dots.querySelectorAll('i').forEach((d, i) => d.classList.toggle('is-on', i <= step));
    dots.style.visibility = step < 0 ? 'hidden' : 'visible';
    hint.textContent = hintText;
    next.textContent = label;
    next.disabled = disabled;
    next.onclick = onNext;
    back.hidden = !onBack;
    back.onclick = onBack || null;
  };
  const head = (kicker, title) => {
    const wrap = el('div', 'quiz-head');
    const h = el('h2', 'quiz-h', title);
    h.id = 'quizTitle';
    h.tabIndex = -1;
    wrap.append(el('p', 'quiz-kicker', kicker), h);
    return { wrap, h };
  };

  function stepIntro() {
    body.replaceChildren();
    const { wrap, h } = head('Kenalan dulu', T.title);
    const list = el('div', 'quiz-rows');
    list.setAttribute('role', 'radiogroup');
    list.setAttribute('aria-labelledby', 'quizTitle');
    [['yes', T.firstTime], ['no', T.experienced]].forEach(([value, label]) => {
      const row = el('button', 'quiz-row');
      row.type = 'button';
      row.setAttribute('role', 'radio');
      row.setAttribute('aria-checked', String(firstTime === value));
      row.append(el('i'), el('span', '', label));
      row.addEventListener('click', () => {
        firstTime = value;
        list.querySelectorAll('.quiz-row').forEach((x) => x.setAttribute('aria-checked', String(x === row)));
        next.disabled = false;
      });
      list.append(row);
    });
    body.append(wrap, list);
    setBar({ step: 0, disabled: !firstTime, onNext: () => (firstTime === 'no' ? close() : stepPick()) });
    h.focus({ preventScroll: true });
  }

  function stepPick() {
    body.replaceChildren();
    const { wrap, h } = head('Gaya foto', T.pickTitle);
    const grid = el('div', 'quiz-photos');
    const sync = () => {
      grid.querySelectorAll('.quiz-photo').forEach((x) => { x.disabled = picked.size >= 3 && x.getAttribute('aria-pressed') !== 'true'; });
      next.disabled = picked.size === 0;
    };
    (cfg.photos || []).forEach((ph) => {
      const b = el('button', 'quiz-photo');
      b.type = 'button';
      b.setAttribute('aria-pressed', String(picked.has(ph.id)));
      const frame = el('span', 'quiz-photo-frame');
      const img = el('img');
      img.src = assetUrl(ph.src);
      img.alt = '';
      frame.append(img, el('i', 'quiz-check'));
      b.append(frame, el('span', 'quiz-photo-label', ph.label));
      b.addEventListener('click', () => {
        if (picked.has(ph.id)) picked.delete(ph.id);
        else if (picked.size < 3) picked.add(ph.id);
        b.setAttribute('aria-pressed', String(picked.has(ph.id)));
        sync();
      });
      grid.append(b);
    });
    body.append(wrap, grid);
    setBar({ step: 1, disabled: picked.size === 0, hintText: T.pickHint, onBack: stepIntro, onNext: stepBrand });
    sync();
    h.focus({ preventScroll: true });
  }

  function stepBrand() {
    body.replaceChildren();
    const { wrap, h } = head('Merek', T.brandTitle);
    const list = el('div', 'quiz-chips');
    [['', 'Tidak masalah'], ...(cfg.brands || []).map((x) => [x, x])].forEach(([value, label]) => {
      const b = el('button', 'quiz-chip', label);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(value === brand));
      b.addEventListener('click', () => {
        brand = value;
        list.querySelectorAll('.quiz-chip').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      });
      list.append(b);
    });
    body.append(wrap, list);
    setBar({ step: 2, label: 'Lihat rekomendasi', onBack: stepPick, onNext: stepResult });
    h.focus({ preventScroll: true });
  }

  function stepResult() {
    body.replaceChildren();
    const { wrap, h } = head('Hasil', T.resultTitle);
    body.append(wrap);
    const results = recommend(cfg.photos || [], products, [...picked], brand);
    if (!results.length) {
      body.append(el('p', 'quiz-empty', T.emptyText));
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
    const all = el('a', 'quiz-all', 'Lihat katalog lengkap');
    all.href = 'shop.html';
    body.append(all);
    if (cfg.demo) body.append(el('p', 'quiz-note', 'Pemetaan foto ke kamera masih contoh, belum klaim karakter kamera sebenarnya.'));
    setBar({ step: -1, label: 'Selesai', onBack: stepBrand, onNext: close });
    h.focus({ preventScroll: true });
  }

  root.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  stepIntro();
}

document.querySelectorAll('[data-quiz-open]').forEach((b) => b.addEventListener('click', () => open(b)));
if (!(cfg.photos || []).length) {
  /* tanpa foto kuis tidak ada yang bisa dipilih: jangan tampilkan */
} else if (document.documentElement.classList.contains('intro-on')) {
  document.addEventListener('yr:intro-done', () => { if (!wasSeen()) open(); }, { once: true });
} else if (!wasSeen() && !location.hash) {
  open();
}
