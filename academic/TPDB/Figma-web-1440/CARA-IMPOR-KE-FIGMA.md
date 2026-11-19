# Rancangan Web YUNGROLL (1440 px) untuk Figma

13 halaman web dalam bentuk SVG, siap diseret ke Figma. Ukuran huruf, warna, dan jarak diukur dari website yungroll.com (CSS yang berjalan).

## Cara impor
1. Buka file Figma Anda: https://www.figma.com/design/UrpxAgUeEPtFPpekiZdbSP/YUNGROLL
2. Buka folder `svg-untuk-figma`, pilih semua berkas .svg, lalu **seret ke kanvas Figma**.
   (Alternatif: File > Place image, pilih semua .svg.)
3. Tiap berkas menjadi satu frame/grup berisi layer teks yang bisa diedit. Bagian diberi nama (Navbar, Hero, Footer, dan seterusnya).
4. Susun frame sejajar dan beri nama bila perlu.

## Pastikan font terpasang
Website memakai tiga font: **Instrument Serif** (judul), **Inter** (isi, tombol, navigasi), **DM Mono** (label). Ketiganya ada di Figma (Google Fonts). Jika teks tampil dengan font lain setelah impor, pilih teks lalu ganti font manual ke ketiga font itu.

## Catatan
- `pratinjau-png` dirender dengan font asli website (dari public/assets/fonts), jadi tampilannya mendekati hasil di Figma.
- Foto produk berupa placeholder abu-abu berikon kamera.
- SVG tidak membawa komponen, auto layout, atau variabel Figma. Versi berkomponen ada di file HP (https://www.figma.com/design/W89HLuGI5BEZSaliBob5NW).
- Halaman: 01 Beranda, 02 Catalog, 03 Detail Kamera, 04 Checkout, 05 Rental, 06 Guide, 07 Gallery, 08 My orders, 09 Login Admin, 10-12 Dashboard (Kamera dan Stok, Pesanan dan Receipt, Ulasan), 13 Kondisi UI.
- `gen.mjs` adalah skrip pembuatnya (Node.js).

## Pembaruan 18 Nov 2026 (sinkron dengan website)
SVG dibuat ulang dari ukuran website yang berjalan: header seksi dua kolom (judul kiri, deskripsi kanan), baris filter beranda satu baris dengan Urutkan di kanan, judul halaman dalam 48 px dengan judul asli (Pick your digicam., Get to know your camera., Small camera for every moments), dan checkout dua kolom (judul 104 px, formulir 748 px, ringkasan 428 px). Hapus frame lama di Figma sebelum mengimpor ulang agar tidak tumpang tindih.
