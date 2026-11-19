// MVC: VIEW — logika dan tampilan di browser.
/* Navbar mengecil waktu scroll dan menu HP layar penuh. */
import { root, $$, $, schedule } from './core.js';

/* ---------- Navbar: mengecil setelah scroll 40px ---------- */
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

/* ---------- Menu HP layar penuh ----------
   app.js mengatur aria-expanded, kelas is-open, dan Esc. File ini menambah
   kunci scroll, inert buat konten di belakang, label, dan balikin fokus. */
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
  // Kalau layar melebar jadi ukuran desktop waktu menu terbuka, menu ditutup.
  matchMedia('(min-width: 960px)').addEventListener('change', (e) => {
    if (e.matches && menuOpen()) menuToggle.click();
  });
}
