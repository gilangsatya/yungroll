# Konsep Tetap YUNGROLL (acuan tunggal semua dokumen)

Dibuat 3 November 2026. Semua dokumen (SRS, Charter, WBS, Milestone, Risiko, Tracking, presentasi) harus mengikuti isi ini. Kalau ada dokumen yang berbeda, dokumennya yang diperbaiki, bukan konsep ini. Perubahan konsep hanya atas keputusan pemilik, lalu dicatat di bagian "Riwayat" bawah.

Versi aktif: **MUSKETEERS V5** (pusat). V1 sampai V4 diarsipkan. Progres per matkul: `docs/PROGRES_MATKUL.md`.

## A. Sudah diputuskan (dari keputusan pemilik dan kondisi proyek terakhir)
**Produk**
- Website bisnis digicam: katalog, checkout, rental **informatif** (tanpa booking atau pembayaran otomatis; pengajuan lewat WhatsApp).
- Identitas visual: **Flash Diary** (branch `redesign-claude`). Kuis rekomendasi hanya muncul lewat tombol.
- Filter katalog: **merek, warna, rentang harga** (filter status dihapus). Ada pencarian dan urutan harga.
- Foto unit: satu foto utama (cover), **4 foto kondisi**, dan **hingga 6 foto hasil jepretan (tanpa jumlah minimum)**; maks 4 MiB per file; JPG/JPEG/PNG/WebP. Slot foto di admin bersifat opsional, mengikuti teks bantuan admin.
- Stok: unit tunggal. Saat pembayaran **terverifikasi lunas**, unit otomatis berstatus **Sold**. Belum ada reservasi saat checkout, sehingga dua pembeli berbeda masih bisa membayar unit yang sama (batasan SRS 5.3).
- Pembayaran: **Midtrans**; bawaan Sandbox, Production hanya bila `MIDTRANS_ENV=production` (keputusan pemilik 4 Nov 2026). Unit **dikunci** saat checkout selama 15 menit (order pending atau lunas menahan unit); transaksi Snap kedaluwarsa sama dengan masa tahan. Setelah lunas terverifikasi muncul popup "Pembayaran berhasil" lalu pindah ke Beranda. Lunas hanya dari pertanyaan server ke Midtrans; webhook bertanda tangan SHA-512. Ongkir Biteship dengan kuota sekali pakai berlaku 3 menit. Receipt email Resend, status terpisah dari status bayar, tidak boleh terkirim ganda. Tautan WhatsApp berisi Order ID.
- Penulisan dokumen: sebut **"Midtrans"** (bukan "Midtrans Sandbox"). Kalimat batas uji ("simulasi", "belum Production-ready") dipertahankan agar jujur; kuncinya di server tetap Sandbox.
- Hosting: Cloudflare Workers + Static Assets, D1, R2. Versi uji online: `yungroll-test.yungroll-gilang.workers.dev` (HTTPS). Domain yungroll.com (Hostinger) belum ditautkan.

**Dokumen dan proyek**
- Tim: satu orang, Gilang Satya Kadarma (24.12.3207), semua peran. Scrum adaptasi satu pengembang, **empat sprint**. Planning, Review, dan Retrospective adalah evaluasi individu.
- Jadwal Charter: 5 Oktober sampai 11 Desember 2026, 8 minggu efektif. CPM 37 hari kerja, lintasan kritis A sampai L. Anggaran estimasi Rp1.000.000 (bukan realisasi).
- Pembagian hari CPM per kelompok WBS: 1 = 6 hari (A+B), 2 = 3 (C), Sprint 1 = 10 (D+E+F), Sprint 2 = 3 (G), Sprint 3 = 10 (H+I+J), Sprint 4 = 5 (K+L).
- Skala risiko **1 sampai 5**, skor = K × D, peringkat kompetisi (nilai sama, peringkat sama). Berkas risiko mencakup WBS 1 sampai 6.
- SRS: ID fitur dipisah per kategori pengguna (Revisi 10): **P-001 sampai P-008** untuk Pengunjung (P-008 Membaca Panduan Kamera = dokumentasi pengguna pada halaman Guide) dan **YGR-001 sampai YGR-003** untuk Admin YUNGROLL (YGR-003 Memantau Pesanan dan Receipt dipisah dari sisi pengunjung). Kode lama YGR-001 sampai YGR-009 tidak dipakai lagi. Revisi dikerjakan **per bab**, dan tiap bab menambah baris riwayat revisi. Revisi terakhir: Revisi 10.
- Class diagram (YGR-009, editor produk admin): dipisah per peran view, controller, model, database. ERD memakai gaya Chen (entitas, atribut sebagai elips, relasi belah ketupat) dengan notasi bintang: `*` = PK, `**` = FK, termasuk tabel `quiz_config` (diputuskan pemilik 3 Nov 2026, SRS Revisi 10).
- Wording WBS: mengikuti Milestone (2) yang diselaraskan (`academic/mpti/`).

## B. Belum diputuskan (jangan diisi sendiri)
1. **Penomoran minggu**: Milestone/Charter menaruh konsep di Minggu 1, Tracking di Minggu 2 (dan sampai Minggu 13). Pilihan: ikut Tracking (catatan realisasi) atau ikut Milestone.
2. Isi Tracking minggu 6 dan seterusnya, serta persentase capaiannya.
3. Reservasi unit saat checkout (menutup batasan SRS 5.3).
4. Pemangkasan fitur non-SRS (kuis, galeri, panduan, animasi) untuk meringkas kode.
6. Angka bobot risiko baru (estimasi perencanaan, belum disetujui pemilik).

## C. Cara memakai
Kirim dokumen satu per satu. Setiap dokumen dicek terhadap bagian A, selisihnya dilaporkan, lalu diperbaiki setelah pemilik setuju. Hal di bagian B ditanyakan dulu, tidak ditebak.

## Riwayat
- 2026-11-03: dokumen dibuat dari keputusan sebelumnya dan hasil penyelarasan Milestone, Charter, WBS, Risiko, dan Tracking.
- 2026-11-03: bentuk ERD diputuskan pemilik: gaya Chen + bintang (PK `*`, FK `**`). Kebutuhan Fungsional SRS (Bab 4.1) dibagi per fitur dengan daftar elemen antarmuka (Revisi 10).
- 2026-11-03: kode ID fitur SRS dipisah: P-001..P-008 (Pengunjung) dan YGR-001..YGR-003 (Admin YUNGROLL); fitur admin Memantau Pesanan dan Receipt ditambahkan.
- 2026-11-04: Production diizinkan lewat sakelar `MIDTRANS_ENV` (bawaan Sandbox); kunci stok saat checkout (hold 15 menit); popup pembayaran berhasil lalu ke Beranda.
