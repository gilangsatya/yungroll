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
- Cascade: admin hanya memuat `admin-panel.css`, jadi `designs.css` khusus halaman publik. 118 aturan `designs.css` dibatasi `[data-theme="flash"]`; `site.js` hanya memasang `data-theme="flash"` bila body punya `data-shared`, dan variabel `theme` tidak dipakai di tempat lain. Rencana: body publik `class="v3" data-theme="v3"` tanpa `data-shared`, sehingga aturan tema flash tidak aktif tanpa mengubah logika `site.js`. Aturan dasar `designs.css` ditimpa oleh selektor `.v3 …` di `v3.css`.
- CSP hanya dipasang worker pada `/admin.html`; halaman publik boleh memuat Google Fonts.
- Data lokal saat ini: 1 produk demo (`a620-silver-01`, Ready), 3 unit rental demo.
- UI Pro Max (offline) merekomendasikan gaya Minimalism & Swiss: tanpa bayangan/gradient, kontras 4,5:1, fokus terlihat, reduced motion. Sejalan dengan brief.
- `.claude/launch.json` dibuat untuk pratinjau lokal (`npm run dev`); tidak di-commit.

## Tahap 1 — Token, dasar, navbar, footer (selesai)
- Baru: `public/v3.css` (token §3 brief + `--matte`, `--muted-strong`, `--ink-strong`, permukaan status; dasar; tipografi Inter/DM Mono; tombol `.v3-btn`/`.pill-dark`; tautan garis-bawah-tumbuh; field/pil/select; navbar; footer gelap; dialog cari; toast; reveal; view transition; reduced motion).
- Baru: `public/v3.js` (satu rAF bersama, navbar menyusut 72→56px via transform, menu HP lembar penuh: kunci scroll + `inert` + fokus masuk/kembali, reveal IntersectionObserver dengan stagger 60ms).
- 7 halaman publik: muat Google Fonts (Inter 400–700, DM Mono 400/500) + `v3.css` setelah `designs.css`; lepas `v2.css`, `motion.css`, `motion.js`; body `class="v3" data-theme="v3"` (tanpa `data-shared`); skrip `localStorage yr-design` di index dihapus; navbar dan footer baru (label navigasi Indonesia; ID/atribut kontrak tetap; tombol menu memakai ikon garis yang berubah jadi ×).
- Tag `data.js` tetap. File `v2.css`, `motion.css`, `motion.js` belum dihapus (tahap 6).
- Uji: `node --check public/v3.js` OK; `npm run check` exit 0; `npm test` 51/51. Browser 375px: menu buka/tutup, Esc, fokus kembali, tanpa scroll horizontal. Catatan: pane browser tersembunyi sehingga transisi CSS tidak berjalan saat diukur; nilai akhir diverifikasi lewat CSS terhitung.

## Tahap 2 — Beranda (selesai)
- `index.html` main ditulis ulang: hero 3D (label "DIGICAM PILIHAN", H1 "Foto dengan karakter.", sub dan CTA sesuai brief; tiga lapis: kamera utama cutout `fetchpriority="high"` + preload, kamera sekunder bermatte, kartu foto sampel; catatan "Ilustrasi · aset demo, bukan stok") → pernyataan 3 fakta (dari teks/fitur yang ada) → katalog ringkas (ID tetap) → cerita sticky 4 langkah di pita gelap (teks lama, tanpa klaim baru) → galeri carousel → rental teaser (`rental-manual-note`) → panduan.
- `v3.css`: panggung matte, kartu produk (status bertitik warna, hover garis ink + foto naik 6px, satu unit = kartu melebar 7/5, ≥3 unit = kartu pertama unggulan), hero, fakta, cerita sticky (≤640px dan reduced motion = daftar statis), carousel, split rental, daftar panduan. Reveal kini memakai properti `translate` agar tidak bentrok dengan tilt.
- `v3.js`: `aria-pressed` pil filter; hero tilt kursor maks 10° (lerp di rAF bersama) / parallax scroll ringan tanpa kursor; tilt kartu dan `.detail-visual` maks 8° dengan foto `translateZ`; cerita aktif via IntersectionObserver; carousel (otomatis 6 dtk, jeda hover/fokus/tab tersembunyi/di luar layar, tombol Jeda/Putar, titik, swipe, panah keyboard, `aria-live` off saat berputar dan polite saat berhenti, mati saat reduced motion); penanganan promise view transition agar tidak ada `AbortError` di konsol.
- Uji: check exit 0, tes 51/51; browser 1280 dan 375: tanpa scroll horizontal, carousel dot/next/prev/Arrow/Jeda terverifikasi lewat DOM; cerita aktif berganti saat scroll.

