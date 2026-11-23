# Tahap 12 penyelarasan SRS: revisi menyeluruh agar format konsisten dan isi lebih ringkas (to the point), dengan bahasa lugas.
# 1) Normalisasi otomatis: kapitalisasi judul, istilah (Pengunjung, My orders, Aplikasi), kalimat Alur alternatif.
# 2) Penulisan ulang paragraf yang bertele-tele (Bab 1-6) tanpa mengubah fakta; butir berawalan "a." / "1)" dipertahankan.
# Pakai: python -I scripts/bangun-srs-tahap12.py <srs-lama.docx> <srs-baru.docx>
import re, sys, zipfile

src, dst = sys.argv[1], sys.argv[2]
zi = zipfile.ZipFile(src)
x = zi.read('word/document.xml').decode('utf8')
files = {it.filename: zi.read(it.filename) for it in zi.infolist()}
esc = lambda s: s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
unesc = lambda s: s.replace('&lt;', '<').replace('&gt;', '>').replace('&quot;', '"').replace('&apos;', "'").replace('&amp;', '&')
ptext = lambda p: unesc(''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', p)))
PREFIX = re.compile(r'^([a-z]\.|\d{1,2}\.|\d{1,2}\))(?=\S)')

# ---------------------------------------------------------------- aturan tulis ulang: (awal teks lama, teks baru tanpa nomor butir)
R = [
    # Bab 1
    ('Dokumen ini menguraikan spesifikasi', 'Dokumen ini berisi spesifikasi kebutuhan website YUNGROLL: gambaran produk, kebutuhan eksternal, kebutuhan fungsional beserta diagramnya, kebutuhan non-fungsional, dan ketentuan teknis implementasi.'),
    ('Dokumen SRS ini bertujuan', 'Dokumen SRS ini dibuat untuk menyepakati ruang lingkup dan kebutuhan website YUNGROLL antara Client (YUNGROLL) dan Tim Musketeers.'),
    ('a.Bagi Client (YUNGROLL)', 'Bagi Client (YUNGROLL): dasar untuk menilai apakah website sudah sesuai kebutuhan.'),
    ('b.Bagi Tim Musketeers', 'Bagi Tim Musketeers: acuan untuk merancang, membuat, dan menguji website.'),
    ('a.Bab 1 Pendahuluan', 'Bab 1 Pendahuluan: tujuan, deskripsi umum dokumen, istilah, dan referensi.'),
    ('b.Bab 2 Deskripsi Produk', 'Bab 2 Deskripsi Produk atau Aplikasi: gambaran umum, pengguna, fitur, batasan, dan dokumentasi.'),
    ('c.Bab 3 Kebutuhan Eksternal', 'Bab 3 Kebutuhan Eksternal: tampilan, hardware, software, dan komunikasi.'),
    ('d.Bab 4 Kebutuhan Fungsional', 'Bab 4 Kebutuhan Fungsional: kebutuhan per halaman, use case, activity diagram, database, class diagram, dan sequence diagram.'),
    ('e.Bab 5 Kebutuhan Non-Fungsional', 'Bab 5 Kebutuhan Non-Fungsional: usability, performa, penyimpanan, dan keamanan.'),
    ('f.Bab 6 Kebutuhan Teknis', 'Bab 6 Kebutuhan Teknis Implementasi Coding: ketentuan data dan validasi.'),
    ('Tabel 1 berisi istilah', 'Tabel 1 berisi istilah yang dipakai di dokumen ini. Angka dalam kurung siku merujuk ke daftar referensi (subbab 1.4).'),
    # Tabel 1 (sel pengertian)
    ('Pengguna website publik yang tidak wajib login', 'Pengguna website publik yang tidak wajib login (login Google opsional), termasuk calon pembeli atau penyewa. [5]'),
    ('Pengunjung yang melanjutkan checkout, memilih pengiriman', 'Pengunjung yang melanjutkan checkout dan membayar melalui Midtrans. [5]'),
    ('Pengelola website dari pihak Client yang login untuk mengelola katalog, stok, serta status order', 'Pengelola website dari pihak Client yang login untuk mengelola katalog, stok, pesanan, dan ulasan. [5]'),
    ('Proses pengisian data pembeli dan pemilihan pengiriman', 'Proses mengisi data pembeli dan memilih pengiriman sebelum membayar. [5]'),
    ('Status transaksi yang ditentukan berdasarkan verifikasi backend', 'Status transaksi hasil verifikasi backend ke Midtrans. [5], [9]'),
    ('Halaman admin untuk mengelola katalog serta memantau pesanan', 'Halaman admin untuk mengelola katalog, memantau pesanan dan receipt, serta mengatur kuis dan ulasan. [5]'),
    ('Bagian website yang berjalan di server', 'Bagian website yang berjalan di server (Cloudflare Workers) dan diakses lewat permintaan HTTP. [5], [6]'),
    ('Database SQL serverless yang dikelola Cloudflare', 'Database SQL serverless milik Cloudflare; menyimpan data kamera, order, quote ongkir, sesi, dan receipt. [5], [7]'),
    ('Layanan pembayaran online yang dipakai website', 'Layanan pembayaran online. Sandbox dipakai untuk uji coba dan Production untuk pembayaran sungguhan. [9]'),
    ('Notifikasi transaksi dari Midtrans yang signature-nya', 'Notifikasi transaksi dari Midtrans; signature-nya diperiksa backend sebelum status order diperbarui. [5]'),
    ('Penawaran ongkir dari Biteship yang berlaku tiga menit', 'Penawaran ongkir dari Biteship; berlaku tiga menit dan hanya sekali pakai. [5], [10]'),
    ('Ringkasan pembayaran terverifikasi yang dikirim melalui email.', 'Ringkasan pembayaran terverifikasi yang dikirim lewat email. Status receipt dicatat terpisah dari status pembayaran. [5]'),
    ('Fitur opsional yang meminta pengunjung memilih foto', 'Fitur opsional yang menyarankan unit Ready berdasarkan foto hasil jepretan yang dipilih Pengunjung. Jawabannya diproses di browser. [5]'),
    ('Fitur opsional untuk masuk dengan akun Google', 'Fitur opsional untuk masuk dengan akun Google (OpenID Connect) agar Pengunjung dapat melihat riwayat pesanan. Checkout tetap bisa tanpa login. [5], [18]'),
    ('Testimoni pembeli yang ditambahkan dan dikelola', 'Testimoni pembeli yang dikelola Admin YUNGROLL dan tampil di Beranda. [5]'),
    # Bab 2
    ('YUNGROLL adalah bisnis yang menjual', 'YUNGROLL adalah bisnis penjualan kamera digital pocket (digicam) yang juga menyediakan informasi rental. Admin YUNGROLL mengisi data unit lalu memublikasikannya ke katalog. Pengunjung mencari kamera, membuka detail, lalu checkout dengan ongkir dari Biteship dan pembayaran lewat Midtrans. Setelah pembayaran lunas, website menampilkan popup berhasil dan mengarahkan Pembeli ke Beranda, unit otomatis berstatus Sold, dan receipt dikirim ke email Pembeli. Untuk rental, Pengunjung mengajukan tanggal lewat WhatsApp dan YUNGROLL mengonfirmasinya secara manual.'),
    ('Pengguna terdiri dari Pengunjung dan Admin YUNGROLL. Pengunjung memperoleh', 'Pengguna terdiri dari Pengunjung dan Admin YUNGROLL. Pengunjung dapat melihat katalog, detail unit, informasi rental, dan panduan kamera, membayar, serta memeriksa status pembayaran dan receipt. Bila masuk dengan Google (opsional), Pengunjung juga dapat melihat riwayat pesanan. Admin YUNGROLL mengelola kamera dan stok, memantau pesanan dan receipt, serta mengelola ulasan Pembeli yang tampil di Beranda.'),
    ('a.Pengunjung, yaitu', 'Pengunjung: pengguna website yang tidak wajib punya akun (login Google opsional), termasuk calon pembeli atau penyewa. Pembeli adalah Pengunjung yang melanjutkan checkout.'),
    ('b.Admin YUNGROLL, yaitu', 'Admin YUNGROLL: pengelola website dari pihak Client yang login ke dashboard untuk mengelola katalog, stok, pesanan, dan ulasan.'),
    ('Fitur disusun berdasarkan urutan interaksi pengguna', 'Fitur disusun menurut urutan interaksi pengguna. Kode P dipakai untuk Pengunjung dan kode YGR untuk Admin YUNGROLL. Kode dan nama fitur pada Tabel 2 dipakai sama di seluruh Bab 4.'),
    ('Karakteristik pengguna dirangkum berdasarkan', 'Tabel 3 merangkum tugas, hak akses, dan kemampuan yang dibutuhkan tiap pengguna.'),
    ('P-001 sampai P-009: melihat dan mencari katalog', 'P-001 sampai P-009: melihat dan mencari katalog, melihat detail dan galeri, membaca informasi rental, checkout, memeriksa status pembayaran, menghubungi YUNGROLL lewat WhatsApp, membaca panduan kamera, dan (opsional) masuk dengan Google.'),
    ('Tanpa login; login Google bersifat opsional. Dapat mengakses', 'Tanpa login (login Google opsional). Dapat membuka halaman publik dan My orders setelah login. Tidak dapat membuka dashboard admin.'),
    ('Memakai browser di smartphone atau komputer; mengisi formulir', 'Memakai browser di HP atau komputer, mengisi formulir checkout, membayar online lewat Midtrans, dan membuka email.'),
    ('YGR-001 sampai YGR-004: login, mengelola kamera', 'YGR-001 sampai YGR-004: login, mengelola kamera (data, foto, harga, status stok, publikasi) dan kuis, memantau pesanan dan receipt, serta mengelola ulasan.'),
    ('Login dengan password admin (satu akun, lihat Batasan)', 'Login dengan password admin (satu akun). Dapat membuka dashboard: kamera dan stok, pesanan dan receipt, kuis, dan ulasan. Perubahan data dilindungi sesi dan CSRF.'),
    ('Memakai browser di desktop atau HP; memahami data produk', 'Memakai browser di desktop atau HP, memahami data produk dan pesanan, mengunggah foto JPG, PNG, atau WebP maksimal 4 MiB, dan membaca status pembayaran dan receipt.'),
    ('Batasan berikut menjaga ruang lingkup', 'Batasan berikut menjaga ruang lingkup versi awal tetap realistis:'),
    ('a.Produk dibatasi pada digicam', 'Produk hanya digicam (DSLR, mirrorless, dan kamera analog tidak termasuk). Checkout maksimal satu unit per transaksi.'),
    ('b.Rental hanya berupa informasi', 'Rental hanya berupa informasi; ketersediaan dan biaya dikonfirmasi manual. Booking dan pembayaran rental otomatis tidak termasuk MVP.'),
    ('c.Pembayaran memakai Midtrans mode Production hanya', 'Pembayaran memakai Midtrans mode Production, hanya pada metode yang sudah aktif. Transaksi uang sungguhan belum diuji.'),
    ('d.WhatsApp hanya berupa tautan', 'WhatsApp hanya berupa tautan wa.me. WhatsApp OTP, Cloud API, dan pelacakan paket otomatis tidak termasuk MVP.'),
    ('e.MVP memakai satu password admin', 'MVP hanya memakai satu password admin; multi-admin dan pembagian hak akses tidak termasuk.'),
    ('f.Email pembeli tidak diverifikasi', 'Email pembeli tidak diverifikasi lewat tautan atau OTP; pengisian dua kali hanya untuk mengurangi salah ketik.'),
    ('g.Data seed atau demo adalah data contoh', 'Data seed atau demo adalah contoh, bukan stok nyata. Foto dekoratif (galeri beranda dan ilustrasi) berupa aset tetap; hanya lima foto carousel hero Beranda yang dapat diatur Admin YUNGROLL dari dashboard.'),
    ('h.Login Google hanya untuk Pengunjung', 'Login Google hanya untuk Pengunjung dan bersifat opsional; password Pengunjung tidak disimpan. Ulasan hanya dikelola Admin YUNGROLL; Pengunjung tidak dapat mengirim ulasan.'),
    ('Dokumentasi pengguna yang diterapkan', 'Dokumentasi pengguna berupa panduan kamera (halaman Guide) untuk Pengunjung: mengisi baterai, memformat memory card, dan memindahkan foto ke HP. Dokumentasi ini menjadi fitur P-008.'),
    # Bab 3
    ('a.Bahasa antarmuka utama', 'Bahasa antarmuka utama adalah Bahasa Indonesia (sebagian label navigasi dan tombol berbahasa Inggris). Tampilan mobile-first: satu kolom di HP dan beberapa kolom di layar lebar.'),
    ('b.Halaman publik (katalog, detail, checkout, rental, dan Guide)', 'Halaman publik menampilkan data kamera, status, dan formulir, dengan pesan untuk kondisi loading, data kosong, dan gagal.'),
    ('c.Dashboard admin menyediakan formulir kamera', 'Dashboard admin menyediakan formulir kamera dengan pratinjau foto lokal, dan memisahkan status stok (Ready, On hold, Sold) dari status publikasi (Draft/Publish).'),
    ('Spesifikasi minimal berikut menyesuaikan', 'Spesifikasi minimal mengikuti software pendukung pada subbab 3.3.'),
    ('a.Komputer pengguna (Pengunjung dan Admin YUNGROLL)', 'Komputer pengguna (Pengunjung dan Admin YUNGROLL): prosesor 1 GHz atau lebih cepat, RAM 2 GB, penyimpanan 32 GB, kartu grafis DirectX 9 atau lebih baru, dan layar minimal 800 x 600. [14], [15]'),
    ('b.Smartphone Android pengguna', 'Smartphone Android: Android 10 atau lebih baru dengan lebar layar minimal 375 px (sesuai AT-13). [14]'),
    ('c.iPhone pengguna', 'iPhone: iOS 18 atau lebih baru. [16]'),
    ('d.Koneksi internet pada semua perangkat', 'Koneksi internet pada semua perangkat pengguna.'),
    ('e.Perangkat pengembang (Tim Musketeers)', 'Perangkat pengembang: komputer Windows dengan spesifikasi seperti butir a untuk menjalankan Node.js dan Wrangler. [15]'),
    ('c.Layanan pendukung: Cloudflare', 'Layanan pendukung: Cloudflare Workers, D1, dan R2 (backend, data, foto); Biteship (wilayah dan ongkir); Midtrans (pembayaran); Resend (email receipt); Google (login opsional); widget Follow X di Beranda; dan WhatsApp lewat tautan wa.me. [6] sampai [11]'),
    ('a.Browser berkomunikasi dengan backend', 'Browser dan backend berkomunikasi lewat HTTPS (sertifikat TLS dari Cloudflare); localhost dipakai saat pengembangan.'),
    ('b.Backend membaca dan menyimpan', 'Backend menyimpan data di D1 dan foto di R2 lewat konfigurasi Cloudflare Workers.'),
    ('c.Backend berkomunikasi dengan layanan luar', 'Backend memanggil layanan luar lewat API HTTPS: Biteship (wilayah dan ongkir), Midtrans (pembayaran), Resend (email receipt), dan Google (login opsional).'),
    ('d.Tautan WhatsApp (wa.me) membuka', 'Tautan wa.me membuka aplikasi WhatsApp; pesan dikirim sendiri oleh pengguna di luar website.'),
    ('e.Browser memuat widget Follow', 'Widget Follow X dimuat langsung oleh browser dari platform.twitter.com, tanpa lewat backend dan tanpa kunci API.'),
    # Bab 4
    ('Kebutuhan fungsional disusun per halaman', 'Kebutuhan fungsional disusun per halaman website dan dikelompokkan menurut pengguna. Kode fitur dicantumkan di setiap butir; alur lengkapnya ada di Use Case Deskripsi dan Activity Diagram.'),
    ('8.Halaman My orders (Pesanan saya)', 'Halaman My orders'),
    ('Pengunjung dapat membuka seluruh halaman publik tanpa login', 'Pengunjung dapat membuka semua halaman publik tanpa login; halaman My orders memerlukan login Google. Admin YUNGROLL harus login terlebih dahulu untuk membuka dashboard.'),
    ('Gambar 1 merupakan use case diagram', 'Gambar 1 menunjukkan use case Pengunjung (P-001 sampai P-009). Login tidak diwajibkan.'),
    ('Gambar 2 merupakan use case diagram', 'Gambar 2 menunjukkan use case Admin YUNGROLL. Admin YUNGROLL harus login (YGR-001) lebih dulu untuk mengelola katalog dan stok (YGR-002), memantau pesanan dan receipt (YGR-003), dan mengelola ulasan (YGR-004); ketiganya terhubung ke Login Admin dengan relasi <<include>>. Garis pada use case diagram tidak memakai kepala panah; kepala panah hanya dipakai pada activity diagram.'),
    ('Activity diagram menggunakan dua swimlane', 'Activity diagram memakai dua swimlane, yaitu Aktor dan Aplikasi. Simbolnya: lingkaran hitam (awal), persegi bersudut membulat (aktivitas), belah ketupat (decision dengan guard [Ya] dan [Tidak]), panah terbuka (alur), dan lingkaran bertitik (akhir) [17]. Alur tiap diagram mengikuti Use Case Deskripsinya.'),
    ('Admin mengisi password pada halaman login', 'Admin YUNGROLL mengisi password di halaman login. Aplikasi memeriksa password dan batas percobaan; jika benar, sesi dan token CSRF dibuat lalu dashboard ditampilkan, jika salah, login ditolak. Admin YUNGROLL dapat keluar untuk mengakhiri sesi.'),
    ('Admin menambah atau mengubah kamera melalui formulir', 'Admin YUNGROLL menambah atau mengubah kamera lewat formulir. Aplikasi memeriksa data dan file, mengunggah foto ke R2, lalu menyimpan data ke D1; jika pemeriksaan atau penyimpanan gagal, Aplikasi menampilkan pesan.'),
    ('Admin membuka daftar pesanan dan memverifikasi status ke Midtrans', 'Admin YUNGROLL membuka daftar pesanan dan memverifikasi status ke Midtrans. Jika lunas, order diperbarui, unit menjadi Sold, dan receipt diproses. Admin YUNGROLL dapat memperbaiki email atau mengirim ulang receipt, dan Aplikasi mencegah pengiriman ganda.'),
    ('Admin mengisi formulir ulasan', 'Admin YUNGROLL mengisi formulir ulasan, lalu Aplikasi memeriksa data; jika valid, ulasan disimpan ke D1, jika tidak, pesan kesalahan ditampilkan. Admin YUNGROLL juga dapat menyembunyikan, menampilkan, mengurutkan, atau menghapus ulasan.'),
    ('ERD disusun berdasarkan sepuluh tabel', "ERD dibuat dari sepuluh tabel pada migration 0001_schema.sql, 0003_quiz.sql, 0005_visitors.sql, dan 0006_reviews.sql (tabel hero_config tidak dimasukkan). ERD digambarkan dalam dua bentuk: ERD konseptual notasi Chen (Gambar 16) dan Physical Model ERD (Gambar 17). Pada Gambar 16, persegi panjang adalah entitas (tabel), elips adalah atribut (kolom), dan belah ketupat adalah relasi; * menandai Primary Key (digarisbawahi), ** menandai Foreign Key, dan 1 serta N adalah kardinalitas. Pada Gambar 17, setiap kotak adalah tabel berisi kolom dan tipe data, dan garis crow's foot menunjukkan relasi satu ke banyak."),
    ('Gambar 16 menunjukkan seluruh sepuluh tabel', 'Gambar 16 memuat sepuluh tabel: cameras, orders, shipping_quotes, receipt_attempts, visitors, visitor_sessions, reviews, admin_sessions, rate_limits, dan quiz_config.'),
    ('Relasi pada Gambar 16 bersifat logis', 'Relasi pada Gambar 16 bersifat logis (berdasarkan nilai ID); migration tidak memakai FOREIGN KEY. Relasi 1 ke N yang ada: cameras memiliki orders (product_id), cameras diberi ongkir pada shipping_quotes (product_id), orders mengirim receipt_attempts (order_id), visitors memiliki visitor_sessions (visitor_id), dan visitors memiliki orders (orders.visitor_id, opsional). Tabel admin_sessions, rate_limits, quiz_config, dan reviews berdiri sendiri. Tabel orders tidak menyimpan shipping_quote_id: quote diperiksa dan ditandai terpakai sebelum order dibuat, lalu order menyimpan destination_area_id dan nilai ongkir. Foto disimpan di R2 dan object key-nya ada di data_json kamera, sehingga tidak ada tabel foto di D1. D1 memakai SQLite, jadi batas panjang nilai diperiksa oleh aplikasi (core.js), bukan oleh tipe kolom.'),
    ('Gambar 17 adalah Physical Model ERD', "Gambar 17 adalah Physical Model ERD: setiap kotak berisi kolom dan tipe data D1 secara langsung, dengan notasi crow's foot. Isinya sama dengan Gambar 16 dan Struktur Tabel; hanya tingkat detailnya yang berbeda."),
    ('Rancangan struktur tabel berikut mendukung', 'Struktur tabel berikut mendukung Gambar 16 dan Gambar 17 serta mengikuti migration D1. Nilai Nullable "Null" berarti kolom boleh kosong.'),
    ('Logika fitur disusun terlebih dahulu sebelum menggambar Class Diagram. Fitur yang dipilih adalah YGR-002', 'Logika fitur disusun dulu sebelum menggambar Class Diagram. Fitur yang dipilih adalah YGR-002. Source YUNGROLL tidak memakai deklarasi class, tetapi tanggung jawabnya dipisah seperti pola View-Controller-Model: view (HTML dan JavaScript di browser), controller (rute API di routes/admin.js), dan model (fungsi data dan validasi). Tiap file atau kelompok fungsi dimodelkan sebagai satu class. Nama class memakai bahasa Inggris, dan panah hanya berupa dependency serta relasi database (relasi db).'),
    ('Class dan function pada diagram mengikuti nama file dan fungsi pada source. Source', 'Nama class dan function pada diagram mengikuti file dan fungsi di source. Karena source memakai fungsi JavaScript dan bukan class, class pada diagram bersifat konseptual. Hanya ApiRoutes (Controller) dan CameraModel (Model) yang terhubung ke Database; CameraValidator tidak. Relasi antar tabel ada di ERD (Gambar 16), bukan di Class Diagram.'),
    ('Logika fitur disusun terlebih dahulu sebelum menggambar Class Diagram. Fitur yang dipilih adalah P-005', 'Logika fitur disusun dulu sebelum menggambar Class Diagram. Fitur yang dipilih adalah P-005 dan P-006, agar sejajar dengan Sequence Diagram pada Gambar 20 dan 21 yang menyebut class CheckoutModel dan PaymentModel. Polanya sama dengan Class Diagram YGR-002: view, controller, model, dan database masing-masing satu class.'),
    ('4)ApiRoutes hanya memiliki function; tetap jadi pusat', 'ApiRoutes hanya memiliki function; tetap menjadi pusat seluruh rute checkout dan pembayaran (sama dengan YGR-002).'),
    ('b.CheckoutModel: variabel productId', 'CheckoutModel: variabel productId, destinationAreaId, shippingQuoteId (text). Function: getProduct(env, productId) = mengambil data kamera; validateBuyer(body) = memeriksa data pembeli; listProducts(env) = mengambil daftar kamera Ready.'),
    ('c.PaymentModel: variabel orderId', 'PaymentModel: variabel orderId, status, receiptStatus (text). Function: orderPublic(o) = membentuk data order yang aman ditampilkan di browser; maybeReceipt(env, orderId, force) = mengirim receipt jika order lunas; sendResend(env, mail) = memanggil Resend.'),
    ('d.ApiRoutes: function api(req, env, ctx, path, url) = terima', 'ApiRoutes: function api(req, env, ctx, path, url) = menerima seluruh permintaan publik termasuk checkout; createSnap(env, orderId, amount, items, buyer) = membuat transaksi Midtrans; checkAndSetPaid(env, order) = memverifikasi status ke Midtrans; requireSameOrigin(req) dan limit(req, env, key, max, ms) = pemeriksaan keamanan dan rate limit.'),
    ('e.CheckoutForm: variabel selectedArea', 'CheckoutForm: variabel selectedArea, selectedRate (object). Function: startPayment(route, body) = mengirim data checkout ke ApiRoutes; checkStatus(orderId) = memeriksa status pembayaran; apiJson(response) = membaca balasan server; submit(event) = mengirim formulir checkout.'),
    ('Class dan function pada diagram mengikuti nama file dan fungsi pada source, sama seperti', 'Nama class dan function mengikuti file dan fungsi di source, sama seperti Class Diagram YGR-002 (Gambar 18). Hanya ApiRoutes dan kedua Model (CheckoutModel dan PaymentModel) yang terhubung ke Database; CheckoutForm (View) tidak. Diagram ini melengkapi Sequence Diagram pada Gambar 20 dan 21.'),
    ('Diagram menunjukkan pencarian wilayah', 'Diagram menunjukkan pencarian wilayah, permintaan tarif Biteship, penyimpanan quote, validasi checkout, penahanan unit, pembuatan transaksi Midtrans, dan penyimpanan order. Controller memanggil Model, dan hanya Model yang mengakses Database.'),
    ('Harga kamera berasal dari D1', 'Harga kamera berasal dari D1; berat dan dimensi paket dari konfigurasi server. Quote ongkir berlaku tiga menit dan sekali pakai. Checkout hanya memproses satu unit kamera.'),
    ('Diagram menunjukkan pemeriksaan status oleh backend', 'Diagram menunjukkan pemeriksaan status oleh backend, pembaruan status order, dan pengiriman receipt lewat Resend setelah status paid terverifikasi. Controller memanggil Model, dan hanya Model yang mengakses Database.'),
    ('Webhook Midtrans memvalidasi signature SHA-512', 'Signature SHA-512 dan nominal webhook Midtrans diperiksa, lalu backend memeriksa ulang status ke Midtrans. Status accepted berarti Resend menerima permintaan, bukan bukti email masuk Inbox. Koreksi email dan kirim ulang receipt memerlukan sesi dan CSRF, dan hanya untuk order paid.'),
    ('Diagram menunjukkan unggah foto ke R2', 'Diagram menunjukkan unggah foto ke R2, validasi data kamera, pemeriksaan object key foto, dan penyimpanan kamera ke D1, sejajar dengan Class Diagram YGR-002 (Gambar 18). Foto diunggah lewat ApiRoutes, sedangkan data kamera disimpan lewat CameraModel; CameraValidator tidak mengakses Database.'),
    ('Setiap permintaan ubah data melewati requireAdmin', 'Setiap perubahan data melewati requireAdmin (sesi, token CSRF, dan same-origin). Foto harus JPG/JPEG, PNG, atau WebP maksimal 4 MiB. Merek 2-60 karakter, model/unit 2-100 karakter, dan harga Rp1.000 sampai Rp1.000.000.000. Jika validasi atau pemeriksaan foto gagal, data tidak disimpan dan pesan kesalahan ditampilkan. Pengarsipan hanya menonaktifkan publikasi (published = 0).'),
    # Bab 5
    ('Aspek usability pada website YUNGROLL meliputi:', 'Aspek usability website YUNGROLL:'),
    ('a.Website mudah dipakai Pengunjung', 'Mudah dipakai Pengunjung dan Admin YUNGROLL tanpa pelatihan: Pengunjung mengikuti alur di layar, sedangkan Admin YUNGROLL mengelola semuanya dari satu dashboard.'),
    ('b.Antarmuka responsif untuk smartphone', 'Antarmuka responsif di HP dan desktop, dengan fokus pada foto kamera.'),
    ('c.Navigasi, katalog, detail kamera', 'Label navigasi, katalog, detail kamera, checkout, rental, dan dashboard mudah dipahami dan alurnya tidak berbelit.'),
    ('d.Pencarian, filter, pengurutan', 'Pencarian, filter, pengurutan, tombol, tautan, dan formulir memberi umpan balik sesuai tindakan pengguna.'),
    ('e.Form admin dibatasi', 'Form admin hanya berisi merek, model/unit, harga jual IDR, status stok, deskripsi kondisi, dan foto; pratinjau muncul sebelum file diunggah.'),
    ('f.Status stok Ready, On hold, dan Sold dibedakan', 'Status stok (Ready, On hold, Sold) dibedakan dari status publikasi (Draft/Publish) agar tidak salah tafsir.'),
    ('g.Pesan loading, kosong', 'Pesan loading, kosong, tidak ditemukan, validasi gagal, dan koneksi gagal ditulis jelas; fokus keyboard terlihat dan animasi menghormati prefers-reduced-motion.'),
    ('h.Pada lebar layar 375 px halaman publik', 'Pada lebar 375 px halaman publik tidak bergulir horizontal; teks minimal 12 px, area sentuh minimal 44 px, dan kolom isian 16 px agar browser iOS tidak memperbesar halaman.'),
    ('a.Aset frontend disajikan', 'Aset frontend disajikan lewat Cloudflare Workers Static Assets; data dan transaksi diproses backend API.'),
    ('b.Antarmuka menampilkan indikator loading', 'Antarmuka menampilkan indikator loading dan pesan gagal bila D1, R2, Biteship, Midtrans, atau Resend tidak dapat diakses.'),
    ('c.Permintaan ke layanan eksternal memiliki', 'Permintaan ke layanan luar dibatasi sekitar 14-15 detik di backend. Kegagalan layanan tidak boleh ditampilkan sebagai transaksi berhasil.'),
    ('d.Target waktu respons numerik', 'Target waktu respons belum ditetapkan karena belum ada pengukuran di deployment.'),
    ('a.Website diakses melalui browser', 'Website diakses lewat browser tanpa instalasi aplikasi di perangkat Pengunjung.'),
    ('c.Maksimal empat foto kondisi dan enam hasil jepretan per kamera', 'Maksimal empat foto kondisi dan enam hasil jepretan per kamera (cover opsional). Foto disimpan di R2; kuota mengikuti layanan Cloudflare.'),
    ('a.Password admin: satu password', 'Password admin: satu password dari konfigurasi rahasia backend (tanpa username), minimal 14 karakter di lingkungan online dan 10 karakter di lokal; tidak ditampilkan di browser dan tidak dimasukkan ke repository. Pada deployment uji, login admin ditolak bila password online kurang dari 14 karakter.'),
    ('i.Website berjalan pada mode Midtrans Production', 'Website berjalan di mode Midtrans Production dengan kunci Production di konfigurasi rahasia server. Keamanan operasional, webhook, dan pemulihan transaksi harus diuji dengan transaksi nyata bernilai kecil sebelum dibuka untuk pembeli umum. Unit ditahan 15 menit untuk satu pembeli agar pembayaran ganda atas unit yang sama dicegah.'),
    # Bab 6
    ('Ketentuan data disusun per fitur', 'Ketentuan data disusun per fitur (P-001 sampai P-009 dan YGR-001 sampai YGR-004) berdasarkan migration dan source website. Setiap ketentuan divalidasi di frontend dan, untuk data yang disimpan atau diproses, diperiksa ulang oleh backend.'),
    ('Validasi dilakukan pada frontend dan backend', 'Validasi dilakukan di frontend dan backend. Frontend membantu pengguna memperbaiki input; backend adalah pemeriksaan akhir sebelum data diubah, transaksi dibuat, foto diunggah, atau receipt dikirim. Kriteria berikut adalah target pengujian; status lulus/gagal diisi setelah pengujian dilakukan.'),
    ('Pemeriksaan source pada 5 November 2026', 'Pemeriksaan source per 5 November 2026: npm run check berhasil (exit 0) dan npm test menghasilkan 130 dari 130 tes otomatis lulus, termasuk tes kunci stok, popup pembayaran berhasil, dan pemilihan Sandbox/Production. Tes tersebut memakai mock, jadi belum membuktikan integrasi Biteship, Midtrans, dan Resend secara live, email masuk Inbox, pengujian Safari iPhone, atau transaksi uang sungguhan. Versi online berjalan di mode Production pada www.yungroll.com dan alamat workers.dev dengan HTTPS. Metode pembayaran Midtrans masih menunggu aktivasi, dan login admin online serta transaksi nyata belum dikonfirmasi.'),
]

used = {k: 0 for k, _ in R}
warn = []


def rewrite(p):
    """Ganti teks satu paragraf sesuai aturan R. Prefix butir (a. / 1. / 1)) dan tab dipertahankan; format run pertama dipakai."""
    t = ptext(p)
    for key, new in R:
        if t.startswith(key):
            used[key] += 1
            assert 'bookmark' not in p, key
            runs = re.findall(r'<w:r[ >].*?</w:r>', p, re.S)
            first = next(r for r in runs if '<w:t' in r)
            rprs = {re.search(r'<w:rPr>.*?</w:rPr>', r, re.S).group(0) if '<w:rPr>' in r else '' for r in runs if '<w:t' in r}
            if len(rprs) > 1:
                warn.append(('format run campur', key[:50]))
            rpr = re.search(r'<w:rPr>.*?</w:rPr>', first, re.S)
            rpr = rpr.group(0) if rpr else ''
            m = PREFIX.match(t)
            pre = m.group(1) if (m and PREFIX.match(key)) else ''
            has_tab = '<w:tab/>' in p
            head = p[: re.search(r'<w:r[ >]', p).start()]
            # head berhenti di run pertama (termasuk <w:pPr>); bookmark sudah dipastikan tidak ada
            body = esc(new)
            if pre and has_tab:
                inner = f'<w:r>{rpr}<w:t xml:space="preserve">{esc(pre)}</w:t></w:r><w:r>{rpr}<w:tab/><w:t xml:space="preserve">{body}</w:t></w:r>'
            else:
                inner = f'<w:r>{rpr}<w:t xml:space="preserve">{esc(pre)}{body}</w:t></w:r>'
            return head + inner + '</w:p>'
    return p


x = re.sub(r'<w:p[ >].*?</w:p>', lambda m: rewrite(m.group(0)), x, flags=re.S)
unused = [k for k, n in used.items() if n == 0]
multi = [k for k, n in used.items() if n > 1]
assert not unused, ('aturan tidak cocok:', unused)
assert not multi, ('aturan cocok lebih dari sekali:', multi)

# ---------------------------------------------------------------- normalisasi otomatis pada node teks
NODE = [
    (r'Use case Diagram', 'Use Case Diagram'),
    (r'Use case Deskripsi', 'Use Case Deskripsi'),
    (r'Use case deskripsi fitur', 'Use Case Deskripsi Fitur'),
    (r'Activity diagram fitur', 'Activity Diagram Fitur'),
    (r'Pesanan saya', 'My orders'),
    (r'\bpengunjung\b', 'Pengunjung'),
]
def norm(text):
    for pat, rep in NODE:
        text = re.sub(pat, rep, text)
    return text


x = re.sub(r'(<w:t[^>]*>)([^<]*)(</w:t>)', lambda m: m.group(1) + norm(m.group(2)) + m.group(3), x)


def alt_flow(p):
    """Kalimat Alur alternatif: huruf awal besar, diakhiri titik, dan sebutan 'sistem' diganti 'Aplikasi' agar sama dengan kolom aktor."""
    t = ptext(p)
    if not t.startswith('jika '):
        return p
    ts = list(re.finditer(r'(<w:t[^>]*>)([^<]*)(</w:t>)', p))
    first, last = ts[0], ts[-1]
    p = p[: last.start()] + last.group(1) + (last.group(2) if last.group(2).rstrip().endswith('.') else last.group(2).rstrip() + '.') + last.group(3) + p[last.end():]
    p = re.sub(r'(<w:t[^>]*>)jika ', r'\1Jika ', p, count=1)
    return re.sub(r'(<w:t[^>]*>)([^<]*)(</w:t>)', lambda m: m.group(1) + re.sub(r'\bsistem\b', 'Aplikasi', m.group(2)) + m.group(3), p)


x = re.sub(r'<w:p[ >].*?</w:p>', lambda m: alt_flow(m.group(0)), x, flags=re.S)


def list_tab(p):
    """Butir daftar ber-indentasi menggantung harus memakai tab setelah huruf/nomor (a.<tab>teks), supaya baris pertama dan lanjutan sejajar."""
    m = PREFIX.match(ptext(p))
    if not m or '<w:tab/>' in p or 'w:hanging' not in p or 'w:pStyle' in p:
        return p
    pat = r'(<w:t[^>]*>)(%s)([^<]*)(</w:t>)' % re.escape(m.group(1))
    return re.sub(pat, lambda mm: mm.group(1) + mm.group(2) + '</w:t><w:tab/><w:t xml:space="preserve">' + mm.group(3) + mm.group(4), p, count=1)


x = re.sub(r'<w:p[ >].*?</w:p>', lambda m: list_tab(m.group(0)), x, flags=re.S)

# Butir f. pada 1.2 kehilangan indentasi di versi lama; pakai properti paragraf butir e. lalu beri tab seperti butir lain.
_ps = re.findall(r'<w:p[ >].*?</w:p>', x, re.S)
_e = next(p for p in _ps if ptext(p).startswith('e.Bab 5') or ptext(p).startswith('e.') and 'Bab 5' in ptext(p))
_f = next(p for p in _ps if ptext(p).startswith('f.Bab 6'))
_pp = re.search(r'<w:pPr>.*?</w:pPr>', _e, re.S).group(0)
_f2 = re.sub(r'<w:pPr>.*?</w:pPr>', lambda _m: _pp, _f, count=1, flags=re.S)
_f2 = list_tab(_f2)
assert x.count(_f) == 1
x = x.replace(_f, _f2)

files['word/document.xml'] = x.encode('utf8')
import xml.dom.minidom
xml.dom.minidom.parseString(files['word/document.xml'])
zo = zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED)
for it in zi.infolist():
    zo.writestr(it, files[it.filename])
zo.close()
print('selesai:', dst, '| aturan:', len(R), '| peringatan:', warn)
