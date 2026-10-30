# V5 Progress (branch `redesign-v4`)

Acuan: `docs/BRIEF_V5_RINGAN.md`. Semua uji = mock/unit + browser lokal (Chromium di pane aplikasi, iframe berukuran tetap untuk lebar viewport). Bukan bukti HP fisik, layanan live, atau kesiapan Production.

## Baseline (sebelum V5)
- Tinggi beranda (`document.documentElement.scrollHeight`, sesi kuis dilewati): **1440×900 → 8907px**, **390×844 → 6839px**.
- `scrollWidth` beranda sudah > lebar viewport sebelum V5 (1583 @1440, 418 @390); diperiksa di Tahap 4.

## Tahap 1 — Desain
### 1.1 Hero dua panel
- Dihapus: baris keunggulan `.v3-hero-usp`, tiga kamera mengambang (`.v3-hero-panel`, `v3-float`, `hero-3d.js`, preload gambar hero lama).
- Kiri rata kiri: eyebrow, "Photos with character.", deskripsi baru, satu CTA merah 64px/700 dengan panah.
- Kanan: `js/effects/hero-carousel.js` + `js/hero-slides.js` (murni). Unit Ready bergantian dengan satu `shots` unit yang sama; fallback 3 aset demo `assets/cameras/*`. `aria-hidden` + `inert`, isi via `textContent`, ganti 4,5 dtk (geser opacity + translate), jeda lewat IntersectionObserver + `visibilitychange`, tanpa timer pada reduced motion.
- Ukuran terukur: 1440×900 → hero 707px (muat satu layar), carousel 705×600, CTA 252×64; 390×844 → carousel 335×400 (≤56svh = 472px; di 1.4 diturunkan ke `min(42svh,340px)`), CTA 64px.
- Rotasi diamati di pane: slide aktif berpindah 1 → 2 setelah ±5 dtk. Animasi geser tidak bisa diamati visual di pane.
- Tes: `tests/hero-slides.test.js` (baru, 2), tes hero di `tests/v4-contract.test.js` ditulis ulang.

### 1.2 Galeri beranda
- Pita hitam dipadatkan: padding `clamp(40px,5vw,56px)` (terukur 56px @1440, 40px @390). Tinggi seksi 1069 → 822px @1440, 992 → 653px @390.
- Carousel tiga foto (`data-pos` center/prev/next/off): tengah 512×480 @1440, samping skala .74 + opacity .4; HP tengah 62% lebar, samping mengintip dan terpotong di tepi baris. Gerak hanya translate/scale/opacity; ganti tiap 4 dtk.
- Panah, titik, penghitung, dan lencana dihapus (markup, CSS, JS). Tombol **Jeda/Putar** dipertahankan karena gerak otomatis >5 dtk butuh kontrol jeda (WCAG 2.2.2) — bukan panah/titik. Juga dijeda saat hover mouse, di luar layar, tab tersembunyi; statis pada reduced motion.
- Tombol berkotak `.v3-box-btn` "Explore more gallery →" ke `gallery.html` (dipakai ulang di kartu produk).
- `slide-in.js` tidak lagi menyentuh `.v3-carousel` (properti translate bentrok).

### 1.3 Kartu produk
- `productCard`: foto di kotak seragam 4:3 (garis 1px `--line`, `contain`, rata tengah); badge status **Ready / On hold / Sold** di pojok foto, teks putih di latar `--ok`/`--hold`/`--muted-strong` (kontras dihitung tes ≥4,5:1), `data-status` tetap.
- Satu tautan per unit untuk pembaca layar/keyboard: tautan foto `tabindex="-1"` + `aria-hidden`, judul bukan tautan, tombol berkotak "View details" (+ nama unit `visually-hidden`) ke `camera.html?id=`. Terukur: 1 tautan tabbable per kartu; tombol 48px.
- `tests/v4-contract.test.js`: tes katalog ditulis ulang + tes kontras badge.

