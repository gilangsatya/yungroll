# Panduan Menjelaskan Kode YUNGROLL

Dokumen ini untuk **berlatih menjelaskan** kode ke dosen. Setiap bagian: apa yang terjadi, di file mana (kolom "Cari" untuk Ctrl+Shift+F), kenapa dibuat begitu, dan pertanyaan yang mungkin muncul. Peta file lengkap: `docs/CODE_MAP.md`.

**Cara berlatih:** tutup kode, jelaskan satu alur dengan kata-katamu sendiri sambil menggambar kotak dan panah, lalu buka file dan cocokkan. Jangan menghafal baris; hafalkan urutan langkah dan alasannya.

## 1. Gambaran besar (jawaban 30 detik)
YUNGROLL adalah website jual digicam. Pengunjung membuka halaman (frontend di `public/`), sedangkan semua logika yang perlu rahasia dan dipercaya berjalan di **Cloudflare Worker** (`src/`). Data disimpan di **D1** (database SQL) dan foto di **R2** (penyimpanan file). Pembayaran lewat **Midtrans Sandbox**, ongkir lewat **Biteship**, email receipt lewat **Resend**.

```
Browser ──► Worker (src/worker.js) ──► D1 (data)   R2 (foto)
                │
                ├──► Biteship  (ongkir)
                ├──► Midtrans  (bayar, SANDBOX)
                └──► Resend    (email receipt)
```
**Prinsip yang menyatukan semuanya:** browser tidak dipercaya. Harga, ongkir, dan status lunas selalu dihitung atau diverifikasi di server.

## 2. Perjalanan satu permintaan (`src/worker.js`)
Setiap permintaan masuk lewat fungsi `fetch()` di `worker.js`. Urutan keputusan:
1. Path diawali `/api/` → dikerjakan `routes/api.js` (yang bisa meneruskan ke `routes/admin.js`).
2. `/data.js` → worker membuat file JavaScript berisi daftar produk dari database. Karena itu tag `<script src="data.js">` wajib ada di halaman.
3. `/admin.html` → wajib punya sesi admin, kalau tidak dialihkan ke halaman login.
4. `/checkout` → memakai CSP yang sedikit lebih longgar khusus untuk popup Midtrans.
5. `/assets/uploads/...` → foto unggahan dibaca dari R2.
6. Selain itu → file statis dari folder `public/`.
7. **Semua** jawaban dibungkus `security()` yang menambah header keamanan.

Cari: `export default`, `security(`.

**Kalau ditanya "kenapa dipecah jadi banyak file?"** Satu file 280 baris sulit dijelaskan dan diuji. Sekarang tiap file punya satu tugas: `lib/` alat dasar, `integrations/` layanan luar, `data/` akses database, `routes/` pintu API.

## 3. Alur A: Katalog dan detail kamera
1. Server membuat `/data.js` dari tabel `cameras` hanya untuk `published=1` (`listProducts` di `src/data/store.js`).
2. Browser memuat `data.js` sehingga tersedia `window.YR_PRODUCTS`.
3. `public/js/app.js` bagian 4 membuat kartu (`productCard`), filter merek dan warna (`pills`), pencarian, dan urutan.
4. Klik kartu → `camera.html?id=...` → `app.js` bagian 7 mencari produk dengan id itu dan menampilkan foto, harga, kondisi, dan tombol beli.

Cari: `productCard`, `listProducts`, `productDetail`.
**Pertanyaan:** *Kenapa data produk lewat `data.js`, bukan fetch API?* Supaya halaman langsung tampil tanpa menunggu permintaan kedua; satu permintaan membawa produk, rental, nomor WhatsApp, dan konfigurasi kuis.

## 4. Alur B: Checkout, dari klik "Beli" sampai transaksi dibuat
Urutan di browser (`app.js` bagian 8) dan server (`routes/api.js`):

| Langkah | Browser | Server |
|---|---|---|
| (a) Cari wilayah | ketik ≥3 huruf → `GET /api/areas` | teruskan ke Biteship, kembalikan daftar wilayah |
| (b) Hitung ongkir | `POST /api/shipping/rates` hanya berisi **id produk + id wilayah** | hitung ongkir ke Biteship, simpan tiap opsi sebagai **quote** di `shipping_quotes` (berlaku 3 menit) |
| (c) Bayar | `POST /api/midtrans/create-checkout` berisi id produk, id quote, dan data pembeli | lihat daftar di bawah |

