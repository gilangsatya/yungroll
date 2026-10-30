/* Hero beranda: lima foto melayang yang berputar otomatis tiap 4,5 detik ala coverflow
   (tengah besar, dua samping kecil dan miring). Tidak interaktif (aria-hidden + inert).
   Melayang = animasi CSS; modul ini mengisi foto dari data unit, menggeser posisi (data-pos),
   dan menjeda semuanya saat hero di luar layar atau tab tersembunyi. Reduced motion: tetap statis. */
import { $, $$, motionOk } from './core.js';
import { buildHeroPhotos } from '../hero-slides.js';

const hero = $('[data-hero]');
const float = $('[data-hero-float]');
if (hero && float) {
  const cards = $$('.v3-float-card', float);
  const n = cards.length;
  buildHeroPhotos(window.YR_PRODUCTS, n).forEach((name, i) => {
    $('[data-float-photo]', cards[i]).src = 'assets/' + encodeURIComponent(name).replace(/%2F/ig, '/');
  });
  let at = 0, onScreen = true, timer = 0;
  // Posisi relatif terhadap foto aktif: center, next (kanan), prev (kiri), off (tersembunyi).
  const render = () => cards.forEach((card, i) => {
    const d = (i - at + n) % n;
    card.dataset.pos = d === 0 ? 'center' : d === 1 ? 'next' : d === n - 1 ? 'prev' : 'off';
  });
  const playing = () => motionOk() && n > 2 && onScreen && !document.hidden;
  const plan = () => {
    clearTimeout(timer);
    timer = playing() ? setTimeout(() => { at = (at + 1) % n; render(); plan(); }, 4500) : 0;
  };
  const sync = () => { hero.classList.toggle('is-paused', !onScreen || document.hidden); plan(); };
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; sync(); }).observe(hero);
  document.addEventListener('visibilitychange', sync);
  render();
  plan();
}