### 1.4 Seksi dipadatkan
- `--section`: `clamp(72px,10vw,140px)` → `clamp(56px,5vw,64px)` (desktop), HP 48 → 40px. Ikut dipadatkan: kepala seksi, fakta, cerita sticky (langkah 62vh → 40svh), split rental, tautan panduan, footer, kepala halaman dalam, `inner-intro`, kebijakan rental. Tanpa membuang konten.
- Tinggi beranda (`scrollHeight`): **1440×900: 8907 → 6774px (−24%)**; **390×844: 6839 → 6426px (−6%)**. HP turun lebih sedikit karena kartu kini punya tombol "View details" dan hero bertumpuk (751px).
- Per seksi @1440 sebelum → sesudah: hero 901→707, galeri 1069→822, katalog 1375→1319, cerita 2754→1788, fakta 769→545, rental 778→626, panduan 782→546.

## Tahap 2 — Keamanan (tanpa plugin)
### Temuan audit (sebelum)
- Halaman HTML statis **tanpa header keamanan sama sekali**: aset dilayani langsung oleh Static Assets, `security()` hanya kena pada rute Worker (`/api/*`, `/data.js`, `/admin.html`, unggahan). Tidak ada CSP publik, HSTS, atau COOP di mana pun.
- CSP `admin.html` memakai `style-src 'unsafe-inline'`; skrip inline di `<head>` beranda; atribut `style=` di `admin.html` dan template `admin-panel.js`; font dari Google (2 domain luar).
- `readJSON` tidak mewajibkan `application/json`, batas dihitung per karakter (bukan byte).
- Tanpa rate limit: `/api/catalog/products`, webhook `/api/midtrans/notification` (signature tetap diverifikasi).
- Sudah baik: semua rute admin non-GET setelah login lewat satu penjaga `requireAdmin(req,env,req.method!=='GET')` (sesi + CSRF + same-origin); login `requireSameOrigin` + 6/15 menit; cookie `HttpOnly; SameSite=Strict; Secure` + prefiks `__Host-` (online); unggahan hanya JPG/PNG/WebP + magic bytes + 4 MiB; `.gitignore` sudah memuat `.dev.vars`, `.env`, `.wrangler/`.

### Perubahan
- 2a: font Inter/DM Mono/Instrument Serif (woff2 latin, OFL, 98 KB total) di `public/assets/fonts`, `@font-face` di `style.css`; tautan Google Fonts dihapus dari 8 halaman. Skrip inline beranda → `js/intro-flag.js`. `style=` admin → kelas di `admin-panel.css`.
- 2b: `security(res,csp,robots)` menambah HSTS, COOP, Permissions-Policy, CSP di **semua** respons Worker (termasuk 404/405/galat). `public/_headers` memberi header yang sama untuk aset statis (CSP = `PAGE_CSP`, dijaga tes). `/checkout` dan `/checkout.html` lewat Worker dengan `CHECKOUT_CSP` (hanya tambahan Midtrans Sandbox + Turnstile; `style-src 'unsafe-inline'` hanya di sini untuk Snap; skrip inline tetap dilarang). `PAGE_CSP` tanpa `unsafe-inline`/`unsafe-eval`/domain luar.
- `readJSON`: wajib `application/json` (415), batas byte, plafon 64 KiB. Rate limit baru: katalog 60/mnt, webhook 60/mnt. `X-Robots-Tag: noindex, nofollow` untuk `/api/*` dan `/admin*`; `public/robots.txt`.
- `tests/security.test.js` (9 tes): header di 12 jenis respons, kesamaan CSP `_headers`↔Worker, tanpa inline di semua HTML/JS, 11 rute tulis admin (401 tanpa sesi, 403 tanpa CSRF, 403 lintas origin), cookie, JSON 415/413, unggahan SVG/HTML ditolak (tipe dan isi) + 413, login 429, robots/.gitignore.

### Bukti lokal (wrangler dev, Chromium)
- `fetch` ke `/`, `/shop`, CSS, font, `/robots.txt`, 404: CSP + HSTS + COOP hadir (dari `_headers`); `/api/health`, `/data.js`: CSP `default-src 'none'`; `/checkout`: `CHECKOUT_CSP` + COOP `same-origin-allow-popups`; `/admin-login`, `/admin.html`: `X-Robots-Tag`. `/_headers` tidak tersaji (404).
- Beranda di bawah CSP baru: 3 font termuat, carousel/kartu/galeri dirender oleh JS. Pemindaian statis tanpa pola pelanggar CSP. Konsol pane tidak mencatat pelanggaran CSP, jadi bukti pelanggaran dinamis terbatas.
- **Belum terbukti**: Midtrans Snap di bawah `CHECKOUT_CSP` (butuh kunci Sandbox + klik bayar), Turnstile, panel admin setelah login (password di `.dev.vars` tidak dibaca), perilaku `_headers` di Cloudflare online.
- `npm audit`: 3 temuan (2 moderate, 1 high) di `undici` lewat `miniflare`/`wrangler` (alat dev, bukan kode yang dideploy). Perbaikan butuh `wrangler@4.156.0` di luar rentang — tidak diubah, keputusan pemilik.

