# Bank Pertanyaan Dosen + Jawaban Singkat (YUNGROLL)

Cara pakai: baca pertanyaannya, **jawab dulu dengan kata-katamu sendiri**, baru cocokkan dengan jawaban di sini. Jawaban sengaja pendek dan lugas. Tanda ⚠️ = pertanyaan yang bisa menjebak atau menyentuh kelemahan; jawab jujur. Penjelasan per file ada di `docs/CATATAN_BELAJAR_PER_FILE.md`.

---

## A. Umum dan teknologi
1. **Proyekmu tentang apa?**
   Website YUNGROLL: katalog dan penjualan kamera digicam, dengan checkout (ongkir Biteship, bayar Midtrans, receipt email) dan informasi rental. Ada dashboard untuk Admin YUNGROLL.
2. **Siapa penggunanya?**
   Dua kategori: Pengunjung (login Google opsional) dan Admin YUNGROLL. Pembeli adalah Pengunjung yang melanjutkan checkout.
3. **Berapa fiturnya?**
   13: P-001 sampai P-009 untuk Pengunjung dan YGR-001 sampai YGR-004 untuk Admin.
4. **Pakai teknologi apa?**
   HTML, CSS, JavaScript biasa. Backend di Cloudflare Workers, database D1 (SQLite), foto di R2.
5. ⚠️ **Pakai framework apa?**
   Tidak memakai framework web seperti Laravel. Kodenya JavaScript biasa yang dipisah mengikuti pola MVC.
6. **Kenapa tidak Laravel?**
   Saya memilih Cloudflare Workers agar website langsung online dengan HTTPS tanpa mengelola server sendiri. Laravel itu PHP dan tidak berjalan di Workers.
7. **Kenapa Cloudflare Workers?**
   Gratis untuk skala kecil, HTTPS otomatis, tidak perlu mengelola server, dan database serta penyimpanan foto ada di ekosistem yang sama.
8. **Kenapa D1, bukan MySQL?**
   D1 sudah terintegrasi dengan Workers, cukup untuk skala toko kecil, dan tanpa biaya server database.
9. **Apa itu API?**
   Alamat di server yang dipanggil browser untuk mengambil atau mengirim data, misalnya `/api/catalog/products`.
10. **Apa itu backend dan frontend di proyekmu?**
    Frontend: halaman di `public/` yang berjalan di browser. Backend: kode di `src/` yang berjalan di Cloudflare Workers.
11. **Website ini sudah online?**
    Ya, di `www.yungroll.com` dengan HTTPS, mode Midtrans Production. Metode pembayaran Midtrans masih menunggu aktivasi, jadi transaksi uang sungguhan belum diuji.
12. **Apa itu serverless?**
    Kode berjalan di infrastruktur penyedia tanpa server yang saya kelola sendiri; ditagih atau dibatasi menurut pemakaian.
13. **Bahasa antarmukanya apa?**
    Bahasa Indonesia, dengan sebagian label navigasi dan tombol berbahasa Inggris.
14. **Apa itu MVP?**
    Versi awal dengan fitur inti. Rental otomatis dan multi-admin sengaja tidak masuk MVP.
15. **Apa itu responsif?**
    Tampilan menyesuaikan lebar layar; diuji sampai lebar 375 px tanpa gulir horizontal.

## B. Arsitektur dan MVC
16. ⚠️ **Apa itu MVC?**
    Pola membagi kode jadi Model (data), View (tampilan), Controller (pengatur alur). MVC adalah pola, bukan framework.
17. **Mana Model, View, Controller di proyekmu?**
    View: `public/*.html` dan JavaScript browser. Controller: `src/routes/*.js` (diwakili `ApiRoutes`). Model: `src/data/store.js` dan `src/core.js`.
18. ⚠️ **Kenapa class diagram-mu bukan class sungguhan?**
    Source memakai fungsi JavaScript, bukan class. Class di diagram bersifat konseptual: tiap file atau kelompok fungsi dimodelkan sebagai satu class.
