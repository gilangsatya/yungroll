# Brief V4: yungroll, navbar kapsul, hero bandul, katalog tanpa kartu

Untuk dijalankan sekali oleh Opus, tahap demi tahap, tanpa menunggu persetujuan antar tahap. Bahasa respons: Indonesia ringkas. Pisahkan fakta, asumsi, saran, dan keputusan pemilik.

## 0. Wajib baca dulu (urut)
1. `CLAUDE.md` (aturan proyek; dokumen ini tidak mengalahkannya).
2. `docs/V3_PROGRESS.md` (riwayat keputusan, tes, dan batasan; baca bagian terbaru).
3. `docs/CODE_MAP.md` (peta fitur → file).
4. `docs/UI_UX_BASELINE.md`.
Periksa file sumber sebenarnya sebelum mengedit. Jangan mengandalkan ringkasan di brief ini.

## 1. Konteks (keputusan pemilik yang sudah final)
- Merek ditulis **`yungroll`** huruf kecil di semua tampilan.
- Arah visual: **Apple-clean sebagai fondasi**, latar **putih polos**, dengan aksen terbatas dari Nothing (navbar kapsul, katalog tanpa kartu) dan butter.video (objek produk jadi bintang hero). Alur kuis terinspirasi SCRL sudah selesai; jangan diubah.
- Gerak harus **halus, tidak berlebihan** ("jangan terlalu fun"): tilt kartu maks 2°, tilt hero 5°/3°, reveal 12 px. Jangan menambah intensitas.
- Layar pembuka (carousel coverflow 3 panel), kuis, dan editor kuis admin **sudah selesai**; jangan diubah kecuali diminta di bawah.
- Tema admin (`admin-panel.css`) terpisah; jangan diubah di brief ini.
- Foto produk: berlatar putih dan dipadukan ke latar abu dengan `mix-blend-mode:multiply` (bagian 7o/7p di `css/style.css`). Di latar putih polos, foto berlatar putih menyatu tanpa trik apa pun.

## 2. Batasan keras
- HTML/CSS/JS vanilla. **Tanpa dependensi baru** (tanpa three.js, GSAP, dll.) dan tanpa build step.
- **Tanpa gradient, blur, backdrop-filter** (dijaga tes `tests/v3-contract.test.js`). Tanpa bayangan UI; satu-satunya bayangan yang boleh adalah `drop-shadow` pada foto produk berlatar transparan.
- Animasi hanya `transform`/`opacity`/`translate`/`scale`, memakai satu `requestAnimationFrame` bersama (`js/effects/core.js`) bila perlu JS, dan **wajib mati** pada `prefers-reduced-motion`.
- Pertahankan urutan skrip `data.js` → `js/app.js` → `js/effects/main.js` (module) → `js/quiz.js` (index). Tag `data.js` wajib tetap (rute dinamis worker).
- Jangan ubah ID/kelas yang dipakai `js/app.js` dan `js/quiz.js` tanpa memeriksanya (lihat `grep` sebelum rename).
- **Dilarang menyentuh:** `src/`, `migrations/`, `wrangler.jsonc`, `scripts/`, `public/admin*`, `.dev.vars`, `.env*`, `.wrangler/`. Jangan membaca atau mencetak rahasia. Midtrans tetap Sandbox; jangan mengklaim siap Production. Rental tetap informatif.
- Jangan mengarang produk, stok, harga, atau testimoni.
- Pertahankan ID use case SRS YGR-001 sampai YGR-009.
- Jangan `reset --hard`, `push --force`, atau merge ke `master`. Semua di branch kerja (buat `redesign-v4` dari `redesign-v3` terbaru; beri tag `pre-v4` di titik awal).

## 3. Tahap

### Tahap 1: navbar kapsul melayang
**Tujuan:** navbar berbentuk kapsul membulat di tengah atas layar (menu di kiri, wordmark `yungroll` di tengah, pencarian di kanan; tautan utama di desktop tampil di dalam kapsul atau lewat menu), bukan bar penuh lebar.
**Berkas:** markup navbar di 7 halaman publik (`index, shop, camera, checkout, rent, gallery, guide`; `flash.html` hanya bila perlu), `css/style.css` bagian navbar, `js/effects/navbar.js`.
**Aturan:**
- Kapsul `position: sticky/fixed` di atas, jarak dari tepi ±12 px, lebar `min(100% - 24px, 720px)` di desktop, border 1 px `--line`, latar putih `--bg` (tanpa blur). Tidak menutupi konten penting (beri `scroll-margin`/padding atas yang benar).
- Perilaku menyusut saat scroll boleh dipertahankan tapi tidak boleh loncat.
- **Menu HP** tetap lembar penuh dengan `inert`, kunci scroll, dan pengembalian fokus (perilaku di `navbar.js` jangan rusak).
- Pertahankan `aria-label`, `aria-controls="mainNav"`, `data-mobile-toggle`, `data-search-open`, `id="mainNav"` dan urutan tab logis. Tombol pencarian membuka `#site-search`.
**Selesai bila:** semua halaman memuat tanpa error konsol; keyboard (Tab, Esc pada menu) benar; 375/768/1024/1440 tanpa scroll horizontal; kontras teks ≥ 4.5:1.

