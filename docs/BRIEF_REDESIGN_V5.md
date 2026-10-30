# BRIEF V5: hero dua panel, galeri carousel, katalog sama rata, keamanan, ringkas, responsif

Untuk dijalankan di Claude Code (Opus 5.5). Baca `CLAUDE.md` dulu, lalu dokumen ini. Branch `redesign-v4` (commit terakhir `ce2a803`). Buat tag `pre-v5` sebelum mulai, kerjakan berurutan, commit per tahap, catat di `docs/V5_PROGRESS.md`, lalu berhenti dan laporkan (format di bagian 9).

## 0. Aturan yang tidak boleh dilanggar
- Semua aturan `CLAUDE.md` berlaku (rahasia, Midtrans Sandbox, rental informatif, YGR-001..009, `<script src="data.js">` tetap, rute tulis admin `requireAdmin(req, env, true)`, `security()` dan `limit()` dipertahankan).
- Dilarang membaca atau mencetak `.dev.vars`, `.env`, `.wrangler/state`. Nomor WhatsApp admin: pemilik mengganti sendiri `YUNGROLL_WA_NUMBER` (lokal dan `wrangler secret put`), jangan disentuh.
- Tanpa plugin atau dependency baru. Tanpa gradient, blur, backdrop-filter, bayangan UI (dijaga `tests/v3-contract.test.js`). Gerak hanya `transform/translate/rotate/opacity`, satu rAF bersama (`js/effects/core.js`), wajib mati pada `prefers-reduced-motion`.
- Tanpa klaim baru yang tak didukung data (garansi, "sudah dites", dll).
- Jangan deploy, push, atau menjalankan perintah ke DB remote/Cloudflare. Pemilik yang menjalankan `npm run deploy`, `db:remote`, dan `secret put`.
- Tes mock tidak membuktikan layanan live. Laporkan persis apa yang dijalankan dan hasilnya.

## 1. Keadaan sekarang (fakta)
- Desain: Apple-clean + pita hitam sebagai pemisah, judul Instrument Serif, isi Inter, aksen merah `--accent` hanya untuk CTA utama dan fokus. Aksen kuning DIBATALKAN pemilik; latar titik DIBATALKAN.
- Header: brand kiri, Catalog/Rental/Gallery/Guide dan cari kanan, label Inggris. Headline Inggris + sub Indonesia di semua halaman.
- Pembuka `js/quiz.js`: "Which result do you like?" (10 foto tanpa keterangan, slide kiri/kanan) → rekomendasi → "Continue to home". Tombol "Get a recommendation" ada di halaman katalog. Data foto: `js/quiz-data.js` (pemetaan masih contoh) atau admin.
- Filter merek + warna (tanpa pil status). Field `color` di admin. Unit online belum berwarna (isi lewat admin).
- Rental: kalender → formulir → tautan WhatsApp (`js/rent-request.js`, `window.YR_WA` dari `/data.js`).
- Efek: `js/effects/*.js` diimpor semua oleh `main.js` (dijaga tes). `slide-in.js` menggeser foto dari samping.
- Foto: `public/assets/photos/hasil-01..24.jpeg` (24 foto pemilik, diperkecil ≤1280px; manifes baru di `docs/photos-manifest-v5.json`). SUDAH terpasang acak (seed tetap, data uji): galeri 24 foto (`galleryPhotos` di `app.js`), carousel beranda 5 foto, pemilih kuis 10 foto, `shots` 8 unit seed (3 foto per unit, setiap foto tepat satu unit). Unit di DB online perlu `docs/update-demo-shots.sql` (pemilik menjalankan `--remote`). Panel carousel hero baru (2.1) harus memakai foto/unit yang sama. Isi foto: orang, kucing, makanan, pemandangan; tandai sebagai contoh/data uji.
- Tes: `npm test` 77/77 (mock). Server dev bisa jatuh ke port 8788 bila 8787 terpakai.

## 2. Revisi desain (kerjakan sesuai urutan)

