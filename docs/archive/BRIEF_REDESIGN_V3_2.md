# Brief Final Redesign YUNGROLL v3.2 — Apple-Inspired Premium UI

**Menggantikan** `BRIEF_REDESIGN_V3.md` dan `BRIEF_REDESIGN_V3_1.md`. Satu kali jalan, tanpa gerbang persetujuan, tanpa pertanyaan untuk detail visual rutin. Baca `CLAUDE.md` dulu. Teks tampilan dan komentar kode: Indonesia.

## 0. Keputusan yang sudah final (jangan ditanyakan ulang)
| Hal | Keputusan |
|---|---|
| Arah visual | **Apple-clean** jadi prioritas utama: bersih, presisi, product-focused. Referensi kualitas, bukan tiruan. Elemen Flash Editorial lama (hero merah, serif, kartu pastel) **tidak wajib** dipertahankan |
| Identitas YUNGROLL | Lewat wordmark, fotografi digicam, aksen merah bata terbatas, konten, dan karakter editorial modern (label mono kecil, nomor unit) |
| Palet | Dominan putih/off-white, charcoal, abu-abu. Merah bata hanya aksen. **Dilarang:** gradient, glassmorphism/blur, pastel multiwarna |
| Tipografi | **Inter** (Google Fonts, 400/500/600/700) untuk judul dan isi, fallback `-apple-system, system-ui`. **DM Mono** hanya untuk label kecil (ID unit, nomor langkah). Tanpa serif. Hapus Playfair dan Space Grotesk dari halaman publik bila tak terpakai |
| Library | **Vanilla** HTML/CSS/JS. Tanpa GSAP, tanpa dependency baru |
| Skill | Pakai **UI Pro Max** (offline, `python "$HOME/.claude/skills/ui-ux-pro-max/scripts/search.py" ...`). Skill 21st hanya dibaca sebagai referensi pola. **Dilarang** menjalankan `21st`, `npx @21st-dev/cli`, atau MCP 21st (butuh login/API key, menulis `.21st/design.json`) |
| Gerbang persetujuan | **Tidak ada.** Selesaikan semua tahap berurutan, commit per tahap |
| Dibuang | intro/loader, kursor kustom, tombol magnetik, marquee, penghitung angka, progress bar scroll, navbar yang sembunyi saat scroll, gerak dekoratif lain |

## 1. Batasan mutlak
Fitur, backend, database, checkout (Midtrans **Sandbox**), Biteship, Resend, autentikasi, dan YGR-001 sampai YGR-009 **tidak berubah**. Rental tetap informatif (tanpa kalender/booking). Jangan mengarang produk, foto, stok, harga, rating, testimoni, atau hasil penjualan. Produk demo bukan stok nyata.
**Dilarang disentuh:** `src/`, `migrations/`, `wrangler.jsonc`, `scripts/`, `package.json`, `public/admin*` (admin-login.html, admin.html, admin-login.js, admin-panel.js/css), `.dev.vars`, `.env*`, `.wrangler/`. Jangan membaca atau mencetak rahasia. `git diff --stat` harus membuktikan ini.
**Boleh diubah:** `public/*.html` (kecuali admin), `public/js/app.js` (hanya template tampilan; jangan ganti nama class/ID), CSS dan JS publik, `public/assets/` (hanya menambah/mengoptimalkan), `docs/`, `CLAUDE.md`, `tests/` (menambah; tidak boleh melemahkan).

