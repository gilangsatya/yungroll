// MVC: VIEW — logika dan tampilan di browser.
/* Foto dan kartu masuk dari samping: kolom kiri dari kiri, kanan dari kanan, tengah naik. Sekali jalan saat terlihat. */
import { $$, motionOk } from './core.js';

const GROUPS = '.home-catalog-grid, .rental-grid, .gallery-wall, .sample-grid, .condition-grid';
if (motionOk() && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.05 }
  );
  $$(GROUPS).forEach((group) => {
    const kids = [...group.children].filter((k) => k.getBoundingClientRect().width > 0);
    if (!kids.length) return;
    const box = group.getBoundingClientRect();
    const cols = Math.max(1, new Set(kids.map((k) => Math.round(k.getBoundingClientRect().left))).size);
    kids.forEach((k, i) => {
      const r = k.getBoundingClientRect();
      const mid = (r.left + r.width / 2 - box.left) / (box.width || 1);
      const sx = cols < 2 ? 0 : mid < 0.4 ? -1 : mid > 0.6 ? 1 : 0;
      k.style.setProperty('--sx', String(sx));
      k.style.setProperty('--sd', Math.min(Math.floor(i / cols) * 90 + (sx > 0 ? 70 : 0), 480) + 'ms');
      // Satu animasi per elemen: lepas reveal naik-saja kalau grup ini sudah punya data-reveal-group.
      k.removeAttribute('data-reveal');
      k.classList.remove('is-pending');
      k.style.transition = 'none'; // keadaan awal tanpa transisi biar nggak kelihatan "berkedip"
      k.classList.add('is-slide');
      io.observe(k);
    });
    void group.offsetWidth;
    kids.forEach((k) => k.style.removeProperty('transition'));
  });
}
