# Rencana Perbaikan SRS dari Contoh Teman (Ndalem Cokro Go)

Dokumen ini membandingkan SRS YUNGROLL (v19) dengan SRS teman (`SRS RPL (1).docx`) yang sudah lolos revisi dosen.

> **Status (10 Nov 2026): sudah dikerjakan di SRS v20/FINAL** sesuai saran di bagian D (B1, B2, B3, B4, B5, B6 batang aktivasi, B8). Tidak dikerjakan: B6 "Controller memanggil function View" (opsional) dan B7 "Aplikasi → Website". Catatan keputusan: `docs/DECISION_LOG.md` D-049.

---

## A. Sudah sesuai (tidak perlu diubah)

| Bagian | Contoh teman | Punyamu |
|---|---|---|
| Kotak `alt` di sequence | Tidak penuh kiri ke kanan (ini kesalahan teman) | **Sudah penuh** dari kiri sampai kanan semua lifeline (`scripts/gambar-sequence.mjs` baris 314–315) |
| Uraian sebelum gambar sequence | "Komponen yang Terlibat" + "Rincian Pemetaan Aktivitas" | Ada "Komponen yang terlibat" + "Logika sequence" (formatnya perlu dirapikan, lihat B4) |
| Format use case deskripsi | Nama, Aktor, Deskripsi, Pre, Post, alur Aktor–sistem, Alur alternatif | Sama |
| ERD | Notasi Chen, satu gambar | Notasi Chen, satu gambar tegak (Gambar 16) + Physical Model + Struktur Tabel |
| Satu controller | `WebController` sebagai `<<Interface>>` | `ApiRoutes` sebagai `<<Interface>>` |

---

## B. Perbaikan yang disarankan

### B1. Arah panah Class Diagram: semua menuju Controller **[PUTUSKAN]**
**Contoh teman (lolos revisi):**
- View (`HalamanKelolaWeb`) → panah putus-putus → Controller (`WebController`).
- Model (`ModelWeb`) → panah putus-putus **naik ke** Controller.
- Model → Database: **asosiasi** (garis penuh), angka `1` di Model dan `*` di Database.
- Teks relasinya: "perubahan pada WebController berpengaruh pada function di ModelWeb" (jadi panah dari Model ke Controller).

**Punyamu sekarang (v19):** panah keluar **dari** Controller naik ke Model, Biteship, dan Midtrans. Arahnya kebalikan contoh.

**Usulan:**
- Controller di atas, View di kiri atas dengan panah → Controller.
- Model, `BiteshipAPI`, dan `MidtransAPI` di bawah Controller, masing-masing panah **naik menuju** Controller.
- Database di bawah Model, dihubungkan asosiasi garis penuh (`1` di Model, `*` di Database).
- Ini sesuai jawabanmu sebelumnya: "semuanya terpusat pada controller".

### B2. Database hanya variabel, tanpa function
**Contoh teman:** "Database di-setting 1 kali dan mengikuti konsep MVC, sehingga hanya ada variabel db"; "Tidak ada function". Di sequence, pesan Model → Database diberi label variabel `$db`.

**Punyamu (v19):** Database diberi function `first()`, `all()`, `run()`, `put()`, `head()`. Di sequence, labelnya `first()` dan `run()`.

**Usulan:**
- Database kembali hanya punya variabel (`+DB: D1Database`, dan `+PHOTOS: R2Bucket` untuk YGR-002).
- Pesan Model → Database di sequence diberi label variabel **`DB`** (setara `$db` milik teman). Tetap memenuhi catatan dosen "jangan tampilkan GET".
- Teks Langkah 2 dan 3 Class Diagram disesuaikan ("tidak ada function, hanya variabel DB").

### B3. Struktur teks Class Diagram mengikuti pola teman
Pola teman (4 langkah bernomor):
1. **Jumlah class**: total class/file seluruh website, lalu "khusus fitur ini ada N class", diberi label peran:
   1.1 Database (Class Koneksi), 1.2 … (Class Model), 1.3 … (Class Controller), 1.4 … (Class View).
2. **Logic class**: 2.1 Database disetting sekali, hanya variabel; 2.2 Model punya variabel dan function; 2.3 Controller hanya function; 2.4 View hanya function yang memakai method Controller.
3. **Rincian variabel** (3.1 sampai 3.4) lalu **rincian function per class** (nama function = kegunaannya).
4. **Relasi class**: 4.1 Model–Database (asosiasi, "bisa akses 1 data atau banyak data"); 4.2 Model–Controller (dependency); 4.3 View–Controller (dependency).

**Punyamu:** sudah ada Langkah 1–4 dengan isi serupa, tetapi belum ada kalimat jumlah class keseluruhan, label "(Class Koneksi/Model/Controller/View)", dan penomoran 1.1, 2.1, dan seterusnya.

