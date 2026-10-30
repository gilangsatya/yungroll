/* YUNGROLL — EFEK TAMPILAN (vanilla, tanpa dependency). Logika toko ada di js/app.js; peta lengkap di docs/CODE_MAP.md.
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

  /* ---------- Transisi halaman (@view-transition di CSS) ----------
     Browser melewati transisi bila tab tersembunyi atau navigasi terlalu cepat; tangani
     promise-nya agar tidak muncul "AbortError: Transition was skipped" di konsol. */
  const quietTransition = (e) => {
    const vt = e.viewTransition;
    if (!vt) return;
    [vt.ready, vt.finished, vt.updateCallbackDone].forEach((p) => p?.catch(() => {}));
  };
  addEventListener('pageswap', quietTransition);
  addEventListener('pagereveal', quietTransition);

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
     app.js mengatur aria-expanded, kelas is-open, dan Esc. Modul ini menambah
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

  /* ---------- Pil filter: status tekan untuk pembaca layar ----------
     app.js hanya memindahkan kelas .active; aria-pressed mengikuti kelas itu. */
  $$('.filter-pills .pill').forEach((pill) => {
    const sync = () => pill.setAttribute('aria-pressed', String(pill.classList.contains('active')));
    sync();
    new MutationObserver(sync).observe(pill, { attributes: true, attributeFilter: ['class'] });
  });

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

  /* ---------- Tilt 3D kartu produk dan foto detail (maks 8°, hanya kursor) ---------- */
  if (motionOk() && finePointer.matches) {
    const selector = '.item-card, .detail-visual';
    const states = new WeakMap();
    let current = null;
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
          el.style.transform = `perspective(1000px) rotateX(${(-s.y * 8).toFixed(2)}deg) rotateY(${(s.x * 8).toFixed(2)}deg)`;
          return moving;
        };
        states.set(el, s);
      }
      return s;
    };
    const release = (el) => { const s = stateOf(el); s.tx = 0; s.ty = 0; schedule(s.run); };
    document.addEventListener('pointermove', (e) => {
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
    }, { passive: true });
    root.addEventListener('pointerleave', () => { if (current) release(current); current = null; });
  }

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

  /* ---------- Galeri carousel beranda ----------
     Navigasi tetap memakai tombol data-gallery-prev/next milik app.js; modul ini
     menambah putar otomatis 6 detik, titik indikator, swipe, keyboard, dan jeda. */
  const carousel = $('[data-carousel]');
  const galleryImage = $('#homeGalleryImage');
  const galleryNext = carousel && $('[data-gallery-next]', carousel);
  const galleryPrev = carousel && $('[data-gallery-prev]', carousel);
  if (carousel && galleryImage && galleryNext && galleryPrev) {
    const counter = $('#homeGalleryIndex');
    const status = $('[data-carousel-status]', carousel);
    const caption = $('[data-carousel-caption]', carousel);
    const dotsBox = $('[data-carousel-dots]', carousel);
    const toggle = $('[data-carousel-toggle]', carousel);
    const stage = $('.v3-carousel-stage', carousel);
    const total = Number((counter?.textContent || '').split('/')[1]) || 5;
    const index = () => (Number((counter?.textContent || '1').split('/')[0]) || 1) - 1;
    const dots = Array.from({ length: total }, (_, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.setAttribute('aria-label', `Tampilkan foto ${i + 1} dari ${total}`);
      dot.addEventListener('click', () => { goTo(i); plan(); });
      dotsBox?.append(dot);
      return dot;
    });
    const syncDots = () => dots.forEach((dot, i) => dot.setAttribute('aria-current', String(i === index())));
    function goTo(target) {
      const forward = (target - index() + total) % total;
      const back = (index() - target + total) % total;
      const button = forward <= back ? galleryNext : galleryPrev;
      for (let n = Math.min(forward, back); n > 0; n--) button.click();
    }
    // Sinkronkan keterangan, titik, dan fade setiap kali app.js mengganti gambar.
    new MutationObserver(() => {
      if (caption) caption.textContent = (galleryImage.alt || '').replace(/^Galeri foto:\s*/, '');
      syncDots();
      if (motionOk()) {
        galleryImage.classList.remove('is-changing');
        void galleryImage.offsetWidth;
        galleryImage.classList.add('is-changing');
      }
    }).observe(galleryImage, { attributes: true, attributeFilter: ['src'] });
    syncDots();

    // Putar otomatis: jeda saat hover, fokus, tab tersembunyi, di luar layar, atau dijeda pengguna.
    let userPaused = false, hovered = false, focused = false, onScreen = false, timer = 0;
    const autoplay = motionOk();
    const playing = () => autoplay && !userPaused && !hovered && !focused && onScreen && !document.hidden;
    function plan() {
      clearTimeout(timer);
      timer = 0;
      status?.setAttribute('aria-live', playing() ? 'off' : 'polite');
      if (playing()) timer = setTimeout(() => { if (playing()) galleryNext.click(); plan(); }, 6000);
    }
    if (autoplay && toggle) {
      toggle.hidden = false;
      toggle.addEventListener('click', () => {
        userPaused = !userPaused;
        toggle.textContent = userPaused ? 'Putar' : 'Jeda';
        plan();
      });
    }
    carousel.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hovered = true; plan(); } });
    carousel.addEventListener('pointerleave', () => { hovered = false; plan(); });
    carousel.addEventListener('focusin', (e) => { focused = e.target !== toggle; plan(); });
    carousel.addEventListener('focusout', (e) => { if (!carousel.contains(e.relatedTarget)) { focused = false; plan(); } });
    document.addEventListener('visibilitychange', plan);
    if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; plan(); }, { threshold: 0.3 }).observe(carousel);
    [galleryNext, galleryPrev].forEach((b) => b.addEventListener('click', (e) => { if (e.isTrusted) plan(); }));

    carousel.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      (e.key === 'ArrowRight' ? galleryNext : galleryPrev).click();
      plan();
    });
    let startX = 0;
    stage?.addEventListener('touchstart', (e) => { startX = e.changedTouches[0].screenX; }, { passive: true });
    stage?.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].screenX - startX;
      if (Math.abs(dx) > 40) { (dx < 0 ? galleryNext : galleryPrev).click(); plan(); }
    }, { passive: true });
    plan();
  }

  /* ---------- Galeri: setiap foto jadi tombol perbesar, lightbox dengan keyboard dan swipe ----------
     app.js merender <figure class="gallery-cell">; gambar dibungkus tombol agar bisa difokus. */
  const wall = $('[data-gallery-wall]');
  const galleryBox = $('#galleryLightbox');
  if (wall && galleryBox?.showModal) {
    const boxImage = $('[data-gl-image]', galleryBox);
    const boxCaption = $('[data-gl-caption]', galleryBox);
    const boxCount = $('[data-gl-count]', galleryBox);
    let at = 0, opener = null;
    const items = $$('.gallery-cell', wall).map((cell, i) => {
      const img = $('img', cell);
      const label = ($('figcaption span', cell)?.textContent || '').replace(/^\d+\s*\/\s*/, '') || `Foto ${i + 1}`;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'gallery-open';
      button.setAttribute('aria-label', `Perbesar foto ${i + 1}: ${label}`);
      img.replaceWith(button);
      button.append(img);
      button.addEventListener('click', () => openAt(i));
      return { src: img.getAttribute('src'), alt: img.alt, label, button };
    });
    const show = () => {
      const item = items[at];
      boxImage.src = item.src;
      boxImage.alt = item.alt;
      boxCaption.textContent = `${item.label} · aset demo`;
      boxCount.textContent = `${at + 1} / ${items.length}`;
    };
    const step = (delta) => { at = (at + delta + items.length) % items.length; show(); };
    function openAt(i) { at = i; opener = items[i].button; show(); galleryBox.showModal(); }
    $('[data-gl-close]', galleryBox)?.addEventListener('click', () => galleryBox.close());
    $('[data-gl-next]', galleryBox)?.addEventListener('click', () => step(1));
    $('[data-gl-prev]', galleryBox)?.addEventListener('click', () => step(-1));
    galleryBox.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    });
    // Klik di luar panel (backdrop) menutup lightbox.
    galleryBox.addEventListener('click', (e) => {
      const r = galleryBox.getBoundingClientRect();
      if (e.target === galleryBox && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) galleryBox.close();
    });
    galleryBox.addEventListener('close', () => opener?.focus());
    let startX = 0;
    galleryBox.addEventListener('touchstart', (e) => { startX = e.changedTouches[0].screenX; }, { passive: true });
    galleryBox.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].screenX - startX;
      if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
    }, { passive: true });
  }

  /* ---------- Panduan: tandai bagian yang sedang dibaca di daftar isi ---------- */
  const tocLinks = $$('.v3-toc a[href^="#"]');
  if (tocLinks.length && 'IntersectionObserver' in window) {
    const linkOf = new Map(tocLinks.map((a) => [a.hash.slice(1), a]));
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const active = linkOf.get(entry.target.id);
        tocLinks.forEach((a) => a.setAttribute('aria-current', String(a === active)));
      }
    }, { rootMargin: '-30% 0px -60% 0px' });
    linkOf.forEach((_, id) => { const section = document.getElementById(id); if (section) io.observe(section); });
  }
  /* Detail kamera: bar beli menempel + unit lain. Hanya membaca DOM hasil app.js dan window.YR_PRODUCTS. */
  const detailMount = $('#productDetail');
  if (detailMount) {
    const nf = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
    let bar = null;
    const buildBar = () => {
      const cta = $('.full-cta', detailMount);
      const info = $('.detail-info', detailMount);
      if (!cta || !info || bar) return;
      bar = document.createElement('div');
      bar.className = 'buy-bar';
      bar.setAttribute('role', 'region');
      bar.setAttribute('aria-label', 'Ringkasan pembelian');
      const name = document.createElement('div');
      name.className = 'buy-bar-name';
      const strong = document.createElement('strong');
      strong.textContent = $('h1', info).innerText.replace(/\s+/g, ' ').trim();
      const status = document.createElement('span');
      status.textContent = $('.status-detail', info)?.textContent || '';
      name.append(strong, status);
      const price = document.createElement('strong');
      price.className = 'buy-bar-price';
      price.textContent = $('.detail-price', info)?.textContent || '';
      const link = document.createElement('a');
      link.className = 'pill-dark';
      link.href = cta.getAttribute('href');
      link.textContent = 'Beli unit ini';
      bar.append(name, price, link);
      document.body.append(bar);
      root.classList.add('v3-has-buybar');
      new IntersectionObserver(([e]) => bar.classList.toggle('is-shown', !e.isIntersecting && e.boundingClientRect.top < 0)).observe(cta);
    };
    const currentId = new URLSearchParams(location.search).get('id');
    const buildMore = () => {
      const mount = $('#moreUnits');
      const list = (window.YR_PRODUCTS || []).filter(p => p.id !== currentId && p.status === 'Ready').slice(0, 6);
      if (!mount || !list.length || mount.dataset.ready) return;
      mount.dataset.ready = '1';
      const track = $('.more-units-track', mount);
      list.forEach(p => {
        const a = document.createElement('a');
        a.href = 'camera.html?id=' + encodeURIComponent(p.id);
        a.className = 'more-unit';
        const img = document.createElement('img');
        img.src = 'assets/' + encodeURIComponent(p.img || 'camera-fallback.svg').replace(/%2F/ig, '/');
        img.alt = '';
        img.loading = 'lazy';
        const t = document.createElement('span');
        const n = document.createElement('strong');
        n.textContent = p.brand + ' ' + p.model;
        const pr = document.createElement('small');
        pr.textContent = nf.format(p.price);
        t.append(n, pr);
        a.append(img, t);
        track.append(a);
      });
      mount.hidden = false;
    };
    new MutationObserver(() => { buildBar(); buildMore(); }).observe(detailMount, { childList: true });
    buildBar(); buildMore();
  }
  /* Layar pembuka beranda: lorong panel 3D, tombol geser ke beranda. Tampil sekali per sesi tab. */
  const intro = $('#intro');
  if (intro) {
    const shell = $$('body > header, body > main, body > footer');
    const setInert = (on) => shell.forEach((el) => { if (on) el.setAttribute('inert', ''); else el.removeAttribute('inert'); });
    if (!root.classList.contains('intro-on')) {
      intro.remove();
    } else {
      setInert(true);
      const enter = $('[data-intro-enter]', intro);
      const stage = $('[data-intro-stage]', intro);
      let closing = false;
      const seen = () => { try { sessionStorage.setItem('yr-intro', '1'); } catch (_) { /* tanpa penyimpanan: tampil lagi */ } };
      const finish = () => {
        intro.remove();
        root.classList.remove('intro-on', 'intro-leaving');
        shell.forEach((el) => el.classList.remove('v3-slide-in'));
        setInert(false);
        const h1 = $('#heroTitle');
        if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
      };
      const close = () => {
        if (closing) return;
        closing = true;
        seen();
        intro.classList.add('is-leaving');
        shell.forEach((el) => el.classList.add('v3-slide-in'));
        root.classList.add('intro-leaving');
        if (!motionOk()) { finish(); return; }
        let done = false;
        const once = () => { if (!done) { done = true; finish(); } };
        intro.addEventListener('transitionend', (e) => { if (e.target === intro) once(); });
        setTimeout(once, 900);
      };
      enter.addEventListener('click', close);
      $('[data-intro-skip]', intro).addEventListener('click', close);
      addEventListener('keydown', (e) => { if (e.key === 'Escape' && !closing) close(); });
      enter.focus({ preventScroll: true });
      const panels = $$('.intro-panel', intro);
      const n = panels.length;
      let active = Math.floor(n / 2);
      const paint = () => panels.forEach((p, k) => {
        let d = k - active;
        if (d > n / 2) d -= n; else if (d < -n / 2) d += n;
        p.style.setProperty('--d', d);
        p.style.setProperty('--ad', Math.abs(d));
        p.toggleAttribute('data-hide', Math.abs(d) > 3);
      });
      const go = (delta) => { active = (active + delta + n) % n; paint(); };
      paint();
      $('[data-intro-prev]', intro).addEventListener('click', () => go(-1));
      $('[data-intro-next]', intro).addEventListener('click', () => go(1));
      addEventListener('keydown', (e) => {
        if (closing) return;
        if (e.key === 'ArrowLeft') go(-1);
        else if (e.key === 'ArrowRight') go(1);
      });
      panels.forEach((p, k) => p.addEventListener('click', () => { if (!dragged && k !== active) { let d = k - active; if (d > n / 2) d -= n; else if (d < -n / 2) d += n; go(d); } }));
      let startX = null, dragged = false;
      stage.addEventListener('pointerdown', (e) => { startX = e.clientX; dragged = false; stage.classList.add('is-drag'); });
      stage.addEventListener('pointermove', (e) => {
        if (startX === null) return;
        const dx = e.clientX - startX;
        if (Math.abs(dx) > 60) { go(dx < 0 ? 1 : -1); startX = e.clientX; dragged = true; }
      });
      const endDrag = () => { startX = null; stage.classList.remove('is-drag'); setTimeout(() => { dragged = false; }, 0); };
      stage.addEventListener('pointerup', endDrag);
      stage.addEventListener('pointercancel', endDrag);
    }
  }
})();