## 2. Fakta yang sudah terbukti (jangan diaudit ulang dari nol)
- Branch: `master` (64c1bae), `redesign-interaktif` (tree bersih setelah brief di-commit). Baseline: `npm run check` lolos, `npm test` 51 lulus.
- 7 halaman publik + `flash.html` memuat `data.js` yang **tidak ada** (404 bawaan sumber). Hapus tag-nya.
- Wordmark di `index.html` menaut ke `flash.html`; **bandingkan** `flash.html` dengan `index.html`. Bila duplikat, arahkan tautan ke `index.html` dan tetap pertahankan `flash.html` agar tidak 404, bergaya v3.
- Aset foto: `product-{canon,sony,nikon,fuji}-float.png` (≈450x300) dan `hero-canon-cutout.png` (1200x573, 532KB). Sudutnya transparan tetapi 52-68% piksel opak: **terdapat bingkai/matte putih yang menyatu di gambar**. Latar halaman dan panggung produk harus sama persis dengan warna matte supaya menyatu. Ukur warna matte dengan canvas, jadikan token (`--matte`), jangan menebak.
- Foto unggahan admin (JPG/PNG/WebP bebas) dirender `js/app.js` di `.item-art`/`.detail-visual`: beri perlakuan sama (`object-fit: contain`, latar `--matte`, padding).
- Katalog hanya berisi 1 unit demo. Uji pola multi-unit dengan data tiruan **hanya di browser** (DevTools/JS), bukan database. Jangan mengarang stok di tampilan nyata.
- Kontrak tes (wajib tetap lulus): setiap `<button>` punya `type`; tombol menu `aria-controls="mainNav"` dan `data-mobile-toggle=""` di index, shop, rent, gallery, guide, camera, checkout; `rental-manual-note` di index dan rent; tanpa `homeCalendar`, `rentalCalendar`, `data-cal-*`, `makeCalendar`, `simulatedBooked`; ada `#rentalAvailability` di `js/app.js`; teks "aset galeri saat ini masih berupa demo" (gallery) dan "aset demo; bukan hasil jepretan aktual unit ini" (camera); tanpa `</img>` di index; `js/app.js` memuat pemeriksaan 4*1024*1024, `URL.createObjectURL`, dan tidak memuat label RESOLUSI/MEMORY/KATEGORI.
- `js/app.js` merender class dan memakai ID berikut; **jangan diganti namanya** (boleh tambah class): `item-card item-art card-data card-foot card-kicker card-zoom state-label detail-visual detail-info detail-price status-detail condition-photo sample-photo photo-open rental-card shipping-option outline-link pill-dark`; ID: `homeProducts homeSearch homeSort homeCount homeEmpty homeGalleryImage homeGalleryIndex productDetail conditionGrid mainNav lightbox lightboxImage lightboxCount global-search-input global-suggestions checkoutForm checkoutProduct areaSearch areaList areaStatus getRates payWithMidtrans paymentStatus checkPaymentStatus midtransRedirectFallback advancedFilters moreFilters galleryWall rentalProducts` dan lainnya. Daftar penuh: `grep -o "\$('#[A-Za-z0-9_-]*')" public/js/app.js | sort -u`.
- Asset statis Wrangler dapat di-cache: hard reload saat menilai CSS.

## 3. Token desain (solid, di `:root`)
```
--bg:#FFFFFF  --surface:#F5F5F7  --surface-2:#E8E8ED  --line:#D2D2D7
--ink:#1D1D1F  --muted:#6E6E73  --dark:#1D1D1F  --on-dark:#F5F5F7  --on-dark-muted:#A1A1A6
--accent:#B5412F (kontras ≈5,6:1 di putih)  --accent-ink:#FFFFFF  --matte:(ukur dari PNG)
--radius:20px  --radius-sm:12px  --ease:cubic-bezier(.2,.8,.2,1)
```
Aturan: tidak ada warna tetap di luar token; aksen merah hanya untuk CTA utama, fokus, status penting, dan satu elemen tanda per seksi. Status unit: Tersedia (teks ink + titik hijau gelap `#1E6B3A`), On hold (ambar gelap `#8A5A00`), Terjual (abu). Kontras teks ≥4,5:1 (verifikasi dengan skrip). Seksi berselang-seling `--bg` dan `--surface`; **maksimal dua pita `--dark`** (cerita beranda dan footer). Kedalaman: whitespace, garis 1px, blok warna datar. **Tanpa bayangan UI.** Satu-satunya bayangan: `filter: drop-shadow` lembut satu lapis pada foto produk (bayangan kontak realistis, bukan hiasan).

## 4. Tipografi dan layout
Skala (mobile-first, `clamp`): hero `clamp(44px,8vw,112px)` bobot 600, tracking `-0.04em`, line-height 1,02; seksi `clamp(32px,4.6vw,64px)`; isi 17px/1,5 (HP 16px); label mono 11px kapital tracking `.08em`. Grid 12 kolom, lebar maks 1280px, gutter 24px, jarak antar seksi `clamp(72px,10vw,140px)`. Komposisi asimetris terarah: teks dan produk berbeda bobot (mis. 5/7 kolom), produk besar, banyak ruang kosong; hindari deretan kartu identik (variasikan ukuran: satu kartu unggulan besar + sisanya kecil bila ≥3 unit). Breakpoint `min-width` 640/960/1280. Target sentuh ≥44px.

