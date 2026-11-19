# Tahap 18 penyelarasan SRS: ringkas paragraf, butir validasi, sel alur alternatif, dan baris Riwayat Revisi yang masih bertele-tele (to the point).
# Fakta, angka, dan nama function tidak diubah; hanya kalimatnya dipadatkan.
# Pakai: python -I scripts/bangun-srs-tahap18.py <srs-lama.docx> <srs-baru.docx>
import re, sys, zipfile

src, dst = sys.argv[1], sys.argv[2]
zi = zipfile.ZipFile(src)
x = zi.read('word/document.xml').decode('utf8')
files = {it.filename: zi.read(it.filename) for it in zi.infolist()}
unesc = lambda s: s.replace('&lt;', '<').replace('&gt;', '>').replace('&quot;', '"').replace('&amp;', '&')
ptext = lambda p: unesc(''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', p)))
esc = lambda s: s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
PS = r'<w:p[ >].*?</w:p>'
PRE = re.compile(r'^(\d{1,2}\)|[a-z]\.)(?=\S)')


def set_text(p, new):
    first = next(r for r in re.findall(r'<w:r[ >].*?</w:r>', p, re.S) if '<w:t' in r)
    rpr = re.search(r'<w:rPr>.*?</w:rPr>', first, re.S)
    content = '<w:tab/>'.join(f'<w:t xml:space="preserve">{esc(t)}</w:t>' for t in new.split('\t'))
    return p[: re.search(r'<w:r[ >]', p).start()] + f'<w:r>{rpr.group(0) if rpr else ""}{content}</w:r></w:p>'


def cell_text(tc, new):
    ts = list(re.finditer(r'(<w:t[^>]*>)([^<]*)(</w:t>)', tc))
    out = tc[: ts[0].start()] + ts[0].group(1) + esc(new) + ts[0].group(3) + tc[ts[0].end():]
    for m in reversed(list(re.finditer(r'<w:r[ >](?:(?!</w:r>).)*?<w:t[^>]*>[^<]*</w:t></w:r>', out, re.S))[1:]):
        out = out[: m.start()] + out[m.end():]
    return out


def rewrite(prefix, new):
    """Ganti satu paragraf (awalan teks = prefix, harus unik); nomor butir dan tab dipertahankan."""
    global x
    hit = [p for p in re.findall(PS, x, re.S) if ptext(p).startswith(prefix) and 'w:pStyle w:val="TOC' not in p]
    assert len(hit) == 1, (prefix, len(hit))
    p = hit[0]
    m = PRE.match(ptext(p))
    body = (m.group(1) + '\t' + new) if (m and '<w:tab/>' in p and PRE.match(prefix)) else new
    x = x.replace(p, set_text(p, body), 1)


def rewrite_cell(prefix, new):
    global x
    hit = [c for c in re.findall(r'<w:tc>.*?</w:tc>', x, re.S) if ptext(c).startswith(prefix)]
    assert hit, prefix
    for c in set(hit):  # teks yang sama bisa muncul di beberapa tabel
        x = x.replace(c, cell_text(c, new))


# ---- Bab 2
rewrite('YUNGROLL adalah bisnis penjualan', 'YUNGROLL adalah bisnis penjualan kamera digital pocket (digicam) yang juga menyediakan informasi rental. Admin YUNGROLL mengisi data unit dan memublikasikannya ke katalog. Pengunjung mencari kamera, membuka detail, lalu checkout dengan ongkir Biteship dan pembayaran Midtrans. Setelah lunas, unit berstatus Sold dan receipt dikirim ke email Pembeli. Untuk rental, Pengunjung mengajukan tanggal lewat WhatsApp dan YUNGROLL mengonfirmasinya secara manual.')
rewrite('Pengguna terdiri dari Pengunjung dan Admin YUNGROLL. Pengunjung dapat', 'Pengguna terdiri dari Pengunjung dan Admin YUNGROLL. Pengunjung dapat melihat katalog, detail unit, rental, dan panduan kamera, membayar, serta memeriksa status pembayaran dan receipt; bila masuk dengan Google (opsional), juga melihat riwayat pesanan. Admin YUNGROLL mengelola kamera dan stok, memantau pesanan dan receipt, serta mengelola ulasan di Beranda.')
# ---- Bab 4
rewrite('Activity diagram memakai dua swimlane', 'Activity diagram memakai dua swimlane, yaitu Aktor dan Aplikasi, dengan simbol: lingkaran hitam (awal), persegi bersudut membulat (aktivitas), belah ketupat (decision dengan guard [Ya] dan [Tidak]), panah terbuka (alur), dan lingkaran bertitik (akhir) [17]. Alurnya mengikuti Use Case Deskripsi.')
rewrite('Pengunjung membuka halaman katalog, lalu', 'Pengunjung membuka katalog, lalu Aplikasi mengambil kamera berstatus Publish dari D1. Jika data gagal dimuat, Aplikasi menampilkan pilihan mencoba kembali; jika belum ada kamera, menampilkan pesan katalog kosong; selain itu daftar kamera ditampilkan.')
rewrite('Pengunjung menekan Beli unit ini, lalu Aplikasi memeriksa unit', 'Pengunjung menekan Beli unit ini, lalu Aplikasi memeriksa unit dan menampilkan formulir checkout. Pengunjung mengisi data pembeli, mencari wilayah, memilih ongkir, lalu menekan Bayar. Jika pemeriksaan di tiap tahap gagal, checkout ditolak dengan pesan; jika valid, order pending disimpan dan pembayaran Midtrans ditampilkan.')
rewrite('Pengunjung menekan tombol Masuk, lalu Aplikasi', 'Pengunjung menekan Masuk, lalu Aplikasi mengarahkan ke login Google dan memverifikasi hasilnya. Jika berhasil, sesi dibuat dan Pengunjung dapat membuka My orders; jika tidak, pesan gagal ditampilkan dan Pengunjung tetap bisa berbelanja tanpa login.')
rewrite('ERD dibuat dari sepuluh tabel', "ERD dibuat dari sepuluh tabel pada migration 0001, 0003, 0005, dan 0006 (tabel hero_config tidak dimasukkan), dalam dua bentuk: ERD konseptual notasi Chen (Gambar 16) dan Physical Model ERD (Gambar 17). Pada Gambar 16, persegi panjang adalah entitas, elips atribut, belah ketupat relasi, * Primary Key (digarisbawahi), ** Foreign Key, serta 1 dan N kardinalitas. Pada Gambar 17, tiap kotak adalah tabel berisi kolom dan tipe data, dan garis crow's foot menunjukkan relasi satu ke banyak.")
rewrite('Relasi pada Gambar 16 bersifat logis', 'Relasi pada Gambar 16 bersifat logis (berdasarkan nilai ID); migration tidak memakai FOREIGN KEY. Relasi 1 ke N: cameras ke orders dan ke shipping_quotes (product_id), orders ke receipt_attempts (order_id), visitors ke visitor_sessions (visitor_id), dan visitors ke orders (orders.visitor_id, opsional). Tabel admin_sessions, rate_limits, quiz_config, dan reviews berdiri sendiri. Orders tidak menyimpan shipping_quote_id: quote ditandai terpakai sebelum order dibuat, lalu order menyimpan destination_area_id dan ongkir. Foto disimpan di R2 (object key di data_json kamera), sehingga tidak ada tabel foto. Karena D1 memakai SQLite, batas panjang nilai diperiksa oleh aplikasi (core.js).')
rewrite('Logika fitur disusun dulu sebelum menggambar Class Diagram. Website YUNGROLL', 'Logika fitur disusun dulu sebelum menggambar Class Diagram. Website YUNGROLL memiliki 13 fitur yang memakai satu controller (ApiRoutes) dan satu koneksi database global; tiap fitur punya class view dan model sendiri. Source memakai fungsi JavaScript, bukan class, sehingga tiap file atau kelompok fungsi dimodelkan sebagai satu class (konseptual). Nama class memakai bahasa Inggris.')
rewrite('Logika fitur disusun dulu sebelum menggambar Class Diagram. Fitur yang dipilih adalah P-005', 'Logika fitur disusun dulu sebelum menggambar Class Diagram. Fitur yang dipilih adalah P-005 dan P-006 (checkout dan status pembayaran), sejajar dengan Sequence Diagram pada Gambar 20 sampai 23. Polanya sama dengan YGR-002; Biteship dan Midtrans digambar sebagai class sendiri.')
rewrite('6)Backend memvalidasi merek', 'Backend memvalidasi merek 2-60 karakter, model/unit 2-100 karakter, harga Rp1.000-Rp1.000.000.000, status Ready/On hold/Sold, deskripsi kondisi maksimal 4.000 karakter, serta maksimal empat foto kondisi dan enam hasil jepretan; jika tidak valid, pesan kesalahan ditampilkan.')
rewrite('Setiap perubahan data melewati requireAdmin', 'Setiap perubahan data melewati requireAdmin (sesi, CSRF, same-origin). Foto JPG/JPEG, PNG, atau WebP maksimal 4 MiB; merek 2-60 karakter, model/unit 2-100 karakter, harga Rp1.000 sampai Rp1.000.000.000. Jika pemeriksaan gagal, data tidak disimpan dan pesan kesalahan ditampilkan. Pengarsipan hanya menonaktifkan publikasi (published = 0).')
# ---- Bab 5-6
rewrite('a.Password admin', 'Password admin: satu password dari konfigurasi rahasia backend (tanpa username), minimal 14 karakter online dan 10 karakter lokal; tidak ditampilkan di browser dan tidak dimasukkan ke repository. Login admin online ditolak bila password kurang dari 14 karakter.')
rewrite('1)Order ID berupa', 'Order ID 1 sampai 80 karakter (huruf, angka, titik, garis bawah, tilde, atau strip). Status order mengikuti hasil Midtrans (paid, pending, review, cancel, deny, expire, failure, refund, partial_refund); receipt_status bernilai not_sent, sending, accepted, atau failed.')
rewrite('2)Pengajuan:', 'Pengajuan: tanggal ambil dan kembali dipilih di kalender; kamera dari daftar; nama 2-60 karakter; nomor WhatsApp 9-15 digit (boleh diawali +); catatan opsional maksimal 300 karakter; pengisi menyatakan berada di Yogyakarta.')
rewrite('Validasi dilakukan di frontend dan backend', 'Validasi dilakukan di frontend dan backend; backend adalah pemeriksaan akhir sebelum data diubah, transaksi dibuat, foto diunggah, atau receipt dikirim. Kriteria berikut adalah target pengujian; status lulus/gagal diisi setelah pengujian.')
rewrite('2)AT-04.', 'AT-04. Foto JPG/JPEG, PNG, atau WebP maksimal 4 MiB diterima bila isi file sesuai format; format lain, file kosong, atau terlalu besar ditolak. Maksimal empat foto kondisi dan enam hasil jepretan; tidak ada jumlah minimum untuk publikasi.')
rewrite('5)AT-19.', 'AT-19. Admin YUNGROLL dapat menambah, mengubah, menyembunyikan, mengurutkan, dan menghapus ulasan; nama 2-40 karakter, bintang 1-5, dan isi 10-300 karakter divalidasi di server; ulasan tersembunyi tidak tampil di Beranda. Diuji secara lokal dan dengan tes otomatis; belum diuji di deployment.')
rewrite('4)AT-06.', 'AT-06. Quote kedaluwarsa setelah tiga menit dan hanya sekali pakai. Checkout hanya memproses satu unit Ready dan Publish; unit ditahan 15 menit, pembeli kedua ditolak selama unit ditahan atau sudah lunas, dan unit dilepas bila transaksi gagal atau waktu habis.')
rewrite('11)AT-18.', 'AT-18. Login Google opsional: Pengunjung yang masuk melihat pesanannya di My orders; login yang dibatalkan atau gagal tidak membuat sesi dan checkout tanpa login tetap berjalan. Sudah dicoba pemilik di versi online; pengujian terstruktur belum dilakukan.')
rewrite('Pemeriksaan source per 5 November 2026', 'Pemeriksaan source per 5 November 2026: npm run check berhasil dan npm test lulus 130 dari 130 tes otomatis. Tes memakai mock, jadi belum membuktikan integrasi Biteship, Midtrans, dan Resend secara live, email masuk Inbox, pengujian Safari iPhone, atau transaksi uang sungguhan. Versi online berjalan di mode Production pada www.yungroll.com dengan HTTPS; metode pembayaran Midtrans masih menunggu aktivasi, dan login admin online serta transaksi nyata belum dikonfirmasi.')
# ---- Alur alternatif
rewrite_cell('Jika status pembayaran belum lunas', 'Jika pembayaran belum lunas maka Aplikasi tidak mengirim receipt dan menampilkan status dari Midtrans; jika Resend gagal atau konfigurasi email belum siap maka Aplikasi mencatat status failed atau not_sent; jika receipt ke email yang sama sudah accepted maka Aplikasi mencegah pengiriman ganda.')
rewrite_cell('Jika format foto tidak didukung', 'Jika format atau ukuran foto tidak valid, isi file tidak sesuai, atau jumlah foto melebihi batas (empat foto kondisi dan enam hasil jepretan) maka Aplikasi menolak dan menampilkan pesan validasi; jika penyimpanan D1 atau unggah R2 gagal maka Aplikasi menampilkan pesan gagal dan tidak menyatakan perubahan berhasil.')
rewrite_cell('Jika password tidak valid', 'Jika password salah maka Aplikasi menolak dan tidak membuka dashboard; jika batas percobaan login tercapai maka Aplikasi menolak sementara dan meminta admin mencoba lagi setelah jeda; jika sesi kedaluwarsa maka Aplikasi menolak akses endpoint admin dan meminta login ulang.')
rewrite_cell('Jika tautan WhatsApp tidak dapat dibuka', 'Jika tautan WhatsApp tidak dapat dibuka maka Pengunjung dapat mencoba lewat browser atau perangkat lain; jika Pengunjung hanya membuka tautan tanpa mengirim pesan maka website tidak mengirim pesan otomatis, tidak membuat order, dan tidak mengubah status pembayaran.')
rewrite_cell('Jika kamera tidak lagi Ready/Publish, quote kedaluwarsa', 'Jika kamera tidak lagi Ready/Publish, quote kedaluwarsa atau sudah dipakai, atau unit sedang ditahan pembeli lain maka Aplikasi menolak checkout dan meminta pembeli memilih ulang unit atau ongkir; jika Midtrans gagal membuat token maka Aplikasi menampilkan pesan gagal, order tidak dibuat, dan pembayaran tidak dinyatakan berhasil.')
# ---- Riwayat Revisi
rewrite_cell('Versi final:', 'Versi final: ERD konseptual satu gambar tegak, Struktur Tabel satu tabel, Daftar Tabel dan Gambar, Kebutuhan Fungsional per halaman, Batasan g dikoreksi, serta revisi dosen: checkout bertahap, class diagram dengan panah menuju satu controller dan Database hanya variabel, sequence checkout dipecah tiga, dan pemetaan MVC (Tabel 18).')
rewrite_cell('Penyelarasan dengan contoh dosen:', 'Penyelarasan dengan contoh dosen: Batasan dan Bab 3 diringkas, Use Case Deskripsi sub-alur Aktor dan Sistem, Activity Diagram UML, ERD gaya tabel, Class Diagram, dan Sequence Diagram gaya BCE.')
rewrite_cell('Bab 1 dan 2 sesuai instruksi', 'Bab 1 dan 2 sesuai instruksi (referensi IEEE, kode fitur P dan YGR); fitur P-008 dan YGR-003 ditambahkan; spesifikasi hardware dan software; kunci stok, Midtrans Production, dan HTTPS.')

files['word/document.xml'] = x.encode('utf8')
import xml.dom.minidom
xml.dom.minidom.parseString(files['word/document.xml'])
zo = zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED)
for it in zi.infolist():
    zo.writestr(it, files[it.filename])
zo.close()
print('selesai:', dst)