Yang dikerjakan server saat `create-checkout` (cari `create-checkout` di `routes/api.js`):
1. Cek permintaan berasal dari situs sendiri (`requireSameOrigin`) dan batasi laju (`limit`).
2. Tolak bila body berisi `price`, `amount`, `quantity`, dan sejenisnya: **klien tidak boleh menentukan angka**.
3. Validasi data pembeli, ambil produk **dari database**, pastikan statusnya Ready.
4. Ambil quote yang sah (belum kedaluwarsa, belum dipakai, cocok dengan produk dan wilayah).
5. Hitung total = harga produk dari database + ongkir dari quote.
6. **Kunci quote** (`UPDATE ... WHERE used_at IS NULL`): hanya satu permintaan yang bisa lolos.
7. Buat transaksi di Midtrans (`createSnap`), simpan order berstatus `pending`.

**Pertanyaan:**
- *Bagaimana mencegah harga dimanipulasi?* Browser tidak pernah mengirim harga; server menghitung dari database.
- *Kenapa quote dikunci sebelum membuat transaksi Midtrans?* Perintah `UPDATE ... WHERE used_at IS NULL` bersifat atomik, jadi dua klik cepat tidak bisa sama-sama lolos. Kunci dulu, baru kerjakan.
- *Bagaimana kalau dua pembeli berbeda membeli unit yang sama?* **Belum tertangani**; ini keterbatasan yang sudah dicatat di SRS §5.3 (lihat bagian 9).

## 5. Alur C: Pembayaran dan verifikasi lunas
1. `createSnap` mengembalikan token; browser membuka popup Midtrans (`window.snap.pay`).
2. Setelah popup selesai, browser **tidak** menganggap lunas. Ia memanggil `GET /api/midtrans/orders/<id>/status`.
3. Server menjalankan `checkAndSetPaid` (`src/integrations/midtrans.js`): bertanya ke Midtrans server-ke-server, mencocokkan `order_id` dan nominal, mengubah ke status internal (`paymentState` di `core.js`), lalu menyimpan ke tabel `orders`.
4. Jalur kedua: Midtrans memanggil webhook `POST /api/midtrans/notification`. Webhook diverifikasi dengan **tanda tangan SHA-512** (`order_id + status_code + gross_amount + server key`); tanda tangan salah → 403.

Cari: `getMidtransStatus`, `checkAndSetPaid`, `signature_key`.
**Pertanyaan:** *Kenapa tidak percaya callback popup?* Callback dijalankan di browser, jadi bisa dipalsukan. Satu-satunya bukti yang dipercaya adalah jawaban Midtrans ke server kita.

## 6. Alur D: Email receipt (anti-ganda)
`maybeReceipt` (`src/integrations/email.js`) dipanggil setelah status menjadi `paid`.
1. Syarat: order checkout, status `paid`, ada email, konfigurasi email siap (`emailConfig`).
2. **Merebut order:** `UPDATE orders SET receipt_status='sending' WHERE ... receipt_status IN ('not_sent')`. Bila tidak ada baris yang berubah, berarti proses lain sudah mengerjakan, jadi berhenti.
3. Kirim lewat Resend dengan `Idempotency-Key`; sukses → `accepted`, gagal → `failed`, keduanya dicatat di `receipt_attempts`.

**Pertanyaan:**
- *Kenapa ada dua status (bayar dan receipt)?* Pembayaran bisa berhasil sementara email gagal. Keduanya dilacak terpisah agar kegagalan email tidak menyembunyikan fakta bahwa order sudah dibayar.
- *Apakah "accepted" berarti email masuk Inbox?* Tidak. Artinya Resend menerima permintaan. Itu sebabnya admin punya tombol cek dan kirim ulang.
- Template email ada di `src/core.js` (`receiptHTML`) dan dirancang tahan di Gmail/Outlook (tabel + style inline).

## 7. Alur E: Admin (login, sesi, CSRF)
1. `POST /api/admin/login`: dibatasi 6 percobaan per 15 menit, password dicocokkan dengan `passwordMatches` (hash lalu bandingkan waktu-konstan).
2. Berhasil → server membuat **sesi** di tabel `admin_sessions` (berlaku 8 jam) dan **token CSRF**, lalu mengirim cookie `HttpOnly; SameSite=Strict` (`__Host-yr_admin` di server online).
3. Setiap rute admin sesudah login melewati satu penjaga: `requireAdmin(req, env, req.method !== 'GET')`. Untuk aksi tulis ia juga memeriksa **same-origin** dan header `x-admin-csrf` yang cocok dengan sesi.