19. **Kenapa hanya satu controller?**
    Mengikuti contoh dosen: satu controller sebagai pusat aktivitas (`ApiRoutes`) yang meneruskan ke rute admin.
20. ⚠️ **Apakah pemisahannya murni MVC?**
    Tidak sepenuhnya. Sebagian rute (webhook, cek status) mengakses database langsung lewat controller. Itu pemisahan yang disederhanakan dan sudah digambarkan di class diagram.
21. **Apa fungsi `worker.js`?**
    Titik masuk semua permintaan; memilih jalur (API, data, admin, file statis) dan membungkus semua respons dengan header keamanan.
22. **Kenapa `core.js` dipisah?**
    Isinya fungsi murni (tanpa database atau jaringan), jadi mudah dites dan dijelaskan.
23. **Apa itu `/data.js`?**
    Rute dinamis yang mengirim data katalog, ulasan, kuis, dan hero ke browser sebagai variabel JavaScript.

## C. SRS dan diagram
24. **Apa itu SRS?**
    Software Requirement Specification: dokumen spesifikasi kebutuhan perangkat lunak yang menyepakati apa yang dibuat.
25. **Apa isi tiap bab SRS-mu?**
    Bab 1 pendahuluan, 2 deskripsi produk, 3 kebutuhan eksternal, 4 kebutuhan fungsional dan diagram, 5 non-fungsional, 6 ketentuan data dan validasi.
26. **Kenapa kode fitur P dan YGR?**
    P untuk Pengunjung, YGR untuk Admin YUNGROLL; kode dan nama sama di seluruh dokumen supaya mudah ditelusuri.
27. **Apa itu use case diagram?**
    Menunjukkan aktor dan fitur yang bisa mereka lakukan. Punyaku dua: Pengunjung dan Admin.
28. **Apa arti `<<include>>` di use case Admin?**
    Fitur kelola katalog, pesanan, dan ulasan selalu membutuhkan Login Admin lebih dulu.
29. **Kenapa garis use case tanpa panah?**
    Mengikuti materi: use case diagram tanpa kepala panah; panah hanya di activity diagram.
30. **Apa itu use case deskripsi?**
    Tabel tiap fitur: nama, aktor, deskripsi, pre dan post-condition, alur normal (Aktor dan Website), dan alur alternatif.
31. **Apa itu alur alternatif?**
    Yang terjadi bila ada masalah, misalnya "jika data gagal dimuat, Website menampilkan pilihan mencoba kembali".
32. **Apa itu activity diagram dan simbolnya?**
    Diagram urutan aksi dengan dua swimlane (Aktor dan Website): lingkaran hitam awal, persegi membulat aktivitas, belah ketupat decision dengan guard [Ya]/[Tidak], panah alur, lingkaran bertitik akhir.
33. ⚠️ **Kenapa activity diagram 13?**
    Fiturnya 13. Aturan tugas: kalau tidak lebih dari 15, semua dibuat.
34. **Apa itu class diagram?**
    Menunjukkan class, atribut, fungsi, dan hubungannya. Punyaku dua: YGR-002 dan checkout (P-005/P-006).
35. **Kenapa dua class diagram itu yang dipilih?**
    Satu fitur Admin dan satu alur Pengunjung yang paling penting (checkout dan pembayaran). Keduanya punya sequence diagram.
36. **Apa arti panah putus-putus di class diagram?**
    Dependency: satu class memanggil fungsi class lain. Garis penuh ke Database adalah relasi database.
37. **Apa itu sequence diagram?**
    Urutan pesan antar komponen dari atas ke bawah. Punyaku bergaya BCE: aktor, boundary (View), control (Controller), entity (Model), database.
38. ⚠️ **Kenapa nama fungsi di sequence bisa tidak persis ada di source?**
    Class bersifat konseptual. Nama fungsi di sequence sama dengan di class diagram. Beberapa mewakili langkah yang di source berada di dalam rute (misalnya `saveQuote`).
