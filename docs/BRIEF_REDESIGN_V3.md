# Brief Redesign YUNGROLL v3 (untuk satu kali generate)

Baca dulu `CLAUDE.md` dan `docs/UI_UX_BASELINE.md`. Kerjakan di branch baru dari `redesign-interaktif`. Bahasa teks tampilan: Indonesia.

## 1. Tujuan
Situs digicam bekas + rental yang terasa seperti **website interaktif modern**: ada animasi masuk, hover, scroll, dan carousel otomatis. Kualitas visual mengacu pada gaya **clean, premium, minimalis ala Apple** (whitespace luas, tipografi kuat, komposisi terstruktur), tanpa meniru mentah dan tanpa menghilangkan identitas YUNGROLL (digicam, nuansa editorial hangat). Lihat bagian 12 untuk prinsip tambahan dari pemilik. Fitur, data, dan alur bayar **tidak berubah**. Hanya tampilan dan interaksi.

## 2. Aturan keras
- **Tanpa gradient** di mana pun (background, tombol, bayangan, overlay). Hanya warna solid. Kedalaman dibuat dengan whitespace, skala tipografi, garis tipis 1px, blok warna solid, dan bayangan solid tipis (offset kecil, tanpa blur) hanya bila perlu.
- Tetap HTML/CSS/JS vanilla. Tanpa framework atau build. Library animasi (GSAP dari cdnjs) hanya jika pemilik menyetujui (lihat bagian 11).
- Jangan sentuh: `src/worker.js`, `src/core.js`, `migrations/`, `wrangler.jsonc`, `public/admin*`, `.dev.vars`, `.env*`, `.wrangler/`. Jangan baca atau cetak rahasia.
- Midtrans tetap **Sandbox**. Rental tetap informatif (tanpa kalender atau booking). Produk demo bukan stok nyata. Pertahankan ID use case YGR-001 sampai YGR-009.
- Pertahankan ID dan class yang dipakai `public/site.js` dan tes. Kalau markup kartu diubah, ubah template di `site.js` dan perbarui tes bersamaan.
- Kontrak tes yang harus tetap lulus: setiap `<button>` punya `type`; tombol menu `aria-controls="mainNav" data-mobile-toggle`; blok `rental-manual-note` di beranda dan rental; teks galeri/detail yang menyebut aset demo.
- Tombol uji Midtrans sudah dihapus. Jangan ditambahkan lagi.

## 3. Palet (solid, tanpa gradient)
| Token | Hex | Pakai untuk |
|---|---|---|
| `--paper` | `#FBF3EC` | latar halaman |
| `--white` | `#FFFAF5` | kartu, input |
| `--ink` | `#3A2A2A` | teks, border, bayangan keras |
| `--accent` | `#B94A3F` | CTA, tautan, aksen utama |
| `--butter` | `#F7D9A0` | blok warna, label |
| `--sage` | `#CFE0C8` | status Tersedia, blok sekunder |
| `--lilac` | `#E0D5EE` | status Terjual, blok sekunder |
| `--peach` | `#F6E3D8` | seksi berselang-seling |

Semua dalam CSS variables di `:root`. Kontras teks minimal 4.5:1. Seksi berganti latar solid (paper, peach, butter, ink) sebagai pemisah, bukan gradasi.

## 4. Tipografi dan layout
- Judul: serif display kontras tinggi (Playfair Display sudah dimuat; boleh satu font Google tambahan). Isi: sans bersih. Label kecil: mono.
- Skala: judul hero `clamp(56px, 11vw, 168px)`, judul seksi `clamp(34px, 5vw, 72px)`, isi 16px, line-height 1.5.
- Grid 12 kolom, lebar maks 1320px, jarak antar seksi `clamp(64px, 9vw, 128px)`. Banyak ruang kosong. Komposisi bervariasi dan asimetris (bukan grid kartu seragam); kartu garis tipis 1px, radius 24px, tanpa bayangan berat.
- Responsif di 375, 768, 1024, 1440. Tidak ada scroll horizontal. Target sentuh minimal 44px.

