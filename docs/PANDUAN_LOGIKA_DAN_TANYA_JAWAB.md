# Panduan Logika dan Tanya-Jawab (untuk ujian lisan)

Dosen lebih menilai **logika** daripada tampilan. Dokumen ini berisi logika inti YUNGROLL dalam bentuk langkah dan pseudocode, alasan tiap keputusan, lalu pertanyaan latihan. Alur per fitur dan peta berkas ada di `docs/PANDUAN_PENJELASAN_KODE.md` dan `docs/CODE_MAP.md`.

**Cara menjawab yang meyakinkan:** sebut (1) **masalahnya**, (2) **langkahnya**, (3) **kenapa dibuat begitu**, (4) **apa yang terjadi kalau gagal**. Jangan membaca kode; ceritakan urutannya.

## A. Sepuluh logika inti

### 1. Harga tidak dipercaya dari browser (`routes/api.js`, `create-checkout`)
```
terima {id produk, id quote, data pembeli}
jika body memuat price/amount/quantity/... -> tolak           // klien tidak boleh menentukan angka
produk  = ambil dari database; jika tidak Ready/terbit -> tolak
quote   = cari yang cocok produk + wilayah, belum kedaluwarsa, belum dipakai
total   = produk.harga + quote.ongkir                          // dihitung server
kunci quote (UPDATE ... WHERE used_at IS NULL); jika 0 baris -> tolak
buat transaksi Midtrans(total); simpan order 'pending'
```
**Kenapa:** browser bisa dimanipulasi. **Gagal:** transaksi tidak dibuat, pembeli diminta menghitung ongkir ulang.

### 2. Quote ongkir sekali pakai
Quote disimpan saat ongkir dihitung dengan `expires_at = sekarang + 3 menit` dan `used_at = kosong`. Saat checkout, `UPDATE shipping_quotes SET used_at=? WHERE id=? AND used_at IS NULL AND expires_at>?`. Hanya permintaan pertama yang mengubah 1 baris; yang kedua mengubah 0 baris dan ditolak.
**Kenapa atomik:** dua klik cepat tidak bisa sama-sama lolos, karena pengecekan dan perubahan terjadi dalam satu perintah.

### 3. Status bayar dari Midtrans, bukan dari browser (`integrations/midtrans.js`)
```
status = tanya Midtrans(order_id)            // server ke server
jika order_id atau nominal tidak cocok -> error
status internal = paymentState(transaction_status, fraud_status)
simpan ke orders.status
```
Pemetaan `paymentState`: `settlement` -> paid; `capture` + fraud `accept` -> paid; `capture` lainnya -> review; `cancel/deny/expire/failure/refund/partial_refund` -> sama; selain itu -> pending.
**Kenapa:** callback popup dijalankan di browser dan bisa dipalsukan.

### 4. Webhook Midtrans
```
signature_dihitung = SHA512(order_id + status_code + gross_amount + server_key)
jika signature_dihitung tidak sama dengan signature_key -> 403
order = cari; jika tidak ada atau nominal beda -> tolak
status = tanya Midtrans lagi (jangan percaya isi webhook)
```
**Kenapa dua lapis:** tanda tangan membuktikan pengirim; tanya ulang membuktikan isi.

### 5. Receipt tidak boleh ganda (`integrations/email.js`)
```
syarat: order checkout, status paid, ada email, konfigurasi siap
rebut: UPDATE orders SET receipt_status='sending' WHERE order_id=? AND receipt_status IN ('not_sent')
jika 0 baris berubah -> berhenti (proses lain sudah mengerjakan)
kirim lewat Resend dengan Idempotency-Key
sukses -> 'accepted'; gagal -> 'failed'; catat di receipt_attempts
```
**Kenapa dua status:** pembayaran bisa berhasil walau email gagal. **Catatan:** `accepted` hanya berarti Resend menerima, bukan sampai Inbox.

### 6. Login admin dan sesi (`lib/auth.js`, `routes/admin.js`)
```
batas: 6 percobaan / 15 menit / IP
hash(password_input) dan hash(password_benar), bandingkan dengan XOR bit demi bit   // waktu konstan
benar -> buat sesi (id acak, csrf acak, berlaku 8 jam) di admin_sessions, kirim cookie HttpOnly
```
Setiap rute admin sesudah login melewati satu penjaga `requireAdmin`; aksi tulis juga wajib same-origin dan token CSRF yang cocok dengan sesi.

