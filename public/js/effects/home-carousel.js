// MVC: VIEW — logika dan tampilan di browser.
/* Galeri beranda: strip foto yang melingkar dan bisa digeser ke kanan (sentuh, trackpad, shift + scroll).
   Foto disalin sekali di belakang; saat posisi melewati satu set, posisi digeser balik tanpa animasi, jadi tidak ada ujung.
   Berputar sendiri ke kanan tiap 3 detik. Dijeda lewat tombol Jeda, hover (mouse), sentuhan, saat di luar layar, atau tab disembunyikan.
   Reduced motion: diam, tetap bisa digeser manual. */
import { $, motionOk } from './core.js';

const carousel = $('[data-carousel]');
const row = carousel && $('[data-carousel-row]', carousel);
if (carousel && row) {
  const originals = [...row.children];
  const n = originals.length;
  const toggle = $('[data-carousel-toggle]', carousel);
  // Salinan untuk melingkar: disembunyikan dari pembaca layar dan tidak bisa difokus.
  originals.forEach((li) => {
    const copy = li.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    row.appendChild(copy);
  });
  const copies = [...row.children].slice(n);
  const setWidth = () => copies[0].offsetLeft - originals[0].offsetLeft;
  const slideWidth = () => (n > 1 ? originals[1].offsetLeft - originals[0].offsetLeft : row.clientWidth);
  // Lompat tanpa animasi ke set yang sama di depan atau di belakang; foto identik, jadi tidak terlihat.
  const wrap = () => {
    const w = setWidth();
    if (w <= 0) return;
    if (row.scrollLeft >= w) row.scrollLeft -= w;
    else if (row.scrollLeft < 0) row.scrollLeft += w;
  };
  // Foto di tengah tampil penuh; foto di sisi mengecil dan memudar sesuai jarak dari tengah (variabel --t: 0 di tengah, 1 jauh).
  let shadeRaf = 0;
  const shade = () => {
    shadeRaf = 0;
    const rr = row.getBoundingClientRect();
    const mid = rr.left + rr.width / 2;
    copies.concat(originals).forEach((li) => {
      const r = li.getBoundingClientRect();
      const t = Math.min(1, Math.abs(r.left + r.width / 2 - mid) / (r.width + 16));
      li.style.setProperty('--t', t.toFixed(3));
    });
  };
  // Kunci scroll halaman: selama galeri sedang di layar dan belum digeser sampai segmen terakhir oleh pengunjung,
  // scroll ke bawah diarahkan jadi geser galeri ke kanan. Putaran otomatis tidak dihitung.
  // Setelah segmen terakhir tercapai, kunci lepas dan halaman bisa discroll biasa.
  let auto = false,
    done = n <= 1 || !motionOk();
  const lastSeen = () => originals[n - 1].offsetLeft - originals[0].offsetLeft;
  const atEnd = () => row.scrollLeft >= lastSeen() - slideWidth() / 2;
  const inView = () => {
    const r = row.getBoundingClientRect();
    return r.top < innerHeight * 0.7 && r.bottom > innerHeight * 0.3;
  };
  const lockStep = (dy) => {
    if (done || !inView() || dy <= 0) return false;
    row.scrollBy({ left: dy, behavior: 'instant' });
    if (atEnd()) done = true;
    return true;
  };
  let lastY = 0;
  window.addEventListener(
    'wheel',
    (e) => {
      if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
      if (lockStep(e.deltaY)) e.preventDefault();
    },
    { passive: false }
  );
  window.addEventListener(
    'touchstart',
    (e) => {
      lastY = e.touches[0].clientY;
    },
    { passive: true }
  );
  window.addEventListener(
    'touchmove',
    (e) => {
      const y = e.touches[0].clientY,
        dy = lastY - y;
      lastY = y;
      if (lockStep(dy)) e.preventDefault();
    },
    { passive: false }
  );
  const onScroll = () => {
    if (!auto && atEnd()) done = true;
    wrap();
    if (!shadeRaf) shadeRaf = requestAnimationFrame(shade);
  };
  row.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  shade();

  let userPaused = false,
    hovered = false,
    touching = false,
    onScreen = false,
    timer = 0;
  const autoplay = motionOk() && n > 1;
  const playing = () => autoplay && !userPaused && !hovered && !touching && onScreen && !document.hidden;
  // Tiap putaran: segmen geser ke sebelah, dan foto tiap segmen ikut berganti (pudar).
  let tick = 0;
  const rotate = () => {
    tick += 1;
    row.querySelectorAll('.v3-seg-stack').forEach((stack) => {
      const items = [...stack.children];
      items.forEach((f, i) => f.classList.toggle('is-on', i === tick % items.length));
    });
  };
  function plan() {
    clearTimeout(timer);
    timer = playing()
      ? setTimeout(() => {
          rotate();
          auto = true;
          setTimeout(() => (auto = false), 900);
          row.scrollBy({ left: slideWidth(), behavior: 'smooth' });
          plan();
        }, 3000)
      : 0;
  }
  // Awal: segmen tengah (Human interest) yang tampil di tengah.
  if (n > 2) row.scrollLeft = slideWidth();
  if (autoplay && toggle) {
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      userPaused = !userPaused;
      toggle.textContent = userPaused ? 'Putar' : 'Jeda';
      toggle.setAttribute('aria-pressed', String(userPaused));
      plan();
    });
  }
  row.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse') {
      hovered = true;
      plan();
    }
  });
  row.addEventListener('pointerleave', () => {
    hovered = false;
    plan();
  });
  // Sentuhan dan geser manual menghentikan putaran sementara; setelah jari lepas, putaran lanjut.
  row.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse') {
      touching = true;
      plan();
    }
  });
  const release = () => {
    touching = false;
    plan();
  };
  row.addEventListener('pointerup', release);
  row.addEventListener('pointercancel', release);
  // Cegah drag gambar bawaan browser (ghost image di desktop).
  row.addEventListener('dragstart', (e) => e.preventDefault());
  document.addEventListener('visibilitychange', plan);
  if ('IntersectionObserver' in window)
    new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting;
        plan();
      },
      { threshold: 0.3 }
    ).observe(row);
  plan();
}
