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
