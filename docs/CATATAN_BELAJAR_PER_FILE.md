# Catatan Belajar per File (YUNGROLL)

Dokumen ini untuk belajar: tiap file dijelaskan **apa tugasnya**, **alur yang perlu kamu hafal**, dan **pertanyaan yang mungkin muncul**. Isinya dibuat dari membaca source; kode proyek tidak diubah. Peta ringkas fitur ke file ada di `docs/CODE_MAP.md`.

## 0. Gambaran besar (hafalkan ini dulu)

**Teknologi:** HTML, CSS, JavaScript biasa (tanpa framework web). Backend berjalan di **Cloudflare Workers**, database **D1** (SQLite), foto di **R2**. Integrasi: Biteship (ongkir), Midtrans (bayar), Resend (email receipt), Google (login opsional), WhatsApp (tautan wa.me).

**Alur satu permintaan:**
1. Browser meminta halaman atau data.
2. `src/worker.js` menerima semua permintaan, lalu memilih jalurnya.
3. Jalur `/api/...` masuk ke `routes/api.js` (publik) atau `routes/admin.js` (admin) atau `routes/visitor.js` (akun Google).
4. Rute memakai `core.js` (validasi), `data/store.js` (database), dan `integrations/*` (layanan luar).
5. Semua respons dibungkus `security()` (header keamanan).

**Pembagian peran (pola MVC, bukan framework):**
| Peran | Di proyek |
|---|---|
| View | `public/*.html` + JavaScript browser |
| Controller | `src/routes/*.js` |
| Model | `src/data/store.js` + `src/core.js` |

**Angka yang sering ditanya:**
- Unit ditahan **15 menit** saat checkout; quote ongkir berlaku **3 menit**, sekali pakai.
- Sesi admin **8 jam**; sesi Pengunjung (Google) **14 hari**.
- Login admin dibatasi **6 percobaan per 15 menit**.
- Foto maksimal **4 MiB**, format JPG/JPEG/PNG/WebP.

---

## 1. Backend: `src/`

### `src/worker.js` (pintu masuk)
- **Tugas:** setiap permintaan lewat fungsi `fetch()`; memilih ke mana permintaan dikirim.
- **Pembagian jalur:** `/api/*` ke rute API; `/data.js` data katalog dinamis; `/admin.html` wajib sesi; `/checkout` memakai CSP khusus Midtrans; beranda memakai CSP khusus widget Follow X; `/assets/uploads/*` foto dari R2; selain itu file statis di `public/`.
- **Penting:** semua respons dibungkus `security()`.
- **Kalau ditanya:** "Kenapa satu pintu masuk?" Supaya keamanan (header, CSP) diterapkan sekali untuk semua respons.

### `src/routes/api.js` (controller publik)
- **Tugas:** endpoint yang dipakai Pengunjung.
- **Rute utama:**
  - `GET /api/catalog/products`: katalog.
  - `GET /api/areas`: cari wilayah (Biteship).
  - `POST /api/shipping/rates`: hitung ongkir dan simpan quote.
  - `POST /api/midtrans/create-checkout`: buat order dan transaksi.
  - `POST /api/midtrans/notification`: webhook Midtrans.
  - Cek status pembayaran: pembeli bertanya, server bertanya ulang ke Midtrans.
- **Alur checkout (hafalkan urutannya):**
  1. Periksa asal permintaan (`requireSameOrigin`) dan batas laju (`limit`).
  2. Tolak jika browser mengirim harga, berat, atau jumlah (itu hanya dihitung di server).
  3. Pastikan kamera Publish dan Ready, dan tidak sedang ditahan pembeli lain.
  4. Quote ongkir harus ada, belum kedaluwarsa, belum terpakai; ditandai terpakai.
  5. **Kunci stok:** order `pending` dibuat dulu secara atomik, baru transaksi Midtrans dibuat.
  6. Jika Midtrans gagal, order ditandai `failed` dan quote dilepas.
- **Kalau ditanya:** "Bagaimana mencegah dua orang membeli unit yang sama?" Jawab: order pending dibuat atomik sebelum Midtrans; unit ditahan 15 menit.

### `src/routes/admin.js` (controller admin)
- **Tugas:** semua rute `/api/admin/*`.
- **Login:** `limit` 6 kali per 15 menit, cocokkan password, buat sesi di tabel `admin_sessions` (8 jam) dan token CSRF, kirim cookie HttpOnly.
- **Aturan besi:** setelah login, **semua rute wajib sesi**; yang bukan GET wajib token CSRF juga (`requireAdmin(req, env, true)`).
- **Isi:** produk (GET/POST), unggah foto, kuis, hero, ulasan, pesanan, uji email.
- **Kalau ditanya:** "Kenapa ada CSRF?" Agar situs lain tidak bisa menyuruh browser admin yang sedang login mengubah data.

