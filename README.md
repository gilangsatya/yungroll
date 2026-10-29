# YUNGROLL v10.4.3 — Simplified Product Editor / Flash Editorial / Cloudflare D1 / R2 / Midtrans Sandbox / Resend

**Status:** build untuk pengujian lokal, BUKAN website pembayaran Production. v10.4.3 menyederhanakan editor produk dan menambahkan preview file foto sebelum upload, tanpa mengganti identitas Flash Editorial. Tidak ada uang nyata dalam transaksi Sandbox.

Paket ini **langsung flat**: folder proyek yang benar memuat `package.json`, `wrangler.jsonc`, `src`, `public`, `migrations`, `01_SETUP_LOKAL.cmd`, dan `02_JALANKAN_WEBSITE.cmd` tanpa subfolder proyek ganda.

## Mulai paling cepat di Windows

1. Ekstrak ZIP ke folder **baru**. Buka folder itu di VS Code (File → Open Folder).
2. Klik dua kali `01_SETUP_LOKAL.cmd` dari File Explorer (atau melalui PowerShell: `./01_SETUP_LOKAL.cmd`). Pada prompt migrasi D1, ketik `Y` dan Enter. **Hanya sekali per folder baru**.
3. Buka file `.dev.vars` yang dibuat setup, **BUKAN `.dev.vars.example`**. Isi `ADMIN_PASSWORD` unik setidaknya 10 karakter untuk test lokal; lebih baik 14+ karakter. Simpan.
4. Klik dua kali `02_JALANKAN_WEBSITE.cmd`, atau jalankan `./02_JALANKAN_WEBSITE.cmd` dari PowerShell. Biarkan terminal berjalan.
5. Kunjungi `http://127.0.0.1:8787/admin-login.html` dan login. Di atas dashboard ada tautan **Uji Email** yang langsung mengarah ke bagian tes.
6. Hari berikutnya **cukup jalankan nomor 2**. Tidak perlu install ulang, migrasi ulang, atau menjalankan nomor 1 setiap membuka website.

Perintah alternatif di terminal VS Code (setelah setup dan dari folder yang memuat `package.json`): `npm run dev` (BUKAN `npm dev`).

## Satu file untuk setup Resend: `.dev.vars`

**Semua setting EMAIL untuk lokal kini berada dalam SATU file `.dev.vars`**. Jangan edit `.dev.vars.example` kecuali untuk melihat contohnya.

Contoh konfigurasi **tanpa kredensial asli**:

```dotenv
ADMIN_PASSWORD=PASSWORD_BUATAN_SENDIRI_MINIMAL_14_KARAKTER
RESEND_API_KEY=re_TEMPEL_API_KEY_RESMI_DI_SINI
ENABLE_SANDBOX_EMAIL=true
RECEIPT_FROM=YUNGROLL <onboarding@resend.dev>
YUNGROLL_WA_NUMBER=628XXXXXXXXXX
BITESHIP_API_KEY=
MIDTRANS_SERVER_KEY=
MIDTRANS_CLIENT_KEY=
TURNSTILE_SECRET_KEY=
```

Keterangan:
- `onboarding@resend.dev` **hanya untuk uji ke alamat email yang terdaftar pada akun Resend milikmu**. Jangan menguji ke email teman dengan alamat pengirim ini.
- Setelah **yungroll.com berstatus Verified** di https://resend.com/domains, ubah `RECEIPT_FROM=YUNGROLL <receipt@yungroll.com>` dan boleh menguji ke penerima yang menyetujui tes. Verifikasi DNS domain **tidak otomatis berlangsung** dengan memasukkan API key. 
- `ENABLE_SANDBOX_EMAIL=true` mengaktifkan pengiriman; default `false` sengaja dibuat aman.
- `YUNGROLL_WA_NUMBER` harus nomor sungguhan berformat `628...` tanpa spasi, tanpa `+`.
- **Simpan dan restart server setelah mengubah file.** Config pada dashboard hanya memeriksa format dan keberadaan key, bukan menghubungi Resend atau memastikan Inbox.

