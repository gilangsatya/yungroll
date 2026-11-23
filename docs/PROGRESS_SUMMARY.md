# Ringkasan Progres Redesign (V3 → V4)

Gabungan ringkas `V3_PROGRESS.md` + `V4_PROGRESS.md` (aslinya di `docs/archive/`). Progres V5: `docs/V5_PROGRESS.md`.
Semua uji di bawah = mock/unit + browser lokal (Chromium di pane aplikasi desktop Claude). Bukan bukti HP fisik, layanan live, atau kesiapan Production.

## V3 — Apple-clean (branch `redesign-v3`, tag awal `pre-v3`)
Brief: `docs/archive/BRIEF_REDESIGN_V3_2.md`.
- **Tahap 0–1:** token warna/tipografi baru, dasar, navbar, footer (pita gelap).
- **Tahap 2:** beranda (hero, cerita sticky 4 langkah, fakta, carousel galeri, teaser rental/panduan).
- **Tahap 3:** katalog dan detail kamera (lightbox, bar beli menempel, unit lain).
- **Tahap 4:** rental, galeri (masonry + lightbox), panduan (daftar isi menempel), `flash.html` dialihkan ke beranda.
- **Tahap 5:** checkout hanya gaya; markup, ID, urutan langkah, dan alur Midtrans tidak berubah.
- **Tahap 6:** lapisan lama dibersihkan, dokumen diperbarui.
- **Tambahan pemilik:** penamaan ulang file untuk presentasi; `effects.js` dipecah per fitur di `js/effects/` (peta di `CODE_MAP.md`); foto digicam pemilik; tema admin v3; kuis "Bantu saya memilih kamera" (satu pertanyaan per layar, tanpa request jaringan); editor kuis di admin; wordmark huruf kecil.
- **Uji akhir V3:** 375/768/1024/1440 × 7 halaman tanpa scroll horizontal; 348 elemen teks lolos kontras 4,5:1 (3:1 teks besar); fokus keyboard terlihat (outline 3px aksen); reduced motion menampilkan keadaan akhir; alur cari/filter/detail/lightbox/galeri berjalan; tanpa gradient/blur; admin tidak terpengaruh.
- **Batasan V3:** Safari/Firefox/HP asli/pembaca layar belum diuji; gerak tidak teramati visual (pane tersembunyi); Midtrans Snap, transaksi Sandbox, dan email receipt tidak dijalankan.

## V4 — kapsul, katalog tanpa kartu (branch `redesign-v4`, tag awal `pre-v4`)
Brief: `docs/archive/BRIEF_REDESIGN_V4.md`. Baseline: 69/69 tes.
- **Tahap 1:** navbar kapsul melayang (lebar maks 760px, border `--line`), menu HP lembar penuh; urutan DOM = urutan visual.
- **Tahap 2:** hero satu kamera "bandul", lalu direvisi pemilik menjadi tiga panel mengambang (diganti lagi di V5).
- **Tahap 3:** katalog tanpa kartu di latar putih; foto absolut di kotak `aspect-ratio`; hover hanya kursor halus.
- **Tahap 4 (opsional):** dilewati. **Tahap 5:** dokumen + `tests/v4-contract.test.js`.
- **Email notifikasi** disesuaikan gaya V4 (tes email tetap lulus).
- **Foto pemilik:** 23 `photos/hasil-*.jpeg` (hasil-01 dihapus belakangan atas permintaan pemilik) (≤1280px) dipasang acak dengan seed tetap ke galeri, carousel, kuis, dan `shots` unit seed; DB online butuh `docs/update-demo-shots.sql --remote`.
- **Revisi besar 12 poin:** header (brand kiri, menu Inggris), pembuka kuis "Which result do you like?" menggantikan carousel `#intro`, filter merek + warna (field Warna baru di admin) menggantikan pil status, rental berkalender → formulir → tautan WhatsApp (tanpa booking/pembayaran otomatis), copy headline Inggris + sub Indonesia.
- **Revisi visual lanjutan:** tanpa aksen kuning, tanpa latar titik, pita hitam sebagai pemisah antarbagian, judul serif Instrument Serif (isi Inter), hero satu CTA, galeri tepat setelah hero, foto masuk dari samping, tombol/CTA dipertegas, akhir rekomendasi kembali ke landing page, copy hero tanpa kata "bekas".
- **Uji V4:** `npm run check` exit 0; `npm test` 76/76 → 77/77 (mock). Browser 1024/375: pembuka, filter (Canon → 2, Canon+Silver → 2, reset → 6), kalender + pesan WhatsApp.
- **Batasan V4:** HP fisik, WhatsApp sungguhan, Midtrans/Biteship online (secret belum dipasang), rekomendasi dengan data admin nyata. 11 `AbortError: Transition was skipped` dari view transition saat navigasi lewat skrip (perilaku lama).

## Keputusan yang masih berlaku
- Arah visual: putih + pita hitam, judul Instrument Serif, isi Inter, CTA merah `--accent`; tanpa gradient, blur, bayangan UI, aksen kuning, atau latar titik.
- Rental tetap informatif (pengajuan lewat WhatsApp, dikonfirmasi admin).
- Midtrans tetap Sandbox. Produk demo/seed bukan stok nyata.
- Rincian keputusan: `docs/DECISION_LOG.md`.
