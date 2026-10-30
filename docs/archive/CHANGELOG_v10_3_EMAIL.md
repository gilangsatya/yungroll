# CHANGELOG v10.3 — Email receipt

- Tidak mengubah core desain Flash Editorial, katalog, CRUD kamera, ataupun skema D1.
- Admin memiliki pemeriksaan konfigurasi email dan fungsi *kirim email percobaan* yang **tidak** mengaku sebagai pembayaran lunas.
- Email tes memuat identitas YUNGROLL dan tombol ke WhatsApp dengan pesan otomatis (penerima masih harus menekan Kirim).
- Receipt pembayaran tetap menunggu status Midtrans Sandbox terverifikasi `paid`; Resend nonaktif sampai konfigurasi lengkap.
- Menolak permintaan resend receipt ke alamat yang sama jika sudah `accepted`; perbaikan email berbeda tetap dimungkinkan setelah pemeriksaan manual.
- Rate limit khusus email percobaan, admin session dan CSRF diwajibkan, lokal saja.
- Tidak ada API key/nomor WA asli di proyek. Belum ada pengiriman email nyata yang diuji dari lingkungan penulis.