## Tahap 3 — Katalog dan detail kamera (selesai)
- `shop.html`: kepala halaman v3 (`.v3-page-head`), kontrol katalog (ID tetap; label pil Indonesia, nilai `data-shop-status` tetap), "Filter lain" dengan ikon + yang berputar jadi ×, `aria-controls`; `#shopCount` `aria-live="polite"` dan teks awal "MEMUAT UNIT…" (bukan angka statis 8).
- `camera.html`: tautan kembali, `#productDetail` grid 7/5 (panggung matte + tilt 3D, foto `translateZ`), dua seksi `.detail-gallery-section` (teks kontrak "aset demo; bukan hasil jepretan aktual unit ini" tetap), lightbox gaya gelap (ID dan data-attribute tetap).
- `site.js` (template tampilan saja): label kartu "DITAHAN" → "ON HOLD" agar sama dengan filter; `.status-detail` diberi `data-status` dan label "Tersedia"/"Terjual". Logika, ID, dan nama class tidak berubah.
- Uji browser: 1024 dan 375 tanpa scroll horizontal; cari/filter/urut/reset; lightbox buka, ArrowRight, tutup, fokus kembali ke thumbnail. Pola multi-unit diuji dengan 6 kartu tiruan **hanya di DOM browser** (kartu pertama unggulan 2×2, status bertitik hijau/ambar/abu) — tidak ada data tiruan di database atau tampilan nyata.
- check exit 0, tes 51/51.

## Tahap 4 — Rental, galeri, panduan, flash.html (selesai)
- `rent.html`: kepala halaman, kontrol (ID tetap), grid rental (≥3 unit: kartu pertama unggulan dua baris, sisanya mendatar), info pengambilan + `#rentalAvailability.rental-manual-note` (tetap; diberi `tabindex="-1"` untuk lompatan "Info jadwal"), cara rental dipecah 3 langkah dari kalimat lama (tanpa klaim baru).
- `gallery.html`: judul Indonesia, teks kontrak "Aset galeri saat ini masih berupa demo" tetap; `#galleryWall` jadi masonry kolom CSS; v3.js membungkus tiap foto dalam tombol "Perbesar foto N: label" dan membuka `#galleryLightbox` (panah kiri/kanan, Esc, swipe, klik backdrop, fokus kembali ke tombol asal; keterangan "· aset demo").
- `guide.html`: daftar isi menempel di desktop (≥960px) dengan penanda bagian aktif (`aria-current`), pil daftar isi di HP; kartu panduan.
- `flash.html`: tetap 200 dan alih ke `index.html` (meta refresh), kini bergaya v3 dengan tautan "Buka beranda YUNGROLL".
- `site.js` (template tampilan): label status kartu rental diberi `data-status` untuk titik warna.
- Uji browser 1024 dan 375: tanpa scroll horizontal; filter rental; lightbox galeri (buka, ArrowRight/ArrowLeft, Esc, fokus kembali); daftar isi aktif. check exit 0, tes 51/51.

