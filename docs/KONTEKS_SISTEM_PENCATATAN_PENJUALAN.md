# Konteks: Sistem Pencatatan Penjualan Digicam

Dokumen serah-terima untuk sesi baru. Dibuat 11 Nov 2026 dari sesi proyek YUNGROLL. Proyek ini **terpisah** dari website YUNGROLL (katalog/checkout); jangan mengubah repo YUNGROLL untuk ini.

Cara pakai: tempel atau lampirkan dokumen ini di pesan pertama sesi baru, lalu mulai dari bagian "Pertanyaan yang harus dijawab dulu".

---

## 1. Siapa dan apa

- **Pemilik:** Gilang Satya Kadarma, mengerjakan sendiri (solo). Mahasiswa S1 Sistem Informasi Amikom, NIM 24.12.3207. Punya usaha jual digicam bernama YUNGROLL.
- **Latar teknis:** paling nyaman C++. Seluruh kode website YUNGROLL dibuat dengan bantuan AI; Gilang mengarahkan dan menyiapkan API. Risikonya: sulit menjelaskan alasan di balik kode.
- **Tujuan proyek ini:** mempermudah pencatatan penjualan digicam, supaya keputusan jual-beli berdasarkan angka, bukan perasaan.
- **Tujuan belajar (sekunder):** Gilang ingin paham sistem yang ia bangun (lihat bagian 7).

## 2. Cara Gilang berjualan sekarang (FAKTA dari Gilang, belum diverifikasi data)

1. **Sourcing:** membeli digicam second kondisi no minus atau minus.
   - Contoh: Canon IXUS 185 new no minus, beli Rp1.000.000, jual Rp2.500.000. Laku tidak lama, tetapi tidak cepat.
   - Minus visual: dijual seadanya. Minus hasil foto atau flash mati: diservis dulu.
2. **Kurasi:** hanya menjual unit ready-to-use dengan kondisi prima.
3. **Fullset:** kamera, baterai, memory card, card reader, pouch, strap, charger.
4. **Saluran:** 100% lewat Twitter. Pembeli dicari manual lewat kata kunci ("digicam", "digicam under", "digicam jogja") dan komunitas yang postingannya tersembunyi.

## 3. Mengapa perlu dicatat (hasil evaluasi di sesi sebelumnya)

Aspek yang belum terukur dan harus bisa dijawab oleh sistem ini:

| Aspek | Pertanyaan | Metrik |
|---|---|---|
| Margin bersih | Untung bersih per unit setelah servis, perlengkapan, ongkir, biaya lain? | harga jual − semua biaya |
| Kecepatan laku | Berapa hari dari posting sampai laku? | tanggal laku − tanggal posting |
| Untung per hari tertahan | Model mana yang paling efisien memakai modal? | margin bersih ÷ hari tertahan |
| Efektivitas harga | Harga terlalu tinggi atau rendah? | hari laku dan jumlah tawar vs harga |
| Saluran | Seberapa bergantung pada Twitter? | % penjualan per saluran |
| Corong | Di tahap mana pembeli berhenti? | dilihat → tanya → tawar → bayar |
| Pasokan | Harga beli naik karena tren? | rata-rata harga beli per bulan per model |
| Pembeli ulang | Ada yang kembali atau merekomendasikan? | % pembeli ulang |

Catatan kritis: angka konversi yang pernah disebut Gilang (3 dari 10) ternyata tahap tanya → beli (1 dari 5), bukan katalog → beli. Sistem ini harus mencatat tahap corong dengan definisi yang jelas supaya tidak tercampur lagi.

## 4. Usulan data awal (ASUMSI, boleh diubah)

Semua relasi 1-N, tanpa many-to-many.

- **units**: id, merek, model, status (stok/diposting/dipesan/laku/dibatalkan), kondisi, catatan kondisi, foto (opsional), nomor seri (opsional).
- **purchases** (1 unit : 1 pembelian): tanggal beli, harga beli, sumber (nama penjual/saluran), bukti (opsional).
- **costs** (1 unit : banyak biaya tambahan): jenis (servis/sparepart/ongkir masuk/lain), keterangan, jumlah, tanggal. Dikonfirmasi Gilang: perlu untuk biaya sparepart dan servis.
- **accessory_prices** (tabel harga kelengkapan, daftar harga standar): nama (baterai, memory card, card reader, pouch, strap, charger, box), harga standar, aktif. Dikonfirmasi Gilang: perlu tabel harga kelengkapan.
- **unit_accessories** (1 unit : banyak item): nama kelengkapan, harga yang DIPAKAI untuk unit itu (disalin dari accessory_prices saat dipasang, bisa diubah). Menyalin harga (snapshot) menjaga HPP lama tidak berubah bila harga standar berubah, dan menjaga relasi tetap 1-N (belum dikunci, lihat bagian 6).
- **listings** (1 unit : banyak posting): tanggal posting, saluran, harga tayang. Perubahan harga = posting baru atau baris riwayat harga.
- **inquiries** (1 listing : banyak): tanggal, tahap (tanya/tawar/batal), harga tawar, catatan.
- **sales** (1 unit : 0 atau 1 penjualan): tanggal laku (WAJIB; dikonfirmasi Gilang belum tercatat), harga laku, saluran, ongkir keluar, biaya platform, kontak pembeli (opsional), pembeli ulang (ya/tidak).
- **Definisi (dikonfirmasi Gilang 11 Nov 2026):** `B` di catatan = **HPP** (harga pokok penjualan: harga beli + servis/sparepart + kelengkapan). `S` = harga yang sudah laku − HPP = margin. Di sistem: HPP = harga beli + jumlah costs + jumlah unit_accessories; margin = harga laku − HPP (dihitung, tidak diketik).

