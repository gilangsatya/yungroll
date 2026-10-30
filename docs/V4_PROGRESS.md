# V4 Progress (brief `docs/BRIEF_REDESIGN_V4.md`)

Branch `redesign-v4` dari `redesign-v3` (aec05cf), tag awal `pre-v4`. Baseline sebelum mulai: `npm run check` exit 0, `npm test` 69/69.
Lingkungan uji: `npm run dev` (Wrangler lokal, port 8790 karena 8787 terpakai), browser pane Chromium di aplikasi desktop Claude. Pane sering tersembunyi, sehingga animasi/transisi/rAF berhenti; keadaan akhir diperiksa lewat DOM dan nilai CSS terhitung. Lebar 375/768/1024/1440 diuji lewat iframe berukuran tetap (media query mengikuti lebar iframe).

## Tahap 1: navbar kapsul melayang
- **Markup (7 halaman):** isi `.nav-inner` diurutkan ulang menjadi tombol menu → `nav#mainNav` → wordmark → alat (cari). Atribut tidak berubah (`aria-controls="mainNav"`, `aria-expanded`, `aria-label`, `data-mobile-toggle`, `data-search-open`, `id="mainNav"`). Tombol menu kini berada di luar `.nav-tools`. `flash.html` tidak punya navbar, tidak diubah.
- **CSS bagian 5:** pembungkus `.navbar` sticky transparan (padding 12px, `pointer-events:none`); kapsul `.nav-inner` grid `1fr auto 1fr`, lebar `min(100%,720px)` (= `min(100% - 24px, 720px)` terhadap layar), tinggi 60px, border 1px `--line`, latar `--bg`, radius 999px, tanpa blur/bayangan. Desktop: tautan di kiri kapsul, wordmark di tengah, cari di kanan. HP (<960px): tombol menu di kiri.
- **Menyusut saat scroll:** kapsul naik 6px (`translateY`, transisi 250ms); tidak mengubah tata letak.
- **Menu HP:** lembar penuh `position:fixed; inset:0` di bawah kapsul (`z-index:-1` di dalam konteks tumpukan navbar). Saat terbuka, transform kapsul dilepas seketika (`.v3-menu-open .v3 .nav-inner{transform:none;transition:none}`) karena elemen bertransform menjadi blok penampung `position:fixed`. `justify-self/align-self:stretch` diperlukan karena elemen fixed di dalam grid ikut perataan grid (temuan uji: lembar sempat hanya 153px).
- **`navbar.js` dan `app.js` tidak diubah:** kunci scroll, `inert`, label Buka/Tutup, fokus masuk/kembali, Esc, dan klik di luar tetap bekerja.
- **Uji (fakta):**
  - 28 kombinasi (7 halaman × 375/768/1024/1440): `scrollWidth - clientWidth = 0`. Kapsul: 375 → x12 lebar 351; 768 → lebar 720; 1024/1440 → lebar 720 di tengah. Wordmark tepat di tengah kapsul (1440: pusat 712 = pusat kapsul).
  - Menu HP 375 (shop): lembar 375×812, tautan pertama di y=96 (di bawah kapsul), tombol menu tetap di atas lembar (`elementFromPoint`), fokus ke "Katalog", `main`/`.footer` inert, `html` overflow hidden, label "Tutup menu"; Esc (tombol sungguhan) menutup, fokus kembali ke tombol menu, inert dilepas.
  - Tab sungguhan di beranda 1440 dari awal dokumen: Katalog → Rental → Galeri → Panduan → wordmark → Buka pencarian → Lihat katalog → Lihat rental → Bantu saya memilih; semua `:focus-visible` dengan outline aksen.
  - Tombol cari membuka `#site-search` dan fokus ke `#global-search-input`.
  - Kontras (skrip, latar efektif): 0 elemen di bawah ambang di 7 halaman × 375/1440.
  - Konsol: hanya `AbortError: Transition was skipped` dari view transition yang dilewati saat navigasi lewat skrip/iframe di pane tersembunyi (perilaku lama; `page-transition.js` tidak diubah).
  - `npm run check` exit 0; `npm test` 70/70 (+1 tes kontrak navbar di `tests/v4-contract.test.js`). `grep -riE "gradient|backdrop-filter|blur\(" public/css public/*.html` kosong untuk halaman publik.
