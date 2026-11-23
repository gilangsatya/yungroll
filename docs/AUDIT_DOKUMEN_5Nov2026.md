# Audit dokumen vs kode (5 Nov 2026)

Dasar: kode di branch `redesign-claude` (deploy `dd10084d`, lalu rapikan JS), SRS terbaru `SRS_Musketeers_RPL_Revisi10_Final26_4Nov2026.docx`, lima berkas MPTI di `academic/mpti/`. Tidak ada fitur baru yang ditambahkan.

## A. Bukti fungsi (yang benar-benar dijalankan)
- `npm run check` exit 0 (46 berkas); `npm test` 130/130 (mock, bukan layanan live).
- Uji lokal terisolasi (data sementara, bukan database produksi): semua halaman publik 200, `/admin` tanpa sesi dialihkan, API admin tanpa sesi 401, login salah 401 dan login benar 200, tulis tanpa CSRF 403, CRUD ulasan, unggah foto review, `/data.js` memuat ulasan, kartu ulasan tampil dengan tombol utas X, konsol browser tanpa galat, tanpa overflow horizontal.
- Situs live (`yungroll-test.yungroll-gilang.workers.dev`): bagian kepercayaan X, ulasan, dan tombol utas ada; How it works dan Good to know sudah hilang.
- **Belum terbukti** (batas tes mock): Biteship live, popup Midtrans (metode pembayaran masih menunggu aktivasi), webhook publik, pengiriman Inbox Resend, kompatibilitas perangkat, tes nyata Rp10.000.

## B. SRS Final26: selisih dengan kode
Angka yang diperiksa cocok: quote ongkir 3 menit (180000 ms), foto maks 4 MiB, kunci stok, P-001..P-008 dan YGR-001..YGR-003.

| # | Fitur di kode | Di SRS | Usulan |
|---|---|---|---|
| 1 | Login Google opsional + "Pesanan saya" (`/api/me`, `/api/auth/google/*`, `/api/my/orders`, tabel `visitors`) | Tidak ada | Tambah **P-009** (Masuk dengan Google, opsional) di Tabel 2, 4.1, use case, activity, sequence, 2.1/2.6 |
| 2 | Ulasan pembeli dikelola Admin (foto, username, urut, sembunyikan) | Tidak ada | Tambah **YGR-004** Mengelola Ulasan; ubah kode fitur Admin menjadi YGR-001..YGR-004 |
| 3 | Atur 5 foto hero beranda (`hero_config`) | Tidak ada | Masukkan ke YGR-002 (kamera, kuis, hero) atau YGR-004 |
| 4 | Tautan X @_yungroll (navbar, kepercayaan, checkout) | Tidak ada | Satu butir di P-001/Beranda; opsional |
| 5 | Beranda: hero, katalog, kepercayaan X, ulasan, galeri, rental, guide | Deskripsi beranda lama (cerita/fakta) bila ada | Periksa 4.1 P-001; hapus sebutan "How it works/Good to know" |
| 6 | Sequence Diagram P-005/P-006 | Belum sesuai gaya dosen (lifeline Model, activation bar, nama fungsi, alt) | Gambar ulang (sudah disepakati ditunda) |

Catatan: ubah SRS hanya di salinan baru (Final27), bukan menimpa Final26. Setiap perubahan fitur harus sinkron ke Tabel 2, 4.1, use case, activity, use case diagram, 2.1/2.6/Tabel 3, Bab 6, dan riwayat revisi.

## C. MPTI (Milestone, Risiko, Charter, WBS, Tracking, Biaya)
- Milestone menyebut "tampilan Flash Diary": **perlu dikonfirmasi** desain mana yang berlaku (branch `redesign-claude` = Flash Diary; CLAUDE.md menyebut v3 Apple-clean di `redesign-v3/v4`). Dokumen harus satu nama.
- Login Google dan ulasan belum tercermin di WBS/Milestone: tambah satu butir tugas masing-masing (login opsional Google OAuth; kelola ulasan) di Sprint yang sesuai, tanpa mengubah total biaya.
- Terbuka sejak sebelumnya (tidak saya tebak): penomoran minggu Milestone/Charter vs Tracking, isi Tracking minggu 6+, bobot risiko.
- TPDB: folder `academic/TPDB` masih kosong; rubrik/brief belum ada.

## D. Dokumen teknis di `docs/`
- Diperbarui: `CLAUDE.md` (aturan format baru), `docs/CODE_MAP.md` (hapus `story.js`, catatan format).
- Perlu diperbarui bila kamu setuju: `PROGRESS_SUMMARY.md`, `CURRENT_SNAPSHOT.md` (angka tes 130, fitur login/ulasan).
