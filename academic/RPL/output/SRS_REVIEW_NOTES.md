# Catatan Review SRS YUNGROLL (RPL)

Sumber: `Downloads\SRS - Musketeers (RPL) (6).docx` (tidak ditimpa). Hasil: `SRS_YUNGROLL_RPL_REVISED.docx`. Diagram dan generatornya: `diagrams/`, `../tools/`.

## Status pemeriksaan (jujur)
- **Belum diverifikasi:** DOCX hasil belum dibuka di Word dan belum dirender ke PDF. Pastikan file terbuka tanpa pesan perbaikan, gambar tampil, dan tabel utuh.
- **Daftar isi:** nomor halaman statis dari sumber **belum diperbarui**; judul 4.5.2.x dan 4.6.x sudah diganti nama. Perbarui nomor halaman secara manual atau lewat Word.
- **Rubrik:** `Rubrik Penilaian.pdf` ternyata rubrik proyek Android (RecyclerView, Retrofit), bukan rubrik SRS, sehingga kesesuaian rubrik **tidak dapat dinyatakan**.
- **Template dosen:** ditemukan dalam bentuk PDF `Musketeers_Tugas Perbaikan SRS-Activity Diagram.pdf` (sampai 4.4) dan struktur DOCX (6). Bagian 4.5 s.d. 6 hanya terlihat sebagai judul di DOCX; tidak ada contoh isi dari dosen.

## Sudah dilengkapi
4.5.1 ERD + Tabel 13; 4.5.2.1 dan 4.5.2.2 class diagram (Gambar 12, 13); 4.6.1 dan 4.6.2 sequence diagram (Gambar 14, 15); 5.1.1 Usability; 5.1.2.1 Performance; 5.1.2.2 Space; 5.1.2.3 Security; 6.1 Ketentuan Data (Tabel 14); 6.2 Validasi (Tabel 15). Juga: kalimat 1 dan 1.2 disesuaikan isi dokumen; baris Revisi 3 (30 Oktober 2026) ditambahkan. Isi diambil dari skema D1 (migrasi 0001/0003) dan kode `src/core.js`, `src/worker.js`.

## Belum ada data ([PERLU KONFIRMASI] di dokumen)
Target performa dan hasil ukur; kuota paket D1/R2; uji kegunaan pengguna; kebijakan privasi dan masa simpan data pembeli; uji penetrasi; apakah kuis rekomendasi masuk lingkup.

## Konflik antar dokumen (tidak diubah, perlu keputusan)
1. **YGR-002 / 4.1 b.2 / Tabel 5:** menyebut filter status ketersediaan; implementasi saat ini memfilter merek dan warna (pil status dihapus), plus pencarian dan urutan harga.
2. **Foto publikasi (3.1 c, 4.1 i.3, 4.3.9 a):** menyebut jumlah foto yang diperlukan sebelum publikasi; implementasi tanpa jumlah minimum (maks. 4 kondisi, 6 hasil).
3. **Rental (2.5 c, 3.1 f):** tertulis tanpa kalender; website kini punya kalender pengajuan yang dikirim lewat WhatsApp (tetap tanpa booking/pembayaran otomatis).
4. **Kuis rekomendasi** dan editornya ada di website tetapi tidak ada use case YGR (kode tidak ditambah).
5. **2.5 g:** admin sudah dideploy HTTPS, tetapi pengujian admin di HP belum dilakukan.
6. Sumber lama (`docs/SRS_*_v0_2`) tidak dibandingkan baris per baris.

## Kode use case
YGR-001 s.d. YGR-009 tidak diubah.

## Catatan teknis diagram
Class diagram bersifat konseptual (kode berbasis fungsi). Relasi ERD logis: skema tidak punya FOREIGN KEY. Sequence tidak menggambarkan rute webhook Midtrans.
