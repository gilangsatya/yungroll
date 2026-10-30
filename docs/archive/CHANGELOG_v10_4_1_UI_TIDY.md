# YUNGROLL v10.4.1 — UI tidy patch

**Dasar:** source v10.4 Email Receipt Fix. Desain Flash Editorial dipertahankan; tidak ada redesign visual menyeluruh.

## Perubahan
1. Memperbaiki markup gambar hero yang memiliki penutup `</img>` tidak valid.
2. Menambahkan `type="button"` dan `aria-controls="mainNav"` pada tombol menu mobile; tombol keluar admin juga diberi tipe eksplisit.
3. Menu mobile sekarang dapat ditutup dengan Escape atau klik di luar navigasi.
4. Menghapus kalender rental simulasi yang menandai tanggal seolah-olah sudah dipesan. Informasi rental menegaskan jadwal dan biaya dikonfirmasi manual; tidak ada booking otomatis.
5. Memperbarui tautan kartu rental agar menuju panel informasi jadwal, bukan kalender yang sudah dihapus.
6. Memperjelas bahwa gambar gallery dan sample shots masih merupakan aset demo, bukan hasil jepretan aktual unit.
7. Menambahkan gaya kecil untuk panel konfirmasi rental, mengikuti warna dan tipografi Flash Editorial.

## Tidak diubah
- Backend Cloudflare Workers, D1, R2, Midtrans Sandbox, Resend, dan konfigurasi Biteship.
- Alur katalog, detail produk, checkout, status order, email receipt, dan dashboard admin.
- Identitas visual Flash Editorial.

## Validasi
- Jalankan `npm run check` dan `npm test`.
- Tes otomatis hanya memverifikasi kode/mock; tidak menggantikan tes browser, kredensial layanan eksternal, atau deployment.
