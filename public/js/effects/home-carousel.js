// MVC: VIEW — logika dan tampilan di browser.
/* Galeri beranda: tiga foto (tengah besar, dua samping kecil dan pudar) berputar otomatis tiap 2 detik.
   Nggak ada panah/titik. Bisa dijeda lewat tombol Jeda, hover, saat di luar layar, atau tab disembunyikan; reduced motion: diam. */
import { $, motionOk } from './core.js';

const carousel = $('[data-carousel]');
const row = carousel && $('[data-carousel-row]', carousel);
if (carousel && row) {
  const slides = [...row.children];
  const n = slides.length;
  const toggle = $('[data-carousel-toggle]', carousel);
  let at = 0;
  // Posisi relatif ke foto aktif: center, next (kanan), prev (kiri), off (sembunyi).
  const render = () =>
    slides.forEach((s, i) => {
      const d = (i - at + n) % n;
      const pos = d === 0 ? 'center' : d === 1 ? 'next' : d === n - 1 ? 'prev' : 'off';
      s.dataset.pos = pos;
      s.setAttribute('aria-hidden', String(pos !== 'center'));
    });
  render();

  let userPaused = false,
    hovered = false,
    onScreen = false,
    timer = 0;
  const autoplay = motionOk() && n > 1;
  const playing = () => autoplay && !userPaused && !hovered && onScreen && !document.hidden;
  function plan() {
    clearTimeout(timer);
    timer = playing()
      ? setTimeout(() => {
          at = (at + 1) % n;
          render();
          plan();
        }, 2000)
      : 0;
  }
  if (autoplay && toggle) {
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      userPaused = !userPaused;
      toggle.textContent = userPaused ? 'Putar' : 'Jeda';
      toggle.setAttribute('aria-pressed', String(userPaused));
      plan();
    });
  }
  row.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse') {
      hovered = true;
      plan();
    }
  });
  row.addEventListener('pointerleave', () => {
    hovered = false;
    plan();
  });
  document.addEventListener('visibilitychange', plan);
  if ('IntersectionObserver' in window)
    new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting;
        plan();
      },
      { threshold: 0.3 }
    ).observe(row);
  plan();
}
