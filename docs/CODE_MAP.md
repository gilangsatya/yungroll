# Code Map — Di mana kodenya? (untuk presentasi)

Peta ini menjawab "fitur X kodenya di file mana?". Kolom "Cari" berisi kata kunci yang bisa dicari di editor (Ctrl+Shift+F), jadi tidak bergantung pada nomor baris. Untuk menjelaskan **alur** dan menjawab pertanyaan dosen, baca `docs/PANDUAN_PENJELASAN_KODE.md`.

## 1. Struktur singkat
```
YUNGROLL/
├── public/                  ← yang dilihat pengunjung (frontend, tanpa build)
│   ├── *.html               ← halaman: index, shop, camera, checkout, rent, gallery, guide
│   ├── css/base.css         ← reset minimal
│   ├── css/style.css        ← desain "Flash Diary": token warna/ukuran di :root, lalu bagian bernomor
│   ├── js/app.js            ← LOGIKA toko, 9 bagian bernomor (katalog, detail, rental, checkout, ...)
│   ├── js/quiz*.js          ← kuis rekomendasi (tampilan, skor, data contoh)
│   ├── js/rent-request.js   ← kalender dan pengajuan rental lewat WhatsApp
│   ├── js/effects/          ← EFEK TAMPILAN, satu berkas satu fitur (lihat bagian 3)
│   ├── admin*.html/js/css   ← panel admin (terpisah dari desain publik)
│   └── assets/              ← gambar dan font
├── src/                     ← backend (Cloudflare Worker), dipecah per tanggung jawab
│   ├── worker.js            ← TITIK MASUK: mengarahkan setiap permintaan, memasang header keamanan
│   ├── routes/api.js        ← rute /api/* untuk pengunjung (katalog, ongkir, checkout, webhook)
│   ├── routes/admin.js      ← rute /api/admin/* (login, produk, unggah, kuis, email, order)
│   ├── lib/http.js          ← alat dasar: CSP, respons JSON, readJSON, limit (rate limit)
│   ├── lib/auth.js          ← sesi admin, cookie, CSRF, password
│   ├── integrations/midtrans.js  ← pembayaran: buat transaksi dan verifikasi status
│   ├── integrations/biteship.js  ← ongkos kirim
│   ├── integrations/email.js     ← receipt lewat Resend (anti-ganda)
│   ├── data/store.js        ← akses D1/R2: produk, kuis, pengecekan foto
│   ├── core.js              ← fungsi murni: validasi, status bayar, template email
│   └── rentals.js           ← data rental (informatif)
├── migrations/              ← skema database D1 (0001 skema, 0002 data demo, 0003 kuis)
├── scripts/                 ← check-syntax.mjs (npm run check), local-config.mjs
├── tests/                   ← tes otomatis (node:test, memakai mock)
└── docs/                    ← dokumen (arsip lama di docs/archive/)
```
Urutan skrip di setiap halaman: `data.js` (dibuat worker, berisi data produk) → `js/app.js` → `js/effects/main.js` (ES module, tanpa build).

**Aturan ketergantungan backend** (supaya tidak berputar): `worker.js` → `routes/api.js` → `routes/admin.js` → `integrations/*` dan `data/store.js` → `lib/*` → `core.js`. Modul di bawah tidak boleh mengimpor modul di atasnya.

