/* YUNGROLL v3 — interaksi tampilan (vanilla, tanpa dependency).
   Setiap modul aman bila elemennya tidak ada. Gerak hanya memakai transform/opacity,
   berbagi satu requestAnimationFrame, dan mati saat prefers-reduced-motion. */
(() => {
  'use strict';
  const root = document.documentElement;
  root.classList.add('v3-js');
  const $ = (q, r = document) => r.querySelector(q);
  const $$ = (q, r = document) => [...r.querySelectorAll(q)];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const motionOk = () => !reduceMotion.matches;

  /* ---------- Satu requestAnimationFrame bersama ----------
     Tugas mengembalikan true bila masih perlu frame berikutnya. */
  const tasks = new Set();
  let frame = 0;
  const loop = (time) => {
    frame = 0;
    for (const task of [...tasks]) if (!task(time)) tasks.delete(task);
    if (tasks.size) frame = requestAnimationFrame(loop);
  };
  const schedule = (task) => { tasks.add(task); if (!frame) frame = requestAnimationFrame(loop); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

  /* ---------- Navbar: menyusut setelah scroll 40px ---------- */
  const navbar = $('.navbar');
  const menuToggle = $('[data-mobile-toggle]');
  const mainNav = $('#mainNav');
  const menuOpen = () => menuToggle?.getAttribute('aria-expanded') === 'true';
  if (navbar) {
    let compact = null;
    const updateNav = () => {
      const next = window.scrollY > 40 && !menuOpen();
      if (next !== compact) { compact = next; navbar.classList.toggle('is-compact', next); }
      return false;
    };
    addEventListener('scroll', () => schedule(updateNav), { passive: true });
    updateNav();
  }

  /* ---------- Menu HP lembar penuh ----------
     site.js mengatur aria-expanded, kelas is-open, dan Esc. Modul ini menambah
     kunci scroll, inert untuk konten di belakang, label, dan pengembalian fokus. */
  if (menuToggle && mainNav) {
    const behind = $$('main, .footer');
    let wasOpen = false;
    const sync = () => {
      const open = menuOpen();
      root.classList.toggle('v3-menu-open', open);
      menuToggle.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
      behind.forEach((el) => { el.inert = open; });
      if (open) navbar?.classList.remove('is-compact');
      if (open && !wasOpen) mainNav.querySelector('a')?.focus({ preventScroll: true });
      if (!open && wasOpen && mainNav.contains(document.activeElement)) menuToggle.focus();
      wasOpen = open;
    };
    new MutationObserver(sync).observe(menuToggle, { attributes: true, attributeFilter: ['aria-expanded'] });
    // Bila layar melebar ke ukuran desktop saat menu terbuka, tutup menu.
    matchMedia('(min-width: 960px)').addEventListener('change', (e) => { if (e.matches && menuOpen()) menuToggle.click(); });
  }

  /* ---------- Reveal saat scroll: fade + naik 24px, stagger 60ms, sekali jalan ----------
     Hanya elemen yang masih di bawah layar yang disembunyikan, jadi tidak ada kedipan
     dan konten tetap terlihat bila JS gagal. */
  const revealItems = [...$$('[data-reveal]')];
  $$('[data-reveal-group]').forEach((group) => {
    [...group.children].forEach((child) => { child.setAttribute('data-reveal', ''); revealItems.push(child); });
  });
  if (motionOk() && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      let order = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target;
        el.style.setProperty('--reveal-delay', `${Math.min(order++, 8) * 60}ms`);
        el.classList.remove('is-pending');
        el.addEventListener('transitionend', () => el.style.removeProperty('--reveal-delay'), { once: true });
        observer.unobserve(el);
      }
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.01 });
    const fold = innerHeight * 0.94;
    new Set(revealItems).forEach((el) => {
      if (el.getBoundingClientRect().top < fold) return;
      el.classList.add('is-pending');
      observer.observe(el);
    });
  }
})();
