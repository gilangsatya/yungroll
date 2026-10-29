# UI/UX BASELINE --- YUNGROLL

## Baseline yang dipilih

-   Nama arah visual: **Flash Editorial**.
-   Source baseline awal yang dipilih:
    `YUNGROLL_Flash_Editorial_v9_1_Clean.zip`; kemudian diteruskan ke
    source code v10.4.3.
-   Pertahankan identitas visual, layout, warna, tipografi, ritme
    editorial, dan komposisi yang sudah dipilih. Revisi terbaru tidak
    mengizinkan redesign total.
-   Pengguna pernah meminta alternatif modern clean ala Apple kepada
    Claude, tetapi hasil yang muncul terlalu jadul/kartun dan ditolak.
    Redesign alternatif dari ChatGPT juga ditolak. Jangan menganggap
    alternatif tersebut sebagai baseline final.
-   Perbaiki UX secara terukur dan spesifik; minta persetujuan sebelum
    mengubah arah visual besar.

## Prinsip

-   Distinctive, not generic; interactive, not gimmicky; design with
    intention.
-   Hindari gradient ungu-biru asal, glassmorphism, shadow berlebihan,
    kumpulan kartu identik, hero template, ikon dekoratif, copy
    marketing klise, dan animasi yang tidak menambah manfaat.
-   Foto kamera dan foto kondisi aktual lebih penting daripada ilustrasi
    generik. Placeholder wajib jelas sebagai demo; jangan klaim foto
    hasil jepretan asli jika bukan.
-   Mobile-first, responsif, aksesibel, kontras baik, keyboard/focus
    states, reduced motion.
-   Tombol, filter, navigasi, form, loading/empty/error/success states
    harus fungsional.
-   Jangan mengarang stok, harga, testimoni, rating, kondisi unit, atau
    ketersediaan rental.

## Product editor v10.4.3

Form yang dipilih: 1. Merek. 2. Model / Unit. 3. Harga jual dalam
IDR/Rp. 4. Status. 5. Deskripsi kondisi lengkap. 6. Foto cover, foto
kondisi, dan hasil jepretan.

Tidak perlu field kategori, memory card, resolusi, atau LCD. Deskripsi
kondisi dipakai untuk menjelaskan kondisi lensa, LCD, flash, tombol,
minus, kelengkapan, dan kondisi aktual lain.

Preview foto harus muncul setelah file dipilih. Batas 4 MiB per file.
Format JPG/JPEG, PNG, WebP; HEIC perlu konversi. Preview lokal belum
berarti file sudah diunggah; upload baru terjadi setelah Simpan.