### `src/routes/visitor.js` (akun Google opsional)
- **Tugas:** `/api/auth/google/start`, `/callback`, `/api/me`, `/api/my/orders`, hapus akun.
- **Prinsip:** website tidak menyimpan password; yang disimpan hanya `google_sub`, email, nama.
- **Kalau ditanya:** "Kalau login Google gagal?" Checkout tetap bisa tanpa login.

### `src/core.js` (validasi, fungsi murni)
- **Tugas:** fungsi yang tidak menyentuh database atau jaringan, jadi mudah dites.
- **Isi:** `validateBuyer`, `validateProduct`, `validateReview`, `validateQuiz`, `validateHero`, `paymentState` (status Midtrans menjadi status internal), `escapeHTML`, template email (`receiptHTML`, `testEmailHTML`), `validWANumber`.
- **Kalau ditanya:** "Di mana validasi data?" Di `core.js`, diperiksa lagi di backend walau frontend sudah memeriksa.

### `src/data/store.js` (model data)
- **Tugas:** baca dan tulis ke D1 dan R2.
- **Fungsi kunci:** `listProducts`, `getProduct`, `updateProduct`, `validatePhotoRefs` (memastikan foto benar-benar ada di R2), `publicReviews`, `quizConfig`, `heroConfig`, `orderPublic` (bentuk order yang aman dikirim ke browser).
- **Catatan:** katalog publik hanya membaca `published=1`; detail kamera disimpan sebagai JSON di kolom `data_json`.

### `src/lib/http.js` (alat dasar)
- **Tugas:** header keamanan (CSP) lewat `security()`, pembuat respons JSON, pembaca body dengan batas ukuran, `requireSameOrigin`, dan **`limit()`** (pembatas laju).
- **`limit()`:** menghitung permintaan per IP per jendela waktu di tabel `rate_limits`; lewat batas, balas 429.
- **Kalau ditanya:** "Bagaimana mencegah spam?" `limit()`, misalnya checkout 8/menit, ongkir 18/menit, webhook 60/menit, cek status 25/menit.

### `src/lib/auth.js` (sesi)
- **Tugas:** cookie sesi, `adminSession`, `requireAdmin`, `requireVisitor`, `passwordMatches`, `sha512`.
- **Catatan:** password admin dibandingkan dengan nilai rahasia di konfigurasi server; tidak disimpan di database.

### `src/lib/google.js` (login Google)
- **Tugas:** OpenID Connect, alur authorization code.
- **Pemeriksaan:** penerbit, audiens, kedaluwarsa, nonce, dan email terverifikasi. Scope hanya `openid`, `email`, `profile`.

### `src/integrations/midtrans.js`
- **Tugas:** `createSnap` (buat transaksi), `checkAndSetPaid` (cek status).
- **Prinsip penting:** status LUNAS **tidak pernah dipercaya dari browser**. Server bertanya langsung ke Midtrans, mencocokkan order dan nominal, baru menyimpan. Begitu lunas, kamera menjadi `Sold`.
- **Mode:** Sandbox atau Production lewat `MIDTRANS_ENV`.

### `src/integrations/biteship.js`
- **Tugas:** memanggil API wilayah dan tarif; `normalizeArea` menyederhanakan data.
- **Catatan:** API key hanya ada di server.

### `src/integrations/email.js`
- **Tugas:** kirim receipt lewat Resend.
- **Anti kirim ganda (`maybeReceipt`):** order "direbut" dulu dengan `UPDATE ... WHERE receipt_status IN (...)`, baru kirim dengan **idempotency key**. Setiap percobaan dicatat di `receipt_attempts`.
- **Penting:** status bayar (`orders.status`) dan status receipt (`orders.receipt_status`) dipisah. Resend "accepted" tidak menjamin email masuk Inbox.

### `src/rentals.js` dan `src/seed-cameras.json`
- `rentals.js`: data unit rental (hanya informasi, harga contoh). Tidak ada booking.
- `seed-cameras.json`: data demo, **bukan stok nyata**.

---

## 2. Database: `migrations/`
| File | Isi |
|---|---|
| `0001_schema.sql` | cameras, orders, shipping_quotes, admin_sessions, rate_limits, receipt_attempts |
| `0002_demo_seed.sql` | data demo |
| `0003_quiz.sql` | quiz_config |
| `0004_hero.sql` | hero_config |
| `0005_visitors.sql` | visitors, visitor_sessions |
| `0006_reviews.sql` | reviews |
| `0007_review_photo.sql` | tambahan foto ulasan |

- **Catatan:** migration tidak memakai FOREIGN KEY; relasi bersifat logis lewat kolom ID.
- **CHECK penting:** harga minimal 1000; status kamera hanya `Ready/On hold/Sold`; `published` hanya 0 atau 1.

---

## 3. Frontend: `public/`

