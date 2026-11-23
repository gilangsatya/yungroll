// MVC: VIEW — logika dan tampilan di browser.
/* Halaman panduan: daftar isi menandai bagian yang lagi dibaca. */
import { $$ } from './core.js';

/* ---------- Panduan: tandai bagian yang lagi dibaca di daftar isi ---------- */
const tocLinks = $$('.v3-toc a[href^="#"]');
if (tocLinks.length && 'IntersectionObserver' in window) {
  const linkOf = new Map(tocLinks.map((a) => [a.hash.slice(1), a]));
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const active = linkOf.get(entry.target.id);
        tocLinks.forEach((a) => a.setAttribute('aria-current', String(a === active)));
      }
    },
    { rootMargin: '-30% 0px -60% 0px' }
  );
  linkOf.forEach((_, id) => {
    const section = document.getElementById(id);
    if (section) io.observe(section);
  });
}