**Usulan kalimat pembuka** (cek kebenarannya):
> "Website YUNGROLL memiliki 13 fitur. Seluruh fitur memakai satu controller (ApiRoutes) dan satu koneksi database yang dibuat global. Khusus fitur YGR-002, class yang dibuat ada 4 class: 1.1 Database (Class Koneksi), 1.2 CameraModel (Class Model), 1.3 ApiRoutes (Class Controller), 1.4 CameraForm (Class View)."

### B4. Gabungkan `CameraValidator` ke `CameraModel` **[PUTUSKAN]**
**Contoh teman:** satu fitur = 4 class (Database, Model, Controller, View).

**Punyamu (YGR-002):** 5 class, karena `CameraValidator` terpisah.

**Usulan:** `validateProduct()` dipindah sebagai function di `CameraModel` (validasi memang bagian model), sehingga YGR-002 jadi 4 class persis seperti pola teman. Checkout tetap lebih banyak class karena dosen meminta Biteship dan Midtrans digambar sendiri.

### B5. Format uraian sequence mengikuti pola teman
Pola teman:
- **A. Komponen yang Terlibat:** label tebal: `Aktor:`, `Class View (Boundary):`, `Class Controller (Control):`, `Class Model (Entity):`, `Class Database:`.
- **B. Rincian Pemetaan Aktivitas & Pemanggilan Function (Sebelum Gambar):** langkah bernomor, lalu **Kondisi Alternatif (alt)** dengan sub-nomor, misalnya `6.1 alt (true) …` dan `6.2 alt (false) …`.

**Punyamu:** "Komponen yang terlibat:" dan "Logika sequence:" berupa daftar `1)`. Isi `alt` masih tergabung dalam kalimat "Jika …".

**Usulan:** ganti judul menjadi "A. Komponen yang Terlibat" dan "B. Rincian Pemetaan Aktivitas & Pemanggilan Function (Sebelum Gambar)", dan pisahkan cabang `alt (true)` dan `alt (false)` sebagai sub-nomor.

### B6. Gaya gambar sequence mengikuti contoh teman
| Hal | Contoh teman | Punyamu | Usulan |
|---|---|---|---|
| Activation bar | Batang panjang di Controller dan Model selama memproses | Hanya pada pesan ke diri sendiri | Tambah batang aktivasi di Controller dan Model |
| Hasil ke View | Controller **memanggil function View** (`renderFormEdit()`, `tampilPesanStatus()`) | Panah balik `return (…)` ke View | Opsional: ganti dengan pemanggilan function View |
| Label ke Database | `$db` | `first()`, `run()` | `DB` (lihat B2) |
| Kotak `alt` | Tidak penuh (salah) | Penuh | Pertahankan |

### B7. Nama kolom sistem: "Aplikasi" atau "Website" **[PUTUSKAN]**
**Contoh teman:** kolom use case deskripsi dan lajur activity diagram memakai **"Website"**; lajur aktor ditulis nama aktornya ("Calon Penyewa").

**Punyamu:** "Aplikasi" dan "Aktor (Pengunjung)".

**Usulan:** opsional. Punyamu sudah konsisten; ganti hanya kalau dosen menyinggungnya.

### B8. Panah `<<include>>` di Use Case Diagram **[PUTUSKAN]**
**Contoh teman:** garis putus-putus `<<include>>` **memakai kepala panah** menuju Login (sesuai UML standar).

**Punyamu:** sengaja **tanpa** kepala panah (keputusan revisi sebelumnya: "use case diagram tanpa panah").

**Usulan:** kalau contoh teman ini sudah dinilai benar oleh dosen, tambahkan kepala panah pada `<<include>>` saja (garis aktor ke use case tetap tanpa panah).

---

## C. Dampak bila semua usulan dikerjakan
| Bagian SRS | Perubahan |
|---|---|
| Gambar 18 dan 19 (Class Diagram) | Digambar ulang: panah menuju Controller, Database asosiasi tanpa function |
| Teks Class Diagram YGR-002 dan checkout | Ditulis ulang dengan pola 1.1–4.3 |
| Gambar 20–24 (Sequence) | Digambar ulang: label `DB`, batang aktivasi |
| Uraian sequence | Judul A/B dan sub-nomor `alt` |
| Gambar 1–2 (Use Case) | Hanya bila B8 disetujui |
| Use case deskripsi dan activity | Hanya bila B7 disetujui |
| Kode website | Tidak berubah |

## D. Yang perlu kamu jawab sebelum aku kerjakan
1. **B1:** panah Class Diagram dibalik menuju Controller seperti teman? (saran: **ya**)
2. **B2:** Database tanpa function, label sequence `DB`? (saran: **ya**)
3. **B4:** `CameraValidator` digabung ke `CameraModel`? (saran: **ya**)
4. **B6:** Controller memanggil function View (bukan `return`)? (saran: opsional)
5. **B7:** ganti "Aplikasi" menjadi "Website"? (saran: tidak perlu)
6. **B8:** tambah kepala panah pada `<<include>>`? (saran: **ya**, jika contoh teman sudah dinilai benar)