## Tahap 3 — Ringkas tanpa memangkas fitur
- **CSS** (`wc -c`): `base.css` 29 075 → 8795, `style.css` 82 499 → 74610; **total `public/css` 111 574 → 83405 B (−25,2%)**. Cara: skrip analisis (di luar repo) yang membuang (1) selektor berkelas/ber-id yang tidak muncul di HTML/JS mana pun (107 selektor, 99 aturan: `.intro-*`, `.wordmark-star`, `.card-kicker`/`.card-foot`/`.card-zoom`, `.admin-*` lama, `.quiz-row/-dots/-chip`, dll.), (2) 47 deklarasi yang ditimpa aturan berselektor sama di konteks @media yang sama (termasuk tambalan 7q–7x yang menimpa aturan asal), (3) 644 deklarasi `base.css` yang ditimpa `.v3 S` top-level di `style.css` (semua halaman yang memuat `base.css` ber-`body.v3`), (4) keyframes `v3-slide-in`, (5) kelas yang hanya disebut di selektor JS lama tanpa pernah dipasang (`hero`, `hero-duo`, `section-top`, `lower-split`, `guide-preview`, `admin-demo-nav`, `admin-tab-panel`). Nilai baru (`svh/dvh/color-mix`) tidak menghapus fallback sebelumnya. Komentar yatim dirapikan.
- **Bukti tanpa perubahan tampilan:** sidik `getComputedStyle` (45 properti + ukuran) seluruh elemen di 7 halaman publik + kuis, pada HP (pane mobile) dan 746px, sebelum vs sesudah: **0 perbedaan**. Satu selisih awal di halaman detail berasal dari gambar `loading="lazy"` yang belum termuat; diulang dengan semua gambar dimuat → 0 perbedaan. Lebar 1440 tidak bisa diukur ulang di tahap ini karena iframe uji kini diblokir `X-Frame-Options: DENY`/`frame-ancestors 'none'` (perilaku yang diinginkan).
- **Tidak dilakukan:** melipat blok 7q–7x secara fisik ke aturan asal (memindah urutan berisiko mengubah cascade); deklarasi tertimpa di blok itu sudah dibuang dari aturan asal. `base.css` tidak digabung ke `style.css` (tes urutan CSS dan `<link>` tetap).
- **Aset:** dihapus `hero-canon-cutout.png`, `panel-sale/rental-camera.jpg`, `product-*-reference.jpg` (4), `shot-fallback.svg` (~750 KB). Dipertahankan: `product-*-float.png` (cerita beranda + seed Fujifilm), `photo-*.svg` (tes + kemungkinan masih di `shots` DB online). Kompresi foto: 5 foto 200–250 KB dicoba ulang-encode (encoder JPEG bawaan Windows, q84) tetapi hasilnya lebih besar, jadi dibiarkan; PNG kamera tidak dikompres (tanpa alat/dependency baru).
- **JS:** modul mati `hero-3d.js` sudah dihapus di 1.1. Blok reveal lama di `app.js` (`.reveal-on-scroll`) dibiarkan: kelasnya masih memberi transisi pada tilt kartu, jadi bukan kode mati murni.
- **Dokumen:** `V3_PROGRESS.md` + `V4_PROGRESS.md` → `docs/PROGRESS_SUMMARY.md` (35 baris); asli dan `BRIEF_REDESIGN_V3_2.md`, `BRIEF_REDESIGN_V4.md` dipindah ke `docs/archive/`. Diperbarui: `CLAUDE.md`, `CURRENT_SNAPSHOT.md`, `CODE_MAP.md`, `DECISION_LOG.md` (D-028–D-033), `UI_UX_BASELINE.md`/`00_MASTER_HANDOFF.md` (tautan).
- **`flash.html`:** disetujui pemilik → berkas dan CSS `.v3-redirect` (7j) dihapus; `public/_redirects` mengalihkan `/flash.html` dan `/flash` ke `/` dengan 301 (tes di `tests/security.test.js`).