Cari: `adminSession`, `requireAdmin`, `sessionCookie` (di `src/lib/auth.js`).
**Pertanyaan:**
- *Apa itu CSRF dan bagaimana dicegah?* Situs lain memancing browser admin yang sedang login untuk mengirim perintah. Dicegah dengan tiga lapis: cookie `SameSite=Strict`, pemeriksaan origin, dan token CSRF yang tidak bisa dibaca situs lain.
- *Kenapa password dicocokkan dengan cara aneh?* Perbandingan biasa berhenti di huruf pertama yang beda, sehingga waktunya bisa dimanfaatkan untuk menebak. Hash lalu XOR membuat waktunya sama.
- *Bagaimana memastikan tidak ada rute tulis yang lupa penjaga?* `tests/security.test.js` memeriksa bahwa semua rute tulis berada **sesudah** baris penjaga di `routes/admin.js`.

## 8. Alur F: Unggah foto
`POST /api/admin/upload` (`routes/admin.js`): batas laju 25/menit → tipe harus JPEG/PNG/WebP → ukuran ≤ 4 MB (diperiksa dari header dan dari isi) → **isi file diperiksa** lewat `validImage` (magic bytes), bukan hanya klaim tipe → disimpan ke R2 dengan nama acak `uploads/<uuid>.<ext>`. Saat produk disimpan, `validatePhotoRefs` memastikan foto yang dirujuk memang ada.

**Pertanyaan:** *Kenapa nama file acak?* Mencegah tabrakan nama dan tebakan alamat, serta menutup kemungkinan nama berbahaya seperti `../`.

## 9b. Alur H: Login Google opsional (P-009) dan riwayat pesanan
1. Tombol "Masuk" di navbar (ikon orang) → `GET /api/auth/google/start`: server bikin `state` + `nonce` acak, simpan di cookie sementara (10 menit), arahkan ke Google.
2. Google arahkan balik ke `GET /api/auth/google/callback` membawa `code` + `state`. Server cocokkan `state` dengan cookie, tukar `code` ke token (`googleExchange`, server-ke-server, client secret tidak pernah ke browser), lalu cek `id_token`: penerbit Google, audiens = client id kita, belum kedaluwarsa, `nonce` cocok, `email_verified=true`.
3. Akun pengunjung di-upsert ke tabel `visitors` pakai `google_sub` sebagai kunci unik; sesi baru dibuat di `visitor_sessions` (14 hari), cookie `SameSite=Lax` dikirim.
4. Halaman "My Orders" (`orders.js`) memanggil `GET /api/my/orders`; cuma pesanan yang tertaut `visitor_id` akun itu yang muncul.

Cari: `googleAuthUrl`, `googleExchange`, `visitorSession` (di `src/lib/google.js` dan `src/lib/auth.js`).
**Pertanyaan:** *Kenapa checkout tetap bisa tanpa login?* Login cuma kemudahan (isi form otomatis, lihat riwayat); bukan syarat membeli. *Kenapa website tidak menyimpan password pengunjung?* Karena otentikasinya didelegasikan ke Google (OpenID Connect); yang disimpan cuma identitas (google_sub, email, nama) dari token yang sudah diverifikasi.

## 9c. Alur I: Admin mengelola ulasan pembeli (YGR-004)
Dashboard admin (`admin-reviews.js`) memanggil `/api/admin/reviews` (sesi + CSRF wajib, sama seperti rute admin lain):
1. **Tambah**: posisi baru = `MAX(position)+1`, jadi selalu di urutan paling akhir.
2. **Urutkan**: admin kirim daftar id sesuai urutan yang diinginkan; tiap id ditulis ulang `position`-nya (1, 2, 3, ...).
3. **Sembunyikan/tampilkan**: ubah `published` (0/1). Beranda (`publicReviews`) cuma ambil `published=1`, maksimal 12, urut `position`.

**Pertanyaan:** *Bisakah pengunjung mengirim ulasan sendiri?* Tidak; cuma Admin YUNGROLL yang bisa menambah/mengubah ulasan (keputusan pemilik), supaya tidak ada ulasan palsu dari luar.