### Tes A — Email biasa, tanpa checkout (prioritas)

1. Pastikan `RESEND_API_KEY`, pengirim, WA, dan flag di `.dev.vars` sudah diisi; restart website.
2. Buka `http://127.0.0.1:8787/admin-login.html` → login → klik **Uji Email ↗** di header.
3. Klik **Cek konfigurasi**. Teks akan menjelaskan setting yang masih hilang (tanpa membuka key).
4. Isi **dua kali** email penerima yang benar dan klik **Kirim email percobaan**.
5. Periksa https://resend.com/emails dan Inbox/Spam. HTTP error akan ditampilkan lebih spesifik di admin (mis. 401 key ditolak, 403 pengirim atau penerima tidak diizinkan, 422 alamat/domain). **Status accepted bukan bukti delivered**.
6. Hanya 3 tes per jam, admin login + CSRF, dan hanya localhost. Email tes diberi label **bukan bukti pembayaran**.

### Tes B — Receipt otomatis SETELAH checkout Sandbox

1. `BITESHIP_API_KEY`, `MIDTRANS_SERVER_KEY`, dan `MIDTRANS_CLIENT_KEY` harus terisi di `.dev.vars` dan **Sandbox**, jangan Production. Isi setting Resend seperti Tes A.
2. Di katalog, publikasikan **produk DEMO saja untuk pengujian**, jangan menawarkan stok yang belum valid. Pilih produk tersebut, checkout dengan email yang kamu kontrol, pilih wilayah serta ongkir Biteship, lalu selesaikan pembayaran melalui Midtrans **Sandbox**.
3. Pada checkout tekan **Periksa status dari Midtrans** untuk meminta backend memverifikasi status. Bila settlement/paid, sistem mencoba mengirim receipt secara otomatis. Halaman bisa memperlihatkan status `not_sent` sementara karena pengiriman dijalankan asynchronously.
4. Bila tidak muncul, buka Admin → **Pesanan & receipt** → klik **Verifikasi Midtrans & cek receipt** pada order checkout. Tombol ini memeriksa Midtrans server-to-server, baru kemudian memproses email jika lunas. Tidak boleh mengirim ulang pada order `accepted` yang sama secara otomatis.
5. Periksa status receipt serta Resend → Emails / Inbox. Jika email salah, gunakan **Perbaiki email / kirim receipt** setelah mengecek Resend untuk menghindari pesan ganda.

**Penting:** tombol uji pembayaran Rp10.000 **bukan checkout pembeli**, tidak menyimpan data penerima dan **tidak memicu receipt**. Untuk menguji receipt gunakan checkout kamera Sandbox yang lengkap.

## Mempertahankan data katalog lokal v10.3

**Folder versi baru mempunyai database D1 lokal sendiri.** Data kamera yang sudah kamu buat di v10.3 tidak otomatis ikut pindah. Bila ingin menggunakannya lagi:

1. **Matikan kedua server** (Ctrl+C pada terminal Wrangler), jangan sambil D1 aktif.
2. Buat salinan cadangan (ZIP/Copy) folder lama dan baru.
3. Di folder v10.3, salin seluruh direktori **`.wrangler/state`** ke posisi **`.wrangler/state`** versi v10.4 sebelum mulai mengedit katalog baru. Bila sudah ada state v10.4, backup dulu agar tidak tertimpa.
4. Copy `.dev.vars` **dengan aman melalui File Explorer lokal saja** jika ingin mempertahankan kredensial. Tambahkan 3 setting email baru (`ENABLE_SANDBOX_EMAIL`, `RECEIPT_FROM`, `YUNGROLL_WA_NUMBER`) pada file tersebut. Jangan menyertakan secrets dalam ZIP atau screenshot.
5. Jalankan `npm run db:local` setelah transfer untuk menerapkan migrasi yang mungkin belum ada, kemudian `02_JALANKAN_WEBSITE.cmd`.

