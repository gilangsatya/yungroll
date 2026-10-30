/* Cerita sticky di beranda. */
import { $$, $ } from './core.js';

/* ---------- Cerita sticky: langkah di tengah layar menentukan visual aktif ---------- */
const story = $('[data-story]');
if (story && 'IntersectionObserver' in window) {
  const steps = $$('[data-story-step]', story);
  const shots = $$('[data-story-shot]', story);
  const bars = $$('.v3-story-progress li', story);
  const activate = (i) => {
    steps.forEach((el, n) => el.classList.toggle('is-active', n === i));
    shots.forEach((el, n) => el.classList.toggle('is-active', n === i));
    bars.forEach((el, n) => el.classList.toggle('is-active', n <= i));
  };
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) if (entry.isIntersecting) activate(Number(entry.target.dataset.storyStep) || 0);
  }, { rootMargin: '-45% 0px -45% 0px' });
  steps.forEach((el) => io.observe(el));
}