39. **Apa itu "logic" sebelum sequence?**
    Urutan langkah dan fungsi yang dipanggil, saya tulis sebagai "Logika sequence" di bawah tiap sequence diagram.
40. **Apa fungsi kotak `alt`?**
    Percabangan: bagian true (berhasil) dan false (gagal), misalnya token Midtrans berhasil atau tidak.
41. **Apa itu activation bar?**
    Kotak tipis yang menandai proses pada pesan ke diri sendiri.
42. **Kenapa Kebutuhan Fungsional per halaman?**
    Mengikuti format yang diminta dosen: tiap halaman berisi butir tampil, tambah, ubah, hapus, dan tombol.
43. **Kenapa ada Daftar Gambar dan Daftar Tabel?**
    Template menyarankan; dokumen punya banyak gambar (22) dan tabel (17), jadi memudahkan pencarian.
44. **Dari mana isi 4.1?**
    Dari halaman HTML dan JavaScript yang benar-benar ada, supaya sesuai "pasti ada di produk".

## D. Database dan ERD
45. ⚠️ **Pilihan ERD yang kamu ambil?**
    Pilihan b: ERD notasi Chen (1 gambar), Physical Model ERD (1 gambar), dan Struktur Tabel (1 tabel).
46. **Apa beda ERD dan Physical Model?**
    ERD memakai entitas, atribut, relasi (Chen). Physical Model menampilkan kolom dan tipe data D1 di dalam kotak tabel.
47. **Apa arti tanda `*` dan `**`?**
    `*` Primary Key (digarisbawahi); `**` Foreign Key.
48. **Berapa tabelnya?**
    Sepuluh di SRS: cameras, orders, shipping_quotes, receipt_attempts, visitors, visitor_sessions, reviews, admin_sessions, rate_limits, quiz_config. Tabel `hero_config` tidak dimasukkan.
49. ⚠️ **Kenapa hero_config tidak di ERD?**
    Tabel itu menyimpan pengaturan foto Beranda (satu baris) dan dicatat di Batasan SRS, bukan di ERD. Kalau ditanya, akui memang ada di database. (Alasan "bukan inti toko" adalah penjelasan yang bisa kamu pakai, bukan kalimat yang tertulis di SRS.)
50. **Kenapa tidak ada FOREIGN KEY?**
    Migration D1 tidak mendeklarasikannya; relasi bersifat logis lewat kolom ID (misalnya `orders.product_id`).
51. **Relasi apa saja?**
    cameras 1 ke N orders; cameras 1 ke N shipping_quotes; orders 1 ke N receipt_attempts; visitors 1 ke N visitor_sessions; visitors 1 ke N orders (opsional).
52. **Kenapa foto tidak punya tabel?**
    Foto disimpan di R2; D1 hanya menyimpan object key di `data_json` kamera.
53. **Kenapa orders tidak punya `shipping_quote_id`?**
    Quote divalidasi dan ditandai terpakai sebelum order dibuat; order menyimpan `destination_area_id` dan nilai ongkir.
54. **Apa itu `data_json`?**
    Kolom JSON berisi deskripsi kondisi, cover, foto kondisi, foto jepretan, dan penanda demo.
55. **Kenapa tipe data tidak ada varchar(n)?**
    D1 memakai SQLite; batas panjang diperiksa oleh aplikasi (`core.js`), bukan tipe kolom.

## E. Keamanan
56. **Bagaimana login admin diamankan?**
    Satu password dari konfigurasi rahasia server (minimal 14 karakter online), dibatasi 6 percobaan per 15 menit, sesi 8 jam di database, cookie HttpOnly dan SameSite.
57. **Apa itu CSRF dan perlindungannya?**
    Serangan memaksa browser admin mengubah data. Setiap aksi tulis admin butuh token CSRF dan pemeriksaan same-origin.
58. **Apa itu rate limit?**
    Pembatas jumlah permintaan per IP per waktu; disimpan di tabel `rate_limits`.