### Halaman HTML
| File | Halaman | Fitur SRS |
|---|---|---|
| `index.html` | Beranda (hero, cari, ulasan, kuis) | P-001, P-002, P-007, P-009 |
| `shop.html` | Katalog (cari, filter, urut) | P-001, P-002 |
| `camera.html` | Detail dan galeri | P-003 |
| `checkout.html` | Checkout dan status bayar | P-005, P-006 |
| `rent.html` | Informasi rental dan pengajuan | P-004, P-007 |
| `gallery.html` | Galeri hasil jepretan | P-003 |
| `guide.html` | Panduan kamera | P-008 |
| `orders.html` | My orders | P-009 |
| `admin-login.html` | Login admin | YGR-001 |
| `admin.html` | Dashboard admin | YGR-002 sampai YGR-004 |

### `public/js/app.js` (logika toko)
- Satu fungsi besar (IIFE) dengan **9 bagian bernomor**. Isinya: katalog, detail, rental, pencarian, dan **checkout Midtrans**.
- **Fungsi checkout:** `apiJson` (baca balasan server), `startPayment` (kirim data checkout), `checkStatus` (cek status pembayaran), `submit` (kirim formulir).
- **Prinsip:** harga dan total dihitung server; browser hanya menampilkan.

### File JavaScript lain
| File | Tugas |
|---|---|
| `js/orders.js` | My orders: hanya baca `/api/me` dan `/api/my/orders` |
| `js/quiz.js`, `quiz-logic.js`, `quiz-data.js` | Kuis rekomendasi; skor: +3 jika unit menghasilkan foto yang dipilih, +1 jika merek sama, +2 jika merek favorit; dihitung di browser |
| `js/rent-request.js` | Kalender tanggal, formulir, lalu pesan WhatsApp siap kirim; tidak disimpan di server |
| `js/hero-slides.js` | Memilih foto hero (murni, bisa dites) |
| `js/effects/*` | Efek tampilan saja (navbar, scroll, galeri lightbox, dan sebagainya); tidak menyentuh data |
| `admin-login.js` | Cek sesi dan kirim password |
| `admin-panel.js` | Dashboard kamera, editor produk, unggah foto, pantau pesanan |
| `admin-quiz.js`, `admin-reviews.js`, `admin-hero.js` | Editor kuis, ulasan, foto hero |

- **Keamanan frontend:** teks ulasan memakai `textContent` (bukan HTML mentah) agar tidak ada penyisipan skrip.

### `public/_headers`, `_redirects`, `css/`
- `_headers`: header keamanan untuk file statis.
- `_redirects`: pengalihan alamat.
- `css/base.css` dan `style.css`: tampilan (desain Apple-clean V4/V5).

---

## 4. Tes: `tests/` (20 file, `node --test`)
- **Jenis:** memakai **mock**, jadi tidak membuktikan Biteship, Midtrans, Resend live, atau transaksi uang sungguhan.
- **Kelompok:**
  - Validasi dan logika murni: `core.test.js`, `quiz-logic.test.js`, `hero-slides.test.js`.
  - Alur backend: `admin-catalog-flow`, `email-flow`, `receipt-trigger`, `stock-lock`, `paid-popup`, `reviews`, `visitor-login`, `quiz-admin`, `hero-admin`.
  - Keamanan: `security.test.js`, `x-trust.test.js`.
  - Kontrak tampilan: `v3-contract`, `v4-contract`, `ui-tidy-contract`.
  - Worker: `worker.mock.test.js`.
- **Hasil terakhir:** `npm run check` exit 0 dan `npm test` 130 dari 130 lulus (mock).

---

## 5. Konfigurasi dan alat
| File | Catatan |
|---|---|
| `wrangler.jsonc` | Nama worker `yungroll-test`, titik masuk `src/worker.js`, binding `DB` (D1) dan `PHOTOS` (R2) |
| `package.json` | Perintah: `dev`, `deploy`, `db:local`, `db:remote`, `check`, `test` |
| `.dev.vars.example` | Contoh nama variabel; **jangan pernah menyebut atau menyalin isi rahasia** |
| `scripts/check-syntax.mjs` | `npm run check`: memeriksa semua berkas JS |
| `scripts/local-config.mjs` | `config:init` dan `config:check` |
| `scripts/gambar-*.mjs`, `bangun-srs-*.py` | Pembuat gambar dan dokumen SRS (alat tugas kuliah, bukan bagian website) |

**Variabel rahasia (hanya nama):** `ADMIN_PASSWORD`, `MIDTRANS_ENV` dan kunci Midtrans, `BITESHIP_API_KEY`, kunci Resend, konfigurasi Google. Isi tidak pernah masuk repository.

---

## 6. Cara belajar (urutan yang disarankan)
1. Baca bagian 0 sampai hafal alurnya.
2. Telusuri **satu fitur dari ujung ke ujung:** klik Bayar di `checkout.html`, ke `app.js` (`submit`), ke `routes/api.js` (`create-checkout`), ke `store.js` dan `midtrans.js`, ke database.
3. Ulangi untuk: login admin, kirim receipt, login Google.
4. Latihan lisan memakai `docs/BANK_PERTANYAAN_DOSEN.md`.
