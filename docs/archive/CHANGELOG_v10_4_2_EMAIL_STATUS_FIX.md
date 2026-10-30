# YUNGROLL v10.4.2 — Email Status Diagnostics

- Status checkout kini menunggu proses receipt sebelum mengembalikan status, sehingga tidak menampilkan status email `not_sent` yang stale.
- Respons status pembayaran menyertakan status receipt, pesan hasil yang aman, dan daftar konfigurasi email yang belum siap tanpa membocorkan secret.
- Kegagalan Resend menyimpan pesan error yang aman agar mudah ditelusuri di Admin.
- Menambahkan dua pengujian regresi: status receipt terbaru dan konfigurasi email yang belum siap.

Pengujian lokal: `npm run check` dan `npm test` (46/46 lulus). Integrasi live Midtrans/Resend tetap harus diuji menggunakan kredensial pengguna.