Prinsip: margin dan hari laku **dihitung**, tidak disimpan, supaya tidak bisa tidak konsisten.

## 5. Fitur minimal (MVP) dan yang ditunda

MVP:
1. Tambah unit beserta biaya beli dan perlengkapan.
2. Catat biaya servis dan biaya lain per unit.
3. Catat posting dan perubahan harga.
4. Tandai laku dengan harga jual, ongkir, saluran.
5. Dashboard: stok berjalan, modal tertahan, margin bersih per unit, hari laku, untung per hari tertahan, penjualan per saluran.
6. Ekspor CSV.

Ditunda: pencatatan tahap corong detail, grafik tren harga beli, foto, notifikasi, multi-pengguna.

## 6. Keputusan

**Sudah dikunci (11 Nov 2026):** Cloudflare Workers + D1; login password satu admin; harga kelengkapan disalin ke unit (snapshot); MVP memuat catat unit baru, tandai laku, tambah biaya servis/sparepart, dan halaman ringkasan; format uang `1.500k` (titik pemisah ribuan, `k` = ribu rupiah); data lama tanpa tanggal dibiarkan kosong, data baru wajib tanggal beli dan tanggal laku; paket file dulu, pembangunan oleh sesi baru (Fable 5.2).

**ASUMSI belum dikonfirmasi:** tanggal 🗓️ di Notes adalah tanggal beli; tahun 2026.

**Belum dikunci (daftar awal di bawah, sebagian sudah terjawab di atas):**

1. **Pakai web custom atau spreadsheet dulu?** Spreadsheet bisa memberi jawaban atas semua metrik di bagian 3 dalam sehari. Web custom masuk akal bila tujuannya juga belajar, tetapi risikonya waktu habis untuk membangun, bukan mencatat. Saran: pastikan Gilang mulai mencatat data nyata sejak hari pertama (spreadsheet atau fitur MVP paling sederhana), sambil membangun.
2. **Teknologi:** usulan memakai stack yang sudah dikenal: Cloudflare Workers + D1 (SQLite), HTML/CSS/JS vanilla, login satu admin, bebas dari pembayaran dan ongkir. Alternatif: aplikasi lokal (SQLite + antarmuka sederhana). Pertimbangkan akses dari HP, karena Gilang jualan dan membeli di lapangan.
3. **Akses:** hanya Gilang, atau nanti ada orang lain?
4. **Perlindungan data:** data berisi harga beli dan kontak pembeli; tentukan siapa yang boleh melihat dan apakah perlu cadangan.
5. **Data lama:** apakah ada riwayat penjualan yang bisa diimpor, atau mulai dari nol?

## 7. Aturan kerja dengan Gilang (dari memori mentor)

- **Tantang dulu, setujui belakangan.** Sebut asumsi tersembunyi, kasus tepi, dan risiko pada tiap rencananya.
- Pisahkan **fakta, asumsi, saran, keputusan**. Jangan klaim "beres" tanpa bukti (tes dijalankan, file dibuka).
- Jelaskan secukupnya lalu **kembalikan pertanyaan** kepadanya. Minta jawaban bernomor dan tingkat keyakinan.
- Pola yang perlu diwaspadai: pilihan benar tetapi alasan keliru, menjawab lebih sedikit butir dari yang diminta, menjelaskan jalur sukses tanpa jalur gagal.
- Bahasa Indonesia, poin singkat, kesimpulan di awal. Komentar kode dan teks tampilan memakai bahasa Indonesia.
- **Jangan membaca atau mencetak** `.dev.vars`, `.env`, atau rahasia lain. Jangan commit rahasia.
- Hasil kerja harus bisa **dijelaskan Gilang sendiri**: untuk keputusan desain, minta ia memilih dan beri alasan sebelum kode ditulis.

## 8. Pertanyaan yang harus dijawab dulu (sebelum menulis kode)

Jawab bernomor, tulis keyakinan (rendah/sedang/tinggi), dan tandai data atau tebakan.