## Tahap 5 — Checkout, hanya gaya (selesai)
- `checkout.html` **tidak diubah** di tahap ini (perubahan satu-satunya dari tahap 1: kepala halaman, navbar, footer, skrip v3). ID, urutan langkah 01–04, dan alur tetap.
- `v3.css`: latar halaman `--surface`, panel putih bernomor, field 48px, `:user-invalid` bergaris aksen, input nonaktif tampak nonaktif; daftar hasil wilayah; pilihan ongkir sebagai baris terpilih (`:has(input:checked)`); galat ongkir berlatar `--error-surface`; `#payWithMidtrans` CTA aksen lebar penuh (nonaktif .45); `.payment-status` dibedakan: netral/menunggu (ambar)/galat (aksen)/berhasil (hijau), disembunyikan saat kosong; ringkasan menempel di desktop dan tampil pertama di HP; harga total tidak terpecah.
- Uji browser (server lokal, tanpa menekan bayar): cari "Dramaga" → status "Mencari wilayah…" → 1 hasil; pilih → "Cek ongkir" menampilkan "Sedang menghitung…" lalu 2 pilihan JNE dari server lokal; total diperbarui; tombol "Bayar dengan Midtrans Sandbox" aktif. Ubah wilayah → tombol bayar nonaktif lagi; "Cek ongkir" tanpa wilayah → toast galat. Tanpa `?product` → pesan "Unit tidak ditemukan…" dan input nonaktif. Gaya galat/menunggu/berhasil `#paymentStatus` diperiksa dengan injeksi DOM sementara (hanya visual).
- check exit 0, tes 51/51.

## Tahap 6 — Bersihkan lapisan lama dan dokumen (selesai)
- Dihapus: `public/v2.css`, `public/motion.css`, `public/motion.js` (tidak dirujuk halaman mana pun; admin tidak memakainya).
- `designs.css` dipangkas 62.537 → ±28.600 byte dengan skrip: 391 aturan dan 424 selektor dibuang karena memuat `[data-theme="flash"]` (tidak ada halaman ber-`data-theme` flash atau ber-`data-shared`) atau class yang tidak muncul sebagai kata di 8 halaman publik, `site.js`, maupun `v3.js` (prefiks dinamis seperti `gcell-${i}` diperhitungkan); 3 `@keyframes` tak dirujuk; `@import` Google Fonts lama (DM Sans, Space Grotesk, Playfair); 2 deklarasi `backdrop-filter`. Token font lama di `:root` diarahkan ke Inter.
- **Bukti tidak mengubah tampilan:** sidik gaya terhitung (26 properti + `::before/::after`, semua elemen) diambil sebelum dan sesudah dalam kondisi identik (`git stash` → ukur → `stash pop` → ukur). 375px/DPR 2: 7 halaman identik. 1280px/DPR 1: identik kecuali `backdrop-filter` navbar `blur(12px)` → `none` (nilai yang memang dimaksud v3; dulu ditimpa `v3.css`).
- Bug ditemukan saat pembuktian dan diperbaiki: kotak `aspect-ratio` pada `.item-art`, `.detail-visual`, `.rental-card-img` membesar mengikuti tinggi intrinsik foto setelah gambar lazy termuat (beranda 1280px +41px). Foto kini diposisikan absolut di dalam `--art-pad`, sehingga foto unggahan admin berproporsi apa pun tidak merusak rasio.
- `v3.css`: override `backdrop-filter:none` dihapus (tidak perlu lagi).
- Dokumen: `UI_UX_BASELINE.md` (arah Apple-clean v3 menggantikan Flash Editorial atas keputusan pemilik; baseline lama tetap tercatat untuk `master`), `DECISION_LOG.md` (D-019 s.d. D-022, D-007 merujuk D-019), `CLAUDE.md` (tujuan, struktur, aturan 8 + kewajiban tag `data.js`, status), catatan singkat di `CURRENT_SNAPSHOT.md` dan `00_MASTER_HANDOFF.md`.
- Pemeriksaan otomatis §9: `grep -riE gradient public/*.css public/*.html` kosong; `grep -riE "backdrop-filter|blur\(" public/*.css` kosong (satu-satunya bayangan: `filter: drop-shadow(...)` pada foto hero cutout); `git diff --stat master... -- src migrations wrangler.jsonc scripts package.json public/admin*` kosong.
- check exit 0, tes 51/51.
