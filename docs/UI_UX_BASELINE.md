# UI/UX BASELINE --- YUNGROLL

## Usulan "Flash Diary" (branch `redesign-claude`, belum disetujui)

Dibuat atas permintaan pemilik (2026-11-01) sebagai versi alternatif; branch
`redesign-v4` tidak berubah. Rollback: `git switch redesign-v4` (tag
`pre-ui-claude`), atau tag `pre-redesign-claude` untuk versi dengan perbaikan
UX kecil saja. Bila disetujui, aturan di bawah menggantikan bagian V3/V4.

-   **Mobile-first sungguhan:** aturan dasar untuk HP (bertumpuk), layar lebar
    lewat `min-width` 640/720/960px. Komposisi desktop yang dikecilkan di HP
    (V5, huruf sampai 10px) dihapus; huruf minimal 12px, area sentuh 44px,
    kolom form 16px/52px.
-   **Token:** latar `--bg #FFFFFF`, `--paper #F7F6F2` (seksi selang-seling),
    `--stage #F1F1F1` (panggung foto produk, `mix-blend-mode:multiply`),
    `--ink #141414`, `--muted #66645D`, aksen oranye "flash" `--accent #C2410C`
    (teks putih 5,2:1), `--flash #FF8A3D` hanya dekoratif di latar gelap.
-   **Motif:** titik REC oranye pada `.eyebrow` dan wordmark, label DM Mono
    ala cap tanggal digicam, judul Instrument Serif besar.
-   **Navigasi:** bilah putih menempel (bukan kapsul melayang), garis bawah
    muncul setelah scroll; menu HP lembar penuh dengan tautan serif besar.
-   **Kartu produk:** seluruh kartu bisa diklik (tautan "View details" diberi
    `::after` penuh), status berupa pil putih bertitik warna.
-   **Pita gelap dikurangi:** kepala halaman dalam terang; gelap hanya untuk
    galeri beranda, kartu rental, dan footer.
-   **Filter HP:** cari + urut/filter sebaris, pil merek dan warna masing-masing
    satu baris yang bisa digeser.
-   Tetap dilarang: gradient, blur, bayangan. `base.css` kini reset minimal.
-   **Admin dan email ikut selaras:** `admin-panel.css` ditulis ulang dengan
    token dan font host sendiri yang sama (impor Google Fonts lama yang
    diblokir CSP dihapus); login dan backstage mobile-first, editor layar
    penuh di HP. Email receipt/uji: lihat `docs/WEBSITE_CODE_HANDOFF.md`.
-   **Panah:** ↗ hanya untuk tautan keluar situs atau tab baru; navigasi
    internal →, lompat di halaman ↓, aksi tanpa panah (publik dan admin).
-   Bukti uji: `npm run check` exit 0, `npm test` 94/94 (mock); kontrak CSS di
    `tests/v4-contract.test.js` diperbarui ke desain ini.

## Arah visual v3: Apple-clean (branch `redesign-v3`)

Atas keputusan pemilik (brief `docs/archive/BRIEF_REDESIGN_V3_2.md`), arah
**Apple-clean** menggantikan Flash Editorial untuk halaman publik.
Penilaian visual akhir masih menunggu pemilik; `master` tetap Flash
Editorial sampai merge disetujui. Rollback: tag `pre-v3`. Progres dan
bukti uji: `docs/PROGRESS_SUMMARY.md`.

-   **Berkas:** `public/css/style.css` (token, dasar, komponen, halaman) dan
    `public/js/effects/` (modul per fitur, aman bila elemen tidak ada), dimuat
    setelah `css/base.css` di 8 halaman publik. Body publik:
    `class="v3" data-theme="v3"`. Admin tidak memuat v3.
-   **Token (solid, di `:root`):** `--bg #FFFFFF`, `--surface #F5F5F7`,
    `--surface-2 #E8E8ED`, `--line #D2D2D7`, `--ink #1D1D1F`,
    `--muted #6E6E73`, `--muted-strong #515154`, `--dark #1D1D1F`,
    `--on-dark #F5F5F7`, `--on-dark-muted #A1A1A6`, `--accent #B5412F`,
    `--matte #F1F1F1` (diukur dari bingkai PNG produk). Status: Tersedia
    `--ok #1E6B3A`, On hold `--hold #8A5A00`, Terjual `--sold`. Tidak
    ada warna tetap di luar token.
-   **Aksen merah bata** hanya untuk CTA utama, fokus, status penting,
    dan satu elemen tanda per seksi. Maksimal dua pita `--dark` per
    halaman (beranda: cerita + footer).
-   **Tipografi:** Inter 400–700 untuk judul dan isi; DM Mono hanya
    untuk label kecil (ID unit, nomor langkah). Tanpa serif.
-   **Panggung produk** memakai `--matte` agar bingkai terang PNG
    `product-*-float` menyatu. `filter: drop-shadow` hanya pada
    `hero-canon-cutout.png`. Foto di panggung diposisikan absolut agar
    foto unggahan berproporsi apa pun tidak merusak rasio kotak.
-   **Teks di atas `--matte`** memakai `--ink` atau `--muted-strong`
    (`--muted` di atas matte hanya 4,49:1).
-   **Dilarang:** gradient, glassmorphism/blur, pastel multiwarna,
    bayangan UI, kursor kustom, marquee, loader, penghitung angka.
