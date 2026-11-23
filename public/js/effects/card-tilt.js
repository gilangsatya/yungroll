// MVC: VIEW — logika dan tampilan di browser.
/* Kartu produk dan foto detail miring 3D sedikit. */
import { root, finePointer, motionOk, schedule, lerp, clamp } from './core.js';

/* ---------- Tilt 3D kartu produk dan foto detail (maks 2°, cuma kalau pakai kursor) ---------- */
if (motionOk() && finePointer.matches) {
  const selector = '.item-card, .detail-visual';
  const states = new WeakMap();
  let current = null;
  // Ambil (atau bikin baru) state tilt satu kartu: posisi target (tx,ty) dan posisi halus yang lagi dianimasikan (x,y).
  const stateOf = (el) => {
    let s = states.get(el);
    if (!s) {
      s = { x: 0, y: 0, tx: 0, ty: 0 };
      s.run = () => {
        s.x = lerp(s.x, s.tx, 0.12);
        s.y = lerp(s.y, s.ty, 0.12);
        const moving = Math.abs(s.x - s.tx) > 0.002 || Math.abs(s.y - s.ty) > 0.002;
        if (!moving && !s.tx && !s.ty) {
          s.x = s.y = 0;
          el.style.transform = '';
          el.classList.remove('is-tilting');
          return false;
        }
        el.style.transform = `perspective(1000px) rotateX(${(-s.y * 2).toFixed(2)}deg) rotateY(${(s.x * 2).toFixed(2)}deg)`;
        return moving;
      };
      states.set(el, s);
    }
    return s;
  };
  // Kursor keluar dari kartu: targetnya balik ke 0 (rata), animasi tetap jalan halus sampai posisinya rata.
  const release = (el) => {
    const s = stateOf(el);
    s.tx = 0;
    s.ty = 0;
    schedule(s.run);
  };
  document.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch') return;
      const el = e.target instanceof Element ? e.target.closest(selector) : null;
      if (current && current !== el) release(current);
      current = el;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const s = stateOf(el);
      s.tx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
      s.ty = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
      el.classList.add('is-tilting');
      schedule(s.run);
    },
    { passive: true }
  );
  root.addEventListener('pointerleave', () => {
    if (current) release(current);
    current = null;
  });
}
