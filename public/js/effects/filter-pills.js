// MVC: VIEW — logika dan tampilan di browser.
/* Pil filter: aria-pressed ikut kelas .active. */
import { $$ } from './core.js';

/* ---------- Pil filter: status tekan buat pembaca layar ----------
   app.js cuma memindah kelas .active; aria-pressed ikut kelas itu. */
$$('.filter-pills .pill').forEach((pill) => {
  const sync = () => pill.setAttribute('aria-pressed', String(pill.classList.contains('active')));
  sync();
  new MutationObserver(sync).observe(pill, { attributes: true, attributeFilter: ['class'] });
});