-   **Gerak:** hanya `transform`/`opacity` (termasuk properti
    `translate`), satu `requestAnimationFrame` bersama, efek pointer
    hanya `(hover:hover) and (pointer:fine)`, kontrol 150–250 ms, reveal
    500–800 ms. `prefers-reduced-motion` mematikan tilt, parallax,
    sticky cerita, putar otomatis carousel, reveal, dan transisi
    halaman.
-   **Kontrak yang tetap:** ID dan nama class yang dirender `js/app.js`,
    `data-*` kontrol, `#rentalAvailability`, `rental-manual-note`, teks
    "aset demo" di galeri dan detail, dan tag `data.js` (rute dinamis
    worker).

## Penyesuaian V4 (branch `redesign-v4`, tag `pre-v4`)

Keputusan pemilik di `docs/archive/BRIEF_REDESIGN_V4.md`: Apple-clean tetap fondasi,
latar putih polos, aksen terbatas dari Nothing (navbar kapsul, katalog tanpa
kartu) dan butter.video (objek produk jadi bintang hero). Aturan v3 di atas
tetap berlaku kecuali yang diganti berikut. Bukti uji: `docs/PROGRESS_SUMMARY.md`.

-   **Merek:** `yungroll` huruf kecil di semua tampilan; label mono kapital
    (eyebrow) dibiarkan.
-   **Navbar:** kapsul melayang di tengah atas (jarak 12px, lebar
    `min(100% - 24px, 720px)`, tinggi 60px, border 1px `--line`, latar
    `--bg`, radius penuh, tanpa blur/bayangan). Urutan: menu (HP) atau
    tautan (desktop) di kiri, wordmark di tengah, cari di kanan; urutan DOM
    sama dengan urutan visual. Menyusut saat scroll hanya naik 6px.
-   **Hero beranda:** tiga kamera besar dengan susunan sama dengan carousel
    layar pembuka (tengah paling depan, sisi miring ke belakang), di latar
    putih, tanpa kotak/border, dipotong 3:2 agar mengisi bingkai, tidak bisa
    digeser. Gerak: mengambang `translate` ±6px (periode
    7 s) plus tilt kursor 5°/3°; tidak boleh ditambah intensitasnya.
-   **Katalog dan rental:** tanpa kotak, border, atau latar abu; foto di atas
    putih dalam kotak `aspect-ratio` dengan foto absolut; nama dan harga kecil
    di bawah; status berupa teks mono kecil bertitik warna (Tersedia `--ok`,
    On hold `--hold`, Terjual teks `--muted` + titik `--sold`). Hover hanya
    untuk kursor halus (foto naik 3px). Akibatnya foto produk harus berlatar
    putih atau transparan; PNG `product-*-float` berbingkai abu tidak cocok
    untuk katalog.
-   **`--matte`** kini hanya dipakai di panggung yang masih memuat PNG
    berbingkai (detail kamera, cerita, teaser rental, pencarian, kuis).
-   **Gerak tetap halus:** tilt kartu maks 2°, tilt hero 5°/3°, reveal 12px,
    hero mengambang ±6px. Reduced motion mematikan semuanya.

## Baseline sebelumnya (master)

-   Nama arah visual: **Flash Editorial**.
-   Source baseline awal yang dipilih:
    `YUNGROLL_Flash_Editorial_v9_1_Clean.zip`; kemudian diteruskan ke
    source code v10.4.3.
-   Pertahankan identitas visual, layout, warna, tipografi, ritme
    editorial, dan komposisi yang sudah dipilih. Revisi terbaru tidak
    mengizinkan redesign total.
-   Pengguna pernah meminta alternatif modern clean ala Apple kepada
    Claude, tetapi hasil yang muncul terlalu jadul/kartun dan ditolak.
    Redesign alternatif dari ChatGPT juga ditolak. Jangan menganggap
    alternatif tersebut sebagai baseline final.
-   Perbaiki UX secara terukur dan spesifik; minta persetujuan sebelum
    mengubah arah visual besar.

## Prinsip

-   Distinctive, not generic; interactive, not gimmicky; design with
    intention.
-   Hindari gradient ungu-biru asal, glassmorphism, shadow berlebihan,
    kumpulan kartu identik, hero template, ikon dekoratif, copy
    marketing klise, dan animasi yang tidak menambah manfaat.
-   Foto kamera dan foto kondisi aktual lebih penting daripada ilustrasi
    generik. Placeholder wajib jelas sebagai demo; jangan klaim foto
    hasil jepretan asli jika bukan.
-   Mobile-first, responsif, aksesibel, kontras baik, keyboard/focus
    states, reduced motion.
-   Tombol, filter, navigasi, form, loading/empty/error/success states
    harus fungsional.
-   Jangan mengarang stok, harga, testimoni, rating, kondisi unit, atau
    ketersediaan rental.

## Product editor v10.4.3

Form yang dipilih: 1. Merek. 2. Model / Unit. 3. Harga jual dalam
IDR/Rp. 4. Status. 5. Deskripsi kondisi lengkap. 6. Foto cover, foto
kondisi, dan hasil jepretan.

Tidak perlu field kategori, memory card, resolusi, atau LCD. Deskripsi
kondisi dipakai untuk menjelaskan kondisi lensa, LCD, flash, tombol,
minus, kelengkapan, dan kondisi aktual lain.

Preview foto harus muncul setelah file dipilih. Batas 4 MiB per file.
Format JPG/JPEG, PNG, WebP; HEIC perlu konversi. Preview lokal belum
berarti file sudah diunggah; upload baru terjadi setelah Simpan.