## Tahap 4 — Responsif
Metode: emulasi viewport di pane (lebar CSS persis), skrip ukur sementara (dihapus, tidak di-commit) per halaman: luapan horizontal (elemen di luar layar yang tidak dipotong kontainer, `scrollWidth`), target sentuh <44px (tautan di dalam kalimat dikecualikan), font input <16px, teks terpotong, jumlah kolom katalog, ukuran sel kalender rental. Iframe tidak dipakai lagi karena header `X-Frame-Options: DENY` dari Tahap 2.
- **Cakupan:** 360×740, 390×844, 430×932, 640×450 (≈ zoom 200% pada 1280×900), 768×1024, 1024×768, 1280×800 (katalog + fokus), 1440×900, lanskap 844×390 × halaman `/`, `/shop` (+ kuis terbuka), `/camera`, `/rent`, `/gallery`, `/guide`, `/checkout`, `/admin-login`. Panel admin setelah login tidak diuji (password tidak dibaca).
- **Temuan dan perbaikan:**
  - Luapan horizontal di HP: kartu `slide-in` yang belum masuk (geser 16vw) membuat Chrome HP melebarkan layout viewport ke 432px pada lebar 390. Perbaikan: `html{overflow-x:clip}`. Sesudahnya `innerWidth` = lebar emulasi di semua ukuran, `scrollX` tetap 0, navbar sticky tetap bekerja.
  - Katalog: 2 kolom di 390 → kini **1 kolom ≤479, 2 kolom 480–959, 3 kolom ≥960** (terukur: 360/390/430 = 1; 640/768/844 = 2; 1024/1280/1440 = 3).
  - Select urut beranda 14px → 16px. Input admin 13,9px → 16px; tautan merek/footer admin 26–27px → 44px.
  - Tautan navbar desktop "Rental"/"Guide" 39–41px lebar → `min-width:44px` (menu HP tetap rata kiri).
  - `vh` tersisa di `style.css` (dialog cari, padding kuis) → `svh`. `base.css` masih punya `94vh` sebagai fallback untuk `100dvh` lightbox (disengaja).
  - Safe-area: bar beli kini `max(12px, env(safe-area-inset-bottom))` seperti bar kuis. `viewport-fit=cover` sengaja tidak dipasang, jadi iOS menjaga konten di area aman (env = 0 di perangkat biasa).
- **Hasil setelah perbaikan:** 0 luapan, 0 target <44px, 0 input <16px di semua kombinasi di atas. Kalender rental: sel terkecil 44px di semua lebar. Satu-satunya "teks terpotong" adalah nama unit di bar beli HP (elipsis disengaja; nama lengkap ada di judul halaman). Lanskap: carousel hero 218px (= 56svh), bar kuis terlihat (bawah = 390).
- **Fokus:** Tab sungguhan ×14 di `/shop` 1280: semua elemen punya outline solid (3px; terbaca 2,4px karena skala pane); kolom cari memakai cincin `:focus-within` pada pembungkusnya.
- **Tinggi beranda akhir:** 1440×900 → **6776px** (baseline 8907, −24%). 390×844 → **7962px** (baseline 6839, +16%): naik karena katalog wajib 1 kolom ≤479 (6 kartu bertumpuk) dan tombol "View details"; seksi lain lebih pendek.
- Tes: tes kontrak responsif baru di `tests/v4-contract.test.js`. `npm test` 91/91, `npm run check` exit 0.

## Ringkasan angka V5
| Ukuran | Sebelum | Sesudah |
|---|---|---|
| `public/css` (base + style) | 111 574 B | 83 678 B (−25,0%; 83 405 setelah Tahap 3, +273 B aturan responsif Tahap 4) |
| Beranda 1440×900 | 8 907 px | 6 776 px |
| Beranda 390×844 | 6 839 px | 7 962 px (katalog 1 kolom) |
| `public/assets` | 6,6 MB | 5,9 MB |
| Tes | 77 | 91 |

## Belum terbukti
HP fisik (iOS Safari, Android), Firefox/Safari desktop, pembaca layar sungguhan; animasi bergerak (pane tersembunyi menghentikan animasi; hanya keadaan akhir dan pergantian kelas yang diukur); Midtrans Snap di bawah CSP checkout, Turnstile, Biteship, Resend, webhook publik; perilaku `_headers` di Cloudflare online; panel admin setelah login. Tidak ada klaim siap Production.

