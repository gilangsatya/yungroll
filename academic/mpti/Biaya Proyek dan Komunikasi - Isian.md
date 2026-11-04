# Biaya Proyek (isian sebelum Tabel 4)

Pengembangan Website Katalog dan Rental Kamera YUNGROLL menggunakan metode Scrum yang diadaptasi untuk satu pengembang, dengan rincian sebagai berikut:

1. **Nilai proyek:** estimasi minimal Rp900.000 dan maksimal Rp1.000.000 (pagu sesuai Project Charter; angka perencanaan, bukan realisasi pengeluaran).
2. **Lama pengerjaan: 37 hari kerja** (hasil CPM, lintasan kritis A sampai L). Ketentuan kerja: Senin sampai Jumat, 08.00 sampai 16.00. Dari 8 minggu efektif (40 hari kerja) tersisa cadangan 3 hari di luar lintasan CPM.
3. **Lama revisi/perbaikan: 3 hari.** Waktu ini memakai cadangan proyek di luar pengerjaan utama dan dipakai setelah Sprint Review atau pertemuan dengan klien dan dosen.
4. **Fitur:**
   a. Katalog digicam dengan pencarian dan filter merek, warna, serta rentang harga.
   b. Detail unit: satu foto utama, empat foto kondisi, dan satu sampai enam foto hasil jepretan.
   c. Dashboard admin untuk mengelola produk, harga, stok, status, dan foto.
   d. Checkout dengan ongkir Biteship dan pembayaran Midtrans yang diverifikasi dari server.
   e. Receipt email Resend, tautan WhatsApp berisi Order ID, dan informasi rental (tanpa booking otomatis).
5. **Rincian aktivitas (mengikuti WBS Scrum):**
   a. Inisiasi dan Product Backlog: kebutuhan, scope, backlog, kriteria penerimaan.
   b. Sprint Planning: Sprint Goal, Sprint Backlog, dependensi, estimasi.
   c. Sprint 1: database D1, dashboard admin, katalog.
   d. Sprint 2: pencarian, detail unit, galeri foto.
   e. Sprint 3: checkout, Midtrans, email receipt, informasi rental.
   f. Sprint 4: pengujian, perbaikan, deployment uji, dokumentasi.
6. **Pengeluaran biaya:** tenaga kerja per kegiatan WBS 1 sampai 6, biaya lain (domain dan layanan cloud/email, internet dan testing perangkat, dokumentasi dan presentasi, dana cadangan risiko), keuntungan, dan pajak.
7. **Keuntungan 10% dan pajak 10%** dari total biaya sebelum keuntungan dan pajak.
8. **Jumlah tenaga kerja:** 1 orang (Gilang Satya Kadarma) yang merangkap Project Manager, System Analyst, Web Programmer, dan Tester. Setiap sub kegiatan memiliki satu penanggung jawab, yaitu orang yang sama.
9. **Rincian biaya** dijabarkan pada Tabel 4. Rumus: total per kegiatan = lama pengerjaan x tarif tenaga kerja x jumlah tenaga kerja.

Ringkasan Tabel 4 (usulan tarif): subtotal kegiatan Rp515.000; lain-lain Rp250.000; total Rp765.000; keuntungan Rp76.500; pajak Rp76.500; **total biaya Rp918.000**.

# Kualitas dan Komunikasi Proyek

## a. Kualitas Proyek
Pengelolaan kualitas dilakukan dengan cara:
1. Menetapkan kriteria penerimaan tiap fitur di Product Backlog sebelum fitur dikerjakan.
2. Menguji setiap fitur dan mencatat hasilnya pada Sprint Review sebelum hasil diserahkan.
3. Memantau kemajuan secara berkala melalui Project Tracking mingguan dan Retrospective tiap sprint.

Kualitas yang melekat pada produk:
1. Katalog dan checkout dapat dipakai dengan baik di HP maupun desktop.
2. Pembayaran dan status pesanan diverifikasi dari server, bukan dari data peramban.
3. Admin dapat mengelola produk, harga, stok, dan foto tanpa mengubah kode.
4. Informasi unit (spesifikasi, kondisi, harga, status) mudah dipahami pengunjung.

## b. Komunikasi Proyek
Tabel 5. Strategi Komunikasi Pengerjaan Produk pada Proyek

| Kegiatan | Stakeholder | Dokumen yang dibutuhkan | Tanggal penyerahan | Cara penyerahan | Penanggung jawab |
|---|---|---|---|---|---|
| **1. Inisiasi dan Product Backlog** | | | | | |
| a. Identifikasi kebutuhan | Klien (YUNGROLL) | Daftar pertanyaan kebutuhan bisnis dan pengguna | Minggu 2 [isi tanggal] | Diskusi langsung atau WhatsApp; jawaban dicatat | Project Manager |
| b. Penetapan scope | Klien dan dosen | Project Charter | Minggu 2 [isi tanggal] | Diunggah ke classroom; ringkasan disampaikan ke klien | Project Manager |
| c. Product Backlog dan kriteria penerimaan | Klien | Product Backlog | Minggu 3 [isi tanggal] | Dikirim via email atau WhatsApp untuk dikonfirmasi | Project Manager |
| **2. Sprint Planning** | | | | | |
| Sprint Goal, Sprint Backlog, CPM, risiko, biaya | Dosen | WBS, Milestone, Manajemen Risiko, Biaya | Minggu 4 sampai 5 [isi tanggal] | Diunggah ke classroom | Project Manager |
| **3. Sprint 1** | | | | | |
| Review database, admin, katalog | Klien | Demo versi uji dan catatan Sprint Review | Minggu 7 [isi tanggal] | Demo layar atau tautan versi uji | Web Programmer |
| **4. Sprint 2** | | | | | |
| Review pencarian, detail, galeri | Klien | Demo versi uji dan catatan Sprint Review | Minggu 9 [isi tanggal] | Demo layar atau tautan versi uji | Web Programmer |
| **5. Sprint 3** | | | | | |
| Review checkout, pembayaran, receipt, rental | Klien | Demo alur checkout dan catatan uji pembayaran | Minggu 10 [isi tanggal] | Demo layar; hasil uji dikirim ke klien | Web Programmer |
| **6. Sprint 4** | | | | | |
| Laporan pengujian dan perbaikan | Klien dan dosen | Laporan pengujian dan daftar perbaikan | Minggu 11 [isi tanggal] | Dikirim via email dan classroom | Tester |
| Dokumentasi dan presentasi | Dosen | SRS final, dokumentasi, bahan presentasi | Minggu 12 sampai 13 [isi tanggal] | Diunggah ke classroom | Project Manager |

Catatan: nomor minggu mengikuti penomoran Tracking (2 sampai 13). Tanggal belum diisi karena penomoran minggu belum diputuskan.