## 5. Spesifikasi interaksi
**Animasi masuk (load)**
- Intro singkat maksimal 1,2 detik: wordmark muncul, blok warna solid menyapu keluar (transform saja), lalu hero masuk bertahap (judul per baris, kamera terbang masuk). Lewati intro pada kunjungan berikutnya dalam sesi yang sama (`sessionStorage`, dibungkus try/catch).

**Scroll**
- Reveal bertahap (fade + naik 24px, stagger 70ms) via IntersectionObserver.
- Bagian cerita yang menempel (sticky, 4 langkah: Pilih, Periksa, Kenali, Coba) seperti sekarang, kamera berganti dan berputar halus.
- Marquee: strip teks berjalan ("DIGICAM PILIHAN · HASIL FOTO BERKARAKTER · ...") yang kecepatannya mengikuti scroll.
- Penghitung angka (jumlah unit, merek) naik saat terlihat.
- Navbar mengecil dan berubah latar solid setelah scroll 80px; sembunyi saat scroll turun, muncul saat scroll naik.
- Progress bar scroll tipis (solid accent) di atas halaman.

**Hover**
- Kartu: naik 8px, bayangan keras bergeser, miring 3D mengikuti kursor, foto menonjol (translateZ).
- Tombol magnetik (tertarik ke kursor, maks 10px), panah berputar.
- Tautan: garis bawah tumbuh dari kiri.
- Kursor kustom (lingkaran solid) di desktop; berubah menjadi label "Lihat" di atas kartu. Sembunyikan di layar sentuh.

**Carousel otomatis**
- Dipakai di: (a) beranda, produk unggulan; (b) galeri hasil foto. Putar otomatis tiap 5 detik, jeda saat hover/fokus/tab tersembunyi, tombol Jeda/Putar terlihat (WCAG 2.2.2), tombol sebelumnya/berikutnya, indikator titik, swipe di HP, loop, dan `aria-roledescription="carousel"` dengan label slide. Mati total pada `prefers-reduced-motion`.

**Transisi halaman**
- Gunakan View Transitions API untuk navigasi antar halaman jika didukung (progressive enhancement), fallback tanpa animasi.

## 6. Halaman dan isi
1. **Beranda** (`index.html`): intro, hero, marquee, carousel unggulan, cerita sticky, katalog ringkas (`#homeSearch`, `#homeSort`, `#homeProducts`, filter status), galeri (`#homeGalleryImage` dan navigasinya), rental teaser (`rental-manual-note`), panduan, footer.
2. **Katalog** (`shop.html`): judul, pencarian dan filter, grid kartu dengan stagger, status.
3. **Detail** (`camera.html`): foto 3D, galeri 4 foto kondisi dengan lightbox, hasil jepretan (carousel), harga, CTA ke checkout.
4. **Rental, Galeri, Panduan** (`rent.html`, `gallery.html`, `guide.html`): gaya sama, panduan dengan daftar isi menempel.
5. **Checkout** (`checkout.html`): hanya gaya (palet, form, fokus, status). Jangan ubah alur, ID, atau urutan langkah.

## 7. Aksesibilitas dan performa
- Fokus terlihat (outline 3px accent), navigasi keyboard penuh, `alt` bermakna, ARIA benar, urutan baca logis.
- `prefers-reduced-motion`: matikan intro, parallax, tilt, marquee, carousel otomatis; tampilkan keadaan akhir.
- Animasikan hanya `transform` dan `opacity`. Satu `requestAnimationFrame` bersama untuk semua efek scroll/pointer. `will-change` seperlunya. Gambar `loading="lazy"` dengan ukuran tetap (CLS < 0.1). Efek pointer hanya di `(hover: hover)`.
- Tidak ada pemanggilan jaringan baru selain font Google yang sudah ada.