Jangan copy `.wrangler/state` dari database Cloudflare online; transfer di sini hanya untuk **state lokal**. Tidak ada sinkronisasi otomatis antar folder atau dari laptop ke iPhone. Admin dapat dipakai dari iPhone setelah deployment HTTPS terpisah.

## Keamanan dan batasan

- **Jangan unggah** `.dev.vars`, `node_modules`, `.wrangler` atau token ke publik. Paket ini tidak menyertakan API key asli.
- Jika password atau key sebelumnya pernah terlihat dalam screenshot/chat, **rotasi token dan ganti password** sebelum mengaktifkan integrasi.
- Pengiriman receipt bergantung pada Midtrans Sandbox terverifikasi. `accepted` hanya status penerimaan Resend; status delivery final perlu dicek pada Resend Dashboard.
- Versi ini **tidak production-ready**. Masih diperlukan uji end-to-end email nyata, keamanan login, stok kamera unik, webhook publik, DNS, pengiriman, dan deployment sebelum menerima pelanggan sesungguhnya.
- WhatsApp menggunakan tautan `wa.me` dengan Order ID/pesan contoh, bukan otomatis mengirim chat.
- Rental tetap informatif, belum ada reservasi otomatis.

## Tes kode tanpa mengirim email nyata

Jalankan `03_UJI_KODE_OTOMATIS.cmd` atau di terminal:

```powershell
npm run check
npm test
```

Pengujian otomatis menggunakan *mock* layanan Midtrans dan Resend; tidak membuktikan layanan nyata/Inbox. Dokumen uji di `docs/TESTING_CHECKLIST.md`.

## Editor produk v10.4.3

Form kamera kini hanya meminta **Merek, Model / Unit, Harga jual (IDR/Rp), Status, dan Deskripsi kondisi lengkap**. Kategori, memory card, resolusi, dan spesifikasi LCD tidak lagi ditampilkan pada editor maupun detail produk publik. Deskripsi kondisi dapat memuat hingga 4.000 karakter.

- Foto cover, empat foto kondisi, dan hasil jepretan menampilkan **preview lokal setelah file dipilih**. Preview belum diunggah sampai tombol Simpan ditekan.
- Batas ukuran **maksimal 4 MiB per file foto** (bukan total seluruh foto). Format yang diterima: JPG/JPEG, PNG, dan WebP. HEIC iPhone harus dikonversi ke JPEG terlebih dahulu.
- Maksimal empat foto kondisi dan enam hasil jepretan per kamera. Untuk menerbitkan kamera non-demo, empat foto kondisi dan minimal satu hasil jepretan tetap wajib tersedia.
- Harga dimasukkan sebagai angka rupiah tanpa titik (contoh `2350000`); tampilan katalog dan daftar admin memformatnya menjadi Rupiah.

## Teknologi dan lokasi perubahan

- Frontend: `public/` (Flash Editorial)
- Dashboard/editor produk: `public/admin.html`, `public/admin-panel.js`, `public/admin-panel.css`
- Backend API dan trigger receipt: `src/worker.js`; template email: `src/core.js`
- Database: `migrations/0001_schema.sql` dan `0002_demo_seed.sql`, D1 lokal `.wrangler/state`
- Konfigurasi runtime lokal: `.dev.vars`; `wrangler.jsonc` untuk binding D1, R2, aset, dan parameter shipping publik.

Domain YUNGROLL: **yungroll.com** (dua huruf L). Semua pembayaran dalam paket ini **Midtrans Sandbox**.

## Troubleshooting receipt email
- Status `LUNAS` tidak menjamin email diterima. Status-check checkout menunggu hasil receipt dan menampilkan status/error email terbaru.
- Resend test sender `onboarding@resend.dev` dibatasi untuk alamat email akun Resend. Untuk alamat pelanggan lain, verifikasi domain pengirim dan gunakan alamat domain tersebut.
