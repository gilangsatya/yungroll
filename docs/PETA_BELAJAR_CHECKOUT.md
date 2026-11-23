# Peta Belajar: Alur Checkout sampai Lunas

Tujuan: bisa menjelaskan satu fitur utama dari klik tombol sampai database, file per file. Baca berurutan. Di tiap titik, buka file-nya, cari fungsinya, lalu jawab pertanyaan latihan **dengan suara, tanpa melihat catatan**.

Gambaran besar:

```
Browser (app.js bagian 8) → worker.js → routes/api.js → integrations/midtrans.js → D1
                                              ↘ integrations/email.js (receipt)
```

## Langkah 1. Browser: tombol dan permintaan
- File: `public/js/app.js`, bagian **8. CHECKOUT** (cari "===== 8").
- Urutannya ada di komentar bagian itu: (a) cari wilayah → (b) hitung ongkir → (c) bayar → (d) cek status.
- Fungsi `startPayment` mengirim `POST /api/midtrans/create-checkout` berisi **hanya** `productId`, `destinationAreaId`, `shippingQuoteId`, dan data pembeli. Harga tidak dikirim.
- Latihan: kenapa browser tidak boleh mengirim harga? Jawab dengan satu contoh serangan.

## Langkah 2. Pintu masuk server
- File: `src/worker.js`. Semua permintaan masuk lewat sini, diberi header keamanan (`security()`), lalu `/api/*` diteruskan ke `routes/api.js`.
- Latihan: apa bedanya file statis (`public/`) dengan rute `/api/...`? Apa itu `/data.js` dan kenapa dinamis?

## Langkah 3. Ongkir: quote sekali pakai
- File: `src/routes/api.js`, rute `shipping/rates` (sekitar baris 25 sampai 36).
- Server mengambil harga produk dari D1, bertanya ke Biteship, lalu menyimpan tiap opsi ongkir sebagai baris `shipping_quotes` dengan `expires_at` (3 menit).
- Latihan: kenapa ongkir disimpan di database dan bukan dikirim balik lalu dipercaya dari browser?

## Langkah 4. create-checkout (inti logika)
- File: `src/routes/api.js`, rute `create-checkout` (sekitar baris 38 sampai 55). Baca berurutan:
  1. `requireSameOrigin` + `limit`: batasi asal dan jumlah permintaan.
  2. Tolak kalau body memuat `price/amount/items`.
  3. `validateBuyer` (di `src/core.js`): validasi data pembeli.
  4. `getProduct` (di `src/data/store.js`): produk harus `published` dan `Ready`.
  5. Cari `shipping_quotes` yang cocok dan belum dipakai.
  6. Hitung `amount = harga produk (dari D1) + ongkir (dari quote)`.
  7. **Kunci quote**: `UPDATE shipping_quotes SET used_at=? WHERE id=? AND used_at IS NULL AND expires_at>?`. Kalau `meta.changes` 0, quote sudah dipakai.
  8. `createSnap` (di `integrations/midtrans.js`): minta token ke Midtrans.
  9. `INSERT INTO orders ... status 'pending'`.
- Latihan:
  - Kenapa langkah 7 memakai satu `UPDATE ... WHERE used_at IS NULL`, bukan `SELECT` lalu `UPDATE`? (race condition)
  - Apa yang terjadi kalau dua pembeli berbeda membayar unit yang sama? (batasan SRS 5.3, belum ada reservasi)

## Langkah 5. Midtrans: popup bayar
- Di browser: `window.snap.pay(token, ...)` di `app.js`. Hasil popup **tidak dipercaya**.
- Latihan: kenapa hasil popup (success) tidak boleh langsung dianggap lunas?

## Langkah 6. Lunas hanya dari server Midtrans
- File: `src/integrations/midtrans.js`.
  - `getMidtransStatus`: bertanya ke Midtrans (server ke server), lalu mencocokkan `order_id` dan nominal.
  - `paymentState` (di `src/core.js`): `settlement` → `paid`; `capture` + `accept` → `paid`; `cancel/deny/expire` diteruskan; sisanya `pending`.
  - `checkAndSetPaid`: simpan status ke `orders`, dan kalau `paid`, kamera otomatis `Sold` (fitur terbaru).
- Tiga pemanggilnya: webhook (`/api/midtrans/notification`), halaman status (`/api/midtrans/orders/:id/status`), dan verifikasi admin.
- Latihan: kenapa ada tiga jalur? (webhook bisa terlambat atau gagal, jadi ada cadangan.)

## Langkah 7. Webhook dan tanda tangan
- File: `src/routes/api.js`, rute `/api/midtrans/notification`.
- `signature_key` dihitung ulang: `SHA-512(order_id + status_code + gross_amount + server_key)`, lalu dibandingkan. Perbandingan memakai XOR agar waktunya konstan.
- Latihan: kenapa webhook perlu tanda tangan? Siapa yang bisa memalsukan permintaan ke URL itu?

## Langkah 8. Receipt email tanpa ganda
- File: `src/integrations/email.js`, fungsi `maybeReceipt`.
- Status receipt (`receipt_status`) **terpisah** dari status bayar. Receipt diklaim secara atomik (`UPDATE ... WHERE receipt_status IN (...)`), dan Resend diberi `Idempotency-Key`.
- Latihan: kenapa dua kolom status? Apa arti Resend `accepted` (belum tentu masuk Inbox)?

## Langkah 9. Database
- File: `migrations/0001_schema.sql`. Tabel yang terlibat: `cameras`, `shipping_quotes`, `orders`, `receipt_attempts`.
- Latihan: gambarkan relasinya (ERD di SRS Bab 4 sudah ada) dan sebutkan kolom penghubungnya (`product_id`, `order_id`).

## Ritual latihan
1. Ceritakan alur lengkap dalam 3 menit tanpa melihat catatan.
2. Tiap pernyataan "kenapa", jawab dengan **ancaman yang dicegah** (manipulasi harga, klik ganda, webhook palsu, email ganda).
3. Cocokkan dengan 20 pertanyaan di `docs/PANDUAN_LOGIKA_DAN_TANYA_JAWAB.md`.

## Kaitan dengan SRS
Alur ini mendukung use case checkout dan pembayaran di SRS. Class diagram resmi YGR-009 (editor produk admin) adalah fitur terpisah. Pelajari keduanya, tetapi alur checkout yang paling kaya logikanya.