## Revisi hero atas permintaan pemilik (setelah Tahap 4)
- Panel kanan hero tidak lagi berupa kartu berbingkai dengan keterangan ("Hasil foto · Canon PowerShot A620") yang berganti otomatis. Diganti **tiga foto melayang yang statis**: tengah besar, dua samping lebih kecil dan miring ±6°, tanpa bingkai/bayangan/keterangan. Melayang lewat `translate` ±8px (`v3-bob`), dijeda di luar layar atau tab tersembunyi, mati pada reduced motion. Catatan kecil "Contoh hasil foto · data uji, bukan stok" tetap ada karena fotonya data uji.
- Foto diisi `js/effects/hero-float.js` (menggantikan `hero-carousel.js`) lewat `buildHeroPhotos` di `js/hero-slides.js`: `shots` unit Ready (satu per unit dulu), kekurangan diisi foto bawaan. Kartu unit (kamera + harga) tidak lagi tampil di hero; unit tetap ada di katalog.
- Terukur: 1440×900 panel 705×600, foto tengah 442×552, sisi 378×453; 390×844 panel tinggi 380px (≤56svh), `scrollWidth` 390. Gerak melayang tidak teramati visual (pane); hanya struktur dan keadaan akhir.
- Tes: `tests/hero-slides.test.js` dan tes hero di `tests/v4-contract.test.js` ditulis ulang; `npm test` 92/92.

## Foto dihapus atas permintaan pemilik
- `photos/hasil-01.jpeg` (perempuan berjongkok di batu saat senja; foto paling kiri di hero) **tidak boleh dipakai** (izin orang di foto tidak ada). Berkas dihapus; rujukan dibuang dari galeri (`galleryPhotos`, kini 23 foto), seed (`seed-cameras.json`, `migrations/0002_demo_seed.sql`), `docs/update-demo-shots.sql` (unit `a620-silver-02` kini 2 foto contoh), pemilih kuis (`p1` → `hasil-16`, jumlah tetap 10), dan tes. Carousel galeri beranda kini memilih foto lewat nama berkas, bukan indeks array, supaya penghapusan tidak menggeser pilihan.
- Dokumen sejarah (`docs/archive/V4_PROGRESS.md`, `docs/BRIEF_REDESIGN_V5.md`) masih menyebut `hasil-01` sebagai catatan masa lalu; tidak diubah.
- DB lokal sudah diperbarui (`update-demo-shots.sql --local`). **DB online** masih menyimpan foto itu sampai `docs/update-demo-shots.sql --remote` dijalankan pemilik.
- **Riwayat git dibersihkan** atas persetujuan pemilik: `git filter-branch` menghapus `public/assets/photos/hasil-01.jpeg` dari 22 commit `redesign-v4` (sejak `b599e78`; hash commit berubah). Tree ujung identik sebelum/sesudah, blob tidak ada lagi di `rev-list --all --objects`, `refs/original`, reflog, dan stash dibersihkan, `gc --prune=now` dijalankan. `master`, `redesign-v3`, `redesign-interaktif`, dan tag `pre-v3`/`pre-v4` tidak memuat foto itu sehingga tidak disentuh. Tidak ada remote, jadi tidak ada salinan lain yang perlu dipaksa-push. Cadangan sementara (bundle) dihapus setelah verifikasi.

