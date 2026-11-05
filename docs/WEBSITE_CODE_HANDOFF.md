# WEBSITE CODE HANDOFF --- YUNGROLL v10.4.3

## Source baseline

Nama file yang tersedia di percakapan:
`YUNGROLL_v10_4_3_PRODUCT_EDITOR_Full_Project.zip`. Package version:
10.4.3. Source code ZIP perlu di-upload terpisah ke Claude saat coding;
file itu tidak ada di memory pack ini.

## Struktur teknis

-   `public/`: HTML, CSS, JavaScript frontend; Flash Editorial.
-   `src/worker.js`: Worker/API, admin, checkout, payment status,
    receipt flow.
-   `src/core.js`: core helpers/template email.
-   `src/rentals.js`: rental information/related logic.
-   `migrations/0001_schema.sql`, `0002_demo_seed.sql`: schema dan seed
    demo.
-   `wrangler.jsonc`: binding Workers, Static Assets, D1, R2, parameter
    pengiriman.
-   `tests/*.test.js`: test otomatis.
-   `README.md`: setup lokal, konfigurasi, email, checkout,
    troubleshooting.
-   `.dev.vars`: konfigurasi rahasia lokal; tidak boleh dibagikan atau
    dimasukkan ke Git/ZIP.

## Hasil test yang benar-benar dijalankan

Pada salinan ZIP v10.4.3 yang diekstrak: - `npm run check` berhasil. -
`npm test`: 51 test, 51 pass, 0 fail. Tes mencakup validasi, mock alur
worker/admin, email flow, receipt trigger, status Sandbox, UI contract,
editor produk, dan keamanan endpoint pada mock.

**Batas hasil tes:** tes otomatis menggunakan mock. Belum membuktikan
email benar-benar sampai Inbox, Midtrans/Biteship live, UI lolos semua
perangkat/browser, webhook publik, keamanan Production, atau deployment.

## Menjalankan lokal (Windows)

1.  Ekstrak ZIP kode ke folder baru dan buka folder yang berisi
    `package.json` di VS Code.
2.  Jalankan `setup.cmd` sekali per folder baru; ikuti prompt
    migrasi D1 lokal.
3.  Isi `.dev.vars` lokal dengan password admin uji dan kredensial
    Sandbox/Resend yang sah. Jangan kirim file itu ke AI.
4.  Jalankan `run.cmd` atau `npm run dev`.
5.  Buka `http://127.0.0.1:8787/admin-login.html`.
6.  Tes otomatis: `npm run check` dan `npm test`.

Folder baru mempunyai state database lokal sendiri. Data dari versi
sebelumnya tidak otomatis pindah. Backup sebelum migrasi/copy database
lokal.

## Variabel konfigurasi (nama saja; jangan masukkan nilai rahasia ke memory)

-   `ADMIN_PASSWORD`
-   `BITESHIP_API_KEY`
-   `MIDTRANS_SERVER_KEY` (Sandbox untuk testing)
-   `MIDTRANS_CLIENT_KEY` (Sandbox untuk testing)
-   `RESEND_API_KEY`
-   `ENABLE_SANDBOX_EMAIL=true` untuk email testing lokal
-   `RECEIPT_FROM`
-   `YUNGROLL_WA_NUMBER`
-   `TURNSTILE_SECRET_KEY` bila anti-bot digunakan
-   `GOOGLE_CLIENT_ID` dan `GOOGLE_CLIENT_SECRET` untuk login Google opsional pengunjung (kosongkan = tombol Masuk tidak tampil)

Jangan menyimpan key asli dalam Project Knowledge. Gunakan `.dev.vars`
lokal.

### Ulasan pembeli (D-035)

Dikelola admin di tab "06 / Ulasan pembeli" pada dashboard. Terapkan `0006_reviews.sql` dengan `npm run db:local` dan `npm run db:remote` sebelum memakainya online. Rute: `GET/POST /api/admin/reviews`, `POST /api/admin/reviews/order`, `PATCH/DELETE /api/admin/reviews/:id` (`src/routes/admin.js`); tampil publik lewat `/data.js` (`reviewsDataJs` di `src/data/store.js`) dan dirender di `public/js/app.js`. Tes: `tests/reviews.test.js`.

### Login Google opsional pengunjung (D-034)

1.  Google Cloud Console → Credentials → OAuth client ID (Web application). Redirect URI: `https://yungroll.com/api/auth/google/callback`, versi `www`, alamat `workers.dev`, dan `http://localhost:8787/...` / `http://127.0.0.1:8787/...` untuk lokal. Scope hanya `openid email profile`.
2.  `GOOGLE_CLIENT_ID` boleh ditaruh di `wrangler.jsonc` (`vars`); `GOOGLE_CLIENT_SECRET` hanya lewat `npx wrangler secret put GOOGLE_CLIENT_SECRET` (online) atau `.dev.vars` (lokal). Jangan ditempel ke chat atau dokumen.
3.  Terapkan migration: `npm run db:local` dan `npm run db:remote` (`0005_visitors.sql`: tabel `visitors`, `visitor_sessions`, kolom `orders.visitor_id`).
4.  Rute: `GET /api/auth/google/start`, `GET /api/auth/google/callback`, `GET /api/me`, `POST /api/auth/logout`, `GET /api/my/orders`, `DELETE /api/me` (`src/routes/visitor.js`, `src/lib/google.js`). Tes: `tests/visitor-login.test.js` (Google dan database tiruan).

