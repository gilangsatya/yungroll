# Latihan Kritis Gilang (bank pertanyaan bertahap)

Cara pakai: jawab **dengan kata-katamu sendiri**, per tahap, di chat. Salah tidak apa-apa. Aku akan menilai tiap jawaban (benar, kurang, pertanyaan lanjutan). Hasil akhirnya (kekuatan, celah, dan tingkat penjelasan yang cocok) disimpan ke memori.

Aturan main: jangan buka kunci jawaban, jangan mencari di internet dulu; tulis dulu apa yang kamu pikir. Tulis juga **seberapa yakin** kamu (rendah, sedang, tinggi) di tiap jawaban.

---

## Tahap 0: Profil (supaya aku mengajar di tingkat yang tepat)
1. Berapa jam per minggu yang realistis untuk belajar? Kapan waktunya?
2. Bahasa pemrograman apa yang pernah kamu pakai, dan mana yang paling nyaman?
3. Dari kode YUNGROLL, bagian mana yang kamu tulis sendiri, dan bagian mana yang dibantu AI?
4. Target 6 bulan ke depan: jadi programmer, pemilik toko yang melek teknologi, atau keduanya?
5. Gaya belajar yang paling cocok: baca penjelasan, mencoba langsung, atau ditanya terus?
6. Saat ini yang paling kamu takutkan dari proyekmu apa?

## Tahap 1: Dasar (definisi dan sebab-akibat sederhana)
1. Apa beda frontend dan backend? Beri contoh dari YUNGROLL.
2. Apa itu API? Kenapa browser tidak langsung membaca database?
3. Apa beda GET dan POST? Kenapa checkout memakai POST?
4. Apa itu database, dan kenapa data pesanan tidak disimpan di file JavaScript saja?
5. Apa itu HTTPS dan apa yang dilindunginya?
6. Apa itu session dan cookie? Apa bedanya dengan password?
7. Apa itu variabel lingkungan (secret)? Kenapa API key tidak ditulis di kode?
8. Apa itu bug? Beda bug logika dan bug tampilan?
9. Apa itu *test otomatis* dan apa yang tidak bisa dibuktikannya?
10. Apa itu *deploy*, dan apa bedanya website di laptopmu dengan di internet?

## Tahap 2: Menengah (sebab-akibat dan alasan desain)
1. Websitemu memeriksa status "lunas" ke Midtrans dari server, bukan dari browser. Apa yang bisa terjadi bila statusnya dipercaya dari browser?
2. Kenapa harga dihitung di server, bukan dikirim browser?
3. Kenapa status pembayaran dan status receipt dipisah?
4. Apa fungsi *rate limit*? Tanpa itu, apa yang bisa terjadi di halaman login admin?
5. Apa itu CSRF dan XSS? Jelaskan bedanya dengan kata-katamu.
6. Kenapa foto disimpan di R2, bukan di database?
7. Apa arti "validasi di frontend saja tidak cukup"?
8. Kenapa unit ditahan 15 menit saat checkout? Apa risikonya bila terlalu lama atau terlalu singkat?
9. Apa bedanya white box dan black box? Contoh tes dari proyekmu untuk masing-masing.
10. Kenapa kamu memilih Cloudflare Workers dan bukan hosting biasa? Sebut satu kelebihan dan satu kekurangannya.

