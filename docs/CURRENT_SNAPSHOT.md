# CURRENT PROJECT SNAPSHOT

**Tanggal:** 29 Oktober 2026

## Website YUNGROLL

**Source code terbaru yang tersedia:**
`YUNGROLL_v10_4_3_PRODUCT_EDITOR_Full_Project.zip` (versi package
10.4.3).

### Pemeriksaan yang benar-benar dilakukan pada source v10.4.3

-   `npm run check`: berhasil (perintah memeriksa sintaks
    `src/worker.js`, `public/js/app.js`, `public/admin-panel.js`, dan
    `public/admin-login.js`).
-   `npm test`: **51/51 pengujian otomatis lulus**, dijalankan pada
    salinan ZIP yang diekstrak di lingkungan kerja.
-   Pengujian memakai mock untuk layanan eksternal. Ini **tidak**
    membuktikan pembayaran Midtrans live, pengiriman Biteship live,
    email benar-benar masuk Inbox, uji browser end-to-end, deployment
    Cloudflare, atau Production readiness.

### Status V5 (30 Oktober 2026, branch `redesign-v4`, lokal)

-   Hero dua panel + carousel unit Ready, galeri tiga foto, kartu produk
    sama rata dengan badge Ready/On hold/Sold, seksi dipadatkan.
-   Keamanan: header + CSP di semua respons, font host sendiri, body
    JSON wajib `application/json` ≤64 KiB, rate limit tambahan,
    `robots.txt`; `tests/security.test.js`.
-   CSS publik 111.574 → 83.678 byte (−25%); aset tak terpakai dihapus.
-   Rincian, angka, dan batasan: `docs/V5_PROGRESS.md`. Hasil
    `npm run check`/`npm test` terakhir dicatat di sana (mock, bukan
    layanan live; belum di-deploy).

### Fitur dan perubahan terbaru

-   Flash Editorial tetap menjadi baseline desain di `master`. Branch
    `redesign-v3` berisi arah Apple-clean v3 atas keputusan pemilik
    (belum di-merge; lihat `docs/PROGRESS_SUMMARY.md`).
-   Editor produk disederhanakan: Merek, Model/Unit, Harga jual IDR,
    Status, Deskripsi kondisi, dan foto.
-   Field kategori, memory card, resolusi, dan LCD dihapus dari editor
    dan detail publik.
-   Deskripsi kondisi mendukung hingga 4.000 karakter.
-   Preview lokal foto tampil setelah file dipilih; file baru diunggah
    ketika Simpan ditekan.
-   Maksimum 4 MiB per file foto; format JPG/JPEG, PNG, WebP. HEIC
    iPhone perlu dikonversi ke JPEG.
-   Maksimum 4 foto kondisi dan 6 foto hasil jepretan; publikasi kamera tidak lagi mewajibkan jumlah minimum foto (keputusan pemilik 2026-10-30);
    non-demo membutuhkan foto kondisi dan setidaknya satu hasil jepretan
    sesuai validasi source.
-   Versi 10.4.3 membawa perubahan editor terbaru dan mencakup perbaikan
    status receipt dari v10.4.2.

### Status operasional

-   Midtrans tetap menggunakan endpoint **Sandbox**.
-   Resend perlu dites end-to-end. `accepted` berarti Resend menerima
    permintaan, bukan jaminan email sampai ke Inbox.
-   `onboarding@resend.dev` dibatasi untuk testing ke alamat email yang
    diizinkan/terdaftar pada akun Resend. Untuk penerima pelanggan,
    verifikasi `yungroll.com` di Resend dan gunakan pengirim dari domain
    terverifikasi.
-   Tombol tes pembayaran Rp10.000 adalah tes koneksi terpisah;
    transaksi itu tidak menyimpan email buyer dan tidak memicu receipt
    checkout. Untuk tes receipt, lakukan checkout kamera lengkap dengan
    alamat email yang dikuasai, ongkir, dan pembayaran Sandbox.
-   Data kamera dalam seed/demo bukan inventaris nyata. Jangan
    menerbitkannya sebagai stok yang siap dijual.
-   Belum ada bukti deployment Production atau transaksi pelanggan
    nyata.

## RPL

-   SRS sumber yang tersedia: `SRS - Musketeers (RPL) (4).docx`, 24
    halaman, riwayat revisi tertulis 26 Oktober 2026.
-   Ada salinan hasil format yang dibuat dalam percakapan:
    `YUNGROLL_SRS_RPL_TEMPLATE_DOSEN_FINAL.docx` dan PDF preview.
    **Belum ada konfirmasi bahwa file ini sudah final secara isi atau
    sudah dikumpulkan.**
-   Bagian 2.2 menggunakan dua kategori: Pengunjung dan Admin YUNGROLL.
-   Sembilan use case YGR-001--YGR-009 serta Activity Diagram sudah
    tercantum.
-   Bagian 4.5 (ERD/Class Diagram), 4.6 (Sequence Diagram), 5
    (nonfungsional), dan 6 (ketentuan data/validasi) masih memiliki
    placeholder "belum dicantumkan" pada SRS sumber. Lengkapi hanya
    sesuai tahap dan arahan dosen.

## MPTI

-   Dokumen tersedia: Project Charter, WBS, milestone revisi sampai
    manajemen risiko, spreadsheet manajemen risiko, dan spreadsheet
    Project Tracking.
-   Tahap pengerjaan terakhir yang dinyatakan pengguna: **manajemen
    risiko**, dengan 2 risiko untuk setiap subaktivitas pada kegiatan
    WBS 1 dan 2.
-   Ada inkonsistensi di spreadsheet Project Tracking: minggu 5 ditandai
    `Done`, tetapi Capaian Output tercatat `1%`; minggu 3 `On Progress`
    dengan output `100%`. Jangan memperbaiki angka/status diam-diam;
    konfirmasi dan koreksi berdasarkan kondisi nyata.
-   Jangan mengklaim laporan atau milestone sudah dikumpulkan tanpa
    bukti.

## TPDB

Belum ada rubrik, template, atau deliverable TPDB yang dapat diperiksa
di sumber saat ini. Gunakan fakta bisnis yang sudah ada, tetapi jangan
menebak isi tugas atau status submission.

## Prioritas berikutnya

1.  Tes email biasa lewat fitur Uji Email di Admin dan cek Resend
    Emails.
2.  Tes receipt dengan checkout kamera lengkap melalui Midtrans Sandbox
    (bukan tombol Rp10.000).
3.  Jika receipt berhasil, catat bukti/status tanpa mengklaim
    Production.
4.  Audit SRS dengan template dosen, lengkapi bagian yang memang sudah
    diminta.
5.  Rekonsiliasi status Project Tracking minggu 3 dan 5 dengan progres
    nyata.
6.  Kumpulkan rubrik/brief TPDB terbaru jika akan mengerjakan TPDB.
7.  Sebelum Production: uji webhook, keamanan admin, penguncian
    stok/double-sell, domain/DNS, HTTPS, email sender domain, Biteship
    live, mobile/iPhone, backup, dan alur kegagalan.