## 2. Fitur → file
| Fitur | File | Cari |
|---|---|---|
| Warna, font, ukuran (token desain) | `public/css/style.css` | `:root` di bagian atas |
| Navbar dan menu HP | HTML tiap halaman; gaya `style.css` bagian 7; perilaku `js/effects/navbar.js` + `js/app.js` bagian 2 | `nav-inner`, "NAVBAR" |
| Kartu produk, katalog, filter, urut | `js/app.js` bagian 4 + `style.css` bagian 10 dan 11 | `productCard`, `mountProducts`, `state-label` |
| Detail kamera | `js/app.js` bagian 7 | `productDetail` |
| Bar beli menempel dan unit lain | `js/effects/buy-bar.js` | "Detail kamera: bar beli" |
| Foto kondisi dan lightbox | `js/app.js` bagian 7 | `lightbox`, `conditionGrid` |
| Rental (informatif saja) | `js/app.js` bagian 6, `src/rentals.js`, `js/rent-request.js` | `rentalProducts`, `wa.me` |
| Pencarian global | `js/app.js` bagian 3 | `global-search-input` |
| Checkout, ongkir, Midtrans Sandbox (browser) | `js/app.js` bagian 8 | `checkoutForm`, `startPayment` |
| Checkout (server): wajib login, hitung total, kunci quote, buat transaksi | `src/routes/api.js`; data pesanan/quote di OrderModel `src/data/store.js` | `requireVisitor`, `create-checkout`, `useQuote`, `createOrder` |
| Verifikasi lunas ke Midtrans | `getMidtransStatus` di `src/integrations/midtrans.js`; alurnya `checkAndSetPaid` di `src/routes/pembayaran.js`; status disimpan `updatePayment` (store.js) | `checkAndSetPaid`, `updatePayment` |
| Kuis pemilihan kamera | `js/quiz.js` (tampilan), `js/quiz-logic.js` (skor), `js/quiz-data.js` (contoh); admin: `admin-quiz.js`, rute `/api/admin/quiz` di `routes/admin.js`, `validateQuiz` di `core.js` | `recommend`, `YR_QUIZ` |
| Hero beranda (lima foto acak, melayang, berputar) | `index.html`, `style.css` bagian 12, `js/effects/hero-float.js`, `js/hero-slides.js` | `v3-hero-float`, `pickHeroPhotos` |
| Header keamanan + CSP (semua respons) | `security()`, `PAGE_CSP`, `CHECKOUT_CSP`, `API_CSP` di `src/lib/http.js`; dipasang di `src/worker.js`; aset statis: `public/_headers` | `tests/security.test.js` |
| Font host sendiri | `public/assets/fonts/*.woff2`, `@font-face` di awal `css/style.css` | `font-src 'self'` |
| Body JSON + rate limit | `readJSON` dan `limit()` di `src/lib/http.js` | `MAX_JSON` |
| Robots | `public/robots.txt`, `X-Robots-Tag` untuk `/admin*` dan `/api/*` | `noindex` |
| Animasi muncul saat scroll | `js/effects/scroll-reveal.js`, `style.css` bagian 20 | "Reveal saat scroll" |
| Galeri (carousel beranda dan tembok galeri) | data `galleryPhotos` di `js/app.js` bagian 5; `public/assets/photos/`; `js/effects/home-carousel.js`, `gallery-lightbox.js` | `galleryPhotos` |
| Panduan: daftar isi aktif | `js/effects/guide-toc.js` | "Panduan: tandai" |
| Reduced motion | `style.css` bagian 22 | `prefers-reduced-motion` |
| API katalog publik | `src/routes/api.js` | `/api/catalog/products` |
| Admin: login, sesi, CSRF | `src/lib/auth.js`, `src/routes/admin.js` | `requireAdmin`, `adminSession` |
| Admin: produk, unggah foto | `src/routes/admin.js`, `src/data/store.js`, `public/admin-panel.js` | `/api/admin/upload`, `validImage` |
| Email receipt (Resend) | `sendResend` di `src/integrations/email.js`; alur anti-ganda `sendReceipt` di `src/routes/pembayaran.js`; status di `claimReceipt`/`updateReceipt` (store.js); template di `src/core.js` | `idempotencyKey`, `receipt_status`, `receiptHTML` |
| Skema database | `migrations/0001_schema.sql` | — |
| Tes kontrak tampilan | `tests/v3-contract.test.js`, `tests/v4-contract.test.js` | `test(` |
| Tes keamanan | `tests/security.test.js` (membaca semua modul `src/`) | `test(` |

## 3. Isi folder `public/js/effects/` (satu file satu fitur)
| File | Fitur |
|---|---|
| `main.js` | Titik masuk; mengimpor semua file lain |
| `core.js` | Alat bersama: `$`, `$$`, deteksi gerak/kursor, satu `requestAnimationFrame` |
| `page-transition.js` | Meredam error transisi antarhalaman |
| `navbar.js` | Bilah navbar (garis bawah saat scroll) dan menu HP layar penuh |
| `scroll-reveal.js` | Muncul saat scroll |
| `slide-in.js` | Foto dan kartu masuk dari samping |
| `filter-pills.js` | Pil filter (aria-pressed) |
| `hero-float.js` | Hero beranda: lima foto acak per kategori (`js/hero-slides.js`), slide-in lalu berputar tiap 4,5 dtk, dijeda di luar layar |
| `card-tilt.js` | Tilt kartu produk (hanya kursor halus) |
| `home-carousel.js` | Carousel galeri beranda, otomatis 4 dtk, tombol Jeda |
| `gallery-lightbox.js` | Lightbox halaman galeri |
| `guide-toc.js` | Daftar isi panduan |
| `buy-bar.js` | Bar beli menempel dan unit lain (detail kamera) |

## 4. Catatan jujur
- Seluruh JS (`src/`, `public/js`, admin, `tests/`) diformat Prettier (5 Nov 2026): satu pernyataan per baris, aturan di `.prettierrc.json`. Tes yang membaca teks sumber (security, paid-popup, v4-contract, dll.) sudah disesuaikan pada pola teksnya. HTML dan CSS sengaja tidak diformat ulang karena tes kontrak membaca markup/CSS apa adanya. Setiap modul dan fungsi tetap diberi komentar penjelas bahasa Indonesia.
- `js/app.js` masih satu berkas (IIFE) karena bagian-bagiannya berbagi variabel dan dijaga tes teks. Ia dibagi 9 bagian bernomor "=====".
- Tes otomatis memakai mock; tidak membuktikan Biteship live, email masuk Inbox, atau kesiapan Production. Midtrans masih Sandbox.
- Produk dan foto yang tampil adalah demo, bukan stok nyata.