## Tahap 3: Sulit (kasus tepi dan trade-off)
1. Dua pembeli menekan Bayar untuk unit yang sama pada detik yang sama. Jelaskan langkah demi langkah apa yang mencegahnya, dan di mana celahnya bila satu langkah tidak atomik.
2. Webhook Midtrans masuk dua kali untuk order yang sama. Apa yang harus terjadi, dan mekanisme apa yang mencegah receipt terkirim dua kali?
3. Resend membalas "accepted", tetapi pembeli mengaku email tidak masuk. Apa yang kamu periksa, urut dari yang paling mungkin?
4. Admin lupa logout di komputer warnet. Lapisan perlindungan apa yang sudah ada, dan apa yang masih kurang?
5. Biteship down saat pembeli menekan Cek ongkir. Apa yang seharusnya tampil, dan data apa yang tidak boleh rusak?
6. Kamu ingin menambah fitur "wishlist". Tabel apa yang dibutuhkan, dan hati-hati dengan relasi apa agar tidak menjadi many-to-many?
7. Jumlah pembeli naik 100 kali lipat. Bagian mana dari sistemmu yang pertama kali bermasalah, dan bagaimana kamu mengetahuinya sebelum pembeli komplain?
8. Midtrans mode Production aktif tapi belum pernah ada transaksi nyata. Apa saja yang belum terbukti, dan bagaimana kamu mengujinya dengan risiko terkecil?
9. Lebih baik memindah proyek ke Laravel atau tetap di Workers? Argumenkan dua sisi, lalu putuskan.
10. Kamu menemukan bug di fitur yang sudah online dan dosen meminta revisi hari ini. Bagaimana kamu memutuskan mana yang dikerjakan dulu?

## Tahap 4: Bisnis dan marketing YUNGROLL
1. Siapa pembeli idealmu? Sebut usia, kebutuhan, dan alasan membeli digicam jadul, bukan kamera baru.
2. Kenapa orang membeli dari YUNGROLL dan bukan dari penjual lain? Apa keunggulanmu yang bukan sekadar harga?
3. Dari 100 pengunjung katalog, berapa yang menurutmu membeli? Dari mana angka itu, dan bagaimana mengukurnya?
4. Metrik apa yang kamu pantau untuk tahu di tahap mana pembeli berhenti (katalog, detail, checkout, bayar)?
5. Satu eksperimen marketing kecil seminggu dengan biaya di bawah Rp100.000: apa, untuk mengukur apa, dan apa tanda berhasil?
6. Barang jadul itu unik satu per satu. Bagaimana itu mengubah cara kamu mempromosikan dibanding barang massal?
7. Foto adalah daya jual utama. Apa standar foto produkmu, dan bagaimana kamu tahu foto mana yang berpengaruh pada penjualan?
8. Bagaimana kamu menetapkan harga? Apa yang terjadi bila harga terlalu murah, dan bila terlalu mahal?
9. Review pembeli: apa risikonya bila ulasan hanya kamu yang mengelola, dan bagaimana menjaga kepercayaan?
10. Apa risiko terbesar bisnis ini yang bukan teknis (stok, kondisi barang, pengiriman, penipuan)?

## Tahap 5: Berpikir kritis dan manajemen proyek
1. Sebut satu keyakinanmu soal proyek ini yang belum pernah kamu uji.
2. Kapan terakhir kamu mengubah keputusan karena data, dan apa datanya?
3. Apa beda fakta, asumsi, dan opini pada kalimat: "Website saya sudah aman."?
4. Rencana tanpa rencana cadangan: apa rencana cadangan untuk deadline, biaya, dan teknis?
5. Kamu sendirian di proyek. Apa risiko terbesar dari itu, dan bagaimana mengurangi risikonya?
6. Biaya proyek dinaikkan jadi Rp2.376.000. Dari mana kamu tahu angka itu masuk akal?
7. Bagaimana kamu menilai bahwa jawaban AI (termasuk jawabanku) bisa dipercaya?
8. Apa kesalahan terbesar yang kamu buat bulan ini, dan apa yang kamu ubah karenanya?

## Setelah semua tahap
Aku merangkum: **kekuatan, celah, topik yang perlu diulang, dan tingkat penjelasan yang cocok**, lalu menyimpannya ke memori `mentor-mode-gilang` sebagai profil belajarmu. Kalau ada konteks yang kurang (misalnya mata kuliah lain atau topik marketing tertentu), kita tambahkan di tahap berikutnya.
