# YUNGROLL --- CODE PROJECT HANDOFF

**Snapshot:** 29 Oktober 2026

## Identitas

-   Brand: **YUNGROLL**; domain yang benar adalah `yungroll.com` (arsip
    lama pernah salah menulis `yungrol.com`).
-   Bisnis digicam lawas; kanal penjualan yang diketahui adalah
    X/Twitter.
-   Satya mengembangkan website sendiri. Jangan mengarang tim aktif,
    pelanggan, wawancara, stok, harga, persetujuan, atau bukti kegiatan.

## Baseline teknis

-   Source terbaru yang tersedia:
    `YUNGROLL_v10_4_3_PRODUCT_EDITOR_Full_Project.zip`, package 10.4.3.
-   HTML/CSS/JS vanilla; Cloudflare Workers + Static Assets, D1, R2.
-   Integrasi: Biteship (ongkir), Midtrans **Sandbox**, Resend
    (receipt), WhatsApp link.
-   Desain terpilih: **Flash Editorial**. Jangan redesign besar tanpa
    diminta.
-   Branch `redesign-v3` (2026-10-30): arah Apple-clean v3 atas
    keputusan pemilik menggantikan Flash Editorial untuk halaman publik;
    belum di-merge ke `master`. Lihat `docs/UI_UX_BASELINE.md` dan
    `docs/PROGRESS_SUMMARY.md`.

## Scope SRS --- pertahankan ID

-   YGR-001 Melihat Katalog Digicam
-   YGR-002 Mencari dan Memfilter Digicam
-   YGR-003 Melihat Detail dan Galeri Digicam
-   YGR-004 Melihat Informasi Rental
-   YGR-005 Melakukan Checkout Pembelian Digicam
-   YGR-006 Memeriksa Status Pembayaran dan Receipt
-   YGR-007 Menghubungi YUNGROLL melalui WhatsApp
-   YGR-008 Login Admin
-   YGR-009 Mengelola Katalog dan Stok Kamera

Rental pada MVP hanya informasi/kontak, tanpa booking atau pembayaran
rental otomatis. Checkout versi uji satu kamera per transaksi. Seed/demo
bukan inventaris nyata.

## Status dan tes yang diketahui

Pada pemeriksaan source v10.4.3 sebelumnya: `npm run check` berhasil dan
`npm test` lulus 51/51. Tes otomatis memakai mock; ini tidak membuktikan
layanan eksternal live, email masuk Inbox, browser/device end-to-end,
deployment, atau kesiapan Production. Jalankan ulang tes setelah
perubahan dan laporkan hasil aktual.

## Editor produk

Field: Merek, Model/Unit, Harga jual IDR, Status, Deskripsi kondisi,
foto. Maksimum 4 MiB per file; JPG/JPEG/PNG/WebP; HEIC perlu dikonversi.
Maksimum 4 foto kondisi dan 6 foto hasil jepretan. Preview lokal bukan
bukti upload; file baru diunggah saat Simpan. Jangan kembalikan field
kategori, memory card, resolusi, atau LCD tanpa permintaan.

## Aturan implementasi

1.  Baca dokumen `docs/` yang relevan sebelum mengubah source.
2.  Periksa pola source yang ada; pilih patch kecil dan terukur.
3.  Jaga kesesuaian SRS, desain Flash Editorial, aksesibilitas,
    responsivitas, validasi, dan error states.
4.  Jangan menyatakan mock/unit test sebagai tes integrasi live.
5.  Jangan membaca, mencetak, menyalin, atau menampilkan isi
    `.dev.vars`, `.env`, atau `.wrangler/state`. Jangan meminta secrets
    ditempel ke chat. Sebut nama variabel saja; gunakan nilai contoh
    yang aman.
6.  Jangan commit secrets. `.gitignore` membantu tetapi bukan pengganti
    pengelolaan secrets yang benar.
7.  Jika perubahan menyentuh scope, desain besar, skema database, atau
    konfigurasi Production, jelaskan dampaknya dan minta persetujuan
    sebelum tindakan berisiko.
8.  Jangan mengklaim Production-ready. Sebelum pembayaran nyata,
    verifikasi status/webhook, pencegahan double-sell, keamanan admin,
    HTTPS/domain, backup/restore, Biteship live, email sender
    terverifikasi, dan pengujian mobile.

## Dokumen rujukan

-   `docs/CURRENT_SNAPSHOT.md`: status source, hasil tes, prioritas.
-   `docs/DECISION_LOG.md`: keputusan dan isu terbuka.
-   `docs/WEBSITE_CODE_HANDOFF.md`: struktur source, setup, integrasi,
    receipt, batasan Production.
-   `docs/UI_UX_BASELINE.md`: desain dan editor produk.
-   `docs/00_MASTER_HANDOFF.md`: konteks utama coding.
