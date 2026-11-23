# Progres SRS RPL, 20 November 2026

## Prompt terakhir (sebelum disimpan)
"draw io nya gimana? aku dari lokal tinggal copas ke yang web ajakah soalnya nanti dikasih ke dosen linknya"

Jawaban yang diberikan: jangan copas XML. Buka lima file dari `academic/RPL/drawio/` lewat app.diagrams.net (File → Open from → Device), simpan ke Google Drive, lalu Share → Anyone with the link → Viewer. Di salinan web, hapus halaman "Physical Model ERD" dari ERD sebelum dibagikan.

## Status
- **SRS final:** `academic/RPL/SRS - Musketeers (RPL) (15).docx` dan `.pdf` (75 halaman). Daftar isi, tabel, dan gambar sudah cocok dengan halaman.
- **UTS RPL:** `academic/RPL/UTS RPL.docx` dan `.pdf` sudah diperbarui dari SRS (15).
- **Commit lokal:** `0e1daa4` di branch `redesign-claude`. Belum di-push, karena repo belum punya remote.
- **Referensi dosen:** sudah lengkap menurut konfirmasi kamu. Tidak ada referensi yang kurang.
- **Versi kumpul:** Word SRS (15). Google Docs tidak dilanjutkan.

## Yang perlu kamu cek sendiri
1. Buka PDF SRS (15) dan lihat halaman 32 (sub-alur Hapus kamera), 38 (Gambar 7), dan 44 (Gambar 13).
2. Buka lima file draw.io di app.diagrams.net dan pastikan garis dan teks hitam terbaca.
3. Di salinan web ERD, hapus halaman Physical Model sebelum dibagikan.

## Yang belum dikerjakan
- **Push ke remote:** tunggu URL repo dari kamu, atau nama repo baru yang mau dibuat lewat `gh`.
- **Dua file untuk dikeluarkan dari commit (opsional):** `academic/RPL/drawio/.$Activity Diagram Yungroll.drawio.bkp` dan `docs/data-catatan-notes-iphone.txt`.
- **Gambar 13 di SRS** masih kecil karena kotaknya mengikuti ukuran lama. Kalau mau diperbesar, kotak gambarnya perlu dilebarkan dan halaman bisa bergeser.

## Referensi file kunci
- Skrip SRS: `academic/RPL/skrip-diagram/srs15_istilah.py`, `srs14_final.py`, `srs14_rapi.py`
- Generator Activity: `academic/RPL/skrip-diagram/activity/gen_uc_drawio.mjs` dan `spec_uc.json`
- Gambar siap pakai: `academic/RPL/output/gambar-sinkron/`
- Keputusan: `docs/DECISION_LOG.md` (D-061 sampai D-065)
