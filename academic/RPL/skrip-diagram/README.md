# Skrip diagram dan perapian SRS YUNGROLL

Skrip ini menghasilkan gambar diagram dan merapikan berkas SRS sampai versi (17) FINAL (12 Nov 2026). Sebelumnya skrip ini hanya ada di folder sementara Windows, jadi disalin ke sini agar tidak hilang.

## Kebutuhan
- **Python 3** dengan `lxml` dan `Pillow`. PyMuPDF (`pymupdf`) dipakai hanya untuk mengecek PDF.
- **Node.js** dengan `sharp`. Skrip `.mjs` memuat `sharp` dari `node_modules` repo YUNGROLL lewat path absolut. Kalau dijalankan di komputer lain, ubah path itu atau jalankan `npm install sharp` di folder skrip.
- **Microsoft Word** (Windows) untuk Update Field, Daftar Isi, dan ekspor PDF. Langkah ini dijalankan lewat PowerShell COM, tidak ada skripnya di folder ini.
- Path di dalam skrip masih menunjuk ke folder sementara (`AppData/Local/Temp/claude/...`). Sesuaikan dulu sebelum dipakai ulang.

## Isi
| Folder | Berkas | Fungsi |
|---|---|---|
| activity | `uc.json` | Isi tabel Use Case Deskripsi yang diambil dari docx |
| | `uc2spec.py` | Mengubah `uc.json` menjadi `spec_uc.json`: langkah Aktor/Aplikasi ke lajur, klausa "Jika … maka" menjadi decision Ya/Tidak, error kembali ke formulir |
| | `gen_uc.mjs` | Menggambar 13 activity diagram (SVG/PNG) dari `spec_uc.json`, tanpa fork bar |
| | `swap.py` | Mengganti gambar activity di docx memakai ukuran dari `ukuran.json` |
| erd | `erd4.mjs`, `swap_erd.py` | ERD Chen radial (11 tabel) dan penggantinya di docx |
| physical-model | `fis.mjs`, `tabel.json`, `swap_phys.py` | Physical model (kolom, tipe, PK/FK, crow's foot) dari `tabel.json` |
| sequence-class | `swap_seq.py`, `order.json`, `swap_cls.py` | Mengganti gambar sequence dan class di docx |
| dokumen | `ucd2.py` | Gaya tabel Use Case Deskripsi mengikuti contoh dosen |
| | `final.py`, `fix2.py` | Perapian isi: caption, kalimat pengantar, nama tombol, angka |
| | `rapat.py` | Merapatkan tata letak: batas tinggi gambar, urutan sequence, keepNext, spasi daftar isi |
| | `tabel8pt.py` | Mengubah teks semua tabel menjadi 8 pt |
| lama-build-awal | `bangun.py`, `bangun2.py`, `ucd.py` | Build pertama yang memindahkan isi ke template `(10).docx` |

**Gambar sequence dan class** (Gambar 18–24) digambar sebagai widget di Claude Docs, jadi tidak ada skripnya di sini. Gambar finalnya ada di `gambar-diagram/` pada zip backup.

## Alur ubah activity setelah Use Case Deskripsi berubah
1. Perbarui `uc.json`, atau ambil ulang dari docx.
2. Jalankan `python uc2spec.py`, lalu `node gen_uc.mjs`.
3. Ganti gambar di docx dengan `swap.py`.
4. Buka docx di Word, Update Field (Ctrl+A lalu F9), lalu simpan.
