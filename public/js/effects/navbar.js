/* Navbar menyusut saat scroll dan menu HP lembar penuh. */
import { root, $$, $, schedule } from './core.js';

/* ---------- Navbar: menyusut setelah scroll 40px ---------- */
const navbar = $('.navbar');
const menuToggle = $('[data-mobile-toggle]');
const mainNav = $('#mainNav');
const menuOpen = () => menuToggle?.getAttribute('aria-expanded') === 'true';
if (navbar) {
  let compact = null;
  const updateNav = () => {
    const next = window.scrollY > 40 && !menuOpen();
    if (next !== compact) {
      compact = next;
      navbar.classList.toggle('is-compact', next);
    }
    return false;
  };
  addEventListener('scroll', () => schedule(updateNav), { passive: true });
  updateNav();
}

/* ---------- Menu HP lembar penuh ----------
   app.js mengatur aria-expanded, kelas is-open, dan Esc. Modul ini menambah
   kunci scroll, inert untuk konten di belakang, label, dan pengembalian fokus. */
if (menuToggle && mainNav) {
  const behind = $$('main, .footer');
  let wasOpen = false;
  const sync = () => {
    const open = menuOpen();
    root.classList.toggle('v3-menu-open', open);
    menuToggle.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
    behind.forEach((el) => {
      el.inert = open;
    });
    if (open) navbar?.classList.remove('is-compact');
    if (open && !wasOpen) mainNav.querySelector('a')?.focus({ preventScroll: true });
    if (!open && wasOpen && mainNav.contains(document.activeElement)) menuToggle.focus();
    wasOpen = open;
  };
  new MutationObserver(sync).observe(menuToggle, { attributes: true, attributeFilter: ['aria-expanded'] });
  // Bila layar melebar ke ukuran desktop saat menu terbuka, tutup menu.
  matchMedia('(min-width: 960px)').addEventListener('change', (e) => {
    if (e.matches && menuOpen()) menuToggle.click();
  });
}