### 2.1 Hero (beranda) dirombak jadi dua panel
- Hapus baris "Foto 4 sisi tiap unit · Contoh hasil jepretan · Satu unit, satu pemilik" (`.v3-hero-usp`, markup, CSS).
- Kiri: eyebrow, headline "Photos with character." (rata kiri, bukan tengah), deskripsi baru: **"Menyediakan kurasi digicam terbaik, sesuaikan dengan preferensimu!"** (rapikan tanda baca dan kapitalisasi), lalu satu CTA "Browse collection".
- CTA lebih pop: lebih besar (≥60px), bobot 700, panah `→` dengan geser kecil saat hover, kontras merah tegas, tetap tanpa bayangan. Hanya SATU CTA merah di hero.
- Kanan: panel carousel otomatis yang berputar sendiri, tidak interaktif (tanpa tombol/tautan/tab stop, `aria-hidden="true"`, `inert`). Isi bergantian: kartu unit berstatus Ready dari `window.YR_PRODUCTS` (foto besar, merek+model, harga) dan contoh hasil foto (`shots`) milik unit yang sama. Logika murni di modul baru (mis. `effects/hero-carousel.js`, diimpor `main.js`): ambil unit Ready, bila kosong pakai aset demo yang sudah ada (`assets/cameras/*`). Geser horizontal halus lalu ganti tiap ~4,5 dtk, dijeda saat tab tersembunyi atau di luar layar (IntersectionObserver + `visibilitychange`), statis pada reduced motion (tampilkan satu kartu pertama).
- Foto produk besar dan rata tengah di panel; hilangkan tiga kamera mengambang lama (`.v3-hero-panel`, `hero-3d.js` bila tak terpakai lagi; hapus kode matinya).
- Mobile: bertumpuk (copy dulu, carousel di bawah, tinggi terbatas ≤ 56svh); desktop ≥960px dua kolom, hero muat satu layar (pakai `svh`).
- Catatan jujur: aset ilustrasi demo tetap diberi keterangan "Ilustrasi · aset demo, bukan stok" kecil.

### 2.2 Seksi "Photos with a story" (galeri beranda)
- Pita hitam dipadatkan: padding vertikal ≤ 56px desktop, ≤ 40px HP; sub-judul sejajar judul di satu baris.
- Carousel 3 foto: satu besar di tengah, dua di kiri-kanan lebih kecil dan memudar (opacity ~.45, skala ~.8), semuanya otomatis (interval sedang ~4 dtk, transisi ~900ms), tanpa tombol panah/titik. Jeda saat di luar layar/tab tersembunyi; reduced motion: tiga foto statis.
- Di bawahnya tombol berkotak dan tegas **"Explore more gallery"** (ke `gallery.html`), mengikuti gaya CTA baru (varian ghost putih di pita hitam atau putih solid).
- Foto diambil dari `galleryPhotos`/`carouselPick` di `js/app.js` (sudah ada); jaga width/height agar tanpa layout shift.

### 2.3 Katalog (dan kartu produk di beranda, `productCard` di `js/app.js`)
- Semua foto kamera rata tengah dan sejajar: kotak foto seragam (aspect-ratio tetap), `object-fit:contain`, `object-position:center`, nama/harga/status seragam sejajar antarkartu (tinggi blok teks sama).
- Status berbahasa Inggris: **Ready / On hold / Sold** (ganti "TERSEDIA/TERJUAL/ON HOLD"), lebih tegas: badge di pojok kiri-atas foto atau baris status tebal dengan titik warna; kontras ≥ 4,5:1. Pertahankan atribut `data-status` dan label aksesibel.
- Tambah tombol kecil **"View details"** berkotak (outline 2px, radius penuh, 40–44px tinggi, bobot 600, panah kecil) per kartu menuju `camera.html?id=…`. Foto dan nama tetap bisa diklik; hindari tautan ganda yang membingungkan pembaca layar (satu tautan utama, tombol `aria-label` "View details: {merek} {model}" atau jadikan tombol itu tautan utama dan foto `aria-hidden`/`tabindex=-1`).
- Sesuaikan `tests/v4-contract.test.js` (template kartu dan label status berubah).

