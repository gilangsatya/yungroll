# Code Map — Di mana kodenya? (untuk presentasi)

Peta ini menjawab pertanyaan "fitur X kodenya di file mana?". Nomor baris perkiraan per 2026-10-30; bila bergeser, cari kata kunci di kolom "Cari".

## 1. Struktur singkat
```
YUNGROLL/
├── public/            ← yang dilihat pengunjung (frontend)
│   ├── *.html         ← halaman: index, shop, camera, checkout, rent, gallery, guide
│   ├── css/base.css   ← gaya dasar warisan (reset, komponen umum)
│   ├── css/style.css  ← gaya utama desain Apple-clean (token warna, layout, animasi)
│   ├── js/app.js      ← LOGIKA: katalog, detail, rental, pencarian, checkout, Midtrans
│   ├── js/effects/  ← EFEK TAMPILAN: navbar, menu, animasi scroll, 3D, carousel, intro
│   ├── admin*.html/js/css ← panel admin (terpisah dari desain publik)
│   └── assets/        ← gambar
├── src/               ← backend (Cloudflare Worker)
│   ├── worker.js      ← semua API: katalog, admin, Midtrans, Biteship, Resend
│   ├── core.js        ← template email receipt
│   └── rentals.js     ← data rental
├── migrations/        ← skema database D1
├── tests/             ← tes otomatis
└── docs/              ← dokumen (arsip lama di docs/archive/)
```
Urutan skrip di setiap halaman: `data.js` (dibuat worker, berisi data produk) → `js/app.js` → `js/effects/main.js` (ES module, tanpa build).

## 2. Fitur → file
| Fitur | File | Cari |
|---|---|---|
| Warna, font, ukuran (token desain) | `public/css/style.css` | `:root` di bagian atas |
| Navbar kapsul dan menu HP | HTML tiap halaman (urutan: tombol menu, `#mainNav`, wordmark, cari); gaya `style.css` bagian 5; perilaku `js/effects/navbar.js` + `js/app.js` | `nav-inner`, "Menu HP" |
| Kartu produk (tanpa kotak), katalog, filter, urut | `js/app.js` (render) + `style.css` bagian 7b | `productCard`, `mountProducts`, `shopProducts`, `state-label` |
| Detail kamera | `js/app.js` | `productDetail` |
| Bar beli menempel dan unit lain | `js/effects/` | "Detail kamera: bar beli" |
| Foto kondisi dan lightbox | `js/app.js` | `lightbox`, `conditionGrid` |
| Rental (informatif saja) | `js/app.js`, `src/rentals.js` | `rentalProducts` |
| Pencarian global | `js/app.js` | `global-search-input` |
| Checkout, ongkir, Midtrans Sandbox | `js/app.js` | `checkoutForm`, `/api/midtrans`, `/api/shipping/rates` |
| Kuis pemilihan kamera | `js/quiz.js` (tampilan), `js/quiz-logic.js` (skor), `js/quiz-data.js` (contoh); admin: `admin-quiz.js`, API `/api/admin/quiz` di `src/worker.js`, validasi `validateQuiz` di `src/core.js` | `recommend`, `YR_QUIZ` |
| Layar pembuka (carousel 3D) | markup `public/index.html` (`id="intro"`), perilaku `js/effects/`, gaya `style.css` (bagian 7m/7n) | "Layar pembuka" |
| Hero beranda dua panel (copy + CTA kiri, lima foto acak per kategori, slide-in lalu berputar otomatis kanan) | `index.html`, `style.css` bagian 7c, `js/effects/hero-float.js`, `js/hero-slides.js` | `v3-hero-float`, `v3-float-card`, `buildHeroPhotos` |
| Header keamanan + CSP (semua respons) | aset statis: `public/_headers`; Worker: `security()`, `PAGE_CSP`, `CHECKOUT_CSP`, `API_CSP` di `src/worker.js`; rute `/checkout` lewat Worker (`wrangler.jsonc` `run_worker_first`) | `tests/security.test.js` |
| Font host sendiri | `public/assets/fonts/*.woff2`, `@font-face` di awal `css/style.css` | `font-src 'self'` |
| Body JSON + rate limit | `readJSON` (wajib `application/json`, ≤64 KiB) dan `limit()` di `src/worker.js` | `MAX_JSON` |
| Robots | `public/robots.txt`, `X-Robots-Tag` untuk `/admin*` dan `/api/*` | `noindex` |
| Animasi muncul saat scroll | `js/effects/`, `style.css` bagian 8 | "Reveal saat scroll" |
| Carousel galeri beranda dan tembok galeri (foto contoh) | data `galleryPhotos` di `js/app.js`; berkas `public/assets/photos/`; carousel `js/effects/home-carousel.js`; lightbox `js/effects/gallery-lightbox.js` | `galleryPhotos`, "Galeri carousel beranda" |
| Panduan: daftar isi aktif | `js/effects/` | "Panduan: tandai" |
| Reduced motion (aksesibilitas gerak) | `style.css` bagian 10 | `prefers-reduced-motion` |
| API publik katalog | `src/worker.js` | `/api/catalog/products` |
| Admin (login, produk, upload foto) | `src/worker.js` (`requireAdmin`), `public/admin-*.js` | `requireAdmin` |
| Pembayaran dan verifikasi nominal | `src/worker.js` | `getMidtransStatus` |
| Email receipt (Resend) | `src/core.js`, `src/worker.js` | `idempotencyKey`, `receipt_status` |
| Skema database | `migrations/0001_schema.sql` | — |
| Tes kontrak tampilan | `tests/v3-contract.test.js`, `tests/v4-contract.test.js` (navbar kapsul, hero, katalog) | `test(` |

## 3. Isi folder `public/js/effects/` (satu file satu fitur)
| File | Fitur |
|---|---|
| `main.js` | Titik masuk; mengimpor semua file lain |
| `core.js` | Alat bersama: `$`, `$$`, deteksi gerak/kursor, satu `requestAnimationFrame` |
| `page-transition.js` | Transisi antarhalaman |
| `navbar.js` | Navbar menyusut dan menu HP |
| `scroll-reveal.js` | Muncul saat scroll |
| `filter-pills.js` | Pil filter (aria-pressed) |
| `hero-float.js` | Hero beranda: mengisi lima foto acak per kategori (`js/hero-slides.js`: pantai, potret, kucing, makanan, suasana; murni, diuji `tests/hero-slides.test.js`), memicu slide-in (`.is-ready`), memutarnya ala coverflow tiap 4,5 dtk (`data-pos`), dan menjeda di luar layar/tab tersembunyi; statis pada reduced motion |
| `card-tilt.js` | Tilt kartu produk |
| `story.js` | Cerita sticky |
| `home-carousel.js` | Carousel galeri beranda: tiga foto (tengah besar, samping pudar), otomatis 4 dtk, tombol Jeda, tanpa panah/titik |
| `gallery-lightbox.js` | Lightbox halaman galeri |
| `guide-toc.js` | Daftar isi panduan |
| `buy-bar.js` | Bar beli menempel dan unit lain (detail kamera) |
| `intro.js` | Layar pembuka beranda |

## 4. Catatan jujur untuk dosen
- `js/app.js` dan `src/worker.js` sengaja ditulis padat (satu baris per fungsi); itu gaya bawaan proyek, belum dipisah per modul.
- Tes otomatis memakai mock; tidak membuktikan Biteship live, email masuk Inbox, atau kesiapan Production. Midtrans masih Sandbox.
- Produk dan foto yang tampil adalah demo, bukan stok nyata.