## Revisi atas permintaan pemilik: hero berputar, urutan beranda, gambar tanpa teks
- **Hero:** foto melayang kembali berputar otomatis (lima foto, coverflow: tengah besar, dua samping kecil dan miring, sisanya tersembunyi; ganti tiap 4,5 dtk). Posisi lewat `transform` + `opacity` pada kartu; melayang (`translate` ±8px) pindah ke lapisan dalam `.v3-float-bob` supaya tidak bentrok. Dijeda di luar layar/tab tersembunyi; statis pada reduced motion. Terukur di 1440: posisi `pcnoo → opcno → oopcn` tiap ±4,6 dtk; di 390: `scrollWidth` 390, tinggi panel 380px (≤56svh).
- **Urutan beranda:** hero → katalog → galeri → cerita → fakta → rental → panduan. Galeri (pita hitam) kini langsung bertemu cerita (pita hitam); keduanya dipisah garis tipis `--line-dark`. Bila ingin ritme putih/hitam selang-seling lagi, urutan cerita/fakta/rental/panduan perlu diubah (belum dilakukan, tidak diminta).
- **Gambar tanpa teks:** dihapus catatan hero ("Contoh hasil foto · data uji"), caption dan catatan galeri beranda, `figcaption` tembok galeri (nomor, judul, "yungroll photo gallery"), caption lightbox galeri, serta label "0N — ..."/"HASIL FOTO 0N ↗" di foto detail unit. Nama foto tetap ada sebagai `alt` dan `aria-label` (untuk pembaca layar, tidak terlihat). Judul/teks seksi di luar gambar (mis. "Contoh warna dan suasana dari aset demo; bukan hasil jepretan aktual unit ini." di halaman detail) tidak diubah, karena itu bukan keterangan pada gambar dan dijaga `tests/ui-tidy-contract.test.js`. Dampaknya: pengunjung tidak lagi melihat label "data uji" tepat di dekat foto contoh.
- Tes: tes hero ditulis ulang, tes baru urutan beranda + tanpa teks di gambar, `tests/hero-slides.test.js` (5 foto). `npm test` 93/93.

## Tombol View details dan komposisi web di HP (permintaan pemilik)
- **Tombol "View details":** dari 112×44px menjadi sekitar 101×34px (font 13px, border 1,5px). Area sentuhnya tetap ≥44px lewat `::after` tak terlihat (`inset:-9px -5px`).
- **Komposisi web di HP (pilihan pemilik):** batas "tampilan web" untuk bagian yang aman diturunkan dari 960px ke **360px**: hero 2 kolom, katalog 3 kolom (di bawah 360px 2 kolom), galeri beranda, cerita sticky 2 kolom, fakta 2 kolom, rental teaser, tautan panduan, footer, detail unit (foto kiri, info kanan; 4 foto kondisi dan 3 contoh foto sejajar), tembok galeri 3 kolom, kartu rental 2 kolom. Ukuran mengecil fluid lewat satu blok `8b` (`@media (min-width:360px) and (max-width:959.98px)`, `clamp(vw)`) dengan batas bawah terbaca (teks ≥9,5–10px, tombol ≥44px).
- **Tetap vertikal (disengaja):** navbar (tetap hamburger; logo + 4 tautan + cari tidak muat di 360–390px tanpa merusak area sentuh), kepala seksi dan judul halaman (judul di atas paragraf), form checkout dan pengajuan rental, kuis, panduan padat teks (daftar isi sticky 3 kolom terlalu sempit). Aturan "1 kolom ≤479px" dari Tahap 4 dibatalkan sesuai permintaan.
- **Label teks di gambar:** label "RENTAL / UNIT TERPISAH" di foto kamera rental (beranda) ikut dihapus.
- **Terukur** (360, 375, 430, 768, 844×390, 1440): 0 luapan horizontal di beranda, katalog, detail, rental, galeri, panduan, checkout; katalog 3 kolom di semua lebar ≥360. Tinggi beranda 375px: 4 684px (sebelum komposisi ini 7 842px di 390). Landscape 844×390: panel hero 219px (≤56svh). Teks terkecil 9,5px (badge status) dan 10px (eyebrow/label) di ≤375px; di 430px+ tidak ada teks <10,5px. Tautan teks pendek di footer berlebar 35–50px (tinggi 44px).
- **Belum terbukti:** HP fisik; gerak hero/galeri; keterbacaan sungguhan di layar kecil (hanya diukur, tidak dibaca di perangkat). Tes: `npm test` 93/93.