### 7. Rate limit (`lib/http.js`)
`bucket = lantai(sekarang / jendela)`, kunci = `nama:IP:bucket`. Tiap permintaan menambah hitungan (`INSERT ... ON CONFLICT cnt=cnt+1`); bila `cnt > batas` -> 429. Bucket baru dimulai tiap jendela, jadi hitungan reset sendiri.

### 8. Unggah foto aman (`routes/admin.js`)
```
tipe harus jpeg/png/webp; ukuran <= 4 MiB (cek header DAN isi)
cek isi: JPEG FF D8 FF; PNG 89 50 4E 47 0D 0A 1A 0A; WebP "RIFF"....."WEBP"
simpan ke R2 dengan nama acak uploads/<uuid>.<ext>
```
**Kenapa magic bytes:** klaim tipe dari browser bisa bohong.

### 9. Validasi produk (`core.js`, `validateProduct`)
Merek 2-60 karakter, model 2-100, harga bilangan bulat Rp1.000-Rp1.000.000.000, status Ready/On hold/Sold, kondisi maksimal 4.000 karakter, maksimal 4 foto kondisi dan 6 hasil jepretan, nama foto harus cocok pola aman. **Tidak ada jumlah minimum foto untuk publikasi** (keputusan pemilik 30 Oktober 2026; dijaga `tests/core.test.js`).

### 10. Rekomendasi kuis (`js/quiz-logic.js`)
```
untuk tiap unit Ready (dan merek favorit bila dipilih):
  skor = (merek favorit ? 2 : 0)
  untuk tiap foto yang dipilih: unit penghasil foto -> +3; merek sama -> +1
buang skor 0; urutkan skor turun lalu harga naik; ambil 3
```

### 11. Login Google opsional (P-009) (`lib/google.js`, `routes/visitor.js`)
```
start:    buat state+nonce acak, simpan di cookie sementara (10 menit), arahkan ke halaman Google
callback: Google kirim balik code + state
          cocokkan state dengan cookie -> kalau beda, tolak (cegah CSRF login)
          tukar code ke token lewat server-to-server (client_secret tidak pernah ke browser)
          cek id_token: penerbit Google, audiens = client_id kita, belum kedaluwarsa, nonce cocok, email_verified=true
          upsert ke tabel visitors (pakai google_sub sebagai kunci unik), buat sesi baru
```
**Kenapa opsional:** checkout tidak pernah mewajibkan login; login cuma mengisi form otomatis dan menautkan histori pesanan. **Kenapa nonce dicek:** mencegah id_token lama dipakai ulang buat sesi baru (replay).

### 12. Mengelola ulasan pembeli (YGR-004) (`routes/admin.js`, `data/store.js`)
```
tambah:     posisi baru = MAX(position)+1, jadi ulasan baru selalu di urutan paling akhir
urutkan:    admin kirim daftar id sesuai urutan yang diinginkan -> tiap id ditulis ulang position-nya (1,2,3,...)
sembunyikan/tampilkan: ubah kolom published (0/1); beranda cuma ambil published=1, maksimal 12, urut position
```
**Kenapa posisi manual (bukan tanggal saja):** admin perlu bisa menonjolkan ulasan tertentu di urutan atas, bukan cuma yang paling baru.

## B. Keputusan desain dan alasannya
| Keputusan | Alasan |
|---|---|
| Server menghitung harga dan ongkir | Browser tidak bisa dipercaya |
| Status bayar dan receipt dipisah | Kegagalan email tidak boleh menutupi fakta sudah dibayar |
| Quote ongkir 3 menit, sekali pakai | Tarif berubah; mencegah penggunaan ulang |
| Verifikasi lunas server ke server | Satu-satunya bukti yang tidak bisa dipalsukan pembeli |
| `limit()` per IP | Mencegah spam dan tebak password |
| Satu password admin | Cukup untuk MVP; multi-user di luar scope |
| Backend dipecah per modul | Tiap berkas satu tugas, mudah dijelaskan dan diuji |
| Tes memakai mock | Tidak butuh kunci API, tapi tidak membuktikan layanan live |

## C. Keterbatasan (akui sendiri, jangan menunggu ditanya)
1. **Dua pembeli berbeda bisa membayar unit yang sama.** Quote sekali pakai hanya mencegah klik ganda oleh pembeli yang sama. Usulan: `UPDATE ... SET status='Reserved' WHERE id=? AND status='Ready'` dengan batas waktu (belum dibuat).
2. Midtrans masih **Sandbox**; belum ada uang nyata.
3. Email, Biteship, dan webhook publik **belum terbukti live** (tes mock).
4. Login admin online butuh password rahasia minimal 14 karakter; saat ini belum memenuhi.
5. Produk dan foto di situs adalah demo.
6. Login Google dicoba berhasil pemilik di versi online, tapi belum ada pengujian terstruktur (misalnya kasus nonce salah atau email belum terverifikasi).

