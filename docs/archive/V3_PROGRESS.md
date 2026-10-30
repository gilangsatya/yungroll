# Progres Redesign v3.2 (Apple-clean)

Catatan singkat per tahap agar pekerjaan bisa dilanjutkan bila konteks terpotong. Brief: `docs/BRIEF_REDESIGN_V3_2.md`.
Branch kerja: `redesign-v3`. Titik awal: tag `pre-v3` (= `809b54c`, HEAD `redesign-interaktif` saat mulai).

## Tahap 0 — Persiapan (selesai)
- `git tag pre-v3`, `git switch -c redesign-v3`.
- Baseline: `npm run check` exit 0; `npm test` 51 lulus, 0 gagal (mock; pesan "endpoint failed ... 403" berasal dari tes penolakan yang memang diharapkan).
- **Deviasi dari brief (data.js):** brief §2 menyebut `data.js` tidak ada (404). Faktanya `/data.js` adalah rute dinamis worker (`wrangler.jsonc` `run_worker_first` memuat `/data.js`; `src/worker.js` membangun `window.YR_PRODUCTS`/`window.YR_RENTALS`; tes `worker.mock.test.js` "GET /data.js contains dynamic product data"). Server lokal: `GET /data.js 200 OK`. Menghapus tag-nya akan mengosongkan katalog, detail, dan checkout, sehingga melanggar §1. **Tag `<script src="data.js">` dipertahankan.** 404 hanya muncul bila halaman dibuka tanpa worker (mis. server statis atau file://).
- Matte aset (diukur dengan canvas, bukan ditebak): `product-{canon,sony,nikon,fuji}-float.png` punya bingkai terang bersudut bulat, nilai RGB netral 240–242 (modus 241) → token `--matte: #F1F1F1`. `hero-canon-cutout.png` adalah potongan bersih tanpa matte (tepi opak berwarna bodi kamera, 52% piksel opak).
  - Konsekuensi: `filter: drop-shadow` hanya aman pada `hero-canon-cutout.png`. Pada PNG bermatte, bayangan mengikuti alpha bingkai dan menampakkan kotaknya, jadi tidak dipakai.
  - Kontras `--muted #6E6E73` di atas `--matte` = 4,49:1 (< 4,5). Teks di atas panggung matte memakai `--ink` atau token `--muted-strong`.
- Cascade: admin hanya memuat `admin-panel.css`, jadi `css/base.css` khusus halaman publik. 118 aturan `css/base.css` dibatasi `[data-theme="flash"]`; `js/app.js` hanya memasang `data-theme="flash"` bila body punya `data-shared`, dan variabel `theme` tidak dipakai di tempat lain. Rencana: body publik `class="v3" data-theme="v3"` tanpa `data-shared`, sehingga aturan tema flash tidak aktif tanpa mengubah logika `js/app.js`. Aturan dasar `css/base.css` ditimpa oleh selektor `.v3 …` di `css/style.css`.
- CSP hanya dipasang worker pada `/admin.html`; halaman publik boleh memuat Google Fonts.
- Data lokal saat ini: 1 produk demo (`a620-silver-01`, Ready), 3 unit rental demo.
- UI Pro Max (offline) merekomendasikan gaya Minimalism & Swiss: tanpa bayangan/gradient, kontras 4,5:1, fokus terlihat, reduced motion. Sejalan dengan brief.
- `.claude/launch.json` dibuat untuk pratinjau lokal (`npm run dev`); tidak di-commit.

## Tahap 1 — Token, dasar, navbar, footer (selesai)
- Baru: `public/css/style.css` (token §3 brief + `--matte`, `--muted-strong`, `--ink-strong`, permukaan status; dasar; tipografi Inter/DM Mono; tombol `.v3-btn`/`.pill-dark`; tautan garis-bawah-tumbuh; field/pil/select; navbar; footer gelap; dialog cari; toast; reveal; view transition; reduced motion).
- Baru: `public/js/effects/` (satu rAF bersama, navbar menyusut 72→56px via transform, menu HP lembar penuh: kunci scroll + `inert` + fokus masuk/kembali, reveal IntersectionObserver dengan stagger 60ms).
- 7 halaman publik: muat Google Fonts (Inter 400–700, DM Mono 400/500) + `css/style.css` setelah `css/base.css`; lepas `v2.css`, `motion.css`, `motion.js`; body `class="v3" data-theme="v3"` (tanpa `data-shared`); skrip `localStorage yr-design` di index dihapus; navbar dan footer baru (label navigasi Indonesia; ID/atribut kontrak tetap; tombol menu memakai ikon garis yang berubah jadi ×).
- Tag `data.js` tetap. File `v2.css`, `motion.css`, `motion.js` belum dihapus (tahap 6).
- Uji: `node --check public/js/effects/` OK; `npm run check` exit 0; `npm test` 51/51. Browser 375px: menu buka/tutup, Esc, fokus kembali, tanpa scroll horizontal. Catatan: pane browser tersembunyi sehingga transisi CSS tidak berjalan saat diukur; nilai akhir diverifikasi lewat CSS terhitung.

## Tahap 2 — Beranda (selesai)
- `index.html` main ditulis ulang: hero 3D (label "DIGICAM PILIHAN", H1 "Foto dengan karakter.", sub dan CTA sesuai brief; tiga lapis: kamera utama cutout `fetchpriority="high"` + preload, kamera sekunder bermatte, kartu foto sampel; catatan "Ilustrasi · aset demo, bukan stok") → pernyataan 3 fakta (dari teks/fitur yang ada) → katalog ringkas (ID tetap) → cerita sticky 4 langkah di pita gelap (teks lama, tanpa klaim baru) → galeri carousel → rental teaser (`rental-manual-note`) → panduan.
- `css/style.css`: panggung matte, kartu produk (status bertitik warna, hover garis ink + foto naik 6px, satu unit = kartu melebar 7/5, ≥3 unit = kartu pertama unggulan), hero, fakta, cerita sticky (≤640px dan reduced motion = daftar statis), carousel, split rental, daftar panduan. Reveal kini memakai properti `translate` agar tidak bentrok dengan tilt.
- `js/effects/`: `aria-pressed` pil filter; hero tilt kursor maks 10° (lerp di rAF bersama) / parallax scroll ringan tanpa kursor; tilt kartu dan `.detail-visual` maks 8° dengan foto `translateZ`; cerita aktif via IntersectionObserver; carousel (otomatis 6 dtk, jeda hover/fokus/tab tersembunyi/di luar layar, tombol Jeda/Putar, titik, swipe, panah keyboard, `aria-live` off saat berputar dan polite saat berhenti, mati saat reduced motion); penanganan promise view transition agar tidak ada `AbortError` di konsol.
- Uji: check exit 0, tes 51/51; browser 1280 dan 375: tanpa scroll horizontal, carousel dot/next/prev/Arrow/Jeda terverifikasi lewat DOM; cerita aktif berganti saat scroll.

## Tahap 3 — Katalog dan detail kamera (selesai)
- `shop.html`: kepala halaman v3 (`.v3-page-head`), kontrol katalog (ID tetap; label pil Indonesia, nilai `data-shop-status` tetap), "Filter lain" dengan ikon + yang berputar jadi ×, `aria-controls`; `#shopCount` `aria-live="polite"` dan teks awal "MEMUAT UNIT…" (bukan angka statis 8).
- `camera.html`: tautan kembali, `#productDetail` grid 7/5 (panggung matte + tilt 3D, foto `translateZ`), dua seksi `.detail-gallery-section` (teks kontrak "aset demo; bukan hasil jepretan aktual unit ini" tetap), lightbox gaya gelap (ID dan data-attribute tetap).
- `js/app.js` (template tampilan saja): label kartu "DITAHAN" → "ON HOLD" agar sama dengan filter; `.status-detail` diberi `data-status` dan label "Tersedia"/"Terjual". Logika, ID, dan nama class tidak berubah.
- Uji browser: 1024 dan 375 tanpa scroll horizontal; cari/filter/urut/reset; lightbox buka, ArrowRight, tutup, fokus kembali ke thumbnail. Pola multi-unit diuji dengan 6 kartu tiruan **hanya di DOM browser** (kartu pertama unggulan 2×2, status bertitik hijau/ambar/abu) — tidak ada data tiruan di database atau tampilan nyata.
- check exit 0, tes 51/51.

## Tahap 4 — Rental, galeri, panduan, flash.html (selesai)
- `rent.html`: kepala halaman, kontrol (ID tetap), grid rental (≥3 unit: kartu pertama unggulan dua baris, sisanya mendatar), info pengambilan + `#rentalAvailability.rental-manual-note` (tetap; diberi `tabindex="-1"` untuk lompatan "Info jadwal"), cara rental dipecah 3 langkah dari kalimat lama (tanpa klaim baru).
- `gallery.html`: judul Indonesia, teks kontrak "Aset galeri saat ini masih berupa demo" tetap; `#galleryWall` jadi masonry kolom CSS; v3.js membungkus tiap foto dalam tombol "Perbesar foto N: label" dan membuka `#galleryLightbox` (panah kiri/kanan, Esc, swipe, klik backdrop, fokus kembali ke tombol asal; keterangan "· aset demo").
- `guide.html`: daftar isi menempel di desktop (≥960px) dengan penanda bagian aktif (`aria-current`), pil daftar isi di HP; kartu panduan.
- `flash.html`: tetap 200 dan alih ke `index.html` (meta refresh), kini bergaya v3 dengan tautan "Buka beranda YUNGROLL".
- `js/app.js` (template tampilan): label status kartu rental diberi `data-status` untuk titik warna.
- Uji browser 1024 dan 375: tanpa scroll horizontal; filter rental; lightbox galeri (buka, ArrowRight/ArrowLeft, Esc, fokus kembali); daftar isi aktif. check exit 0, tes 51/51.

## Tahap 5 — Checkout, hanya gaya (selesai)
- `checkout.html` **tidak diubah** di tahap ini (perubahan satu-satunya dari tahap 1: kepala halaman, navbar, footer, skrip v3). ID, urutan langkah 01–04, dan alur tetap.
- `css/style.css`: latar halaman `--surface`, panel putih bernomor, field 48px, `:user-invalid` bergaris aksen, input nonaktif tampak nonaktif; daftar hasil wilayah; pilihan ongkir sebagai baris terpilih (`:has(input:checked)`); galat ongkir berlatar `--error-surface`; `#payWithMidtrans` CTA aksen lebar penuh (nonaktif .45); `.payment-status` dibedakan: netral/menunggu (ambar)/galat (aksen)/berhasil (hijau), disembunyikan saat kosong; ringkasan menempel di desktop dan tampil pertama di HP; harga total tidak terpecah.
- Uji browser (server lokal, tanpa menekan bayar): cari "Dramaga" → status "Mencari wilayah…" → 1 hasil; pilih → "Cek ongkir" menampilkan "Sedang menghitung…" lalu 2 pilihan JNE dari server lokal; total diperbarui; tombol "Bayar dengan Midtrans Sandbox" aktif. Ubah wilayah → tombol bayar nonaktif lagi; "Cek ongkir" tanpa wilayah → toast galat. Tanpa `?product` → pesan "Unit tidak ditemukan…" dan input nonaktif. Gaya galat/menunggu/berhasil `#paymentStatus` diperiksa dengan injeksi DOM sementara (hanya visual).
- check exit 0, tes 51/51.

## Tahap 6 — Bersihkan lapisan lama dan dokumen (selesai)
- Dihapus: `public/v2.css`, `public/motion.css`, `public/motion.js` (tidak dirujuk halaman mana pun; admin tidak memakainya).
- `css/base.css` dipangkas 62.537 → ±28.600 byte dengan skrip: 391 aturan dan 424 selektor dibuang karena memuat `[data-theme="flash"]` (tidak ada halaman ber-`data-theme` flash atau ber-`data-shared`) atau class yang tidak muncul sebagai kata di 8 halaman publik, `js/app.js`, maupun `js/effects/` (prefiks dinamis seperti `gcell-${i}` diperhitungkan); 3 `@keyframes` tak dirujuk; `@import` Google Fonts lama (DM Sans, Space Grotesk, Playfair); 2 deklarasi `backdrop-filter`. Token font lama di `:root` diarahkan ke Inter.
- **Bukti tidak mengubah tampilan:** sidik gaya terhitung (26 properti + `::before/::after`, semua elemen) diambil sebelum dan sesudah dalam kondisi identik (`git stash` → ukur → `stash pop` → ukur). 375px/DPR 2: 7 halaman identik. 1280px/DPR 1: identik kecuali `backdrop-filter` navbar `blur(12px)` → `none` (nilai yang memang dimaksud v3; dulu ditimpa `css/style.css`).
- Bug ditemukan saat pembuktian dan diperbaiki: kotak `aspect-ratio` pada `.item-art`, `.detail-visual`, `.rental-card-img` membesar mengikuti tinggi intrinsik foto setelah gambar lazy termuat (beranda 1280px +41px). Foto kini diposisikan absolut di dalam `--art-pad`, sehingga foto unggahan admin berproporsi apa pun tidak merusak rasio.
- `css/style.css`: override `backdrop-filter:none` dihapus (tidak perlu lagi).
- Dokumen: `UI_UX_BASELINE.md` (arah Apple-clean v3 menggantikan Flash Editorial atas keputusan pemilik; baseline lama tetap tercatat untuk `master`), `DECISION_LOG.md` (D-019 s.d. D-022, D-007 merujuk D-019), `CLAUDE.md` (tujuan, struktur, aturan 8 + kewajiban tag `data.js`, status), catatan singkat di `CURRENT_SNAPSHOT.md` dan `00_MASTER_HANDOFF.md`.
- Pemeriksaan otomatis §9: `grep -riE gradient public/*.css public/*.html` kosong; `grep -riE "backdrop-filter|blur\(" public/*.css` kosong (satu-satunya bayangan: `filter: drop-shadow(...)` pada foto hero cutout); `git diff --stat master... -- src migrations wrangler.jsonc scripts package.json public/admin*` kosong.
- check exit 0, tes 51/51.

## Pengujian akhir (bagian 9 brief)
Lingkungan: `npm run dev` (Wrangler lokal, port 8788), browser pane Chromium di aplikasi desktop Claude. Pane sering **tersembunyi**: animasi CSS, transisi, dan `requestAnimationFrame` dijeda browser, jadi keadaan akhir diperiksa lewat DOM/CSS terhitung, bukan diamati bergerak.
- **Lebar 375 / 768 / 1024 / 1440 × 7 halaman** (index, shop, camera, checkout, rent, gallery, guide): `scrollWidth == clientWidth` dan 0 elemen keluar layar tanpa dipotong kontainer di ke-28 kombinasi. Tangkapan layar diperiksa di 375, 768, 1024, 1280.
- **Kontras (skrip, latar efektif + alpha):** 348 elemen teks di 7 halaman, 0 di bawah 4,5:1 (3:1 untuk teks besar); elemen nonaktif dikecualikan sesuai WCAG. Hitungan manual: `--muted` di putih 5,07; di `--surface` 4,66; aksen di putih ≈5,6; teks status ok/hold/galat di permukaannya 5,8/5,2/4,7.
- **Fokus keyboard (Tab sungguhan, beranda 1440):** wordmark → Katalog… → Cari → Lihat katalog → Lihat rental → kolom cari → pil; semua `:focus-visible` dengan outline 3px aksen.
- **Reduced motion (diemulasikan:** `matchMedia` dipaksa dan blok `@media (prefers-reduced-motion)` v3.css diaktifkan lewat `document.write`): 0 animasi berjalan, 0 elemen reveal tersembunyi, transisi 0s, animasi masuk hero `none`, tilt hero/kartu tidak menulis transform, carousel tanpa putar otomatis (tombol Jeda tersembunyi, `aria-live="polite"`), cerita jadi daftar statis, kepala fakta tidak sticky.
- **Gerak normal:** dengan `requestAnimationFrame` diganti sementara ke `setTimeout` (karena pane tersembunyi), hero berputar maks 9,9°/5,9° dan kembali ke 0 saat kursor keluar; kartu maks 8° lalu transform dibersihkan. Putar otomatis carousel sempat teramati maju 01→03 saat pane tampil (Tahap 2).
- **Alur fungsional:** pencarian global (dialog → saran "Canon PowerShot A620" → kirim → `shop?search=powershot`, 1 unit); filter/urut/reset katalog; detail + lightbox (klik, ArrowRight, tutup, fokus kembali); lightbox galeri (Arrow kiri/kanan, Esc, fokus kembali); menu HP (buka, fokus masuk, `inert`, Esc, fokus kembali); carousel (titik, prev/next, ArrowLeft, Jeda/Putar); checkout sampai tombol "Bayar dengan Midtrans Sandbox" aktif, plus status memuat/galat (tombol bayar **tidak** ditekan).
- **Konsol:** tidak ada galat baru dari halaman setelah perbaikan view transition (Tahap 2). Entri yang tersisa di log berasal dari pengukuran matte saya (peringatan canvas), dua `AbortError` sebelum perbaikan, dan dua 404 dari `fetch` sengaja ke `/v2.css` dan `/motion.js` (memastikan sudah terhapus).
- **Cache:** aset statis dikirim `Cache-Control: public, max-age=0, must-revalidate` + ETag, `/data.js` `no-store`; setiap pengujian memakai navigasi baru dengan query unik.
- **Admin:** `/admin-login.html` 200, hanya memuat `admin-panel.css` dan `admin-login.js` (tanpa v3/designs); tampilan lama utuh. `git diff master -- public/admin*` kosong.
- **Otomatis:** `grep -riE gradient public/*.css public/*.html` kosong; `grep -riE "backdrop-filter|blur\(" public/*.css` kosong; `git diff --stat master... -- src migrations wrangler.jsonc scripts package.json public/admin*` kosong. `npm run check` exit 0; `npm test` 54/54 (51 lama + 3 baru di `tests/v3-contract.test.js`).

## Belum diuji / batasan yang diketahui
- Perangkat HP asli, Safari (macOS/iOS), Firefox, dan pembaca layar sungguhan belum diuji; hanya Chromium di pane.
- Gerak (tilt, parallax HP, reveal, transisi halaman, fade carousel) belum diamati bergerak secara visual karena pane tersembunyi; yang terbukti adalah logika dan keadaan akhirnya. View transition antarhalaman belum terlihat langsung.
- Midtrans Snap popup, transaksi Sandbox, dan email receipt tidak dijalankan. Tarif Biteship berasal dari server lokal dengan konfigurasi `.dev.vars` yang tidak saya baca; ini bukan bukti kesiapan Production.
- Tiga nilai warna fallback literal (`rgba(29,29,31,…)`, sama dengan `--dark`) dipakai sebelum `color-mix()` untuk browser lama.
- `hero-canon-cutout.png` (532 KB) belum dioptimalkan.

## Tahap 7 dan 8 (permintaan pemilik setelah tinjauan)
- **Tahap 7, halaman detail:** bar beli menempel (nama, status, harga, tombol "Beli unit ini") muncul saat tombol beli asli keluar dari layar; strip "Unit lain" dari `window.YR_PRODUCTS` (hanya status Ready, maks 6). Tautan checkout disalin dari tombol asli; alur checkout tidak berubah. Dibuat di `js/effects/`, `css/style.css`, `camera.html` (bukan `js/app.js`).
- **Tahap 8, layar pembuka beranda:** carousel coverflow 11 panel 3D (tengah paling depan, sisi makin ke belakang; panah, keyboard, geser, klik panel; headline "Menyediakan kurasi digicam terbaik, with every details filled up."), tombol hitam berpanah menggeser ke beranda. Tampil sekali per sesi tab (`sessionStorage` `yr-intro`, dipasang lewat skrip inline kecil di `<head>`); tanpa JS atau dengan hash di URL tidak tampil; tombol "Lewati" dan Esc tersedia; saat tampil, header/main/footer `inert`. Reduced motion: tanpa geser. Pola titik latar memakai SVG data-URI, bukan gradient.
- **Aset:** memakai PNG/JPG yang sudah ada sebagai placeholder, diberi label "Ilustrasi · aset demo, bukan stok". Ganti dengan foto pemilik saat siap (urutan di `index.html`, `--i` dari -5 sampai 5).
- **Tes:** `npm run check` exit 0; `npm test` 56/56 (+2 kontrak). Uji browser lokal (Chromium, pane tersembunyi): layar pembuka tampil, klik tombol menghapusnya, fokus ke judul hero, `yr-intro` tersimpan, muat ulang tidak menampilkannya; bar beli muncul setelah scroll; 375px tanpa overflow (5 panel).
- **Belum diuji:** gerak parallax/geser terlihat langsung, Safari/Firefox, HP asli, pembaca layar.
- **Catatan keputusan:** pemilik meminta tampilan "persis Apple". Yang dipakai adalah bahasa desainnya (tipografi, ruang kosong, bar beli); logo, teks, dan aset Apple tidak disalin.

## Penamaan ulang file (2026-10-30, permintaan pemilik untuk presentasi)
- `designs.css` → `css/base.css`, `v3.css` → `css/style.css`, `site.js` → `js/app.js`, `v3.js` → `js/effects/`. `/data.js` (rute dinamis worker) tidak berubah. File admin tidak diubah.
- Brief lama dan semua changelog dipindah ke `docs/archive/`. Peta fitur → file ada di `docs/CODE_MAP.md`.
- Tes kontrak disesuaikan ke jalur baru dan tetap memindai seluruh `css/` (tidak dilemahkan). `package.json` hanya berubah di skrip `check` (jalur `public/js/app.js`).
- Dokumen di `docs/archive/` masih menyebut nama lama; itu catatan sejarah.

## Pecah effects.js (2026-10-30)
- `js/effects.js` dipecah jadi 13 file di `js/effects/` (satu file satu fitur + `core.js` + `main.js`), dimuat dengan satu tag `<script type="module" src="js/effects/main.js">`. Isi kode dipindah apa adanya; tidak ada perubahan perilaku yang disengaja.
- Tes kontrak: urutan skrip diperbarui, tes baru memastikan `main.js` mengimpor setiap file dan semua import lokal ada. `npm test` 57/57.
- Browser lokal: 12 modul termuat (200); layar pembuka, pil filter, cerita sticky, titik carousel, dan reveal terbukti jalan. Bar beli di detail kamera tidak sempat dikonfirmasi ulang setelah pemecahan karena scroll di pane tersembunyi tidak berjalan (sebelum pemecahan sudah terbukti).
- Catatan: modul ES tidak jalan lewat `file://`; situs memang harus dijalankan lewat worker (`npm run dev`).

## Foto digicam dari pemilik (2026-10-30)
- 7 foto disimpan di `public/assets/cameras/` (nama: merek-seri-warna). Dipakai di: `src/seed-cameras.json` dan `migrations/0002_demo_seed.sql` (6 unit jual), `src/rentals.js` (3 unit rental), dan carousel layar pembuka (7 foto di tengah). Unit Fujifilm belum punya foto dan memakai ilustrasi lama.
- Latar putih foto disatukan dengan matte `#F1F1F1` lewat `mix-blend-mode:multiply` (bagian 7o `style.css`).
- DB lokal: `img` unit terkait diperbarui lewat UPDATE `json_set` (hanya DB dev lokal). Seed memakai INSERT OR IGNORE, jadi DB yang sudah terisi, termasuk remote, perlu foto diganti lewat editor admin.
- **Catatan:** foto produk berasal dari luar (kemungkinan materi promosi merek). Pastikan hak pakainya sebelum rilis publik. Nama model demo (mis. "PowerShot A620") belum disesuaikan dengan model di foto; ini tetap data demo, bukan stok.

## Tema admin v3 (2026-10-30)
- Hanya `public/admin-panel.css` yang diubah: token warna dan font (Inter + fallback sistem), tombol pil, input membulat, kartu hero gelap, label stok berwarna lembut, dialog editor tanpa bayangan. Markup (`admin.html`, `admin-login.html`) dan skrip admin tidak diubah.
- CSP admin hanya mengizinkan `style-src 'self' 'unsafe-inline'` tanpa `font-src`, jadi font Google bisa diblokir dan admin memakai font sistem; CSP sengaja tidak diubah.
- Diuji: halaman login di browser lokal (tanpa overflow); dashboard dan dialog editor belum diperiksa karena butuh login admin. `npm test` 57/57.
- Admin, label status: hijau = terbit dan Ready, oranye = terbit dan On hold, merah = belum terbit (draft), hitam = terbit dan Sold. Kelas ditambahkan di template daftar `public/admin-panel.js` (hanya tampilan); foto unit admin dibungkus kotak matte (`item-img-box`) agar latar putih foto menyatu. Diuji dengan markup tiruan di halaman login (warna dan matte benar); dashboard asli belum diperiksa (butuh login).
- Editor admin (keputusan pemilik 2026-10-30): tidak ada lagi jumlah minimum foto untuk menerbitkan unit (dulu 4 foto kondisi + 1 hasil). Batas maksimum tetap 4 kondisi dan 6 hasil. Dihapus di `src/core.js` (`validateProduct`) dan `public/admin-panel.js`; tes lama "tanpa 4 foto ditolak" diganti menjadi "publish fleksibel".
- Perbaikan: simpan unit demo gagal dengan "Daftar gambar tidak valid" karena jalur `cameras/...` dari foto baru tidak lolos pola nama gambar; pola di `validateProduct` kini menerima awalan `cameras/` (tes baru; jalur traversal tetap ditolak).
- Carousel pembuka: jarak antarpanel dilonggarkan (panel 19vw, jarak 22vw), layer 1-2 tampil penuh, layer 3 memudar (opacity .35, tetap bisa diklik), lebih dari itu disembunyikan. Scroll roda mouse atau trackpad (vertikal/horizontal) menggeser satu panel dengan jeda 380 ms. Diuji di browser lokal: layer dan geser lewat roda terbukti; rasa gerak belum diamati langsung.
- Hero beranda (desktop >=960px) kini muat satu layar: ukuran judul (`min(8vw,10.5vh)`) dan lebar panggung kamera (`(100svh - 490px) * 2.2`, minimal 640px) mengikuti tinggi jendela. Terukur di browser lokal: 1907x899 hero berakhir di 858px dan kamera di 831px (sebelumnya kamera terpotong, hero 1026px); 1366x768 hero berakhir di 709px.
- Hero desktop: margin atas panggung -140px menjadi -100px karena kamera menimpa tombol CTA di 1560x862 (terukur: kamera mulai 570px, tombol berakhir 542px, hero berakhir 853px).
- Gerak dikurangi (masukan pemilik: terlalu "fun"): tilt kartu dan foto detail 8° menjadi 2°, foto kartu naik 6px menjadi 3px dan pop 36px menjadi 10px, tilt hero 10°/6° menjadi 5°/3°, jarak naik saat reveal 24px menjadi 12px. Layar pembuka, carousel, dan transisi halaman tidak diubah.

## Kuis "Bantu saya memilih kamera" (2026-10-30, permintaan pemilik)
- Alur: setelah layar pembuka (sekali per sesi) -> "Baru pertama kali pakai digicam?" -> pilih sampai 3 foto + merek favorit di sisi kanan -> rekomendasi unit Ready yang cocok (tautan ke `camera.html?id=...`). "Sudah kenal" dan "Lewati" menutup kuis. Bisa dibuka lagi lewat tombol "Bantu saya memilih" di hero.
- File: `public/js/quiz.js` (tampilan), `public/js/quiz-logic.js` (skor, murni, diuji), `public/js/quiz-data.js` (CONTOH data: foto placeholder dan pemetaan unit belum nyata), gaya di `css/style.css` bagian 7q. Jawaban tidak dikirim ke server (diuji: tanpa fetch/innerHTML).
- Skor: +3 unit yang menghasilkan foto terpilih, +1 merek sama, +2 merek favorit; hanya unit Ready; merek favorit menyaring merek lain.
- Tes: `tests/quiz-logic.test.js` (4 tes) + 1 tes kontrak; `npm test` 63/63. Browser lokal: alur penuh terbukti (kuis muncul setelah intro, batas 3 foto, hasil Canon, konten di belakang inert, tanpa overflow).
- **Belum ada: pengelolaan dari dashboard admin.** Data masih file statis; `window.YR_QUIZ` sudah disiapkan sebagai titik penggantian. Dashboard butuh tabel D1 baru (migrasi 0003) dan rute admin baru: perubahan skema, menunggu persetujuan pemilik. Foto dari iPhone harus JPG/PNG/WebP (HEIC tidak diterima editor).

## Wordmark huruf kecil dan kuis satu-pertanyaan-per-layar (2026-10-30)
- Nama merek yang tampak kini `yungroll` (huruf kecil) di navbar, footer, layar pembuka, kuis, admin, judul tab, dan teks biasa di halaman publik. Label huruf kapital (eyebrow/mono, mis. "CARA YUNGROLL BEKERJA") dibiarkan. **Email receipt dan pesan server (`src/`) belum diubah** karena menghadap pembeli dan perlu tes baru.
- Kuis dirombak mengikuti pola alur aplikasi referensi (bukan tampilannya): satu pertanyaan per layar (kenalan, gaya foto, merek, hasil), indikator langkah, tombol Lanjut menempel di bawah (nonaktif sampai ada pilihan), grid foto berlabel dengan tanda centang, merek berupa chip. Latar putih. Diuji di browser lokal: alur penuh, batas 3 foto, tombol Kembali, hasil Canon; tanpa gradient/blur.
- Email dan server: nama merek di template receipt dan email uji (`src/core.js`) serta subjek email (`src/worker.js`) kini `yungroll`. Nama variabel lingkungan `YUNGROLL_WA_NUMBER` dan string versi di `/api/health` tidak diubah. Tes baru: receipt memakai "yungroll" huruf kecil. Email nyata belum dikirim; hanya template yang diuji.

## Editor kuis di dashboard admin (2026-10-30, permintaan pemilik)
- **Perubahan skema:** `migrations/0003_quiz.sql` menambah tabel `quiz_config` (satu baris, JSON). Aman dijalankan ulang (`CREATE TABLE IF NOT EXISTS`). Lokal sudah dijalankan lewat `wrangler d1 execute --local`. **Online:** jalankan `npm run db:remote` sebelum memakai editor di produksi; tanpa tabel, beranda tetap memakai data contoh dan `/data.js` tidak error, sedangkan menyimpan dari admin menjawab 503 dengan petunjuk migrasi.
- **API:** `GET/PUT/DELETE /api/admin/quiz` (sesi + CSRF + same-origin lewat `requireAdmin`), validasi `validateQuiz` di `src/core.js` (maks 12 foto, 8 merek, jalur foto aman, id unit berpola, tanpa jumlah minimum). `/data.js` menambah `window.YR_QUIZ` bila ada konfigurasi tersimpan. Foto memakai unggahan admin yang sudah ada (JPG/PNG/WebP, 4 MB, disimpan di R2).
- **UI:** bagian "04 / Kuis pemilihan kamera" di `admin.html` dengan `public/admin-quiz.js` (tanpa innerHTML): daftar merek, kartu foto (label, merek, unit yang cocok, naik/turun, ganti, hapus), tambah foto, teks opsional, Simpan, dan Kembalikan ke contoh. Tata letak bertumpuk untuk HP.
- Beranda: bila foto kuis kosong, kuis tidak ditampilkan.
- **Tes:** `tests/quiz-admin.test.js` (5 tes: validasi, tanpa sesi/CSRF ditolak, simpan lalu tampil di data.js lalu hapus, foto upload hilang ditolak, tabel belum ada). `npm test` 69/69; `npm run check` mencakup `admin-quiz.js`.
- **Diuji di browser lokal dengan fetch tiruan** (login admin tidak saya lakukan): editor tampil, simpan mengirim PUT dengan CSRF dan data benar, 375px tanpa overflow. **Belum diuji dengan login admin sungguhan, unggah foto sungguhan, atau dari iPhone.**
- Layar pembuka: latar putih polos (pola titik dihapus), panel foto berlatar putih dengan border tipis 1px; tanpa bayangan (bayangan pada foto berlatar putih akan mengikuti kotak, bukan bentuk kamera).
- Carousel pembuka disederhanakan: hanya 3 panel terlihat (1 tengah + 1 di tiap sisi, di belakang); sisanya tersembunyi dan muncul bergeser/memudar saat carousel digeser atau panel diklik. Terbukti logikanya di browser lokal (--d terlihat -1,0,1); transisi tidak teramati karena pane tersembunyi.
- Carousel pembuka diperkecil (panel 17vw, maks 240px). Desktop (hover + kursor halus): panel yang di-hover sedikit membesar (scale 1.05). HP/sentuh: panel tengah yang baru 'pop' tipis (animasi 420ms) saat carousel berganti lewat geser/scroll. Reduced motion mematikan keduanya. Terbukti: ukuran dan 3 panel terlihat di browser lokal; hover dan pop sentuh belum teramati (pane tersembunyi, kursor halus).

## V4 (2026-10-30, brief `docs/BRIEF_REDESIGN_V4.md`)
Branch `redesign-v4` dari `redesign-v3`, tag awal `pre-v4`. Detail per tahap, angka uji, dan batasan: `docs/V4_PROGRESS.md`.
- **Tahap 1, navbar kapsul:** kapsul melayang maks 720px (menu kiri, `yungroll` tengah, cari kanan), border 1px `--line`, latar putih, tanpa blur/bayangan. Urutan DOM diubah agar sama dengan urutan visual; ID dan atribut aksesibilitas tetap. Menu HP tetap lembar penuh (inert, kunci scroll, fokus kembali).
- **Tahap 2, hero:** awalnya satu kamera bandul; **direvisi atas permintaan pemilik** menjadi tiga panel kamera bersusunan carousel, tidak bisa digeser, mengambang ±6px (lihat bagian "Revisi hero" di `docs/V4_PROGRESS.md`). Dijeda di luar layar/tab tersembunyi, mati pada reduced motion, tilt kursor 5°/3° tetap. Hero muat satu layar di 1907×899, 1560×862, 1366×768, 1440×900, 1024×768.
- **Tahap 3, katalog:** kartu produk dan rental tanpa kotak/latar abu; status sebagai teks kecil bertitik warna; tombol "Lihat Detail" dihapus (foto dan nama tetap menaut). Seksi katalog beranda, `shop.html`, dan daftar rental kini putih.
- **Tahap 4 dilewati** (lihat D-027): pita gelap ketiga melanggar batas dua pita per halaman, dan panggung cerita memakai PNG berbingkai abu.
- **Tes:** `npm run check` exit 0; `npm test` 72/72 (69 lama + 3 kontrak baru di `tests/v4-contract.test.js`; mock, bukan layanan live).