## Deploy online (2026-10-30, atas permintaan pemilik)
- Pra-cek read-only: login wrangler aktif; migrasi remote 0001–0003 sudah terapan; secret online ada (`ADMIN_PASSWORD`, `BITESHIP_API_KEY`, `MIDTRANS_CLIENT_KEY`, `MIDTRANS_SERVER_KEY`, `YUNGROLL_WA_NUMBER`; nilai tidak dibaca). `RESEND_API_KEY` belum ada (`/api/health`: `resendConfigured:false`, email receipt belum aktif).
- DB online berisi 8 unit demo yang belum diubah pemilik (`updated_at` = seed); 3 unit menunjuk `hasil-01.jpeg`. Dijalankan `docs/update-demo-shots.sql --remote` (8 baris); sesudahnya 0 unit menyebut foto itu.
- `npm run check` exit 0, `npm test` 93/93, lalu `wrangler deploy` → `https://yungroll-test.yungroll-gilang.workers.dev` (Version `f3b4b7e4-2b41-4486-b429-95f31d0ecb4d`). Domain `yungroll.com` belum dipasang di `wrangler.jsonc` (tidak ada route); situs masih di subdomain workers.dev.
- Diverifikasi dari luar: beranda/katalog/checkout/admin-login 200; header keamanan + CSP + HSTS + COOP ada; `/admin-login` ber-`X-Robots-Tag: noindex`; `/flash.html` 301 ke beranda; `hasil-01.jpeg` 404; `/data.js` 0 rujukan `hasil-01`; `/admin.html` tanpa sesi 302 ke login. Midtrans tetap **Sandbox** (`ENABLE_TEST_PAYMENT=true`).
- Belum diuji online: login admin, unggah foto, checkout Sandbox + Snap di bawah CSP, Biteship, Turnstile (site key kosong), pengiriman email.

## Hero: slide-in, foto acak per kategori, headline baru (permintaan pemilik)
- **Headline/sub hero:** "Find Your Own Vibes" dan "Menyediakan kurasi digicam terbaik berdasarkan preferensi mu." (ditulis persis seperti permintaan, "preferensi mu" terpisah). Terukur di 375px: 2 baris, 32px, tanpa luapan.
- **Slide-in:** saat masuk, kartu tengah naik dari bawah, kartu kiri datang dari kiri dan kartu kanan dari kanan (miring ±16°, opacity 0 → 1, 1200 ms; sisi 120 ms setelah tengah). Murni transform + opacity lewat kelas `.is-ready` yang dipasang `hero-float.js` setelah foto tengah ter-decode (maks. 700 ms); keadaan awal hanya berlaku bila JS aktif (`.v3-js`), reduced motion langsung di posisi akhir. Pemicu memakai reflow sinkron, bukan rAF, supaya tetap jalan di tab latar belakang. Terukur: keadaan awal (tengah +113px di bawah, sisi di x=472/1529 pada kontainer berpusat x=1000) → akhir (x=789/1000/1212), opacity 0 → 1. Gerak antar-frame tidak teramati visual di pane.
- **Foto acak per kategori:** `pickHeroPhotos()` mengambil satu foto acak dari tiap kategori (pantai 9, potret 6, makanan 3, suasana 3, kucing 2 = 23 foto galeri) dengan urutan kategori diacak; kategori pertama jadi foto tengah. Hero tidak lagi memakai `shots` unit. Tes memakai RNG deterministik: 50 seed → selalu 5 foto dari 5 kategori tanpa duplikat; 200 seed → ≥12 foto tengah berbeda dan ≥150 kombinasi; kategori = tepat isi galeri. Diperiksa 3 muat halaman: 09/23/11/03/07, 08/14/05/23/19, 23/07/05/06/14.
- **Belum dideploy:** perubahan ini hanya lokal sejak deploy `f3b4b7e4`.

- **Deploy ke-2 (hero baru):** Version `b42f0c33-76c4-499c-8f22-ff4ab8334a13`, `check` ok, `npm test` 94/94; diverifikasi online: headline baru, `hero-float.js`/`hero-slides.js` terlayani, CSP ada.

## Transisi slide antar halaman (permintaan pemilik)
- `@view-transition` (CSS bagian 9): halaman lama bergeser ke kiri + memudar (380 ms), halaman baru masuk dari kanan (520 ms); hanya transform + opacity. Hanya browser Chromium/Safari 18+ yang mendukung; browser lain tetap pindah halaman biasa. Mati pada reduced motion.
- Pembuka kuis → beranda: lembar kuis meluncur ke atas (450 ms) lalu dilepas (`.quiz.is-leaving`, `quiz.js`).
- Belum teramati bergerak (pane menghentikan animasi); `npm test` 94/94. Belum dideploy.
- **Deploy ke-3 (transisi slide):** dideploy; diverifikasi online: CSS `v3-page-in` dan `quiz.js` `is-leaving` terlayani.
- **Transisi diperlambat (permintaan pemilik):** halaman lama keluar 650 ms, halaman baru masuk 1000 ms, lembar kuis 800 ms (tetap hanya transform + opacity). Belum dideploy.