1. Dari catatan atau ingatanmu, berapa unit yang terjual dalam 3 bulan terakhir, dan di mana datanya sekarang (chat, catatan HP, kertas)?
2. Pertanyaan apa yang paling ingin kamu jawab dengan sistem ini dalam 2 minggu pertama?
3. Akan dipakai di HP, laptop, atau keduanya? Dan apakah harus bisa dipakai tanpa internet?
4. Apakah cukup spreadsheet dulu untuk 2 minggu, sambil kita membangun versi web? Kenapa ya atau tidak?
5. Apa yang akan membuat sistem ini gagal dipakai (misalnya malas mengisi)? Bagaimana kamu tahu itu benar?

## 9. Data nyata dari Notes iPhone (dianalisis 11 Nov 2026)

Gilang menempelkan 60 entri dari Notes (nomor 250 sampai 306). Dihitung ulang dengan skrip; hasil di bawah adalah FAKTA dari catatan, dengan batasan yang disebut.

**Format catatan:** `(nomor) Merek Model Warna ✅/❌`, baris kondisi (`— Nomin`), `B : harga beli (+ servis/aksesori)`, `S : harga jual - modal = margin`. Satuan ribu rupiah (`1.000K` = Rp1.000.000). Tanggal `🗓️` hanya ada pada 34 entri (mulai 15 Sep 2026); 26 entri lama tidak bertanggal.

| Ukuran | Hasil |
|---|---|
| Entri | 60: 47 bertanda ✅ (laku/sold), 13 ❌ (belum laku); arti tanda dikonfirmasi Gilang |
| Omzet / modal / margin (47 laku) | Rp69,2 jt / Rp34,7 jt / Rp34,5 jt |
| Margin per unit | rata-rata Rp735 rb, median Rp700 rb, rentang Rp0 sampai Rp1,65 jt |
| Margin terhadap modal | median sekitar 100% (sebelum ongkir, kemasan, biaya platform) |
| Modal tertahan pada 13 unit belum laku | Rp8,675 jt (5 unit dibeli 15-28 Sep = Rp3,15 jt) |
| Tiga unit Ixus 185 | Rp4,45 jt margin = sekitar 13% dari total margin |
| Nominus vs minus (klasifikasi kasar dari kata kunci catatan) | laku 86% (25/29) vs 71% (22/31); modal tertahan Rp2,9 jt vs Rp5,75 jt |
| Merek (jumlah kecil, bisa kebetulan) | Canon laku 82% (27/33), Nikon 69% (9/13), Sony 67% (6/9) |
| Kecepatan beli (entri bertanggal) | 34 unit dalam sekitar 50 hari, sekitar 4,8 unit per minggu |

**Cacat data yang harus ditangani saat impor:**
1. **Tidak ada tanggal laku**, sehingga hari laku TIDAK bisa dihitung. Tanggal yang ada kemungkinan tanggal beli (belum dikonfirmasi).
2. **Tidak ada kolom saluran** (Twitter, kenalan, lain-lain) dan tidak ada tanggal posting.
3. Nomor ganda: 265 (2 entri), 272 (2), 288 (2), 289 (3). Nomor hilang: 255 dan 281.
4. Entri 306 (Ixus 185 new): biaya tertulis Rp1.100 rb, tetapi margin dihitung dengan Rp1.000 rb; margin tertulis Rp1.750 rb, seharusnya Rp1.650 rb.
5. Entri 299 (S4100): `S : 725` sama dengan modal, margin Rp0; kemungkinan salah ketik atau dijual impas (belum dikonfirmasi).
6. Entri 272 (A2200): margin tertulis Rp800 rb, hitung ulang Rp810 rb (pembulatan).
7. Biaya servis, sparepart, dan aksesori tercampur di satu angka `B` (HPP); tidak ada tabel harga kelengkapan; tidak ada tanggal sold (semua dikonfirmasi Gilang). `S` = harga yang sudah laku − HPP (dikonfirmasi). Masih terbuka: arti tanggal 🗓️, biaya samping (ongkir, kemasan), dan apakah `S` setelah tawar.
8. Entri 305 bertanda `❌u` (salah ketik); entri 297 menulis biaya `150 + (200 servis)`.

Konsekuensi untuk skema: nomor unit harus unik otomatis; margin dihitung, tidak diketik; tanggal laku dan saluran wajib; biaya dipecah per jenis (beli, servis, aksesori, ongkir).

## 10. Sumber

- Memori mentor: `memory/mentor-mode-gilang.md`.
- Bank latihan: `docs/LATIHAN_KRITIS_GILANG.md` (Tahap 4 bisnis, soal 4-5 belum terjawab).
- Website YUNGROLL (referensi pola, bukan untuk diubah): `docs/CODE_MAP.md`, `docs/PETA_MVC.md`.
- Data nyata: 60 entri Notes iPhone yang ditempel Gilang (bagian 9). Angka di bagian 1-8 yang bukan dari bagian 9 berasal dari ucapan Gilang atau usulan.
- Data mentah Notes (60 entri, nomor 250 sampai 306, tanpa data pembeli): `docs/data-catatan-notes-iphone.txt`. Belum dibersihkan; cacat datanya ada di bagian 9.
