/* Hero beranda: ayunan bandul kamera (jeda di luar layar), tilt 3D mengikuti kursor, atau parallax scroll. */
import { $, finePointer, motionOk, schedule, lerp, clamp } from './core.js';

/* ---------- Ayunan bandul (animasi CSS v3-swing): dijeda saat hero keluar layar atau tab tersembunyi ---------- */
const hero = $('[data-hero]');
if (hero && motionOk()) {
  let onScreen = true;
  const sync = () => hero.classList.toggle('is-paused', !onScreen || document.hidden);
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; sync(); }).observe(hero);
  document.addEventListener('visibilitychange', sync);
}

/* ---------- Hero 3D: tilt mengikuti kursor (maks 5°/3°) atau parallax scroll ringan ---------- */
const heroStage = $('[data-hero-stage]');
const heroScene = $('[data-hero-scene]');
if (heroStage && heroScene && motionOk()) {
  if (finePointer.matches) {
    const tiltArea = hero || heroStage;
    const s = { x: 0, y: 0, tx: 0, ty: 0 };
    const render = () => {
      s.x = lerp(s.x, s.tx, 0.08);
      s.y = lerp(s.y, s.ty, 0.08);
      const moving = Math.abs(s.x - s.tx) > 0.001 || Math.abs(s.y - s.ty) > 0.001;
      if (!moving) { s.x = s.tx; s.y = s.ty; }
      heroScene.style.transform = s.x || s.y ? `rotateX(${(-s.y * 3).toFixed(2)}deg) rotateY(${(s.x * 5).toFixed(2)}deg)` : '';
      return moving;
    };
    tiltArea.addEventListener('pointermove', (e) => {
      const r = heroStage.getBoundingClientRect();
      s.tx = clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2), -1, 1);
      s.ty = clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2), -1, 1);
      schedule(render);
    });
    tiltArea.addEventListener('pointerleave', () => { s.tx = 0; s.ty = 0; schedule(render); });
  } else {
    // Tanpa kursor: lapisan bergeser dengan laju berbeda saat scroll, hanya di sekitar hero.
    const render = () => { heroScene.style.setProperty('--py', `${Math.round(Math.min(window.scrollY, innerHeight))}px`); return false; };
    addEventListener('scroll', () => { if (window.scrollY < innerHeight * 1.2) schedule(render); }, { passive: true });
  }
}
