/* Lightbox foto di halaman galeri. */
import { $$, $ } from './core.js';

/* ---------- Galeri: setiap foto jadi tombol perbesar, lightbox dengan keyboard dan swipe ----------
   app.js merender <figure class="gallery-cell">; gambar dibungkus tombol agar bisa difokus. */
const wall = $('[data-gallery-wall]');
const galleryBox = $('#galleryLightbox');
if (wall && galleryBox?.showModal) {
  const boxImage = $('[data-gl-image]', galleryBox);
  const boxCaption = $('[data-gl-caption]', galleryBox);
  const boxCount = $('[data-gl-count]', galleryBox);
  let at = 0, opener = null;
  const items = $$('.gallery-cell', wall).map((cell, i) => {
    const img = $('img', cell);
    const label = ($('figcaption span', cell)?.textContent || '').replace(/^\d+\s*\/\s*/, '') || `Foto ${i + 1}`;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'gallery-open';
    button.setAttribute('aria-label', `Perbesar foto ${i + 1}: ${label}`);
    img.replaceWith(button);
    button.append(img);
    button.addEventListener('click', () => openAt(i));
    return { src: img.getAttribute('src'), alt: img.alt, label, button };
  });
  const show = () => {
    const item = items[at];
    boxImage.src = item.src;
    boxImage.alt = item.alt;
    boxCaption.textContent = `${item.label} · contoh foto`;
    boxCount.textContent = `${at + 1} / ${items.length}`;
  };
  const step = (delta) => { at = (at + delta + items.length) % items.length; show(); };
  function openAt(i) { at = i; opener = items[i].button; show(); galleryBox.showModal(); }
  $('[data-gl-close]', galleryBox)?.addEventListener('click', () => galleryBox.close());
  $('[data-gl-next]', galleryBox)?.addEventListener('click', () => step(1));
  $('[data-gl-prev]', galleryBox)?.addEventListener('click', () => step(-1));
  galleryBox.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  });
  // Klik di luar panel (backdrop) menutup lightbox.
  galleryBox.addEventListener('click', (e) => {
    const r = galleryBox.getBoundingClientRect();
    if (e.target === galleryBox && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) galleryBox.close();
  });
  galleryBox.addEventListener('close', () => opener?.focus());
  let startX = 0;
  galleryBox.addEventListener('touchstart', (e) => { startX = e.changedTouches[0].screenX; }, { passive: true });
  galleryBox.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].screenX - startX;
    if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
  }, { passive: true });
}