### Tahap 2: hero dengan satu kamera sebagai bintang (bandul)
**Tujuan:** hero beranda berpusat pada kamera `assets/hero-canon-cutout.png` (bertali) yang **menggantung dan sedikit berayun seperti bandul**, mengikuti gaya butter.video tanpa 3D sungguhan.
**Berkas:** `index.html` (hero), `css/style.css` (bagian hero), `js/effects/hero-3d.js` (boleh diganti nama menjadi `hero.js` bila `main.js` dan tes ikut disesuaikan).
**Aturan:**
- Ayunan: rotasi ±1,5° sampai ±2°, periode 5–7 s, `ease-in-out`, `transform-origin` di titik gantung tali; hanya `transform`. Jeda saat tab tersembunyi atau hero keluar layar (IntersectionObserver). **Mati total** pada reduced motion (tampil statis).
- Pertahankan efek tilt halus kursor yang sudah ada (maks 5°/3°) atau gabungkan tanpa saling bertabrakan; jangan menambah intensitas.
- Hero **harus muat satu layar desktop** (aturan `@media (min-width:960px)` yang sudah ada: judul `min(8vw,10.5vh)`, lebar panggung `(100svh - 490px) * 2.2`). Verifikasi di 1907×899, 1560×862, 1366×768, dan HP 375×812: kamera tidak boleh terpotong atau menimpa tombol CTA.
- Hapus layer kartu foto dan kamera kedua di sekitar kamera **hanya bila** mengganggu kesan "satu bintang"; jelaskan alasannya di catatan tahap.
- Jika ayunan terlihat salah (tali tidak natural), pilih versi statis yang rapi dan catat sebagai batasan; jangan memaksakan.
**Selesai bila:** terukur muat satu layar di empat ukuran; ayunan tidak menyebabkan layout shift; reduced motion mematikan ayunan (bukti: emulasi + cek `animation-name`).

### Tahap 3: katalog tanpa kartu di latar putih polos
**Tujuan:** grid katalog (beranda `#homeProducts`, `shop.html` `#shopProducts`) tanpa kotak/border/latar abu: produk berdiri di atas putih, nama dan harga kecil di bawahnya (mono kecil untuk label bila perlu), status sebagai teks kecil atau titik berwarna (hijau/oranye/abu), bukan kotak.
**Berkas:** template kartu di `js/app.js` (`productCard`; edit tampilan saja, jangan ubah data/URL/atribut yang dipakai fungsi lain), `css/style.css` bagian 7b dan 7e.
**Aturan:**
- Pertahankan tautan `camera.html?id=...`, `aria-label`, label status, dan "ON HOLD"/"Tersedia"/"Terjual".
- Hover desktop: perubahan halus (foto naik ≤ 3 px atau skala ≤ 1,03); sentuh: tanpa hover.
- Unit pertama boleh tetap lebih besar bila ≥ 3 unit (aturan featured yang ada), tapi tanpa kotak.
- Halaman rental dan galeri mengikuti gaya sama hanya bila perubahannya kecil; jangan merombak.
- Kontras tetap lolos; fokus keyboard terlihat (outline 3 px aksen).
**Selesai bila:** kartu tanpa border/latar di semua lebar; layout stabil saat foto upload admin berproporsi apa pun (foto tetap diposisikan absolut di kotak aspect-ratio); tidak ada layout shift saat gambar termuat.

### Tahap 4 (opsional, kerjakan hanya bila Tahap 1 sampai 3 lulus bersih): satu bagian gelap
Jadikan bagian "cerita sticky" yang sudah gelap lebih dramatis atau tambahkan satu bagian gelap kontras (teks putih di `--dark`), tanpa gradient. Bila ragu, lewati dan catat sebagai saran.

### Tahap 5: dokumen dan tes penutup
- Perbarui `docs/V3_PROGRESS.md` (bagian "V4" baru), `docs/CODE_MAP.md`, `docs/UI_UX_BASELINE.md`, dan `docs/DECISION_LOG.md` (keputusan baru bernomor lanjut).
- Perbarui `CLAUDE.md` bagian Tujuan/Status singkat bila perlu (jangan mengubah aturan).
- Tambah tes kontrak untuk hal baru (mis. navbar kapsul memuat atribut aksesibilitas wajib; hero memiliki aturan reduced motion untuk ayunan). **Jangan melemahkan tes yang ada.**

## 4. Cara kerja
- Setelah tiap tahap: `npm run check`, `npm test`, uji browser, lalu **commit** (pesan Indonesia ringkas) dan catat progres singkat di `docs/V4_PROGRESS.md` supaya bisa dilanjutkan bila konteks terpotong.
- Uji browser (pane sering tersembunyi sehingga animasi/rAF/transisi berhenti; untuk menguji gerak, ukur nilai komputasi, atau percepat dengan menimpa `requestAnimationFrame`, dan **katakan terus terang** bila gerak tidak teramati). Gunakan `fetch(url,{cache:'reload'})` sebelum memuat ulang agar CSS/JS tidak basi. Reset ukuran viewport ke desktop setelah menguji.
- Server dev: `npm run dev` (port bisa bergeser bila 8787 terpakai). Jangan membaca `.dev.vars`.
- Tes minimum per tahap: 4 lebar (375/768/1024/1440) × 7 halaman tanpa scroll horizontal; kontras; urutan fokus keyboard; reduced motion; konsol tanpa error baru; `grep -riE "gradient|backdrop-filter|blur\(" public/css public/*.html` kosong.

## 5. Laporan akhir (berhenti setelah ini)
(a) Ringkasan per tahap + hash commit. (b) Hasil tes sebenarnya (perintah, keluaran, lulus/gagal). (c) Yang tidak teruji atau kekurangan (HP asli, Safari, Firefox, pembaca layar, gerak yang tidak teramati, Midtrans/Biteship/email). (d) Rekomendasi terpisah yang **tidak** dikerjakan tanpa persetujuan (mis. objek 3D sungguhan dengan library, pola titik, foto produk transparan beresolusi tinggi). Jangan klaim siap Production.

## 6. Di luar cakupan (jangan dikerjakan)
- Objek 3D/WebGL dengan library; pola titik Nothing; font dot-matrix; perubahan skema atau admin; penggantian foto produk; perubahan alur checkout, kuis, atau layar pembuka.
