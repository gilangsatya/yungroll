# Brief Final Redesign YUNGROLL v3.1 (siap dijalankan Opus sekali)

Menggantikan `docs/BRIEF_REDESIGN_V3.md`. Baca juga `CLAUDE.md` dan `docs/UI_UX_BASELINE.md`. Teks tampilan dan komentar: Indonesia.
Label: **[TERBUKTI]** diperiksa di repo/browser · **[ASUMSI]** belum diverifikasi · **[REKOMENDASI]** keputusan default yang ditetapkan.

---
# BAGIAN A. HASIL AUDIT (masalah → alasan → keputusan)

| # | Masalah | Alasan / bukti | Keputusan |
|---|---|---|---|
| A1 | File `Pasted markdown.md` tidak ada | [TERBUKTI] tidak ditemukan di folder proyek, Downloads, Documents. Yang diaudit: `docs/BRIEF_REDESIGN_V3.md` | Brief ini menggantikannya |
| A2 | **Konflik dengan `UI_UX_BASELINE.md`**: baseline menyatakan "tidak mengizinkan redesign total", dan Apple-clean serta redesign ChatGPT pernah **ditolak** (terlalu jadul/kartun) | [TERBUKTI] teks baseline. Sesi ini pemilik memutuskan merombak, tetapi tidak menyebut baseline dicabut | Instruksi terbaru pemilik berlaku, **dengan syarat**: pertahankan unsur Flash Editorial (serif display Playfair, label mono, judul hero besar "FLASH BACK.", foto kamera berbingkai putih bergaya foto cetak, ritme editorial). Ada **gerbang persetujuan** setelah tahap 2. Setelah disetujui, perbarui `UI_UX_BASELINE.md` |
| A3 | Kriteria "tanpa gradient" tidak bisa lulus | [TERBUKTI] `grep gradient`: `designs.css` 2 titik (legacy), `motion.css` 1, `v2.css` 6 | Ganti ke warna solid di `designs.css`; `motion.css`/`v2.css` digantikan v3 lalu dihapus. Kriteria: `grep -riE gradient public/*.css public/*.html` kosong |
| A4 | **Aset "cutout" bukan cutout murni** | [TERBUKTI] PNG `product-*-float` dan `hero-canon-cutout`: sudut transparan tapi 52-68% piksel opak, dan terlihat berbingkai putih di browser. [ASUMSI] bingkai putih memang bagian gambar | Jadikan **identitas**: perlakukan sebagai "foto cetak" putih (sedikit miring, bingkai tegas). Foto unggahan admin (JPG/PNG/WebP sembarang) diberi perlakuan sama: latar putih, padding, `object-fit: contain`. Tidak butuh foto baru |
| A5 | **Katalog hanya 1 unit** | [TERBUKTI] `#shopProducts` berisi 1 kartu. Carousel produk, grid "tidak monoton", dan efek stagger tidak bisa dinilai dengan 1 item | Carousel produk hanya aktif bila ≥3 unit; di bawah itu tampil statis. Uji dengan data tiruan **hanya di browser** (jangan ubah DB, jangan mengarang stok) |
| A6 | **Skill 21st tidak bisa dipakai tanpa persetujuan** (koreksi atas brief v3.0) | [TERBUKTI] `21st-ui-explore/build/review` memanggil `21st init`, `21st search`, `21st generate` (CLI butuh login/API key, menulis `.21st/design.json`) | **Jangan** menjalankan perintah `21st`. Pakai **UI Pro Max** (terbukti jalan offline, Python lokal) dan baca teks skill 21st hanya sebagai referensi pola. Komponen React/shadcn tidak diimpor |
| A7 | GSAP vs vanilla | [TERBUKTI] `CLAUDE.md` mengatur vanilla; semua efek yang dibutuhkan bisa dengan CSS + IntersectionObserver + rAF; `motion-framer` terpasang tapi untuk React | **Tanpa GSAP.** Vanilla |
| A8 | `data.js` dipanggil di 7 halaman tapi file tidak ada | [TERBUKTI] 404 di konsol, bawaan sumber | Hapus tag `<script src="data.js">` (langkah 0). Aman: tidak ada tes yang memeriksanya |
| A9 | Kontrak tes membatasi markup | [TERBUKTI] tes membaca `index.html`, `camera.html`, `gallery.html`, `site.js`. Wajib: `<button type>`, `aria-controls="mainNav" data-mobile-toggle=""` di 7 halaman, `rental-manual-note`, tanpa `homeCalendar/rentalCalendar/data-cal-*`, teks "aset galeri saat ini masih berupa demo" dan "aset demo; bukan hasil jepretan aktual unit ini", `#rentalAvailability`, tanpa `</img>` | Pertahankan semuanya. Tes boleh ditambah, tidak boleh dilemahkan |
| A10 | `site.js` merender markup dengan class/ID tertentu | [TERBUKTI] class: `item-card item-art card-data card-foot card-kicker card-zoom state-label detail-visual detail-info detail-price status-detail condition-photo sample-photo photo-open rental-card shipping-option outline-link pill-dark` dan puluhan ID (`homeProducts`, `homeSearch`, `homeSort`, `productDetail`, `conditionGrid`, `payWithMidtrans`, `paymentStatus`, `checkPaymentStatus`, `midtransRedirectFallback`, `lightbox*`, dll.) | Jangan ganti nama. Tambah class baru saja. Mengubah template di `site.js` hanya bila perlu, dan tes diperbarui bersamaan |
| A11 | Breakpoint tidak konsisten | [TERBUKTI] `designs.css` memakai 1100/800/620; `CLAUDE.md` lama menyebut 860/480 | v3 mobile-first dengan `min-width` 640/960/1280. Uji di 375, 768, 1024, 1440 |
| A12 | Cerita sticky memakai tinggi 420svh | [TERBUKTI] dibuat di tahap 1 | Pertahankan di desktop; di HP ≤640px jadikan daftar statis (tanpa sticky) |
| A13 | Beban aset | [TERBUKTI] `hero-canon-cutout.png` 532KB; `public/assets` 1,1MB; `designs.css` 64KB (banyak tema mati: archive, daydream, bold, pop) | Preload gambar hero, `width/height` eksplisit, lazy di bawah lipatan. Jangan menghapus tema mati kecuali yang jelas tak terpakai di 7 halaman publik, dan hanya setelah tes visual |
| A14 | Branch | [TERBUKTI] `master` 64c1bae, `redesign-interaktif` a96b766 (bukan `main`). Working tree bersih | Buat branch `redesign-v3` dari `redesign-interaktif`, tag `pre-v3` di a96b766 |
| A15 | Admin berbagi aset dengan situs | [ASUMSI] `admin-panel.css` terpisah, tapi `designs.css` mungkin ikut dimuat | Admin dan checkout tidak boleh berubah perilaku. Uji visual admin sebelum dan sesudah; v3 tidak dimuat di `admin*.html` |

