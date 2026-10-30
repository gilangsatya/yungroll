# YUNGROLL v10.4.3 — Product Editor Simplification

## Perubahan
- Menyederhanakan editor kamera menjadi merek, model/unit, harga IDR, status, deskripsi kondisi lengkap, dan foto.
- Menghapus field kategori, memory card, resolusi, dan LCD dari editor produk.
- Menghapus panel spesifikasi kategori/resolusi/LCD/memory pada halaman detail publik; detail menonjolkan deskripsi kondisi.
- Memperluas deskripsi kondisi dari 2.000 menjadi 4.000 karakter pada frontend dan backend.
- Menambahkan preview lokal langsung untuk cover, foto kondisi, dan hasil jepretan sebelum upload.
- Menambahkan validasi format dan batas maksimal 4 MiB per file di browser; backend tetap memvalidasi batas 4 MiB.
- Menambahkan penghapusan preview yang belum disimpan serta pembersihan object URL untuk menghindari kebocoran memori.
- Harga input ditandai IDR dengan prefix Rp; data tetap disimpan sebagai integer rupiah.

## Batasan
- Preview lokal belum diunggah sampai pengguna menyimpan produk.
- Foto maksimal 4 MiB per file; JPG/JPEG, PNG, dan WebP. HEIC perlu dikonversi ke JPEG.
- Maksimal 4 foto kondisi dan 6 hasil jepretan. Aturan publikasi produk baru tetap sama.
- Kategori dan spesifikasi lama mungkin masih tersimpan pada record lama untuk kompatibilitas internal, tetapi tidak diminta di editor dan tidak ditampilkan sebagai spesifikasi di halaman produk.

## Verifikasi
- `npm run check` lulus.
- `npm test` lulus: 51 tes otomatis, termasuk tes editor produk dan batas deskripsi kondisi.
- Belum dilakukan tes integrasi browser/Cloudflare atau upload R2 live pada lingkungan ini.
