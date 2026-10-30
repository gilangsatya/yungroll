/* Layar pembuka beranda: carousel coverflow 3D, tampil sekali per sesi. */
import { root, $$, $, motionOk, finePointer } from './core.js';

/* Layar pembuka beranda: lorong panel 3D, tombol geser ke beranda. Tampil sekali per sesi tab. */
const intro = $('#intro');
if (intro) {
  const shell = $$('body > header, body > main, body > footer');
  const setInert = (on) => shell.forEach((el) => { if (on) el.setAttribute('inert', ''); else el.removeAttribute('inert'); });
  if (!root.classList.contains('intro-on')) {
    intro.remove();
  } else {
    setInert(true);
    const enter = $('[data-intro-enter]', intro);
    const stage = $('[data-intro-stage]', intro);
    let closing = false;
    const seen = () => { try { sessionStorage.setItem('yr-intro', '1'); } catch (_) { /* tanpa penyimpanan: tampil lagi */ } };
    const finish = () => {
      intro.remove();
      root.classList.remove('intro-on', 'intro-leaving');
      shell.forEach((el) => el.classList.remove('v3-slide-in'));
      setInert(false);
      const h1 = $('#heroTitle');
      if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
      document.dispatchEvent(new Event('yr:intro-done'));
    };
    const close = () => {
      if (closing) return;
      closing = true;
      seen();
      intro.classList.add('is-leaving');
      shell.forEach((el) => el.classList.add('v3-slide-in'));
      root.classList.add('intro-leaving');
      if (!motionOk()) { finish(); return; }
      let done = false;
      const once = () => { if (!done) { done = true; finish(); } };
      intro.addEventListener('transitionend', (e) => { if (e.target === intro) once(); });
      setTimeout(once, 900);
    };
    enter.addEventListener('click', close);
    $('[data-intro-skip]', intro).addEventListener('click', close);
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && !closing) close(); });
    enter.focus({ preventScroll: true });
    const panels = $$('.intro-panel', intro);
    const n = panels.length;
    let active = Math.floor(n / 2);
    const paint = () => panels.forEach((p, k) => {
      let d = k - active;
      if (d > n / 2) d -= n; else if (d < -n / 2) d += n;
      p.style.setProperty('--d', d);
      p.style.setProperty('--ad', Math.abs(d));
      p.dataset.layer = Math.abs(d);
      p.toggleAttribute('data-hide', Math.abs(d) > 1);
    });
    const go = (delta) => {
      active = (active + delta + n) % n;
      paint();
      // Perangkat sentuh tidak punya hover: panel tengah yang baru "pop" tipis saat berganti.
      if (!finePointer.matches && motionOk()) {
        const center = panels.find((p) => p.dataset.layer === '0');
        center.classList.remove('is-pop');
        void center.offsetWidth;
        center.classList.add('is-pop');
      }
    };
    // Scroll roda mouse / trackpad (vertikal atau horizontal) menggeser satu panel, dengan jeda agar tidak melompat.
    let wheelLock = 0;
    stage.addEventListener('wheel', (e) => {
      const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(dx) < 8) return;
      e.preventDefault();
      const now = performance.now();
      if (now - wheelLock < 380) return;
      wheelLock = now;
      go(dx > 0 ? 1 : -1);
    }, { passive: false });
    paint();
    $('[data-intro-prev]', intro).addEventListener('click', () => go(-1));
    $('[data-intro-next]', intro).addEventListener('click', () => go(1));
    addEventListener('keydown', (e) => {
      if (closing) return;
      if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'ArrowRight') go(1);
    });
    panels.forEach((p, k) => p.addEventListener('click', () => { if (!dragged && k !== active) { let d = k - active; if (d > n / 2) d -= n; else if (d < -n / 2) d += n; go(d); } }));
    let startX = null, dragged = false;
    stage.addEventListener('pointerdown', (e) => { startX = e.clientX; dragged = false; stage.classList.add('is-drag'); });
    stage.addEventListener('pointermove', (e) => {
      if (startX === null) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 60) { go(dx < 0 ? 1 : -1); startX = e.clientX; dragged = true; }
    });
    const endDrag = () => { startX = null; stage.classList.remove('is-drag'); setTimeout(() => { dragged = false; }, 0); };
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);
  }
}
