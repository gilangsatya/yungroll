# Brief Aset Ilustrasi dan Foto — YUNGROLL v3 (DRAF untuk dikoreksi)

Status: **draf**, belum disetujui pemilik. Dibuat 2026-10-30 dari desain v3 di branch `redesign-v3`.
Asumsi: yang dimaksud "brief ilustrasi desain" adalah brief aset visual (foto/ilustrasi digicam) yang akan disediakan pemilik untuk menggantikan placeholder.

## 1. Tujuan
Mengganti aset placeholder dengan gambar yang konsisten, sehingga layar pembuka, hero, katalog, dan detail terasa satu keluarga visual (Apple-clean: bersih, lega, objek jadi pusat perhatian).

## 2. Aturan yang tidak boleh dilanggar
- Gambar yang bukan foto unit nyata **wajib berlabel demo** ("Ilustrasi · aset demo, bukan stok"). Jangan dipakai seolah stok yang dijual.
- Jangan memakai logo, desain, atau foto milik Apple atau pihak lain tanpa hak pakai. Referensi (Apple, iBox, Melius, Reset) hanya untuk gaya, bukan untuk disalin.
- Jangan menaruh teks harga, testimoni, atau klaim stok di dalam gambar.
- Tanpa gradient pada latar atau elemen UI. Satu-satunya bayangan yang diizinkan adalah bayangan lembut di bawah objek kamera.
- Foto unit untuk toko (admin) mengikuti batas editor produk: JPG/JPEG/PNG/WebP, maksimal 4 MiB per file.

## 3. Gaya visual
- **Objek:** digicam compact tampak depan serong (3/4), tajam, tanpa tangan atau orang.
- **Latar:** transparan (PNG/WebP beralfa). Jika tidak bisa, abu-abu netral `#F1F1F1` rata, tanpa pola.
- **Cahaya:** lembut dari kiri atas, kontras sedang, tanpa pantulan berlebihan di layar LCD dan lensa.
- **Bayangan:** satu bayangan kontak tipis di bawah objek; boleh dipisah sebagai layer.
- **Warna:** biarkan warna asli kamera (perak, hitam, sesekali berwarna). Hindari filter atau tint.
- **Konsistensi:** sudut kamera, jarak, dan pencahayaan harus seragam antar gambar agar carousel rapi.

## 4. Daftar aset

| # | Dipakai di | Jumlah | Rasio / ukuran | Format | Berat maks |
|---|---|---|---|---|---|
| A | Carousel layar pembuka | 11 | 4:5, 800×1000 px | WebP/PNG transparan | 150 KB |
| B | Hero beranda (kamera utama) | 1 | 1200×573 px (±2:1), objek terpotong bersih | PNG/WebP transparan | 200 KB |
| C | Hero beranda (kamera pendamping) | 1 | 870×606 px | PNG/WebP transparan | 120 KB |
| D | Katalog dan detail (per unit) | 1 per unit | 1:1, 1200×1200 px | PNG/WebP transparan | 300 KB |
| E | Foto kondisi unit (per unit) | 4 | 4:3, 1600×1200 px | JPG/WebP | 400 KB |
| F | Contoh hasil foto / galeri | 8–12 | campur, sisi panjang 1600 px | JPG/WebP | 350 KB |
| G | Gambar share (Open Graph) | 1 | 1200×630 px | JPG/PNG | 200 KB |

Catatan per kelompok:
- **A (carousel):** urutan panel dari tengah ke samping menentukan kesan; taruh kamera terbaik di tengah. Isi campur: 7 kamera tampak penuh dan 4 close-up (lensa/logo bodi) agar ada variasi seperti referensi. Posisi 1 sampai 11 sama dengan urutan `figure.intro-panel` di `public/index.html`.
- **B dan C (hero):** B adalah objek utama yang besar; pastikan tepi terpotong rapi tanpa halo putih.
- **D:** satu gambar utama per unit; tampilan katalog memakai latar `#F1F1F1`, jadi gambar transparan paling aman.
- **E:** empat slot tetap: bodi depan, bodi atas, bodi belakang, layar dan tes fungsi. Harus foto unit nyata, bukan ilustrasi. Pencahayaan natural, tanpa filter.
- **F:** contoh karakter hasil foto. Jika bukan jepretan kamera yang dijual, label demo tetap tampil.

## 5. Penamaan dan lokasi
- Simpan di `public/assets/`. Nama huruf kecil, tanda hubung, tanpa spasi.
  - Carousel: `intro-01.webp` … `intro-11.webp`
  - Hero: `hero-main.webp`, `hero-second.webp`
  - Unit: `unit-{id}-main.webp`, `unit-{id}-depan.jpg`, `-atas`, `-belakang`, `-layar`
  - Galeri: `gallery-01.jpg` …
- Setelah ada aset baru, nama file di HTML/data diperbarui dalam satu patch kecil, lalu dicek dengan `npm test`.

## 6. Cara membuat (pilih salah satu)
1. **Foto sendiri:** lightbox/kain abu-abu, cahaya jendela, ponsel di tripod, lalu hapus latar (remove.bg atau Photoshop). Paling jujur untuk unit nyata.
2. **Ilustrasi/3D:** render digicam generik tanpa merek asli.
3. **Generasi AI:** hanya untuk aset demo (A, B, C, F). Wajib label demo. Contoh arah prompt: "compact digital camera, 3/4 front view, soft studio light from top left, neutral grey seamless background, product photography, sharp, no text, no logo, no people". Periksa hasil agar tidak memuat logo merek palsu atau teks acak.

## 7. Kriteria diterima
- Semua gambar dalam batas berat dan format di tabel.
- Tepi bersih di latar `#F1F1F1` dan `#EDEDEF` (uji dengan menaruhnya di carousel dan katalog).
- Sudut dan cahaya seragam dalam satu kelompok.
- Tidak ada logo/teks pihak ketiga yang tidak berhak dipakai.
- Aset demo berlabel; foto kondisi hanya dari unit nyata.

## 8. Yang perlu dijawab pemilik
1. Aset akan dibuat dengan cara 1, 2, atau 3?
2. Apakah unit yang tampil di carousel boleh berupa kamera yang belum tentu dijual (tetap berlabel demo)?
3. Perlu variasi warna kamera di carousel atau tetap netral perak/hitam?
4. Siapa yang menyiapkan foto kondisi (E) dan kapan unit pertama siap difoto?