## Penilaian animasi (perlu atau berlebihan?)
| Efek | Putusan | Alasan |
|---|---|---|
| Fokus, hover, umpan balik tombol, status form | **WAJIB** | Fungsional |
| Reveal saat scroll (fade + naik 24px) | **WAJIB** | Struktur bacaan, murah |
| Hero 3D digicam mengikuti kursor | **WAJIB** | Identitas brand (permintaan pemilik) |
| Masuk hero (≤700ms) | **WAJIB** | Menggantikan intro/loader |
| Cerita sticky 4 langkah | **PRIORITAS 2** | Sudah ada, menjelaskan alur beli/rental |
| Carousel otomatis galeri | **PRIORITAS 2** | Permintaan pemilik; aset demo 5 gambar tersedia |
| Transisi halaman (View Transitions) | **PRIORITAS 3** | Progressive enhancement, fallback tanpa efek |
| Navbar kompak saat scroll | **PRIORITAS 2** | Fungsional |
| **Intro/loader layar penuh** | **DIBUANG** | Menunda konten, mengganggu pengunjung ulang |
| **Kursor kustom** | **DIBUANG** | Aksesibilitas, gimmick, tidak ada manfaat |
| **Tombol magnetik** | **DIBUANG** | Dekoratif |
| **Marquee** | **DIBUANG** (default) | Dekoratif; teks harus fakta (tidak boleh klaim fiktif) |
| **Penghitung angka** | **DIBUANG** | Data nyata hanya 1 unit; terlihat konyol |
| **Progress bar scroll** | **DIBUANG** | Tidak ada manfaat |
| **Navbar sembunyi saat scroll turun** | **DIBUANG** | Menyulitkan akses menu |

