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
- Ukuran terukur: 1440×900 → hero 707px (muat satu layar), carousel 705×600, CTA 252×64; 390×844 → carousel 335×400 (≤56svh = 472px), CTA 64px.
- Rotasi diamati di pane: slide aktif berpindah 1 → 2 setelah ±5 dtk. Animasi geser tidak bisa diamati visual di pane.
- Tes: `tests/hero-slides.test.js` (baru, 2), tes hero di `tests/v4-contract.test.js` ditulis ulang.
