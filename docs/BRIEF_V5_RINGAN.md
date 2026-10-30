# BRIEF V5 (ringan) — untuk Opus 5.5, effort tinggi

Aturan: `CLAUDE.md` berlaku. Jangan deploy/push/sentuh DB remote atau `.dev.vars`. Tanpa dependency baru, tanpa gradient/blur/bayangan UI, gerak hanya transform/opacity dan mati pada reduced motion. Detail lengkap ada di `docs/BRIEF_REDESIGN_V5.md` (baca hanya bagian yang dibutuhkan, jangan seluruhnya).

## Hemat token (wajib)
- Jangan membaca penuh `public/css/style.css` (83 KB), `public/js/app.js`, `src/worker.js`. Pakai `grep -n` lalu baca rentang baris.
- Tulis berkas dengan Write/Edit (jangan heredoc untuk regex, jangan `String.replace` dengan `$$`). Satu `npm test` per tahap, bukan per edit.
- Verifikasi lewat JS terukur (`scrollWidth`, ukuran elemen, `getAnimations().finish()`), screenshot maksimal 1 per tahap. Pane tidak memajukan animasi; laporkan jujur.
- Jangan mengulang riset: fakta sudah di bawah. Berhenti dan lapor di akhir (bagian Laporan).

## Fakta
Branch `redesign-v4`, 77/77 tes (mock). Desain: putih + pita hitam, judul Instrument Serif, isi Inter, CTA merah `--accent`. Tanpa aksen kuning dan tanpa latar titik. 24 foto di `public/assets/photos` sudah terpasang acak (data uji). Server dev bisa pindah ke port 8788. `npm run db:local` + `seed:local` bila `/data.js` 500.

## Tahap 1 — Desain (commit per butir)
1. Hero 2 panel (`index.html`, CSS 7c, `effects/`): hapus baris keunggulan `.v3-hero-usp`. Kiri rata-kiri: eyebrow, headline "Photos with character.", deskripsi **"Menyediakan kurasi digicam terbaik, sesuaikan dengan preferensimu!"**, satu CTA "Browse collection" (≥60px, tebal, panah, paling pop). Kanan: carousel otomatis tak interaktif (`aria-hidden`, `inert`) bergantian kartu unit Ready dari `window.YR_PRODUCTS` (foto besar, merek+model, harga) dan foto `shots`; fallback aset demo; ganti ~4,5 dtk, jeda saat di luar layar/tab tersembunyi, statis pada reduced motion. Hapus tiga kamera mengambang dan kode matinya. HP: bertumpuk, tinggi ≤56svh.
2. Galeri beranda: pita hitam dipadatkan (padding ≤56/40px); carousel 3 foto (tengah besar, dua samping kecil dan pudar), otomatis ~4 dtk, tanpa panah/titik; tombol berkotak tegas "Explore more gallery" → `gallery.html`.
3. Kartu produk (`productCard` di `app.js`, CSS 7b): foto rata tengah dan sejajar (kotak seragam, `contain`), status Inggris **Ready / On hold / Sold** sebagai badge tegas (kontras ≥4,5:1, pertahankan `data-status`), tombol kecil berkotak "View details" ke `camera.html?id=` (hindari tautan ganda untuk pembaca layar). Perbarui `tests/v4-contract.test.js`.
4. Padatkan semua seksi (mis. "From first look to first shot"): `--section` dasar 56–64px desktop/40px HP, tanpa membuang konten. Catat tinggi beranda sebelum/sesudah (1440 dan 390px).

## Tahap 2 — Keamanan (tanpa plugin) + `tests/security.test.js`
Audit `security()`, `limit()`, `requireAdmin`, CSP, cookie, unggah foto. Minimal: header (HSTS, nosniff, Referrer-Policy, Permissions-Policy, COOP, X-Frame-Options, CSP) di SEMUA respons termasuk API/404; CSP tanpa `unsafe-inline` bila bisa (pindahkan `style=` inline; host sendiri font Inter/DM Mono/Instrument Serif ke `public/assets/fonts` lalu hapus domain font dari CSP; Midtrans Snap hanya di checkout, jangan merusaknya); semua rute tulis admin lewat `requireAdmin(req, env, true)`; cookie `HttpOnly; Secure; SameSite=Strict`; rate limit login dan rute publik; batas body JSON (64 KiB) + wajib `application/json`; unggahan validasi magic bytes, tolak SVG/HTML, maks 4 MiB; `X-Robots-Tag: noindex` + `robots.txt` untuk admin; `.gitignore` memuat `.dev.vars`, `.env`, `.wrangler/`; `npm audit` (lapor saja).

## Tahap 3 — Ringkas tanpa memangkas fitur
Ukur (`wc -c`) lalu buang yang tak dipakai (buktikan dengan grep): CSS mati (`.intro-*`, `.wordmark-star`, hero lama, aturan `base.css` yang ditimpa), lipat blok tambalan 7q–7x ke aturan asal; aset tak terpakai (`hero-canon-cutout.png`, `product-*`, `photo-*.svg` lama) dan kompres gambar besar; modul JS mati; gabungkan `V3_PROGRESS`+`V4_PROGRESS` jadi ringkasan ≤120 baris dan arsipkan brief lama; `flash.html` hanya diusulkan, tanya dulu. Target: `public/css` turun ≥25%. Perbarui `CLAUDE.md`, snapshot, `CODE_MAP`, `DECISION_LOG`.

## Tahap 4 — Responsif
Uji 360/390/430/768/1024/1280/1440 + landscape 844×390 di 7 halaman publik, admin, dan kuis: tanpa scroll horizontal, target sentuh ≥44px, input 16px, `svh/dvh`, safe-area, katalog 1/2/3 kolom (≤479/480–959/≥960), kalender rental sel ≥44px, fokus terlihat, zoom 200% tidak terpotong.

## Laporan akhir (ringkas, Indonesia)
Fakta (perintah + hasil: `npm run check`, `npm test` jumlah), angka sebelum/sesudah (ukuran CSS, tinggi halaman), yang belum terbukti (HP fisik, gerak animasi, layanan live), keputusan untuk pemilik, tindakan manual pemilik: ganti `YUNGROLL_WA_NUMBER` ke `6281932595060` (lokal + `wrangler secret put`), pasang secret online, jalankan `docs/update-demo-shots.sql --remote`, isi warna unit di admin, `npm run deploy`. Jangan klaim siap Production. Commit trailer: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
