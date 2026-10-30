/* Pil filter: aria-pressed mengikuti kelas .active. */
import { $$ } from './core.js';

/* ---------- Pil filter: status tekan untuk pembaca layar ----------
   app.js hanya memindahkan kelas .active; aria-pressed mengikuti kelas itu. */
$$('.filter-pills .pill').forEach((pill) => {
  const sync = () => pill.setAttribute('aria-pressed', String(pill.classList.contains('active')));
  sync();
  new MutationObserver(sync).observe(pill, { attributes: true, attributeFilter: ['class'] });
});