## 9. Alur G: Kuis rekomendasi
Dibuka hanya dari tombol "Get a recommendation" (`js/quiz.js`). Pengunjung memilih foto hasil jepretan (maksimal 3); `recommend` di `js/quiz-logic.js` memberi skor tiap unit: **+3** bila unit itu yang menghasilkan foto yang dipilih, **+1** bila mereknya sama, **+2** bila sesuai merek favorit. Hanya unit Ready yang direkomendasikan. Jawaban **tidak dikirim ke server**. Admin mengatur foto dan pemetaannya di `admin-quiz.js`, disimpan ke tabel `quiz_config`.

## 10. Database (`migrations/`)
| Tabel | Isi |
|---|---|
| `cameras` | produk: id, merek, model, harga, status, `published`, detail dalam `data_json` |
| `orders` | transaksi dan pembeli, `status` (bayar) dan `receipt_status` (email) |
| `shipping_quotes` | penawaran ongkir sekali pakai: harga, `expires_at`, `used_at` |
| `admin_sessions` | sesi login admin dan token CSRF |
| `rate_limits` | hitungan permintaan per IP per jendela waktu |
| `receipt_attempts` | riwayat tiap percobaan kirim email |
| `quiz_config` | konfigurasi kuis (satu baris JSON) |
| `visitors` | akun pengunjung opsional (login Google): `google_sub` unik, email, nama |
| `visitor_sessions` | sesi login pengunjung dan token CSRF, 14 hari |
| `reviews` | ulasan pembeli yang dikelola admin: nama, bintang, isi, `published`, `position` |

## 11. Keamanan dalam satu daftar
- **Header** (`security()`): CSP tanpa `unsafe-inline` (kecuali popup bayar), HSTS, anti-frame, nosniff.
- **Rahasia** hanya di Cloudflare Secrets atau `.dev.vars`; tidak pernah dikirim ke browser.
- **Rate limit** per IP di rute rawan (login, checkout, ongkir, unggah, webhook).
- **Batas body JSON** 16 KB default, maksimal 64 KiB (`readJSON`).
- **Validasi di dua sisi**: browser untuk kenyamanan, server untuk keamanan.
- **Pengaman teks**: nama pembeli di-escape di email (`escapeHTML`) dan data JSON ke `data.js` meng-escape `<`.

## 12. Keterbatasan yang harus kamu akui sendiri
Menyebutkannya lebih dulu menunjukkan kamu paham kodenya:
1. **Dua pembeli berbeda bisa membayar unit yang sama.** Quote sekali pakai hanya mencegah klik ganda oleh pembeli yang sama. Solusi yang diusulkan: klaim atomik `UPDATE products SET status='Reserved' WHERE id=? AND status='Ready'` dengan batas waktu (belum dibuat; dicatat di SRS §5.3).
2. **Midtrans masih Sandbox**; belum ada pembayaran nyata. Domain `yungroll.com` belum dipasang.
3. **Tes memakai mock.** Biteship live, email sampai Inbox, webhook publik, dan perangkat nyata belum terbukti.
4. **Rental hanya informatif**: kalender memilih tanggal, lalu pengajuan lewat WhatsApp; tidak ada booking atau pembayaran.
5. Produk dan foto di situs adalah **demo**, bukan stok nyata.

## 13. Demo 5 menit yang aman
1. Beranda → "Get a recommendation" → pilih foto → lihat rekomendasi.
2. Katalog → filter merek → buka satu kamera → foto kondisi dan lightbox.
3. "Beli unit ini" → isi data → cari wilayah → hitung ongkir → petunjuk di bawah tombol bayar berubah.
4. Bayar dengan Midtrans Sandbox → "Periksa status pembayaran" → status LUNAS diverifikasi server.
5. Admin → daftar produk dan pesanan → jelaskan penjaga sesi dan CSRF.
6. Tunjukkan `npm test` (130 tes lulus) dan sebutkan bahwa itu tes mock.

## 14. Cara menjalankan
| Perintah | Fungsi |
|---|---|
| `npm install` | pasang dependensi (sekali) |
| `npm run dev` | jalankan lokal di `http://127.0.0.1:8787` |
| `npm run check` | periksa sintaks semua berkas JavaScript |
| `npm test` | jalankan seluruh tes |
| `npm run deploy` | unggah ke Cloudflare |