## Keputusan terbuka yang ditetapkan
GSAP: **tidak** · Kursor kustom: **tidak** · Cutout: **tidak butuh** (bingkai putih = gaya foto cetak) · Marquee: **tidak** · Teks cerita: **pakai teks sekarang** (4 langkah di `index.html`; jangan menambah klaim) · Bayangan: **tidak ada bayangan blur**; kedalaman dari garis 1px, blok warna solid, dan jarak · Carousel autoplay: **galeri saja**, 6 detik, jeda saat hover/fokus/tab tersembunyi, tombol Jeda/Putar, mati total saat reduced motion · Navbar: **sticky kompak, latar solid (tanpa blur)**, menu HP berupa lembar penuh.

---
# BAGIAN B. BRIEF FINAL

## 1. Tujuan dan batasan
Tingkatkan UI/UX dan frontend YUNGROLL ke kualitas bersih, premium, minimalis (whitespace luas, tipografi kuat), tetap berkarakter **YUNGROLL/Flash Editorial** (lihat A2). **Tanpa gradient. Tanpa glassmorphism.** Fitur, backend, database, checkout (Midtrans **Sandbox**), Biteship, Resend, autentikasi, dan YGR-001 sampai YGR-009 **tidak berubah**. Rental tetap informatif. Produk demo bukan stok. Jangan mengarang stok, harga, testimoni, rating.
**Dilarang disentuh:** `src/worker.js`, `src/core.js`, `src/rentals.js`, `migrations/`, `wrangler.jsonc`, `package.json` (kecuali tidak perlu), `public/admin*`, `scripts/`, `.dev.vars`, `.env*`, `.wrangler/`. Jangan menambah dependency. Jangan menjalankan `21st` (A6).

## 2. Palet dan token (solid)
`--paper #FBF3EC` · `--white #FFFAF5` · `--peach #F6E3D8` · `--ink #3A2A2A` · `--muted #8A6F6A` · `--accent #B94A3F` · `--butter #F7D9A0` · `--sage #CFE0C8` · `--lilac #E0D5EE`. Semua di `:root`; tidak ada warna tetap di luar token. Kontras teks ≥4.5:1 (cek dengan skrip). Hero: blok solid `--accent` dengan teks `--white` (kontras ≈4.9:1). Seksi berganti latar solid (paper, peach, butter, ink).

## 3. Tipografi dan layout
Display: Playfair Display (sudah dimuat). Isi: DM Sans. Label: DM Mono. Hapus Space Grotesk bila tak terpakai. Skala: hero `clamp(56px,11vw,168px)`, seksi `clamp(34px,5vw,72px)`, isi 16px/1,5. Lebar maks 1320px; jarak seksi `clamp(64px,9vw,128px)`. Komposisi asimetris dan bervariasi, bukan deretan kartu seragam. Kartu: garis 1px, radius 24px. Target sentuh ≥44px.

## 4. Spesifikasi motion (urut prioritas)
**P0.** (a) Reveal scroll via IntersectionObserver, stagger 70ms. (b) Hover/fokus/aktif semua kontrol (150-250ms; transform dan opacity saja). (c) Hero: digicam berbingkai putih dengan kedalaman berlapis; miring 3D mengikuti kursor (maks 14°); masuk ≤700ms; fallback statis. (d) `prefers-reduced-motion`: matikan semua gerak non-esensial, tampilkan keadaan akhir. (e) Efek pointer hanya di `(hover:hover)`.
**P1.** Kartu produk miring 3D (maks 10°) dan foto detail; cerita sticky (desktop saja); navbar kompak saat scroll >80px; carousel galeri (lihat bagian terbuka). Satu `requestAnimationFrame` bersama.
**P2.** View Transitions antar halaman (`@view-transition{navigation:auto}`), fallback tanpa efek.
Dilarang: intro/loader, kursor kustom, tombol magnetik, marquee, penghitung, progress bar, navbar sembunyi, animasi `width/height/top/left`.