59. **Bagaimana upload foto diamankan?**
    Dicek tipe, ukuran maksimal 4 MiB, dan isi file (magic bytes) sebelum disimpan ke R2.
60. **Bagaimana mencegah manipulasi harga?**
    Browser tidak boleh mengirim harga, berat, atau jumlah; server menghitung dari D1 dan dari quote ongkir.
61. **Bagaimana mencegah XSS?**
    Teks ulasan dan data pengguna ditampilkan sebagai teks biasa (`textContent`), ada `escapeHTML`, dan ada header CSP.
62. **Apa itu CSP?**
    Aturan di header yang membatasi sumber skrip dan konten yang boleh dimuat browser. Dipasang di semua respons lewat `security()`.
63. **Apakah password disimpan?**
    Password admin tidak di database (dari konfigurasi rahasia). Password Pengunjung tidak ada karena login lewat Google.
64. **Bagaimana kunci API diamankan?**
    Disimpan sebagai secret di server, tidak ditampilkan di browser dan tidak masuk repository.
65. **Data pribadi pembeli terlihat publik?**
    Tidak; endpoint katalog publik tidak memuat nama, email, nomor HP, atau alamat.
66. **Apa itu same-origin?**
    Permintaan harus berasal dari situs yang sama; permintaan lintas situs ditolak.
67. ⚠️ **Apakah sistem ini 100% aman?**
    Tidak ada yang 100%. Ada beberapa lapis perlindungan, tetapi webhook publik dan transaksi nyata masih perlu diuji dengan transaksi kecil.

## F. Pembayaran, ongkir, receipt
68. **Bagaimana alur checkout?**
    Isi data, cari wilayah, cek ongkir (quote 3 menit), tekan Bayar; server memeriksa, membuat order pending (unit ditahan 15 menit), lalu membuat transaksi Midtrans dan menampilkan pembayaran.
69. **Bagaimana mencegah dua orang membeli unit yang sama?**
    Order pending dibuat atomik sebelum transaksi Midtrans; unit ditahan 15 menit; pembeli kedua ditolak.
70. **Apa itu quote ongkir?**
    Penawaran ongkir dari Biteship; berlaku 3 menit dan hanya sekali pakai.
71. **Bagaimana status lunas ditentukan?**
    Server bertanya langsung ke Midtrans (server ke server), mencocokkan order dan nominal; status dari browser tidak dipercaya.
72. **Apa itu webhook?**
    Notifikasi otomatis dari Midtrans ke server. Signature SHA-512 diperiksa dulu agar yakin benar-benar dari Midtrans.
73. **Apa yang terjadi setelah lunas?**
    Kamera menjadi Sold, receipt dikirim lewat Resend, dan website menampilkan popup pembayaran berhasil lalu ke Beranda.
74. **Bagaimana receipt tidak terkirim ganda?**
    Order "direbut" dengan UPDATE bersyarat sebelum kirim, ditambah idempotency key; setiap percobaan dicatat.
75. ⚠️ **Apakah "accepted" dari Resend berarti email masuk Inbox?**
    Tidak. Itu hanya berarti Resend menerima permintaan.
76. **Kenapa status bayar dan receipt dipisah?**
    Pembayaran bisa lunas walau email gagal; keduanya perlu dilacak terpisah.
77. **Apa itu Sandbox dan Production?**
    Sandbox untuk uji coba tanpa uang sungguhan; Production untuk pembayaran nyata. Dipilih lewat `MIDTRANS_ENV`.
78. ⚠️ **Apakah pembayaran sudah diuji uang sungguhan?**
    Belum. Metode pembayaran Midtrans masih menunggu aktivasi. Tes otomatis memakai mock.
79. **Kenapa ongkir dari Biteship?**
    Memberi tarif kurir berdasarkan wilayah tujuan dan data paket yang dihitung server.

