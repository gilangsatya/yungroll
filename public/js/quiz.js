// MVC: VIEW — logika dan tampilan di browser.
/* Pemilih kamera "Which result do you like?" (ES module, tanpa dependency).
   Alurnya: foto hasil foto kamera tanpa keterangan (pilih satu atau lebih) → rekomendasi unit. Cuma terbuka dari tombol
   [data-quiz-open] ("Get a recommendation"); nggak muncul otomatis. Data dari window.YR_QUIZ (admin) atau contoh di quiz-data.js; skor di quiz-logic.js.
   Jawaban cuma hidup di halaman ini; nggak dikirim ke server. Keterangan foto (label) cuma buat admin, nggak ditampilkan. */
import defaults from './quiz-data.js';
import { recommend } from './quiz-logic.js';

const cfg = window.YR_QUIZ || defaults;
const T = { ...defaults.texts, ...(cfg.texts || {}) };
const products = window.YR_PRODUCTS || [];
const rupiah = (n) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);
const assetUrl = (name) => 'assets/' + encodeURIComponent(name).replace(/%2F/gi, '/');
const shell = () => [...document.querySelectorAll('body > header, body > main, body > footer')];
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const MAX_PICK = 3;

// Bikin satu elemen HTML dengan class dan teks opsional (helper kecil biar nggak nulis document.createElement berulang-ulang).
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
};
// Bikin tombol <button> lengkap sama event click-nya.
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
  const leaving = root;
  root = null;
  // Lembar meluncur ke atas dulu (CSS .is-leaving), baru dilepas; reduced motion: langsung.
  if (matchMedia('(prefers-reduced-motion: no-preference)').matches) {
    leaving.classList.add('is-leaving');
    setTimeout(() => leaving.remove(), 850);
  } else leaving.remove();
  document.documentElement.classList.remove('quiz-open');
  shell().forEach((n) => n.removeAttribute('inert'));
  (opener || document.querySelector('#heroTitle'))?.focus?.({ preventScroll: true });
}

function open(from) {
  if (root) return;
  opener = from || null;
  const picked = new Set();

  root = el('div', 'quiz');
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', 'quizTitle');
  const top = el('div', 'quiz-top');
  top.append(el('span', 'quiz-mark', 'yungroll'), el('span'), button('quiz-skip', 'Close', close));
  const body = el('div', 'quiz-body');
  const hint = el('p', 'quiz-bar-hint');
  const back = button('quiz-back', 'Change picks', () => {});
  const next = button('quiz-go', 'Next', () => {});
  const bar = el('div', 'quiz-bar');
  const barRow = el('div', 'quiz-bar-row');
  barRow.append(back, next);
  bar.append(hint, barRow);
  root.append(top, body, bar);
  document.body.append(root);
  document.documentElement.classList.add('quiz-open');
  shell().forEach((n) => n.setAttribute('inert', ''));

  // Atur tombol bawah (bar) kuis: teks tombol lanjut, aktif/nonaktif, teks petunjuk, dan tombol kembali (kalau ada).
  const setBar = ({ label, disabled = false, hintText = '', onBack, onNext }) => {
    hint.textContent = hintText;
    next.textContent = label;
    next.disabled = disabled;
    next.onclick = onNext;
    back.hidden = !onBack;
    back.onclick = onBack || null;
  };
  /* Judul Inggris + keterangan Indonesia singkat. */
  const head = (title, sub) => {
    const wrap = el('div', 'quiz-head');
    const h = el('h2', 'quiz-h', title);
    h.id = 'quizTitle';
    h.tabIndex = -1;
    wrap.append(h, el('p', 'quiz-kicker', sub));
    return { wrap, h };
  };

  // Langkah 1: pengunjung pilih 1-3 foto yang disuka (nggak ada label/keterangan biar nggak mengarahkan pilihan).
  function stepPick() {
    body.replaceChildren();
    const { wrap, h } = head(T.pickTitle, T.pickHint);
    const grid = el('div', 'quiz-photos');
    const sync = () => {
      grid.querySelectorAll('.quiz-photo').forEach((x) => {
        x.disabled = picked.size >= MAX_PICK && x.getAttribute('aria-pressed') !== 'true';
      });
      next.disabled = picked.size === 0;
    };
    (cfg.photos || []).forEach((ph, i) => {
      const b = el('button', 'quiz-photo');
      b.type = 'button';
      b.setAttribute('aria-pressed', String(picked.has(ph.id)));
      b.setAttribute('aria-label', 'Photo ' + (i + 1));
      const img = el('img');
      img.src = assetUrl(ph.src);
      img.alt = '';
      img.decoding = 'async';
      b.append(img, el('i', 'quiz-check'));
      b.addEventListener('click', () => {
        if (picked.has(ph.id)) picked.delete(ph.id);
        else if (picked.size < MAX_PICK) picked.add(ph.id);
        b.setAttribute('aria-pressed', String(picked.has(ph.id)));
        sync();
      });
      grid.append(b);
    });
    body.append(wrap, grid);
    /* Foto kolom kiri masuk dari kiri, kolom kanan dari kanan, kolom tengah naik dari bawah. */
    if (!reduce.matches) {
      const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length || 2;
      [...grid.children].forEach((b, i) => {
        const c = i % cols;
        const mid = (cols - 1) / 2;
        b.style.setProperty('--from', String(c < mid ? -1 : c > mid ? 1 : 0));
        b.style.setProperty('--i', String(Math.floor(i / cols) * 2 + (c < mid ? 0 : 1)));
        b.classList.add('is-sliding');
      });
    }
    setBar({ label: 'See my picks', disabled: picked.size === 0, onNext: stepResult });
    sync();
    h.focus({ preventScroll: true });
  }

  // Langkah 2: hitung rekomendasi (recommend() di quiz-logic.js) dari foto yang dipilih, tampilkan daftar kamera yang cocok.
  function stepResult() {
    body.replaceChildren();
    const { wrap, h } = head(T.resultTitle, T.resultHint || '');
    body.append(wrap);
    const results = recommend(cfg.photos || [], products, [...picked], '');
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
        a.append(img, t, el('span', 'quiz-result-cta', 'View →'));
        list.append(a);
      });
      body.append(list);
    }
    if (cfg.demo)
      body.append(
        el('p', 'quiz-note', 'Pemetaan foto ke kamera masih contoh, belum klaim karakter kamera sebenarnya.')
      );
    /* Setelah rekomendasi cukup tutup kuis: pengunjung tetap di halaman tempat dia membukanya. Katalog ada lewat tautan. */
    const all = el('a', 'quiz-all v3-link', 'See all cameras');
    all.href = 'shop.html';
    body.append(all);
    setBar({ label: 'Done', onBack: stepPick, onNext: close });
    h.focus({ preventScroll: true });
  }

  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
  });
  stepPick();
}

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-quiz-open]');
  if (t) {
    e.preventDefault();
    open(t);
  }
});