## 8. Struktur berkas yang disarankan
`public/v3.css` (token + komponen), `public/v3.js` (interaksi, modular per fitur, tiap fitur aman bila elemen tidak ada). Hapus lapisan lama (`v2.css`, `motion.css`, `motion.js`) setelah v3 menggantikannya. Jangan menaruh warna tetap di luar token. Hindari `style=` inline.

## 9. Cara kerja
1. **Audit dulu** source dan desain saat ini (baca file sebelum menulis kode). Buat rencana pendek dan tunggu persetujuan bila ada keputusan di bagian 11 yang masih kosong.
2. Kerjakan per tahap (token dan komponen, beranda, katalog dan detail, halaman lain, checkout), commit di tiap tahap.
3. Setelah tiap tahap: `npm run check` dan `npm test`, lalu cek tampilan di 375, 768, 1440 lewat browser pane. Laporkan hasil sebenarnya.
4. Jangan klaim Production-ready. Laporkan yang tidak sempat diuji.

## 10. Kriteria selesai
- Tidak ada `gradient` di CSS baru (cek dengan `grep -ri gradient public/`).
- `npm run check` dan 51 tes (atau lebih) lulus; tidak ada scroll horizontal di 375px.
- Semua interaksi pada bagian 5 bekerja dan mati rapi saat gerak dikurangi.
- Fitur belanja, filter, pencarian, galeri, dan checkout Sandbox bekerja seperti sebelumnya.

## 11. Keputusan yang perlu diisi pemilik sebelum generate
- [ ] Boleh memakai **GSAP + ScrollTrigger** (cdnjs) atau tetap vanilla? Rekomendasi: vanilla dulu.
- [x] Gaya kedalaman: **whitespace + garis tipis**, sesuai referensi Apple (diputuskan pemilik; border tebal dan bayangan keras dibatalkan).
- [ ] Kursor kustom: pakai atau tidak?
- [ ] Foto produk: sudah ada versi cutout transparan, atau tetap berbingkai putih?
- [ ] Teks marquee dan teks langkah cerita: pakai usulan di atas atau ganti?

## 12. Prinsip tambahan dari pemilik
1. **Micro-interactions fungsional:** hover, fokus, transisi tombol, animasi ikon, efek scroll, dan umpan balik interaksi harus memberi informasi (status, hasil klik), bukan dekorasi.
2. **Referensi UI:** gunakan skill `ui-ux-pro-max` (cek gaya, tipografi, UX, aksesibilitas) dan `21st-ui-explore` / `21st-ui-build` / `21st-ui-review` (tanpa login). Periksa dokumentasi dan kompatibilitasnya dulu. Komponen 21st.dev berbasis React/shadcn: pakai sebagai **referensi pola**, adaptasi ke vanilla, jangan menambah dependency. Perintah yang butuh API key atau login 21st (`npx @21st-dev/cli`, MCP) **tidak dijalankan** tanpa persetujuan.
3. **Hero 3D:** digicam adalah bintang hero. Elegan, terasa dirancang manusia, ringan (CSS 3D atau canvas ringan; WebGL berat hanya jika disetujui), ada fallback statis, tidak mengganggu navigasi dan performa.
4. **Anti-"AI slop":** hindari layout monoton, kartu seragam, gradient tanpa alasan (di brief ini: tanpa gradient sama sekali), glassmorphism berlebihan, animasi gimmick, dan copywriting klise. Bangun hierarki visual dan komposisi khas YUNGROLL.
5. **Mobile-first, aksesibel, reduced motion.** Tombol, form, loading, empty, error, dan success state harus tetap berfungsi dan tampil rapi.
6. **Jangan menulis ulang proyek.** Pertahankan bagian yang sudah bagus. Fitur, business logic, API, database, checkout, Midtrans, Biteship, Resend, dan autentikasi tidak diubah tanpa persetujuan.
7. **Pelaporan:** selesaikan UI dulu, jalankan tes relevan, lalu laporkan (a) perubahan, (b) hasil tes aktual, (c) **rekomendasi lanjutan secara terpisah**. Rekomendasi tambahan tidak diimplementasikan tanpa persetujuan.
