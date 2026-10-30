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