## Skala desktop lebih ringkas (permintaan pemilik)
- Blok CSS `8c` (hanya ≥960px): lebar konten 1280 → 1160px, font dasar 17 → 16px, headline hero 112 → ≤80px (terukur 72px di 1440), judul seksi 72 → ≤52px, tombol 56 → 48px (CTA hero 64 → 56px), foto cerita maks. 420px (sebelumnya ±590px, ikut mengurangi buram karena sumber `product-*-float.png` hanya ±450px), tinggi hero 707 → 580px, tinggi beranda 1440: 6.776 → 6.264px. HP tidak berubah.
- Gambar cutout `product-*-float.png` dan `cameras/*` tetap beresolusi rendah; kualitas penuh menunggu aset pemilik. Belum dideploy.

## Revisi HP setelah tinjauan layar asli pemilik
- **CTA hero:** kolom teks diperlebar (1,1fr : 1fr) dan tombol dikecilkan (40px, font 12–16px fluid; area sentuh 44px lewat `::after`), kini muat di kolomnya (148px dalam kolom 171px di 375px) tanpa menimpa foto.
- **Katalog:** di bawah 520px kembali **2 kolom** (3 kolom terlalu kecil untuk dibaca); teks 12,5px/12px, tombol 32px tersejajar di dasar kartu (`margin-top:auto`), badge status dikecilkan (17px tinggi, 9px font).
- **Seksi cerita:** ilustrasi SVG kartun langkah 3 diganti foto asli (`hasil-18`), `photo-street.svg` dihapus; jarak antar langkah dirapatkan di HP. **Rental teaser:** kolom teks 7/12 agar kartu catatan tidak sempit.
- **Tinjauan penuh beranda** (375px, atas ke bawah: hero, katalog, galeri, cerita, fakta, rental, panduan, footer) plus katalog, detail unit, dan galeri: tersusun tanpa luapan; tinggi beranda 4.610px. Belum dideploy. `npm test` 94/94.
- **Deploy (revisi HP + skala desktop + transisi lambat):** dideploy dan diverifikasi online (blok CSS 8d ada, foto cerita baru, `photo-street.svg` 404).
- **Filter katalog di HP (blok CSS 8e):** kolom cari 40px, pil 36px (font 12,5px), urutkan 38px; semua baris rata selebar 20–355px di 375px (pil merek/warna mengisi baris merata). Area sentuh pil tetap 44px lewat `::after`; select/input tetap 16px. Berlaku di beranda dan katalog. Belum dideploy; `npm test` 94/94.
- **Kartu produk sejajar (blok 8f, ≤959px):** judul dikunci setinggi 2 baris sehingga harga dan tombol berada di posisi sama di semua kartu. Terukur di 375px: harga 169px dan tombol 198px dari atas kartu, identik di 6 kartu / 3 baris. Belum dideploy.

## Audit akhir lintas lebar (permintaan pemilik)
- Metode: skrip ukur sementara (dihapus) di 360, 768, dan 1440px untuk beranda, katalog, detail, rental, galeri, panduan, checkout (360 dan 768: ketujuhnya; 1440: beranda, katalog, detail) + 375/390/430/844x390 pada putaran sebelumnya. Diukur: luapan horizontal, teks <9,4px, target sentuh <43px, gambar rusak, pelanggaran CSP (ReportingObserver), tautan/aset lokal (24 rujukan unik, semua ada).
- Hasil: 0 luapan, 0 gambar rusak, 0 pelanggaran CSP, tes 94/94. Temuan kecil diperbaiki: area sentuh pil filter 42 → 44px, badge status 9 → 9,5px. Sisa yang diterima: kolom cari/select berbungkus 40/38px (label membungkus input; area klik penuh), tautan teks pendek di footer berlebar 35–50px.
- Fungsi: filter katalog (Canon → 2 dari 6; Canon + cari "sony" → 0, benar), tombol CTA detail menuju `checkout.html?product=...`.
- Belum teruji: HP/iPhone fisik, gerak animasi, login admin dan unggah foto, checkout Sandbox + Snap, aset kamera baru milik pemilik (menunggu berkas).
- **Deploy akhir:** Version `982ca84f-634d-4eeb-810c-8ed0b999255c`; halaman publik semua 200, header keamanan ada, CSS terbaru (8f) terlayani, berkas audit tidak ikut ter-deploy.