## G. Fitur lain
80. **Bagaimana kuis rekomendasi bekerja?**
    Pengunjung memilih foto hasil jepretan; skor tiap unit: +3 jika menghasilkan foto itu, +1 jika mereknya sama, +2 jika merek favorit. Dihitung di browser, tidak dikirim ke server.
81. **Bagaimana rental bekerja?**
    Hanya informasi. Pengunjung memilih tanggal dan mengisi formulir, lalu website menyiapkan pesan WhatsApp; ketersediaan dan biaya dikonfirmasi manual.
82. **Kenapa rental tidak otomatis?**
    Batasan MVP; booking dan pembayaran rental otomatis butuh persetujuan dan tidak termasuk cakupan.
83. **Apa itu login Google opsional?**
    Pengunjung bisa masuk untuk melihat riwayat pesanan; checkout tetap bisa tanpa login. Hanya `google_sub`, email, dan nama yang disimpan.
84. **Apa yang diatur Admin di dashboard?**
    Kamera dan stok, foto, kuis, ulasan, foto hero, dan memantau pesanan dan receipt.
85. ⚠️ **Tombol "Hapus" kamera menghapus data?**
    Pada SRS saya tulis sebagai pengarsipan: kamera dinonaktifkan publikasinya (`published = 0`) tanpa menghapus riwayat.
86. **Status kamera apa saja?**
    Ready, On hold, Sold (status stok), terpisah dari Draft/Publish (status publikasi).

## H. Testing dan deployment
87. **Bagaimana kamu menguji?**
    `npm run check` memeriksa sintaks semua JS; `npm test` menjalankan 130 tes otomatis. Hasil terakhir: semua lulus.
88. ⚠️ **Apa batas tes ini?**
    Tes memakai mock, jadi belum membuktikan Biteship, Midtrans, dan Resend live, email masuk Inbox, perangkat iPhone, atau transaksi uang sungguhan.
89. **Apa itu mock?**
    Tiruan layanan luar agar tes berjalan tanpa memanggil layanan sungguhan.
90. **Bagaimana deploy?**
    Dengan Wrangler (`npm run deploy`); migration database dijalankan dengan `db:remote`.
91. **Bagaimana menjalankan lokal?**
    `npm run dev`, lalu buka `http://127.0.0.1:8787`; admin di `/admin-login.html`.
92. **Apa itu migration?**
    File SQL berurutan yang membentuk dan mengubah struktur database.

## I. MPTI (manajemen proyek)
93. **Metode pengembanganmu?**
    Scrum yang disesuaikan untuk satu pengembang. Rencana awal 2 sprint; pada Charter, WBS, dan Milestone dirinci 4 sprint.
94. **Siapa tim-mu?**
    Gilang Satya Kadarma mengerjakan sendiri: Product Owner, Scrum Master, dan development team. Musketeers adalah nama tim.
95. **Apa itu WBS?**
    Pemecahan pekerjaan jadi bagian kecil: inisiasi, planning, empat sprint (database dan admin, pencarian dan detail, checkout dan receipt, pengujian).
96. **Apa itu CPM dan lintasan kritis?**
    Metode menghitung durasi terpendek proyek dari urutan kegiatan. Hasilnya 37 hari kerja pada lintasan kritis A sampai L, dengan cadangan 3 hari.
97. **Berapa biaya proyek?**
    Pagu Rp2.000.000 sampai Rp2.500.000; rencana total **Rp2.376.000**. Ini angka perencanaan, bukan realisasi pengeluaran.
98. **Bagaimana biaya dihitung?**
    Tenaga kerja = lama hari × tarif × jumlah orang (tarif 30.000, 40.000, 50.000 per hari; 37 hari = Rp1.440.000), ditambah lain-lain Rp540.000 = Rp1.980.000, lalu keuntungan 10% dan pajak 10% (Rp198.000 masing-masing).
