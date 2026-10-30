# Catatan revisi kebutuhan SRS YUNGROLL v10 — 24 Oktober 2026

**Dokumen kerja, bukan SRS final rubrik dosen.** Draf SRS v0.1 dan source v9.4 tersedia; SRS asli dan instruksi Classroom lengkap masih perlu dicocokkan.

## Perubahan keputusan sistem

| Kode | Kebutuhan | Prioritas | Status implementasi v10 |
|---|---|---|---|
| FR-ADM-01 | Admin dapat login dengan kredensial pribadi | Harus | Dibuat, belum live-test |
| FR-ADM-02 | Admin mengelola merek, model, harga, kondisi, status, publish/draft | Harus | Dibuat, belum live-test |
| FR-ADM-03 | Admin mengunggah cover, 4 kondisi, dan 1–6 hasil jepretan | Harus | Dibuat, belum live-test |
| FR-CAT-01 | Katalog membaca kamera terpublikasi dari database yang sama | Harus | Dibuat, belum live-test |
| FR-CHK-01 | Nama, nomor telepon, email+konfirmasi, alamat dan wilayah wajib valid | Harus | Dibuat, unit-test |
| FR-CHK-02 | Harga, berat, quote ongkir tidak dipercaya dari browser | Harus | Dibuat, perlu integration-test |
| FR-PAY-01 | Pembayaran Sandbox Midtrans dan status ditentukan server | Harus | Dibuat, perlu integration-test |
| FR-REC-01 | Email receipt pasca-pembayaran verified dengan order ID & link WhatsApp | Harus | Dibuat, belum uji kirim nyata |
| FR-REC-02 | Admin melihat status dan dapat koreksi alamat email serta resend | Harus | Dibuat, belum live-test |
| FR-SEC-01 | Proteksi API admin, CSRF, upload, rate limit, secrets terpisah | Harus | Dibuat, perlu security review |
| FR-OTP-01 | OTP WhatsApp pembeli | Bukan MVP | Ditunda |
| FR-REN-01 | Rental transaksi lengkap | Di luar MVP | Tetap demo, jangan dianggap operasional |
| FR-PRD-01 | Reservasi stok kamera unik & pembayaran production | Wajib sebelum go-live | Belum dibuat |

## NFR dan batasan

- NFR-01: Mobile-first; admin dapat dipakai Safari iPhone setelah deployment HTTPS.
- NFR-02: Pembeli tidak dapat mengubah harga/ongkir, akses admin dibatasi, secrets tidak dipublikasi.
- NFR-03: Email mungkin gagal/typo; status pengiriman berbeda dari status pembayaran.
- NFR-04: Semua percobaan pembayaran v10 memakai lingkungan **Sandbox**, bukan uang sungguhan.
- NFR-05: Perubahan kamera perlu terpersisten di D1/R2; database SQLite lokal v9.4 tidak otomatis tersinkron.
- NFR-06: Budget awal diupayakan Rp0/bulan selama tidak melewati free tier. R2 mungkin memerlukan aktivasi billing.

## Teknologi yang diusulkan sebagai target

Cloudflare Workers + Static Assets, D1 (database SQL), R2 (foto), Resend (receipt email), Midtrans Sandbox (uji pembayaran), Biteship (tarif ongkir). Domain: `yungroll.com` (dua L). Keamanan tingkat produksi, data stok aktual, dan pengujian pengguna belum selesai.

## Disclaimer integritas akademik

**Tidak mengklaim** persetujuan dosen, hasil wawancara, hasil pengujian eksternal, atau seluruh kebutuhan dosen. Lengkapi identitas mahasiswa, rubrik Classroom, scope final, dan bukti realisasi sesuai kondisi sebenarnya sebelum mengumpulkan SRS.
