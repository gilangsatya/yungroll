// MVC: VIEW — logika dan tampilan di browser.
/* Hero beranda: lima foto melayang yang masuk pakai animasi slide-in lalu berputar otomatis tiap 2,5 detik (gaya coverflow:
   tengah besar, dua samping kecil dan miring). Kartunya nggak bisa diklik (aria-hidden + inert).
   Foto dari pengaturan admin (window.YR_HERO, pas 5) kalau ada, urutannya diacak tiap halaman dimuat; kalau nggak, diacak per kategori
   (js/hero-slides.js). Melayang = animasi CSS; file ini mengisi foto, memasang kelas is-ready (memicu slide-in), menggeser posisi
   (data-pos), dan menjeda saat hero di luar layar atau tab disembunyikan. Reduced motion: transisi mati lewat CSS, foto langsung di posisi akhir. */
import { $, $$, motionOk } from './core.js';
import { pickHeroPhotos, shuffle } from '../hero-slides.js';

const hero = $('[data-hero]');
const float = $('[data-hero-float]');
if (hero && float) {
  const cards = $$('.v3-float-card', float);
  const n = cards.length;
  const images = cards.map((card) => $('[data-float-photo]', card));
  // Foto hero tetap: satu foto yang tidak berganti. Kosongkan HERO_PHOTO kalau mau kembali ke foto acak / dari admin.
  const HERO_PHOTO = 'photos/hero-ruang.jpg';
  const configured = window.YR_HERO;
  if (HERO_PHOTO) images[0].src = 'assets/' + HERO_PHOTO;
  else
    (Array.isArray(configured) && configured.length === n ? shuffle(configured) : pickHeroPhotos())
      .slice(0, n)
      .forEach((name, i) => {
        images[i].src = 'assets/' + encodeURIComponent(name).replace(/%2F/gi, '/');
      });
  // Slide-in mulai setelah foto tengah siap (maks 700 ms) biar yang masuk bukan kotak kosong.
  // offsetWidth memaksa keadaan awal (di luar layar) dihitung dulu biar kelas berikutnya jadi transisi; nggak pakai rAF supaya tetap jalan di tab latar belakang.
  const start = () => {
    void float.offsetWidth;
    float.classList.add('is-ready');
  };
  Promise.race([images[0].decode().catch(() => {}), new Promise((r) => setTimeout(r, 700))]).then(start);

  let at = 0,
    onScreen = true,
    timer = 0;
  // Posisi relatif ke foto aktif: center, next (kanan), prev (kiri), off (sembunyi).
  const render = () =>
    cards.forEach((card, i) => {
      const d = (i - at + n) % n;
      card.dataset.pos = d === 0 ? 'center' : d === 1 ? 'next' : d === n - 1 ? 'prev' : 'off';
    });
  const playing = () => motionOk() && n > 2 && !HERO_PHOTO && onScreen && !document.hidden;
  const plan = () => {
    clearTimeout(timer);
    timer = playing()
      ? setTimeout(() => {
          at = (at + 1) % n;
          render();
          plan();
        }, 2500)
      : 0;
  };
  const sync = () => {
    hero.classList.toggle('is-paused', !onScreen || document.hidden);
    plan();
  };
  if ('IntersectionObserver' in window)
    new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    }).observe(hero);
  document.addEventListener('visibilitychange', sync);
  render();
  plan();
}