- **Belum teramati:** gerak menyusut dan fade menu tidak teramati bergerak (pane tersembunyi); keadaan akhir terbukti.

## Tahap 2: hero dengan satu kamera sebagai bintang (bandul)
- **Lapisan dihapus (`index.html`):** kartu foto `photo-sunset.svg` dan kamera kedua `product-sony-float.png`. Alasan: (1) keduanya membagi perhatian dari kamera utama sehingga kesan "satu bintang" tidak tercapai; (2) PNG `product-*-float` berbingkai abu `#F1F1F1` sehingga di latar putih polos akan tampak sebagai kotak abu. Kamera utama `hero-canon-cutout.png` transparan, jadi latar hero kini `--bg` putih (sebelumnya `--matte`).
- **Ayunan (`css/style.css` 7c):** `@keyframes v3-swing` hanya memakai properti `rotate` (−1,5° ↔ +1,5°), `3s ease-in-out infinite alternate` = satu periode 6 s, `transform-origin:32% 21%` (pengait tali di kiri atas bodi). Delay −1,5 s sehingga mulai dari 0° tanpa loncatan. Properti `rotate` terpisah dari `transform` (translateZ + tilt pada scene) dan `translate` (parallax HP), jadi tidak saling menimpa.
- **Jeda (`js/effects/hero-3d.js`):** kelas `.is-paused` pada hero (→ `animation-play-state:paused`) saat hero keluar layar (IntersectionObserver) atau tab tersembunyi (`visibilitychange`). Nama file tetap `hero-3d.js` (tidak diganti agar `main.js`/tes tidak berubah). Tilt kursor tetap 5°/3°.
- **Reduced motion:** `.v3 .v3-hero-main{animation:none;rotate:none}` di blok `prefers-reduced-motion` (selain aturan global `animation:none!important`).
- **Tata letak:** desktop ≥960 tidak berubah (judul `min(8vw,10.5vh)`, panggung `(100svh - 490px) * 2.2`, margin −100px). <960: scene 2/1 (HP) dan 2.4/1 + kamera 76% (640–959) agar tidak ada ruang kosong bekas lapisan pendamping.
- **Uji (fakta):**
  - Muat satu layar (iframe, kotak gambar diukur pada −1,5°, 0°, +1,5°): 1907×899 hero berakhir 898, CTA berakhir 526, kotak kamera 556–857; 1560×862 → 853, CTA 518, kamera 536–811; 1366×768 → 749, CTA 495, kamera 488–702; 375×812 → 700, CTA 445, kamera 491–643. Juga 768×1024 (829), 1024×768 (721), 1440×900 (899). Semua ≤ tinggi layar, kamera tidak keluar kiri/kanan.
  - Di 1366×768 dan 1024×768 kotak gambar pada sudut ekstrem naik 7–8px melewati batas bawah tombol, tetapi itu area transparan PNG; tangkapan layar 1366×768 pada −1,5° dan +1,5° menunjukkan bodi kamera tetap di bawah tombol dengan celah jelas (tombol juga di atas panggung, `z-index:2`).
  - Nilai `rotate` per 750 ms (currentTime diatur manual): 0 → 1,11 → 1,5 → 1,11 → 0 → −1,11 → −1,5 → −1,11 → 0°. Tinggi hero sama saat sudut berubah (tanpa layout shift).
  - Reduced motion (blok `@media` diaktifkan tanpa pembungkus): `animation-name: none`, `rotate: none`, 0 animasi aktif pada kamera.
  - Jeda: scroll ke bawah → `is-paused` true, `animation-play-state: paused`; kembali ke atas → false, `running`.
  - Overflow beranda 375/768/1024/1440: 0. `npm run check` exit 0; `npm test` 71/71 (+1 tes kontrak hero).
- **Batasan (jujur):** pada aset ini tali tergeletak melingkar ke kiri bawah, bukan menjulur ke atas. Karena itu gerak terbaca sebagai goyangan halus kamera yang melayang, bukan bandul yang benar-benar tergantung. Pada ±1,5° tali hanya bergeser beberapa piksel dan tidak tampak patah, jadi ayunan dipertahankan; bila pemilik menilainya tidak natural, matikan dengan menghapus satu deklarasi `animation:v3-swing ...` (kamera kembali statis). Gerak hidup tidak teramati karena pane tersembunyi; yang terbukti adalah nilai sudut, jeda, dan keadaan statis di sudut ekstrem.