## 5. Carousel galeri (spesifikasi)
Elemen: `#homeGalleryImage` dan `#homeGalleryIndex` yang ada tetap; tombol `data-gallery-prev/next` tetap. Tambah: autoplay 6s, jeda saat hover/fokus/tab tersembunyi/di luar layar, tombol Jeda/Putar (type="button"), titik indikator, swipe, loop, `aria-roledescription="carousel"`, `aria-live="off"` saat autoplay dan `polite` saat dijeda. Tidak autoplay bila reduced motion. Teks "aset galeri saat ini masih berupa demo" tetap terlihat.

## 6. Urutan implementasi (commit per tahap, branch `redesign-v3`)
0. `git tag pre-v3 a96b766`; `git switch -c redesign-v3`; jalankan `npm run check` dan `npm test` (baseline: 51 lulus). Hapus tag `data.js`. Audit singkat file yang akan disentuh.
1. Token + komponen dasar (`public/v3.css`, `public/v3.js`): warna, tipografi, tombol, input, fokus, navbar, footer. Hilangkan gradient di `designs.css`.
2. Beranda: hero 3D, cerita, katalog ringkas, galeri carousel, rental teaser, panduan. **GERBANG:** berhenti, tunjukkan tangkapan layar 375/768/1440, tunggu persetujuan pemilik.
3. Katalog dan detail kamera (kartu, lightbox, galeri kondisi).
4. Rental, galeri, panduan.
5. Checkout: **hanya gaya**; ID, urutan, dan alur tidak berubah; status loading/error/success terlihat jelas.
6. Bersihkan: hapus `v2.css`, `motion.css`, `motion.js` setelah tidak dirujuk; perbarui `UI_UX_BASELINE.md` dan `CLAUDE.md` seperlunya; tes akhir.
Prinsip: patch kecil, reusable, mobile-first, tanpa rewrite proyek.

## 7. Pengujian
Setiap tahap: `npm run check`, `npm test`, `node --check` pada JS baru. Browser pane di 375, 768, 1024, 1440: tidak ada scroll horizontal, fokus keyboard terlihat, kontras ≥4.5:1, reduced motion (emulasi) mematikan efek, tidak ada error konsol baru, halaman admin tidak berubah. Uji alur: cari, filter, detail, lightbox, checkout sampai tombol bayar Sandbox, menu HP. Cache: hard reload saat menilai CSS (aset statis Wrangler bisa memakai cache lama). Laporkan apa yang dijalankan dan hasil sebenarnya; yang tidak sempat diuji disebut.

## 8. Kriteria selesai
1. `npm run check` lolos; `npm test` ≥51 lulus, tidak ada tes dilemahkan.
2. `grep -riE gradient public/*.css public/*.html` tidak menemukan apa pun.
3. Tidak ada scroll horizontal di 375px; semua target sentuh ≥44px.
4. Semua efek P0 dan P1 bekerja dan mati rapi saat reduced motion; carousel punya kontrol Jeda.
5. Fitur belanja, pencarian, filter, galeri, lightbox, dan checkout Sandbox bekerja seperti sebelumnya; file terlarang (bagian 1) tidak berubah (`git diff --stat` membuktikan).
6. Unsur Flash Editorial tetap terlihat (A2) dan pemilik menyetujui gerbang tahap 2.

## 9. Rollback
Tiap tahap satu commit. Batalkan tahap: `git revert <commit>`. Batalkan semuanya: `git switch redesign-interaktif` (atau `git reset --hard pre-v3` hanya atas perintah pemilik). Branch `master` tidak disentuh. Jangan `push --force`, jangan merge tanpa persetujuan.

## 10. Pelaporan
Setelah selesai berhenti dan laporkan terpisah: (a) perubahan per tahap, (b) hasil tes aktual (perintah dan keluaran ringkas), (c) hal yang belum diuji, (d) **rekomendasi lanjutan** (tidak diimplementasikan tanpa persetujuan).
