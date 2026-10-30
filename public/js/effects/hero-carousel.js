/* Hero beranda: panel kanan berputar sendiri (tidak interaktif, aria-hidden + inert).
   Kartu unit Ready bergantian dengan contoh hasil fotonya; ganti tiap 4,5 dtk dengan geser halus.
   Dijeda di luar layar atau saat tab tersembunyi; reduced motion: hanya kartu pertama, statis. */
import { $, motionOk } from './core.js';
import { buildHeroSlides } from '../hero-slides.js';

const reel = $('[data-hero-reel]');
const track = reel && $('[data-reel-track]', reel);
const image = (name) => 'assets/' + encodeURIComponent(name).replace(/%2F/ig, '/');

function slideNode(s, i) {
  const fig = document.createElement('figure');
  fig.className = `v3-reel-slide is-${s.kind}` + (i === 0 ? ' is-active' : '');
  const art = document.createElement('div');
  art.className = 'v3-reel-art';
  const img = document.createElement('img');
  img.src = image(s.img);
  img.alt = '';
  img.decoding = 'async';
  if (i > 0) img.loading = 'lazy';
  art.append(img);
  const cap = document.createElement('figcaption');
  const name = document.createElement('span');
  name.className = 'v3-reel-name';
  name.textContent = s.kind === 'shot' ? `Hasil foto · ${s.name}` : s.name;
  cap.append(name);
  if (s.kind === 'unit' && s.price) {
    const price = document.createElement('span');
    price.className = 'v3-reel-price';
    price.textContent = s.price;
    cap.append(price);
  }
  fig.append(art, cap);
  return fig;
}

if (reel && track) {
  const slides = buildHeroSlides(window.YR_PRODUCTS);
  track.replaceChildren(...slides.map(slideNode));
  const nodes = [...track.children];
  let at = 0, onScreen = true, timer = 0;
  const playing = () => motionOk() && nodes.length > 1 && onScreen && !document.hidden;
  const step = () => {
    const prev = nodes[at];
    at = (at + 1) % nodes.length;
    nodes.forEach((n) => n.classList.remove('is-leaving'));
    prev.classList.replace('is-active', 'is-leaving');
    nodes[at].classList.add('is-active');
  };
  const plan = () => {
    clearTimeout(timer);
    timer = playing() ? setTimeout(() => { step(); plan(); }, 4500) : 0;
  };
  document.addEventListener('visibilitychange', plan);
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; plan(); }).observe(reel);
  plan();
}