99. **Kenapa tarif berbeda per sprint?**
    Tarif 30.000 untuk inisiasi, planning, dan pengujian; 40.000 untuk Sprint 1 dan 2; 50.000 untuk Sprint 3 (checkout dan integrasi pembayaran, pekerjaan paling kompleks). Tarif adalah usulan perencanaan, bukan upah nyata.
100. **Apa saja biaya lain-lain?**
    Domain dan layanan cloud/email Rp200.000, internet dan testing perangkat Rp150.000, dokumentasi dan presentasi Rp100.000, dana cadangan risiko Rp90.000.
101. **Apa itu manajemen risiko?**
    Mencatat risiko, kemungkinan, dampak, dan rencana penanganannya. Contoh: pemakaian cloud melebihi kuota gratis sehingga ada biaya di luar pagu.
102. **Apa risiko nyata yang kamu temukan?**
    Double-sell (dua pembeli memilih unit yang sama); ditangani dengan kunci stok 15 menit.
103. **Apa itu Sprint Review dan Retrospective?**
    Review: menunjukkan hasil sprint. Retrospective: evaluasi cara kerja untuk sprint berikutnya.
104. **Apa itu Project Charter?**
    Dokumen pembuka proyek: tujuan, ruang lingkup, biaya, dan pihak terkait.
105. **Apa itu Product Backlog?**
    Daftar kebutuhan yang diprioritaskan; sprint backlog memilih bagian yang dikerjakan per sprint.

## J. Pertanyaan jebakan dan kelemahan (jawab jujur)
106. ⚠️ **"Ini buatan kamu sendiri?"**
    Ya, proyek dan keputusan teknisnya saya kerjakan sendiri; dokumen dirapikan dengan bantuan. Pastikan kamu bisa menjelaskan tiap bagian sendiri.
107. ⚠️ **"Kenapa tidak ada fitur booking rental?"**
    Batasan MVP yang sengaja; rental hanya informasi dan konfirmasi manual lewat WhatsApp.
108. ⚠️ **"Apa kelemahan sistemmu?"**
    Satu password admin (tanpa multi-admin), email pembeli tidak diverifikasi OTP, tes memakai mock, dan pembayaran nyata belum diuji.
109. ⚠️ **"Kalau Cloudflare mati?"**
    Website ikut tidak bisa diakses karena semuanya di Cloudflare. Itu risiko ketergantungan pada satu penyedia.
110. ⚠️ **"Kenapa foto hero bisa diatur tapi bukan fitur?"**
    Itu pengaturan tambahan di luar 13 fitur; saya catat di Batasan SRS.
111. ⚠️ **"Apakah SRS sesuai kode?"**
    Halaman, tombol, batas validasi, dan angka waktu diambil dari source. Pengecualian: fungsi di class/sequence checkout bersifat konseptual.
112. ⚠️ **"Kalau diminta pakai Laravel?"**
    Fitur dan alur tidak berubah, tetapi backend ditulis ulang di PHP dan hosting berganti; saya sudah memahami perbedaannya dan bisa merencanakannya bila diwajibkan.
113. ⚠️ **"Apa yang akan kamu perbaiki berikutnya?"**
    Menguji transaksi nyata kecil setelah Midtrans aktif, menambah verifikasi email, dan memikirkan multi-admin.
114. ⚠️ **"Jelaskan satu fungsi dari kodemu."**
    Pilih `maybeReceipt` (anti kirim ganda) atau `checkAndSetPaid` (verifikasi ke Midtrans), lalu jelaskan dengan alur di `CATATAN_BELAJAR_PER_FILE.md`.

## K. Soal pemakaian AI
115. ⚠️ **"Apakah kamu memakai AI?"**
    Jawab jujur sesuai kenyataan. Bila ya, jelaskan perannya (membantu merapikan dokumen dan diagram, memeriksa konsistensi) dan tegaskan bagian yang kamu pahami dan putuskan sendiri.
116. ⚠️ **"Jelaskan tanpa membaca."**
    Latih dengan alur 4 baris: (1) browser kirim data, (2) `worker.js` pilih jalur, (3) rute memvalidasi lewat `core.js` dan menyimpan lewat `store.js`, (4) hasil kembali ke browser.

