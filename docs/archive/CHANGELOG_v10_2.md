# YUNGROLL v10.2 — Perbaikan berdasarkan testing 24 Oktober 2026

## Gejala yang dilaporkan
- Login admin sebelumnya berhasil tetapi membuka `/api/admin/products` kemudian mendapatkan `Sesi habis. Silakan login.`
- Katalog publik `/api/catalog/products` memberi `products: []` meskipun status produk sudah `Ready`.
- Ringkasan `SEMUA UNIT` bernilai 0 meskipun seed berisi delapan kamera draft.

## Perbaikan yang dibuat
1. UI menyatakan perbedaan **Ready** (stok) dan **Published** (tampil di katalog). Label pada daftar menunjukkan `DRAFT · Ready` atau `TERBIT · Ready`.
2. Ringkasan `SEMUA UNIT` menghitung seluruh kamera di D1, termasuk draft. Pesan pemuatan memberi total terbit vs draft.
3. Tombol **Tampilkan 1 kamera DEMO (lokal)** untuk membuktikan admin → D1 → katalog tanpa membuat produk sungguhan. Memerlukan login dan CSRF; backend menolak penggunaannya di domain publik.
4. Ketika sesi habis atau browser beralih host `localhost` ↔ `127.0.0.1`, UI kembali ke login dengan pesan yang lebih spesifik. **Sesi tidak dinonaktifkan:** API admin tetap memerlukan cookie login.
5. Password lokal minimal 10 karakter, sesuai kebutuhan pengujian; produksi tetap minimal 14 karakter, dan dianjurkan memakai MFA melalui Cloudflare Access.
6. Migrasi demo menyimpan `published=false` secara konsisten pada kolom maupun JSON seed. Jangan gunakan seed untuk stok nyata.
7. ZIP tetap flat (tanpa direktori pembungkus) dan tanpa kredensial, database lokal, atau dependensi.

## Pengujian dan keterbatasan
- 31/31 unit test dan simulasi API lulus, termasuk pengujian alur publikasi demo serta penolakan pada domain publik.
- Syntax check JavaScript lulus.
- **Belum** diverifikasi end-to-end dengan Wrangler pada Windows, browser pengguna, D1/R2 online, Midtrans, Biteship, atau Resend dalam lingkungan pengembangan paket ini. Pengujian lanjutan tetap wajib.
- Checkout masih Sandbox saja. Stok unit tunggal belum dikunci atomik. Jangan menerima pembayaran produksi.
- Pengalihan sesi yang habis adalah perilaku keamanan yang disengaja; paket ini tidak menghilangkan autentikasi untuk mempermudah akses.

## Aman mengganti versi
- Stop Wrangler versi lama dan lakukan backup folder v10.1.
- Jangan salin password/token yang pernah terekspos. Rotasi token Biteship dan pasangan key Midtrans Sandbox yang pernah ditampilkan; simpan hanya di `.dev.vars`.
- Jika perlu membawa data D1 lokal, baca panduan `README.md` sebelum menghapus folder lama. Penggantian ZIP saja tidak memigrasikan data secara otomatis.
