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
    dragging = false,
    onScreen = false,
    timer = 0;
  const autoplay = motionOk() && n > 1;
  const playing = () => autoplay && !userPaused && !hovered && !dragging && onScreen && !document.hidden;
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
  // Geser manual (sentuh dan mouse): catat titik awal, lalu pindah slide saat jari/mouse dilepas.
  // Hanya gerakan mendatar yang dihitung; gerakan tegak dibiarkan untuk scroll halaman (touch-action: pan-y di CSS).
  let downX = 0,
    downY = 0,
    downAt = 0,
    dragId = null;
  row.addEventListener('pointerdown', (e) => {
    if (n < 2) return;
    dragging = true;
    dragId = e.pointerId;
    downX = e.clientX;
    downY = e.clientY;
    downAt = performance.now();
    plan();
  });
  row.addEventListener('pointerup', (e) => {
    if (e.pointerId !== dragId) return;
    dragging = false;
    dragId = null;
    const step = swipeStep(e.clientX - downX, e.clientY - downY, performance.now() - downAt);
    if (step !== 0) {
      at = (at + step + n) % n;
      render();
    }
    plan();
  });
  // Cegah drag gambar bawaan browser (ghost image di desktop) yang membatalkan geser mouse.
  row.addEventListener('dragstart', (e) => e.preventDefault());
  row.addEventListener('pointercancel', () => {
    dragging = false;
    dragId = null;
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

/* Menentukan slide mana yang dituju setelah geser selesai.
   Hasil: 1 = slide berikutnya (geser ke kiri), -1 = slide sebelumnya (geser ke kanan), 0 = tidak pindah.
   Geser dianggap swipe bila mendatar (lebih lebar dari tegak), jaraknya minimal 40px, dan
   jarak minimal 90px atau cukup cepat (lebih dari 0.3px per ms) supaya sentuhan tidak salah pindah. */
function swipeStep(dx, dy, elapsedMs) {
  const jarak = Math.abs(dx);
  if (jarak < 40 || jarak <= Math.abs(dy)) return 0;
  const cepat = jarak / Math.max(elapsedMs, 1) > 0.3;
  if (jarak < 90 && !cepat) return 0;
  return dx < 0 ? 1 : -1;
}
