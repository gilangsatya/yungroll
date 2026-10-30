/* Carousel galeri beranda: putar otomatis, titik, swipe, jeda. */
import { $, motionOk } from './core.js';

/* ---------- Galeri carousel beranda ----------
   Navigasi tetap memakai tombol data-gallery-prev/next milik app.js; modul ini
   menambah putar otomatis 6 detik, titik indikator, swipe, keyboard, dan jeda. */
const carousel = $('[data-carousel]');
const galleryImage = $('#homeGalleryImage');
const galleryNext = carousel && $('[data-gallery-next]', carousel);
const galleryPrev = carousel && $('[data-gallery-prev]', carousel);
if (carousel && galleryImage && galleryNext && galleryPrev) {
  const counter = $('#homeGalleryIndex');
  const status = $('[data-carousel-status]', carousel);
  const caption = $('[data-carousel-caption]', carousel);
  const dotsBox = $('[data-carousel-dots]', carousel);
  const toggle = $('[data-carousel-toggle]', carousel);
  const stage = $('.v3-carousel-stage', carousel);
  const total = Number((counter?.textContent || '').split('/')[1]) || 5;
  const index = () => (Number((counter?.textContent || '1').split('/')[0]) || 1) - 1;
  const dots = Array.from({ length: total }, (_, i) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.setAttribute('aria-label', `Tampilkan foto ${i + 1} dari ${total}`);
    dot.addEventListener('click', () => { goTo(i); plan(); });
    dotsBox?.append(dot);
    return dot;
  });
  const syncDots = () => dots.forEach((dot, i) => dot.setAttribute('aria-current', String(i === index())));
  function goTo(target) {
    const forward = (target - index() + total) % total;
    const back = (index() - target + total) % total;
    const button = forward <= back ? galleryNext : galleryPrev;
    for (let n = Math.min(forward, back); n > 0; n--) button.click();
  }
  // Sinkronkan keterangan, titik, dan fade setiap kali app.js mengganti gambar.
  new MutationObserver(() => {
    if (caption) caption.textContent = (galleryImage.alt || '').replace(/^Galeri foto:\s*/, '');
    syncDots();
    if (motionOk()) {
      galleryImage.classList.remove('is-changing');
      void galleryImage.offsetWidth;
      galleryImage.classList.add('is-changing');
    }
  }).observe(galleryImage, { attributes: true, attributeFilter: ['src'] });
  syncDots();

  // Putar otomatis: jeda saat hover, fokus, tab tersembunyi, di luar layar, atau dijeda pengguna.
  let userPaused = false, hovered = false, focused = false, onScreen = false, timer = 0;
  const autoplay = motionOk();
  const playing = () => autoplay && !userPaused && !hovered && !focused && onScreen && !document.hidden;
  function plan() {
    clearTimeout(timer);
    timer = 0;
    status?.setAttribute('aria-live', playing() ? 'off' : 'polite');
    if (playing()) timer = setTimeout(() => { if (playing()) galleryNext.click(); plan(); }, 6000);
  }
  if (autoplay && toggle) {
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      userPaused = !userPaused;
      toggle.textContent = userPaused ? 'Putar' : 'Jeda';
      plan();
    });
  }
  carousel.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hovered = true; plan(); } });
  carousel.addEventListener('pointerleave', () => { hovered = false; plan(); });
  carousel.addEventListener('focusin', (e) => { focused = e.target !== toggle; plan(); });
  carousel.addEventListener('focusout', (e) => { if (!carousel.contains(e.relatedTarget)) { focused = false; plan(); } });
  document.addEventListener('visibilitychange', plan);
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; plan(); }, { threshold: 0.3 }).observe(carousel);
  [galleryNext, galleryPrev].forEach((b) => b.addEventListener('click', (e) => { if (e.isTrusted) plan(); }));

  carousel.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    (e.key === 'ArrowRight' ? galleryNext : galleryPrev).click();
    plan();
  });
  let startX = 0;
  stage?.addEventListener('touchstart', (e) => { startX = e.changedTouches[0].screenX; }, { passive: true });
  stage?.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].screenX - startX;
    if (Math.abs(dx) > 40) { (dx < 0 ? galleryNext : galleryPrev).click(); plan(); }
  }, { passive: true });
  plan();
}