## 5. Spesifikasi motion
**Prinsip:** setiap gerak harus memberi informasi atau kedalaman. Hanya `transform` dan `opacity`. Satu `requestAnimationFrame` bersama. Efek pointer hanya di `(hover:hover) and (pointer:fine)`. Durasi 150-250ms (kontrol), 500-800ms (reveal). `prefers-reduced-motion`: matikan tilt, parallax, sticky, autoplay, dan transisi halaman; tampilkan keadaan akhir.
**P0 (wajib)**
1. **Hero 3D:** digicam besar di tengah, 3 lapis kedalaman (kamera utama, kamera sekunder lebih kecil/buram-tidak, kartu foto sampel) dengan `perspective`, `translateZ`, dan tilt mengikuti kursor (maks 10°, easing halus). Masuk satu kali ≤700ms (fade + naik 24px, bertahap). Di HP/tanpa kursor: parallax ringan mengikuti scroll atau statis. Tanpa WebGL. Gambar hero dengan `fetchpriority="high"`, `width/height` eksplisit.
2. **Scroll reveal:** IntersectionObserver, fade + naik 24px, stagger 60ms, sekali jalan.
3. **Hover/fokus/aktif semua kontrol:** tombol (tekan: skala .98), tautan (garis bawah tumbuh), kartu (garis berubah ke ink, foto naik 6px), ikon (putar/geser fungsional). Fokus: outline 3px `--accent`, offset 3px.
4. **Navbar:** sticky, latar solid `--bg` 1px garis bawah, menyusut 72→56px setelah scroll 40px, menu HP lembar penuh dengan `aria-expanded` dan penutup Esc.
**P1**
5. **Kartu produk dan foto detail:** tilt 3D maks 8°, foto menonjol `translateZ`.
6. **Cerita sticky 4 langkah** (teks yang ada di `index.html`, jangan menambah klaim) di pita `--dark`; di layar ≤640px jadi daftar statis tanpa sticky.
7. **Galeri interaktif** (`#homeGalleryImage`, `#homeGalleryIndex`, `data-gallery-prev/next` tetap): carousel otomatis 6 detik, jeda saat hover/fokus/tab tersembunyi/di luar layar, tombol Jeda/Putar (`type="button"`), titik indikator, swipe, loop, `aria-roledescription="carousel"`, `aria-live` `off` saat berputar dan `polite` saat dijeda; mati bila reduced motion. Halaman `gallery.html`: grid masonry dengan lightbox (yang sudah ada) dan tombol keyboard. Teks "aset demo" tetap terlihat.
8. **Detail kamera:** galeri foto kondisi (4) dengan lightbox, thumbnail yang bisa difokus keyboard, harga dan status jelas, CTA satu.
**P2**
9. **Transisi halaman:** `@view-transition{navigation:auto}` + `::view-transition-*` fade 200ms; fallback tanpa efek.

## 6. Halaman (semua publik, konsisten)
`index.html` hero → pernyataan produk (3 fakta ringkas) → katalog ringkas (`#homeSearch`, `#homeSort`, filter status, `#homeProducts`, `#homeEmpty`) → cerita sticky → galeri carousel → rental teaser (`rental-manual-note`) → panduan → footer. `shop.html`, `camera.html`, `rent.html`, `gallery.html`, `guide.html` (daftar isi menempel di desktop), `checkout.html` (**hanya gaya**: ID, urutan langkah, alur tidak berubah; tampilkan loading/error/success state jelas), `flash.html` (lihat bagian 2). Admin tidak dimuat v3.
**Salinan teks (Indonesia, faktual, singkat; boleh dirapikan, tanpa klaim baru):** hero label "DIGICAM PILIHAN"; H1 "Foto dengan karakter."; sub "Digicam bekas yang dikurasi, dengan foto kondisi lengkap untuk setiap unit."; CTA "Lihat katalog" dan "Lihat rental". Hindari klise ("pengalaman terbaik", "solusi", "revolusioner"), superlatif, dan angka yang tidak ada di data.

