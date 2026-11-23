// MVC: VIEW — logika dan tampilan di browser.
/* Elemen muncul (fade + naik) waktu di-scroll. */
import { $$, motionOk } from './core.js';

/* ---------- Reveal saat scroll: fade + naik 24px, jeda 60ms antar elemen, sekali jalan ----------
   Cuma elemen yang masih di bawah layar yang disembunyikan, jadi nggak ada kedipan
   dan konten tetap kelihatan kalau JS gagal. */
const revealItems = [...$$('[data-reveal]')];
/* Semua seksi: kepala dan isi muncul berurutan; grid kartu muncul per kartu. */
$$('main .v3-section .content-wrap > *, .v3-matte-stage').forEach((el) => {
  if (!el.hasAttribute('data-reveal')) {
    el.setAttribute('data-reveal', '');
    revealItems.push(el);
  }
});
$$('[data-reveal-group]:not(.rental-grid):not(.gallery-wall)').forEach((group) => {
  [...group.children].forEach((child) => {
    child.setAttribute('data-reveal', '');
    revealItems.push(child);
  });
});
if (motionOk() && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      let order = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target;
        el.style.setProperty('--reveal-delay', `${Math.min(order++, 8) * 60}ms`);
        el.classList.remove('is-pending');
        el.addEventListener('transitionend', () => el.style.removeProperty('--reveal-delay'), { once: true });
        observer.unobserve(el);
      }
    },
    { rootMargin: '0px 0px -6% 0px', threshold: 0.01 }
  );
  const fold = innerHeight * 0.94;
  new Set(revealItems).forEach((el) => {
    if (el.getBoundingClientRect().top < fold) return;
    el.classList.add('is-pending');
    observer.observe(el);
  });
}
