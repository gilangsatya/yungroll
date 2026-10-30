/* Hero beranda: tiga foto melayang pelan (statis, tidak berganti, tidak interaktif; aria-hidden + inert).
   Melayang murni animasi CSS (translate); modul ini hanya mengisi foto dari data unit dan menjeda
   animasi saat hero di luar layar atau tab tersembunyi. Reduced motion dimatikan lewat CSS. */
import { $, $$ } from './core.js';
import { buildHeroPhotos } from '../hero-slides.js';

const hero = $('[data-hero]');
const float = $('[data-hero-float]');
if (hero && float) {
  const cards = $$('[data-float-photo]', float);
  buildHeroPhotos(window.YR_PRODUCTS, cards.length).forEach((name, i) => {
    cards[i].src = 'assets/' + encodeURIComponent(name).replace(/%2F/ig, '/');
  });
  let onScreen = true;
  const sync = () => hero.classList.toggle('is-paused', !onScreen || document.hidden);
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; sync(); }).observe(hero);
  document.addEventListener('visibilitychange', sync);
}
