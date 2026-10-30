/* Hero beranda: tilt 3D mengikuti kursor atau parallax scroll. */
import { $, finePointer, motionOk, schedule, lerp, clamp } from './core.js';

/* ---------- Hero 3D: tilt mengikuti kursor (maks 10°) atau parallax scroll ringan ---------- */
const heroStage = $('[data-hero-stage]');
const heroScene = $('[data-hero-scene]');
if (heroStage && heroScene && motionOk()) {
  if (finePointer.matches) {
    const hero = heroStage.closest('[data-hero]') || heroStage;
    const s = { x: 0, y: 0, tx: 0, ty: 0 };
    const render = () => {
      s.x = lerp(s.x, s.tx, 0.08);
      s.y = lerp(s.y, s.ty, 0.08);
      const moving = Math.abs(s.x - s.tx) > 0.001 || Math.abs(s.y - s.ty) > 0.001;
      if (!moving) { s.x = s.tx; s.y = s.ty; }
      heroScene.style.transform = s.x || s.y ? `rotateX(${(-s.y * 6).toFixed(2)}deg) rotateY(${(s.x * 10).toFixed(2)}deg)` : '';
      return moving;
    };
    hero.addEventListener('pointermove', (e) => {
      const r = heroStage.getBoundingClientRect();
      s.tx = clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2), -1, 1);
      s.ty = clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2), -1, 1);
      schedule(render);
    });
    hero.addEventListener('pointerleave', () => { s.tx = 0; s.ty = 0; schedule(render); });
  } else {
    // Tanpa kursor: lapisan bergeser dengan laju berbeda saat scroll, hanya di sekitar hero.
    const render = () => { heroScene.style.setProperty('--py', `${Math.round(Math.min(window.scrollY, innerHeight))}px`); return false; };
    addEventListener('scroll', () => { if (window.scrollY < innerHeight * 1.2) schedule(render); }, { passive: true });
  }
}