### 2.4 Kepadatan seluruh situs
- Seksi "From first look to first shot" (How it works) dan seksi lain dipadatkan: kurangi padding (`--section` dasar 56–64px desktop, 40px HP), rapatkan jarak kepala seksi, kurangi tinggi cerita sticky bila berlebihan, jangan memangkas konten/fitur. Putuskan per seksi dengan ukuran terukur (catat sebelum/sesudah tinggi halaman beranda pada 1440 dan 390px).

## 3. Keamanan (sederhana tapi penting, tanpa plugin)
Audit dulu `src/worker.js` (`security()`, `limit()`, `requireAdmin`, CSP di rute aset, cookie sesi, unggah foto, webhook), lalu perbaiki yang kurang. Daftar minimum:
1. **Header di SEMUA respons** (API, aset, 404, redirect), bukan hanya halaman: `Strict-Transport-Security: max-age=31536000; includeSubDomains`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` (tambah `payment=(self)` hanya bila perlu Snap), `Cross-Origin-Opener-Policy: same-origin`, `X-Frame-Options: DENY`, CSP.
2. **CSP ketat**: hapus `'unsafe-inline'` dari `style-src` bila memungkinkan (cari `style=` inline di HTML/JS template; pindah ke kelas CSS; `element.style.setProperty` aman). **Verifikasi dulu**: halaman memuat Google Fonts (`fonts.googleapis.com`/`gstatic`). Idealnya **host sendiri** font (Inter, DM Mono, Instrument Serif → `public/assets/fonts/*.woff2`, `@font-face`, `font-display:swap`, preload satu font kritis), lalu hapus semua domain pihak ketiga dari CSP, kecuali Midtrans Snap yang hanya di `checkout.html` (`script-src`, `frame-src`, `connect-src` ke `app.sandbox.midtrans.com`; periksa dokumentasi Snap lama sebelum menyempitkan, jangan merusak checkout Sandbox).
3. **Admin**: semua rute tulis memakai `requireAdmin(req, env, true)` (sesi + CSRF + same-origin) — audit satu per satu dengan tes. Cookie sesi `HttpOnly; Secure; SameSite=Strict; Path=/`. Login: rate limit + penundaan setelah gagal, perbandingan sandi waktu-konstan, pesan galat generik, kebijakan sandi min 14 karakter tetap. Header `X-Robots-Tag: noindex, nofollow` pada `/admin*` dan `/api/admin/*`; tambah `robots.txt` (Disallow admin) dan `<meta name="robots" content="noindex">` di halaman admin.
4. **Input/unggahan**: batasi ukuran body JSON (mis. 64 KiB) dan wajib `content-type: application/json` pada API tulis; unggah foto: maks 4 MiB, JPG/JPEG/PNG/WebP, validasi **magic bytes** (bukan hanya ekstensi/MIME), nama kunci R2 disanitasi, tolak SVG dan HTML. Validasi panjang/tipe semua field (termasuk `color`, `quiz`).
5. **Publik**: `limit()` pada semua rute publik yang menulis atau memanggil layanan luar (checkout, ongkir, area). `/data.js` tetap meloloskan `<` (sudah `<`); `window.YR_WA` hanya nomor valid. CORS: tanpa wildcard. Galat 5xx tanpa detail internal.
6. **Webhook Midtrans**: pertahankan verifikasi signature SHA-512 dan verifikasi nominal/status server-to-server (`getMidtransStatus`).
7. **Repo/konfigurasi**: pastikan `.gitignore` memuat `.dev.vars`, `.env`, `.wrangler/`, `node_modules/`; pindai riwayat/berkas untuk pola rahasia (`SB-Mid-server-…`, `re_…`, token Biteship) tanpa mencetak nilainya; `npm audit` (laporkan saja). `wrangler.jsonc`: pertimbangkan mematikan `workers_dev`/`preview_urls` bila domain kustom dipakai (tanya pemilik).
8. **`.well-known/security.txt`** sederhana (kontak) opsional; tanya pemilik email kontaknya, jangan mengarang.
9. **Tes baru** (`tests/security.test.js`): header ada di API/aset/404; tulis admin tanpa CSRF/sesi → 401/403; body terlalu besar → 413; unggah SVG/berkas palsu ditolak; `/admin*` ber-noindex; CSP tidak memuat `unsafe-inline`/`unsafe-eval` (bila berhasil) dan tidak memuat domain font setelah font di-host sendiri.

## 4. Ringkaskan proyek tanpa memangkas fitur
Ukur dulu (`wc -c`), putuskan dengan bukti (grep referensi), jangan hapus yang masih dipakai. Target: `public/css` total turun ≥ 25% tanpa perubahan tampilan.
- **CSS**: buang aturan mati (`.intro-*` lama, `.wordmark-star`, `.v3-hero-panel` bila hero diganti, aturan `base.css` yang sudah ditimpa `style.css`); lipat blok tambalan "7q–7x" ke aturan aslinya; gabungkan selektor kembar. Pertimbangkan memindahkan yang masih dipakai dari `base.css` ke `style.css` lalu menghapus `base.css` (perbarui tes urutan CSS dan semua `<link>`). Bandingkan screenshot sebelum/sesudah di 390/768/1440px untuk 7 halaman publik + admin.
- **JS**: hapus modul/ekspor tak terpakai (`effects/*.js` yang tak dipakai, kode mati di `app.js`), tetap satu rAF bersama. Jangan memformat ulang `worker.js` (gaya padat satu baris per fungsi).
- **Aset**: audit `public/assets` — hapus yang tidak direferensikan (cek `grep` di html/js/css/seed/sql/tes): kandidat `hero-canon-cutout.png`, `product-*-float/reference`, `photo-*.svg` demo kuis lama, `camera-angle-placeholder.svg`. Kompres gambar besar (foto `photos/hasil-*.jpeg` ≤ ~200 KB tiap berkas bila bisa tanpa terlihat turun kualitas, kualitas tetap tajam); tetap JPG/PNG/WebP.
- **Halaman**: `flash.html` (Flash Editorial lama) — cek referensi; bila hanya sisa, usulkan pengarsipan ke `docs/archive/` dan tanyakan pemilik sebelum menghapus.
- **Dokumen**: gabungkan `V3_PROGRESS.md` + `V4_PROGRESS.md` menjadi ringkasan ≤ 120 baris (`docs/PROGRESS_SUMMARY.md`) dan pindahkan aslinya ke `docs/archive/`; pindahkan `BRIEF_REDESIGN_V3_2.md`, `BRIEF_REDESIGN_V4.md` ke `archive`. Perbarui `CLAUDE.md` (status, struktur, jumlah tes, daftar dokumen), `CURRENT_SNAPSHOT.md`, `CODE_MAP.md`, `DECISION_LOG.md` (keputusan baru: tanpa kuning, tanpa titik, hero dua panel, kartu sama rata, keamanan).
- **Tes**: tes tetap hijau; tes yang mengunci markup lama diperbarui, bukan dihapus.

## 5. Responsif web dan mobile (wajib lulus)
- Uji di lebar **360, 390, 430, 768, 1024, 1280, 1440** (dan landscape HP 844×390). Tidak boleh ada scroll horizontal (`documentElement.scrollWidth <= innerWidth`) di 7 halaman publik, admin, dan saat kuis terbuka.
- Target sentuh ≥ 44px; input 16px (cegah zoom iOS); gunakan `svh/dvh` bukan `vh` untuk elemen layar penuh (pembuka, menu HP); hormati `env(safe-area-inset-*)` pada bar bawah (kuis, buy-bar).
- Hero: bertumpuk di bawah 960px; carousel panel kanan tidak melebihi viewport; teks tidak terpotong pada 200% zoom.
- Katalog: 1 kolom ≤ 479px bila kartu terlalu sempit, 2 kolom 480–959px, 3 kolom ≥ 960px; kartu dan tombol "View details" tetap terbaca di 360px.
- Rental: kalender dan formulir bertumpuk di HP, sel hari ≥ 44px; checkout dan form admin tetap bisa dipakai di HP.
- Navigasi HP: menu penuh layar (sudah ada) tetap fokus-trap dan bisa ditutup Esc; kapsul navbar tidak menutupi judul.
- `prefers-reduced-motion`: semua carousel/animasi baru statis. Fokus keyboard terlihat di semua tombol baru.
- Cara uji: browser pane (`mcp__Claude_Browser__resize_window`, preset mobile/tablet/desktop + ukuran kustom), ukur dengan JS (`scrollWidth`, tinggi seksi, target sentuh). Catatan: pane tersembunyi tidak memajukan timeline animasi — verifikasi keadaan awal/akhir lewat `document.getAnimations().forEach(a=>a.finish())` dan jujur melaporkan bahwa gerak belum terlihat langsung.

## 6. Hal yang harus diperiksa pemilik (jangan dikerjakan sendiri)
- Ganti `YUNGROLL_WA_NUMBER` ke `6281932595060` di `.dev.vars` dan `npx wrangler secret put YUNGROLL_WA_NUMBER`.
- `ADMIN_PASSWORD`, kunci Midtrans Sandbox (`SB-Mid-…`), Biteship, Resend dipasang sebagai secret online. Isi warna unit lewat admin (atau minta SQL `UPDATE`). Deploy: `npm run deploy`.
- Foto kuis/galeri memuat orang: pastikan orangnya setuju tampil publik.

## 7. Jebakan yang pernah terjadi (hindari)
- Shell/Edit menghilangkan backslash saat menulis regex lewat heredoc, dan `String.replace` mengubah `$$` menjadi `$` (pernah mematikan `scroll-reveal.js` dan seluruh `effects/main.js`). Tulis berkas dengan alat Write/Edit, jangan `replace` dengan string yang berisi `$$`; tes penjaga sudah ada di `v4-contract.test.js`.
- `node --test tests/` tidak jalan di sini; pakai `npm test`. Server dev jatuh ke port 8788 bila 8787 dipakai.
- Peramban/pane menyimpan cache modul dan CSS: pakai `fetch(url,{cache:'reload'})` lalu muat ulang saat memeriksa.
- DB lokal bisa belum dimigrasi (`/data.js` 500): `npm run db:local`, `npm run seed:local`, lalu publikasikan unit demo lokal dengan `npx wrangler d1 execute yungroll-test-db --local --file=docs/publish-demo-units.sql`.
- Jangan menyalakan dua pita hitam berdampingan; footer sudah hitam.

## 8. Urutan kerja dan commit
1. Tag `pre-v5`, ukur kondisi awal (ukuran berkas, tinggi halaman, tes).
2. Hero dua panel + CTA (2.1) → commit.
3. Galeri beranda + katalog/kartu (2.2, 2.3) → commit.
4. Keamanan (3) + tes → commit.
5. Peringkasan (4) → commit terpisah per jenis (CSS, JS, aset, dokumen) agar mudah dikembalikan.
6. Kepadatan dan responsif (2.4, 5) di seluruh halaman → commit.
7. Dokumen (`V5_PROGRESS.md`, `CLAUDE.md`, snapshot) → commit.
Trailer commit: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## 9. Kriteria selesai dan laporan
- `npm run check` exit 0 dan `npm test` hijau (laporkan jumlah), tanpa fitur yang hilang (YGR-001..009, checkout, admin, kuis, rental, filter, receipt).
- Tidak ada scroll horizontal pada semua lebar uji; target sentuh ≥ 44px; kontras teks ≥ 4,5:1.
- Header keamanan terukur pada API, aset, 404; CSP tanpa `unsafe-inline` bila berhasil (atau alasan tertulis bila tidak).
- Ukuran: `public/css` turun ≥ 25%, aset tak terpakai terhapus, jumlah dokumen aktif berkurang; angka sebelum/sesudah dilaporkan.
- Laporan akhir (bahasa Indonesia ringkas): fakta (yang dijalankan + hasil), yang belum terbukti (HP fisik, gerak animasi di pane tersembunyi, layanan live), keputusan yang butuh pemilik, dan daftar tindakan manual pemilik (bagian 6). Jangan mengklaim siap Production.