## D. Dua puluh pertanyaan latihan
Jawab dengan lisan, lalu cocokkan.

1. Sebutkan alur dari pengunjung membuka katalog sampai melihat produk. *(data.js dari database -> app.js membuat kartu)*
2. Kenapa harga tidak dikirim dari browser? *(bisa dimanipulasi; server hitung dari database)*
3. Apa yang terjadi bila pembeli menekan "Bayar" dua kali? *(quote dikunci atomik; permintaan kedua ditolak)*
4. Apa bedanya `settlement` dan `capture`? *(settlement = lunas; capture dicek fraud status)*
5. Kenapa webhook diverifikasi dengan tanda tangan, padahal sudah tanya Midtrans lagi? *(dua lapis: pengirim dan isi)*
6. Bagaimana mencegah email receipt terkirim dua kali? *(rebut dengan UPDATE bersyarat + Idempotency-Key)*
7. Apakah status `accepted` berarti email sampai? *(tidak, hanya diterima Resend)*
8. Bagaimana password admin dicocokkan, dan kenapa begitu? *(hash lalu XOR; waktu konstan)*
9. Apa itu CSRF dan bagaimana dicegah? *(cookie SameSite, cek origin, token CSRF)*
10. Kenapa rute tulis admin harus setelah penjaga `requireAdmin`? *(supaya tidak ada rute lupa dijaga; dicek tes)*
11. Bagaimana rate limit bekerja? *(hitung per IP per jendela; lewat batas -> 429)*
12. Bagaimana unggahan foto divalidasi? *(tipe, ukuran, magic bytes, nama acak)*
13. Kenapa nama file di R2 acak? *(cegah tabrakan, tebakan alamat, dan nama berbahaya)*
14. Kenapa data produk lewat `/data.js`? *(satu permintaan membawa produk, rental, nomor WA, kuis)*
15. Apa beda status stok dan status publikasi? *(Ready/On hold/Sold vs Draft/Publish)*
16. Bagaimana skor rekomendasi kuis dihitung? *(+3 foto dari unit, +1 merek sama, +2 merek favorit)*
17. Bagaimana kamu tahu semua rute admin terlindungi? *(tes membaca kode dan memeriksa urutan penjaga)*
18. Apa saja yang belum terbukti? *(Biteship live, email Inbox, webhook publik, Production, Safari iPhone)*
19. Apa celah terbesar sistem ini, dan solusinya? *(double-sell antar pembeli; reservasi atomik)*
20. Kenapa kamu memecah `worker.js` jadi beberapa modul? *(satu berkas satu tugas; dijelaskan dan diuji lebih mudah)*
21. Kenapa website tidak menyimpan password pengunjung untuk login Google? *(login lewat OpenID Connect; yang disimpan cuma google_sub, email, nama dari token Google yang sudah diverifikasi, bukan password)*
22. Apa bedanya ERD konseptual (Gambar 16, satu gambar berisi 10 tabel dengan atribut menyebar di sekeliling entitas) dan Physical Model ERD (Gambar 17) di SRS? *(konseptual = notasi Chen, entitas-atribut-relasi, buat lihat hubungan antar data; physical = kotak tabel berisi kolom dan tipe data langsung, notasi crow's foot, lebih dekat ke struktur tabel asli)*
23. Kenapa Class Diagram checkout (CheckoutModel, PaymentModel) baru dibuat terpisah dari Class Diagram YGR-002? *(supaya sejajar dengan Sequence Diagram yang sudah menyebut dua class Model itu; Class Diagram YGR-002 cuma mewakili fitur kelola katalog, bukan checkout)*
24. Siapa yang bisa mengelola ulasan pembeli, dan apakah pengunjung bisa mengirim ulasan sendiri? *(cuma Admin YUNGROLL, lewat dashboard dengan sesi+CSRF; pengunjung tidak bisa mengirim ulasan, YGR-004)*

## E. Latihan menggambar (5 menit)
Gambar tanpa melihat: (1) alur checkout sampai transaksi dibuat, (2) alur verifikasi lunas sampai receipt, (3) alur login admin sampai aksi tulis. Tiap gambar harus menunjukkan **titik keputusan** (misalnya "quote masih berlaku?") dan **apa yang terjadi bila gagal**.