## L. Revisi dosen terakhir (class dan sequence checkout)
117. ⚠️ **Bagaimana arah panah class diagram-mu?**
    Semua panah dependency menuju satu controller (`ApiRoutes`): View di kiri menunjuk ke Controller, sedangkan Model dan layanan luar di bawahnya menunjuk naik ke Controller. Model ke Database memakai asosiasi (garis penuh, `1` di Model, `*` di Database). Polanya mengikuti contoh yang sudah lolos revisi dosen.
118. **Kenapa Database, Biteship, dan Midtrans dibuat class sendiri?**
    Masing-masing adalah komponen berbeda. Database adalah class koneksi yang hanya punya variabel (`DB`, `PHOTOS`) dan hanya dipakai Model; Biteship dan Midtrans dipanggil lewat Controller.
118a. **Kenapa Database tidak punya function, dan di sequence labelnya `DB`?**
    Database disetting sekali (konsep MVC), jadi hanya berisi variabel koneksi. Model mengakses data melalui variabel itu, sehingga pesan ke Database diberi label nama variabelnya (`DB` untuk D1, `PHOTOS` untuk foto di R2).
118b. **Kenapa YGR-002 hanya 4 class?**
    Pola tiap fitur: Database (koneksi), Model, Controller, View. Validasi kamera (`validateProduct`) ditaruh di `CameraModel` karena validasi data termasuk tugas model.
119. **Kenapa sequence checkout dipecah jadi tiga?**
    Tiap sequence fokus pada satu tujuan: menyimpan ke Database (Gambar 20), meminta ongkir ke Biteship (Gambar 21), dan membuat pembayaran ke Midtrans (Gambar 22), supaya logikanya mudah dibaca.
120. **Kenapa label "GET" tidak ditampilkan di diagram?**
    Diagram memakai nama function dari class diagram (misalnya `biteship(...)`, `getMidtransStatus(...)`), bukan perintah HTTP atau SQL.
121. **Bagaimana alur checkout bertahap?**
    Tekan Beli unit ini, formulir checkout tampil, isi data pembeli, cari wilayah, pilih ongkir, lalu Bayar.
122. ⚠️ **Apakah nama function di sequence ada di kode?**
    Sebagian ada persis (misalnya `biteship`, `createSnap`, `checkAndSetPaid`, `startPayment`), sebagian konseptual (misalnya `saveQuote`, `saveOrder`, `setSold`) karena di source langkahnya berada di dalam rute.

123. **Bagaimana kamu membedakan Model, View, dan Controller di seluruh file?**
    Tiap file diberi penanda `MVC: MODEL/VIEW/CONTROLLER` di baris pertama, dan ada peta lengkapnya di `docs/PETA_MVC.md` serta Tabel 18 di SRS. Model: `core.js`, `store.js`. Controller: `worker.js` dan `routes/*`. View: `public/`.
124. **Kenapa file tidak dipisah ke folder models/controllers/views?**
    Struktur folder sekarang sudah dipisah menurut peran (`src/routes`, `src/data`, `public`). Memindahkannya berisiko merusak import dan tes tanpa mengubah perilaku, jadi saya memakai penanda dan peta.
125. **Apakah ada relasi many-to-many di database?**
    Tidak. Semua relasi satu-ke-banyak (misalnya `cameras` ke `orders`), dan tidak ada tabel penghubung.

---

## Latihan cepat (jawab lisan, 30 detik tiap soal)
- Urutan checkout dari klik Bayar sampai status Sold.
- Bedakan ERD, Physical Model, dan Struktur Tabel.
- Jelaskan mengapa status lunas tidak dipercaya dari browser.
- Jelaskan kunci stok dan quote ongkir (15 menit dan 3 menit).
- Sebutkan 3 lapis keamanan admin.
- Jelaskan perbedaan MVC dan Laravel dengan analogi.