## 7. Struktur berkas
`public/css/style.css` (token, dasar, komponen, halaman), `public/js/effects.js` (modul per fitur, aman bila elemen tidak ada, tanpa error konsol). Muat di semua halaman publik setelah `css/base.css`; di akhir hapus `v2.css`, `motion.css`, `motion.js`, bersihkan gradient di `css/base.css`, dan hapus aturan tema lama yang jelas tak terpakai hanya bila dibuktikan tak dipakai 8 halaman publik. Tanpa `style=` inline baru.

## 8. Urutan kerja (satu rangkaian, commit per tahap di `redesign-v3`)
0. `git tag pre-v3` (di HEAD saat mulai); `git switch -c redesign-v3`; jalankan `npm run check` dan `npm test` (baseline); audit ringkas file yang disentuh dengan grep/outline (jangan membaca ulang file besar penuh); ukur warna matte aset; hapus `data.js`.
1. Token, dasar, tombol, form, fokus, navbar, footer, pita gelap.
2. Beranda (hero 3D, pernyataan, katalog ringkas, cerita, galeri, rental, panduan).
3. Katalog + detail kamera (+ pola multi-unit diuji dengan data tiruan di browser).
4. Rental, galeri, panduan, `flash.html`.
5. Checkout (gaya).
6. Bersihkan lapisan lama, perbarui `docs/UI_UX_BASELINE.md` (arah Apple-clean menggantikan Flash Editorial atas keputusan pemilik) dan `docs/DECISION_LOG.md`, `CLAUDE.md` seperlunya.
Setiap akhir tahap: `npm run check`, `npm test`, `node --check` JS baru, commit. Jangan berhenti menunggu persetujuan.

## 9. Pengujian wajib sebelum menyatakan selesai
Browser pane di 375, 768, 1024, 1440 untuk setiap halaman publik: tanpa scroll horizontal; tanpa error konsol baru; fokus keyboard terlihat dan urutannya logis; kontras ≥4,5:1 (skrip); emulasi reduced motion mematikan efek; hard reload; admin tidak berubah (bandingkan sebelum/sesudah). Alur fungsional: cari, filter, urut, buka detail, lightbox, menu HP, carousel (jeda/lanjut/keyboard), checkout sampai tombol bayar Sandbox tampil dan status error/loading terlihat. Pemeriksaan otomatis: `grep -riE gradient public/*.css public/*.html` kosong; `grep -riE "backdrop-filter|blur\(" public/*.css` hanya muncul pada `drop-shadow` produk; `git diff --stat master... -- src migrations wrangler.jsonc scripts package.json public/admin*` kosong.

## 10. Kriteria selesai
1. `npm run check` lolos; `npm test` ≥51 lulus; tidak ada tes dilemahkan.
2. Semua pemeriksaan otomatis bagian 9 lolos; tanpa gradient, tanpa blur UI.
3. Semua halaman publik konsisten bergaya Apple-clean; hero 3D, hover, reveal, transisi, dan galeri interaktif bekerja dan mati rapi saat reduced motion.
4. Fitur dan alur Sandbox tetap seperti sebelumnya; file terlarang tak berubah.
5. Tidak ada klaim Production-ready; semua yang belum diuji disebut jujur (mis. perangkat HP asli, Safari/Firefox).

## 11. Rollback
Satu commit per tahap: `git revert <commit>`. Kembali ke sebelum redesign: `git switch redesign-interaktif` (tag `pre-v3` menandai titik awal, yaitu HEAD saat Opus mulai). `git reset --hard` hanya atas perintah pemilik. Jangan `push --force`, jangan merge ke `master` tanpa persetujuan.

## 12. Pelaporan (setelah selesai, lalu berhenti)
(a) Ringkasan perubahan per tahap dan commit. (b) Hasil tes aktual: perintah dan keluaran ringkas, angka lulus/gagal. (c) Hal yang belum diuji atau diketahui kurang. (d) **Rekomendasi lanjutan terpisah**, tidak diimplementasikan tanpa persetujuan. Tidak ada laporan "selesai" tanpa bukti bagian 9.

## 13. Risiko yang diterima pemilik
Tanpa gerbang visual, pemilik baru menilai tampilan di akhir; sebelumnya gaya Apple-clean pernah ditolak. Mitigasi: commit per tahap, tag `pre-v3`, dan pengujian visual wajib di 4 lebar. Bila hasil tak cocok, rollback ke `redesign-interaktif` tanpa kehilangan apa pun.
