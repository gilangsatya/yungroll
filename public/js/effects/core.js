/* Alat bersama buat semua efek: pemilih DOM, deteksi gerak/kursor, dan satu requestAnimationFrame. */
export const root = document.documentElement;
root.classList.add('v3-js');
export const $ = (q, r = document) => r.querySelector(q);
export const $$ = (q, r = document) => [...r.querySelectorAll(q)];
export const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
export const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
export const motionOk = () => !reduceMotion.matches;

/* Satu requestAnimationFrame dipakai bareng. Tugas mengembalikan true kalau masih butuh frame berikutnya. */
const tasks = new Set();
let frame = 0;
const loop = (time) => {
  frame = 0;
  for (const task of [...tasks]) if (!task(time)) tasks.delete(task);
  if (tasks.size) frame = requestAnimationFrame(loop);
};
export const schedule = (task) => {
  tasks.add(task);
  if (!frame) frame = requestAnimationFrame(loop);
};
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
