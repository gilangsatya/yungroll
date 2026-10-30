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
│   ├── js/effects.js  ← EFEK TAMPILAN: navbar, menu, animasi scroll, 3D, carousel, intro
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
Urutan skrip di setiap halaman: `data.js` (dibuat worker, berisi data produk) → `js/app.js` → `js/effects.js`.

## 2. Fitur → file
| Fitur | File | Cari |
|---|---|---|
| Warna, font, ukuran (token desain) | `public/css/style.css` | `:root` di bagian atas |
| Navbar dan menu HP | HTML tiap halaman; gaya di `style.css`; perilaku di `js/effects.js` | `nav-inner`, "Menu HP" |
| Kartu produk, katalog, filter, urut | `js/app.js` (render) + `style.css` | `productCard`, `mountProducts`, `shopProducts` |
| Detail kamera | `js/app.js` | `productDetail` |
| Bar beli menempel dan unit lain | `js/effects.js` | "Detail kamera: bar beli" |
| Foto kondisi dan lightbox | `js/app.js` | `lightbox`, `conditionGrid` |
| Rental (informatif saja) | `js/app.js`, `src/rentals.js` | `rentalProducts` |
| Pencarian global | `js/app.js` | `global-search-input` |
| Checkout, ongkir, Midtrans Sandbox | `js/app.js` | `checkoutForm`, `/api/midtrans`, `/api/shipping/rates` |
| Layar pembuka (carousel 3D) | markup `public/index.html` (`id="intro"`), perilaku `js/effects.js`, gaya `style.css` (bagian 7m/7n) | "Layar pembuka" |
| Hero 3D beranda | `index.html`, `js/effects.js` | "Hero 3D" |
| Animasi muncul saat scroll | `js/effects.js`, `style.css` bagian 8 | "Reveal saat scroll" |
| Carousel galeri beranda | `js/effects.js` | "Galeri carousel beranda" |
| Panduan: daftar isi aktif | `js/effects.js` | "Panduan: tandai" |
| Reduced motion (aksesibilitas gerak) | `style.css` bagian 10 | `prefers-reduced-motion` |
| API publik katalog | `src/worker.js` | `/api/catalog/products` |
| Admin (login, produk, upload foto) | `src/worker.js` (`requireAdmin`), `public/admin-*.js` | `requireAdmin` |
| Pembayaran dan verifikasi nominal | `src/worker.js` | `getMidtransStatus` |
| Email receipt (Resend) | `src/core.js`, `src/worker.js` | `idempotencyKey`, `receipt_status` |
| Skema database | `migrations/0001_schema.sql` | — |

## 3. Daftar isi `js/effects.js` (urutan di file)
Transisi halaman → satu `requestAnimationFrame` bersama → navbar → menu HP → reveal scroll → pil filter → hero 3D → tilt kartu → cerita sticky → carousel beranda → lightbox galeri → daftar isi panduan → bar beli detail → layar pembuka.

## 4. Catatan jujur untuk dosen
- `js/app.js` dan `src/worker.js` sengaja ditulis padat (satu baris per fungsi); itu gaya bawaan proyek, belum dipisah per modul.
- Tes otomatis memakai mock; tidak membuktikan Biteship live, email masuk Inbox, atau kesiapan Production. Midtrans masih Sandbox.
- Produk dan foto yang tampil adalah demo, bukan stok nyata.