## Tes email dan receipt

### Tes email biasa

Admin → Uji Email → Cek konfigurasi → isi email penerima dua kali →
Kirim email percobaan. Periksa Resend Emails dan Inbox/Spam. Tes ini
tidak membuktikan receipt pembayaran.

### Tampilan email (branch `redesign-claude`, 2026-11-01)

Receipt dan email uji (`src/core.js`) memakai kerangka bersama `emailShell`
bergaya "Flash Diary": latar `#F7F6F2`, kartu putih, titik REC oranye pada
wordmark, judul serif (`Instrument Serif` → fallback Georgia, karena font web
umumnya tidak dimuat klien email), tombol WhatsApp oranye `#C2410C`, catatan
Sandbox berlatar `#FBEDE5`. Tata letak tabel `role="presentation"` + style
inline. Receipt kini merinci **harga kamera + ongkir** bila `order.shipping`
bilangan bulat positif dan lebih kecil dari total; selain itu hanya total.
Alur kirim, `idempotencyKey`, dan `receipt_status` tidak berubah. Tes:
`tests/email-flow.test.js` (gaya + rincian ongkir + escape). Pratinjau render
HP 375px dicek lokal; tampilan di Gmail/Outlook asli belum diuji.

### Receipt pembelian

1.  Isi konfigurasi Biteship, Midtrans Sandbox, dan Resend.
2.  Pastikan produk DEMO untuk pengujian, bukan stok nyata.
3.  Checkout kamera lengkap, isi email yang kamu kuasai, pilih wilayah
    dan ongkir Biteship.
4.  Bayar lewat Midtrans Sandbox.
5.  Tekan "Periksa status pembayaran"; backend harus memverifikasi
    status ke Midtrans.
6.  Jika status lunas, sistem mencoba mengirim receipt. Jika perlu,
    Admin → Pesanan & receipt → "Verifikasi Midtrans & cek receipt".
7.  Cek status receipt di Admin dan Resend Emails.

**Penting:** - Tombol tes koneksi Midtrans Rp10.000 adalah order tes
terpisah dan tidak memicu receipt pembelian. - `accepted` artinya Resend
menerima permintaan, bukan jaminan delivery/Inbox. -
`onboarding@resend.dev` hanya untuk alamat penerima yang
diizinkan/terdaftar di akun Resend. Untuk alamat pelanggan, verifikasi
domain `yungroll.com` dan gunakan sender domain yang verified. - Status
pembayaran `LUNAS` tidak otomatis berarti receipt terkirim.

## Status produksi

Belum ada bukti Production-ready. Sebelum menerima pembayaran nyata,
perlu setidaknya: - Integrasi dan konfigurasi Production terpisah dari
Sandbox. - Webhook/validasi status yang diuji live. - Penguncian stok
atomik dan pencegahan double-sell. - Audit keamanan autentikasi/admin
dan konfigurasi secrets. - Domain/DNS/HTTPS, pengujian mobile termasuk
iPhone, backup dan pemulihan. - Biteship live, Resend sender domain
verified, receipt delivery, dan test alur gagal/retry. -
Inventaris/foto/harga/kondisi asli dan kebijakan jual/rental yang benar.

## Mengaktifkan Midtrans Production (4 Nov 2026)
Bawaan kode tetap **Sandbox**. Production hanya aktif di server online bila semua langkah ini dilakukan pemilik:
1. Pasang rahasia di Cloudflare (bukan di repo): `MIDTRANS_SERVER_KEY` (`Mid-server-...`) dan `MIDTRANS_CLIENT_KEY` (`Mid-client-...`), dan variabel `MIDTRANS_ENV=production`. Pastikan `ENABLE_TEST_PAYMENT=true` agar checkout aktif.
2. Dashboard Midtrans Production: isi Payment Notification URL `https://<alamat-website>/api/midtrans/notification` (tes harus HTTP 200).
3. Server lokal tetap memakai kunci Sandbox (`SB-Mid-`) agar tidak ada uang sungguhan saat uji lokal. Kunci tidak cocok dengan lingkungan ditolak 503.
4. Uji satu transaksi nyata kecil (unit uji Rp10.000, lalu arsipkan). Tes otomatis memakai tiruan dan tidak membuktikan Production.
5. Kunci stok: order pending/lunas menahan unit; masa tahan 15 menit (`HOLD_MINUTES` di `src/integrations/midtrans.js`), transaksi Snap kedaluwarsa sama.
