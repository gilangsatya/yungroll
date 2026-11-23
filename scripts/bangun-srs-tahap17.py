# Tahap 17 penyelarasan SRS dengan pola SRS contoh yang sudah lolos revisi dosen (docs/RENCANA_PERBAIKAN_DARI_CONTOH_TEMAN.md):
# B1 panah Class Diagram menuju satu controller; B2 Database hanya variabel (label sequence DB/PHOTOS); B3 teks class pola 1.1-4.3;
# B4 CameraValidator digabung ke CameraModel; B5 uraian sequence "A. Komponen yang Terlibat" dan "B. Rincian Pemetaan ..." dengan alt bernomor;
# B6 batang aktivasi pada sequence; B8 kepala panah pada <<include>> use case Admin.
# Pakai: python -I scripts/bangun-srs-tahap17.py <srs-lama.docx> <srs-baru.docx>
import re, sys, zipfile

src, dst = sys.argv[1], sys.argv[2]
zi = zipfile.ZipFile(src)
x = zi.read('word/document.xml').decode('utf8')
files = {it.filename: zi.read(it.filename) for it in zi.infolist()}
rels = files['word/_rels/document.xml.rels'].decode('utf8')
unesc = lambda s: s.replace('&lt;', '<').replace('&gt;', '>').replace('&quot;', '"').replace('&amp;', '&')
ptext = lambda p: unesc(''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', p)))
esc = lambda s: s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
nopid = lambda p: re.sub(r' w14:paraId="[^"]*"| w14:textId="[^"]*"', '', p)
PS = r'<w:p[ >].*?</w:p>'
paras = lambda: re.findall(PS, x, re.S)
is_toc = lambda p: 'w:pStyle w:val="TOC' in p


def first_rpr(p):
    first = next(r for r in re.findall(r'<w:r[ >].*?</w:r>', p, re.S) if '<w:t' in r)
    m = re.search(r'<w:rPr>.*?</w:rPr>', first, re.S)
    return m.group(0) if m else '<w:rPr></w:rPr>'


def head_of(p):
    return p[: re.search(r'<w:r[ >]', p).start()]


def set_text(p, new):
    """Teks paragraf diganti satu run (format run pertama); \\t menjadi tab Word."""
    content = '<w:tab/>'.join(f'<w:t xml:space="preserve">{esc(t)}</w:t>' for t in new.split('\t'))
    return head_of(p) + f'<w:r>{first_rpr(p)}{content}</w:r></w:p>'


def set_rich(p, prefix, label, rest):
    """Butir bernomor dengan label tebal: '<prefix><tab><b>label</b> rest'."""
    rpr = first_rpr(p)
    bold = rpr.replace('</w:rPr>', '<w:b/><w:bCs/></w:rPr>') if '<w:b/>' not in rpr else rpr
    return head_of(p) + (f'<w:r>{rpr}<w:t xml:space="preserve">{esc(prefix)}</w:t><w:tab/></w:r>'
                         f'<w:r>{bold}<w:t xml:space="preserve">{esc(label)}</w:t></w:r>'
                         f'<w:r>{rpr}<w:t xml:space="preserve"> {esc(rest)}</w:t></w:r></w:p>')


def find(prefix):
    hit = [p for p in paras() if ptext(p).startswith(prefix) and not is_toc(p)]
    assert len(hit) == 1, (prefix, len(hit))
    return hit[0]


def swap(old, new):
    global x
    assert x.count(old) == 1, old[:80]
    x = x.replace(old, new)


def edit(prefix, new):
    p = find(prefix)
    swap(p, set_text(p, new))


def fit(png, maxh=8200000):
    w, h = int.from_bytes(png[16:20], 'big'), int.from_bytes(png[20:24], 'big')
    cy = min(maxh, round(5753100 * h / w))
    return round(cy * w / h), cy


def replace_figure(caption_prefix, png_path):
    ps = paras()
    ci = next(i for i, p in enumerate(ps) if ptext(p).startswith(caption_prefix) and not is_toc(p))
    img = ps[ci - 1]
    rid = re.search(r'r:embed="(rId\d+)"', img).group(1)
    tgt = re.search(r'Target="([^"]+)"', re.search(r'<Relationship [^>]*Id="%s"[^>]*/>' % rid, rels).group(0)).group(1)
    assert rels.count('Target="%s"' % tgt) == 1
    png = open(png_path, 'rb').read()
    files['word/' + tgt] = png
    cx, cy = fit(png)
    new = re.sub(r'(<wp:extent cx=")\d+(" cy=")\d+(")', rf'\g<1>{cx}\g<2>{cy}\g<3>', img)
    new = re.sub(r'(<a:ext cx=")\d+(" cy=")\d+(")', rf'\g<1>{cx}\g<2>{cy}\g<3>', new)
    swap(img, new)


# ------------------------------------------------------------------ 1. Gambar
D = 'docs/diagram/'
for cap, png in [('Gambar 2. Use Case Diagram Pengguna Admin', 'usecase-admin.png'), ('Gambar 18. Class Diagram Mengelola Katalog', 'class-diagram-YGR-002.png'),
                 ('Gambar 19. Class Diagram Melakukan Checkout', 'class-diagram-checkout.png'), ('Gambar 20. Sequence Diagram Checkout Pembelian Digicam ke Database', 'sequence-P-005-database.png'),
                 ('Gambar 21. Sequence Diagram Checkout Pembelian Digicam ke Biteship', 'sequence-P-005-biteship.png'), ('Gambar 22. Sequence Diagram Checkout Pembelian Digicam ke Midtrans', 'sequence-P-005-midtrans.png'),
                 ('Gambar 23. Sequence Diagram Memeriksa', 'sequence-P-006.png'), ('Gambar 24. Sequence Diagram Mengelola Katalog', 'sequence-YGR-002.png')]:
    replace_figure(cap, D + png)
edit('Gambar 2 menunjukkan use case Admin YUNGROLL', 'Gambar 2 menunjukkan use case Admin YUNGROLL. Admin YUNGROLL harus login (YGR-001) lebih dulu untuk mengelola katalog dan stok (YGR-002), memantau pesanan dan receipt (YGR-003), dan mengelola ulasan (YGR-004); ketiganya terhubung ke Login Admin dengan relasi <<include>>. Garis aktor ke use case tanpa kepala panah, sedangkan garis <<include>> putus-putus dengan kepala panah terbuka menuju Login Admin.')

# ------------------------------------------------------------------ 2. Teks Class Diagram (pola 1.1 - 4.3)
def rewrite_region(start_prefix, end_prefix, items):
    """Ganti paragraf dari start_prefix sampai sebelum end_prefix. items: (jenis, teks), jenis h=judul langkah, p=paragraf, i=butir bernomor."""
    ps = paras()
    a = next(i for i, p in enumerate(ps) if ptext(p).startswith(start_prefix) and not is_toc(p))
    b = next(i for i in range(a, len(ps)) if ptext(ps[i]).startswith(end_prefix))
    region = ps[a:b]
    tpl = {'p': region[0], 'h': next(p for p in region if ptext(p).startswith('Langkah 1.')), 'i': next(p for p in region if re.match(r'^\d\)', ptext(p)))}
    swap(''.join(region), ''.join(nopid(set_text(tpl[k], t)) for k, t in items))


INTRO = ('Logika fitur disusun dulu sebelum menggambar Class Diagram. Website YUNGROLL memiliki 13 fitur. Seluruh fitur memakai satu controller (ApiRoutes) '
         'dan satu koneksi database yang dibuat global, sedangkan tiap fitur memiliki class view dan model sendiri. Source memakai fungsi JavaScript, bukan '
         'deklarasi class, sehingga setiap file atau kelompok fungsi dimodelkan sebagai satu class (konseptual). Nama class memakai bahasa Inggris.')
rewrite_region('Logika fitur disusun dulu sebelum menggambar Class Diagram. Fitur yang dipilih adalah YGR-002', 'Alur proses fitur', [
    ('p', INTRO),
    ('h', '1. Menentukan class pada fitur YGR-002'),
    ('p', 'Khusus fitur Mengelola Katalog dan Stok Kamera (YGR-002), class yang dibuat ada 4 class:'),
    ('i', '1.1\tDatabase (Class Koneksi): binding DB (D1) dan PHOTOS (R2) pada wrangler.jsonc, diatur sekali untuk seluruh fitur.'),
    ('i', '1.2\tCameraModel (Class Model): fungsi data kamera pada data/store.js dan validasi kamera pada core.js.'),
    ('i', '1.3\tApiRoutes (Class Controller): rute API pada routes/api.js dan routes/admin.js beserta pemeriksaan sesi, CSRF, dan batas percobaan.'),
    ('i', '1.4\tCameraForm (Class View): admin.html dan admin-panel.js.'),
    ('h', '2. Menentukan logic class'),
    ('i', '2.1\tDatabase disetting satu kali dan mengikuti konsep MVC, sehingga hanya memiliki variabel DB dan PHOTOS, tanpa function.'),
    ('i', '2.2\tCameraModel memiliki variabel dan function.'),
    ('i', '2.3\tApiRoutes hanya memiliki function.'),
    ('i', '2.4\tCameraForm memiliki variabel status tampilan dan function yang memanggil method ApiRoutes.'),
    ('h', '3. Menentukan variabel dan function'),
    ('i', '3.1\tDatabase (koneksi): variabel DB (D1Database) untuk data dan PHOTOS (R2Bucket) untuk foto; tidak ada function.'),
    ('i', '3.2\tCameraModel (model): variabel id, brand, model, price, status, published, condition, img, conditionPhotos, shots, isDemo. Function: listProducts(env, all) = mengambil daftar kamera; getProduct(env, productId) = mengambil satu kamera; validateProduct(body, prior) = memeriksa merek, model, harga, status, deskripsi kondisi, dan jumlah foto; savePhoto(env, file) = menyimpan foto ke R2; validatePhotoRefs(env, p) = memastikan setiap foto ada di R2; updateProduct(env, p, isNew) = menyimpan kamera baru atau memperbarui kamera lama.'),
    ('i', '3.3\tApiRoutes (controller): api(req, env, ctx, path, url) = menerima seluruh permintaan dan meneruskan rute admin; adminRoutes(req, env, path) = menangani rute produk, unggah foto, dan pengarsipan; requireAdmin(req, env, write) = memastikan sesi valid dan token CSRF; requireSameOrigin(req) = menolak permintaan lintas situs; limit(req, env, key, max, ms) = membatasi percobaan; validImage(buffer, type) = memeriksa isi file foto.'),
    ('i', '3.4\tCameraForm (view): variabel state, MAX_PHOTO_BYTES, PHOTO_TYPES. Function: load() = mengambil daftar kamera; render() = menampilkan daftar; openEditor(id) = membuka formulir; makePreview(file) = pratinjau foto; photoProblem(file) = memeriksa format dan ukuran foto; upload(file) = mengirim foto; api(path, method, body) = memanggil ApiRoutes; editorMessage(message) = menampilkan pesan; submit(event) = menyimpan data formulir.'),
    ('h', '4. Menentukan relasi class'),
    ('i', '4.1\tCameraModel dan Database (koneksi): relasi asosiasi; CameraModel mengakses data kamera di D1 dan foto di R2 melalui variabel DB dan PHOTOS. Bisa mengakses 1 data atau banyak data.'),
    ('i', '4.2\tCameraModel dan ApiRoutes: relasi dependency; perubahan pada ApiRoutes berpengaruh pada function yang dipanggil di CameraModel.'),
    ('i', '4.3\tCameraForm dan ApiRoutes: relasi dependency; aksi pada CameraForm memanggil function tertentu pada ApiRoutes.')])
edit('Nama class dan function pada diagram mengikuti file dan fungsi di source. Karena', 'Semua panah dependency menuju satu controller (ApiRoutes). Hanya CameraModel yang terhubung ke Database. Class bersifat konseptual karena source memakai fungsi JavaScript. Relasi antar tabel ada di ERD (Gambar 16), bukan di Class Diagram.')

rewrite_region('Logika fitur disusun dulu sebelum menggambar Class Diagram. Fitur yang dipilih adalah P-005', 'Class Diagram P-005 dan P-006 digambarkan', [
    ('p', 'Logika fitur disusun dulu sebelum menggambar Class Diagram. Fitur yang dipilih adalah P-005 dan P-006 (Checkout dan Status Pembayaran), sejajar dengan Sequence Diagram pada Gambar 20 sampai 23. Polanya sama dengan Class Diagram YGR-002; layanan luar Biteship dan Midtrans digambarkan sebagai class sendiri.'),
    ('h', '1. Menentukan class pada fitur P-005 dan P-006'),
    ('p', 'Khusus fitur checkout dan status pembayaran, class yang dibuat ada 7 class:'),
    ('i', '1.1\tDatabase (Class Koneksi): koneksi D1 (DB) yang sama dengan Class Diagram YGR-002.'),
    ('i', '1.2\tCheckoutModel (Class Model): fungsi data/store.js, validasi pembeli pada core.js, serta query shipping_quotes dan orders pada routes/api.js (konseptual).'),
    ('i', '1.3\tPaymentModel (Class Model): query orders dan cameras pada routes/api.js serta pengiriman receipt pada integrations/email.js (konseptual).'),
    ('i', '1.4\tApiRoutes (Class Controller): satu-satunya controller untuk checkout, ongkir, dan status pembayaran.'),
    ('i', '1.5\tCheckoutForm (Class View): checkout.html dan bagian checkout pada app.js.'),
    ('i', '1.6\tBiteshipAPI (Class Layanan Luar): integrations/biteship.js.'),
    ('i', '1.7\tMidtransAPI (Class Layanan Luar): integrations/midtrans.js.'),
    ('h', '2. Menentukan logic class'),
    ('i', '2.1\tDatabase disetting satu kali dan mengikuti konsep MVC, sehingga hanya memiliki variabel DB, tanpa function.'),
    ('i', '2.2\tCheckoutModel dan PaymentModel memiliki variabel dan function.'),
    ('i', '2.3\tApiRoutes hanya memiliki function.'),
    ('i', '2.4\tCheckoutForm memiliki variabel pilihan wilayah dan ongkir, serta function yang memanggil method ApiRoutes.'),
    ('i', '2.5\tBiteshipAPI dan MidtransAPI hanya memiliki function untuk memanggil layanan luar dan tidak terhubung ke Database.'),
    ('h', '3. Menentukan variabel dan function'),
    ('i', '3.1\tDatabase (koneksi): variabel DB (D1Database); tidak ada function.'),
    ('i', '3.2\tCheckoutModel (model): variabel productId, destinationAreaId, shippingQuoteId (text). Function: getProduct(env, productId) = mengambil data kamera; validateBuyer(body) = memeriksa data pembeli; listProducts(env) = mengambil daftar kamera Ready; saveQuote(env, quote) = menyimpan quote ongkir; useQuote(env, quoteId) = memeriksa quote dan menandainya terpakai; saveOrder(env, order) = menyimpan order pending; markFailed(env, orderId) = menandai order gagal.'),
    ('i', '3.3\tPaymentModel (model): variabel orderId, status, receiptStatus (text). Function: orderPublic(o) = membentuk data order yang aman ditampilkan di browser; maybeReceipt(env, orderId, force) = menjalankan pengiriman receipt jika order lunas; sendResend(env, mail) = memanggil Resend; getOrder(env, orderId) = mengambil order; updateStatus(env, orderId, status) = memperbarui status order; setSold(env, productId) = menandai kamera Sold; updateReceipt(env, orderId, status) = mencatat status receipt.'),
    ('i', '3.4\tApiRoutes (controller): api(req, env, ctx, path, url) = menerima seluruh permintaan publik dan meneruskannya ke model atau layanan luar; checkAndSetPaid(env, order) = menentukan status bayar dari hasil Midtrans; requireSameOrigin(req) dan limit(req, env, key, max, ms) = pemeriksaan keamanan dan batas percobaan.'),
    ('i', '3.5\tCheckoutForm (view): variabel selectedArea, selectedRate (object). Function: openCheckout(productId) = membuka halaman checkout dari tombol Beli unit ini; searchArea(keyword) = mencari wilayah; getRates() = meminta tarif ongkir; showPayment(token) = menampilkan pembayaran Midtrans; startPayment(route, body) = mengirim data checkout ke ApiRoutes; checkStatus(orderId) = memeriksa status pembayaran; apiJson(response) = membaca balasan server; submit(event) = mengirim formulir checkout.'),
    ('i', '3.6\tBiteshipAPI (layanan luar): biteship(env, route, method, body) = memanggil API Biteship; normalizeArea(a) = menyederhanakan data wilayah.'),
    ('i', '3.7\tMidtransAPI (layanan luar): createSnap(env, orderId, amount, items, buyer) = membuat transaksi Midtrans; getMidtransStatus(env, order) = meminta status transaksi ke Midtrans.'),
    ('h', '4. Menentukan relasi class'),
    ('i', '4.1\tCheckoutModel dan Database, serta PaymentModel dan Database: relasi asosiasi; model mengakses data di D1 melalui variabel DB. Bisa mengakses 1 data atau banyak data.'),
    ('i', '4.2\tCheckoutModel, PaymentModel, dan ApiRoutes: relasi dependency; perubahan pada ApiRoutes berpengaruh pada function yang dipanggil di model.'),
    ('i', '4.3\tBiteshipAPI, MidtransAPI, dan ApiRoutes: relasi dependency; ApiRoutes memanggil layanan luar untuk ongkir, transaksi, dan status pembayaran.'),
    ('i', '4.4\tCheckoutForm dan ApiRoutes: relasi dependency; aksi pada CheckoutForm memanggil function tertentu pada ApiRoutes.')])
edit('Nama class dan function mengikuti file dan fungsi di source, sama seperti', 'Semua panah dependency menuju satu controller (ApiRoutes). Hanya CheckoutModel dan PaymentModel yang terhubung ke Database; BiteshipAPI dan MidtransAPI tidak. Class bersifat konseptual karena source memakai fungsi JavaScript. Diagram ini melengkapi Sequence Diagram pada Gambar 20 sampai 23.')

# ------------------------------------------------------------------ 3. Uraian sequence: A. Komponen, B. Rincian Pemetaan (alt bernomor)
V = ('Class View (Boundary):', 'CheckoutForm (checkout.html dan app.js)')
C = ('Class Controller (Control):', 'ApiRoutes (routes/api.js)')
SEQ = {
    'Sequence Diagram Fitur Melakukan Checkout Pembelian Digicam ke Database': (
        [('Aktor:', 'Pengunjung'), V, C, ('Class Model (Entity):', 'CheckoutModel (data/store.js, core.js, serta query orders dan shipping_quotes)'), ('Class Database:', 'Database (DB)')],
        ['Pengunjung menekan tombol Beli unit ini pada halaman detail kamera.', 'CheckoutForm mengeksekusi method openCheckout() lalu memanggil method api() pada ApiRoutes.',
         'ApiRoutes memanggil method getProduct() pada CheckoutModel.', 'CheckoutModel membaca data kamera dari Database melalui variabel DB, lalu mengembalikan (return) data ke ApiRoutes.',
         'Pengunjung mengisi data pembeli dan menekan Bayar; CheckoutForm mengeksekusi method submit() lalu memanggil method startPayment() pada ApiRoutes.',
         'ApiRoutes mengeksekusi method requireSameOrigin() dan limit(), lalu memanggil method validateBuyer() pada CheckoutModel.',
         'ApiRoutes memanggil method useQuote() dan saveOrder() pada CheckoutModel; CheckoutModel menyimpan data ke Database melalui variabel DB sehingga unit ditahan 15 menit.',
         'ApiRoutes mengembalikan orderId dan status order pending ke CheckoutForm.'],
        [('4.1', 'alt (true) (kamera tersedia):', 'CheckoutForm menampilkan formulir checkout kepada Pengunjung.'),
         ('4.2', 'alt (false) (kamera tidak tersedia):', 'CheckoutForm mengeksekusi method apiJson() dan menampilkan pesan unit tidak tersedia.')]),
    'Sequence Diagram Fitur Melakukan Checkout Pembelian Digicam ke Biteship': (
        [('Aktor:', 'Pengunjung'), V, C, ('Class Model (Entity):', 'CheckoutModel (query shipping_quotes)'), ('Class Database:', 'Database (DB)'), ('Layanan Luar:', 'BiteshipAPI (integrations/biteship.js)')],
        ['Pengunjung menekan Beli unit ini; CheckoutForm mengeksekusi method openCheckout() dan menampilkan formulir checkout (Gambar 20).',
         'Pengunjung mencari wilayah tujuan; CheckoutForm mengeksekusi method searchArea() lalu memanggil method api() pada ApiRoutes.',
         'ApiRoutes memanggil method biteship() pada BiteshipAPI; BiteshipAPI mengeksekusi method normalizeArea() dan mengembalikan daftar wilayah.',
         'Pengunjung memilih wilayah dan menekan Cek ongkir; CheckoutForm mengeksekusi method getRates() lalu memanggil method api() pada ApiRoutes.',
         'ApiRoutes memanggil method getProduct() pada CheckoutModel, yang membaca data kamera dari Database melalui variabel DB.',
         'ApiRoutes memanggil method biteship() pada BiteshipAPI untuk meminta tarif ongkir.'],
        [('6.1', 'alt (true) (tarif diperoleh):', 'ApiRoutes memanggil method saveQuote() pada CheckoutModel untuk menyimpan quote ke Database melalui variabel DB, lalu CheckoutForm menampilkan pilihan ongkir.'),
         ('6.2', 'alt (false) (gagal):', 'CheckoutForm mengeksekusi method apiJson() dan menampilkan pesan gagal layanan.')]),
    'Sequence Diagram Fitur Melakukan Checkout Pembelian Digicam ke Midtrans': (
        [('Aktor:', 'Pengunjung'), V, C, ('Class Model (Entity):', 'CheckoutModel (query orders)'), ('Class Database:', 'Database (DB)'), ('Layanan Luar:', 'MidtransAPI (integrations/midtrans.js)')],
        ['Pengunjung menekan Beli unit ini; CheckoutForm mengeksekusi method openCheckout() dan menampilkan formulir checkout (Gambar 20).',
         'Setelah data pembeli dan ongkir terisi, Pengunjung menekan Bayar; CheckoutForm mengeksekusi method submit() lalu memanggil method startPayment() pada ApiRoutes.',
         'ApiRoutes mengeksekusi method requireSameOrigin() dan limit(), lalu memanggil method createSnap() pada MidtransAPI.'],
        [('3.1', 'alt (true) (token berhasil):', 'ApiRoutes mengembalikan token ke CheckoutForm, lalu CheckoutForm mengeksekusi method showPayment() dan menampilkan pembayaran Midtrans.'),
         ('3.2', 'alt (false) (gagal):', 'ApiRoutes memanggil method markFailed() pada CheckoutModel untuk menandai order gagal di Database melalui variabel DB, lalu CheckoutForm mengeksekusi method apiJson() dan menampilkan pesan gagal.')]),
    'Sequence Diagram Fitur Memeriksa Status Pembayaran': (
        [('Aktor:', 'Pengunjung'), V, C, ('Class Model (Entity):', 'PaymentModel (query orders dan cameras, integrations/email.js)'), ('Class Database:', 'Database (DB)'), ('Layanan Luar:', 'MidtransAPI (integrations/midtrans.js) dan Resend API')],
        ['Pengunjung menekan Periksa status pembayaran; CheckoutForm mengeksekusi method checkStatus() lalu memanggil method api() pada ApiRoutes.',
         'ApiRoutes memanggil method getOrder() pada PaymentModel, yang membaca order dari Database melalui variabel DB.',
         'ApiRoutes mengeksekusi method checkAndSetPaid() dan memanggil method getMidtransStatus() pada MidtransAPI untuk mengambil status dan nominal.',
         'ApiRoutes memanggil method updateStatus() pada PaymentModel untuk menyimpan status ke Database melalui variabel DB.',
         'ApiRoutes mengembalikan status pembayaran dan status receipt ke CheckoutForm untuk ditampilkan.'],
        [('4.1', 'alt (true) (paid):', 'ApiRoutes memanggil method setSold() dan maybeReceipt() pada PaymentModel; PaymentModel mengirim receipt satu kali lewat Resend API (sendResend()), lalu mencatat status receipt (updateReceipt()) ke Database melalui variabel DB.'),
         ('4.2', 'alt (false) (belum lunas):', 'receipt tidak dikirim.')]),
    'Sequence Diagram Fitur Mengelola Katalog dan Stok Kamera': (
        [('Aktor:', 'Admin YUNGROLL'), ('Class View (Boundary):', 'CameraForm (admin.html dan admin-panel.js)'), ('Class Controller (Control):', 'ApiRoutes (routes/api.js, routes/admin.js, lib/auth.js, dan lib/http.js)'),
         ('Class Model (Entity):', 'CameraModel (data/store.js dan core.js)'), ('Class Database:', 'Database (DB untuk data kamera, PHOTOS untuk foto)')],
        ['Admin YUNGROLL mengisi data kamera, memilih foto, dan menekan Simpan; CameraForm mengeksekusi method photoProblem() lalu memanggil method upload() pada ApiRoutes.',
         'ApiRoutes mengeksekusi method requireAdmin() dan validImage(), lalu memanggil method savePhoto() pada CameraModel.',
         'CameraModel menyimpan foto ke Database melalui variabel PHOTOS dan mengembalikan object key foto.',
         'CameraForm memanggil method api() pada ApiRoutes untuk menyimpan data kamera; ApiRoutes mengeksekusi method requireAdmin() lagi.',
         'ApiRoutes memanggil method validateProduct() pada CameraModel untuk memeriksa data kamera.'],
        [('5.1', 'alt (true) (data valid):', 'ApiRoutes memanggil method validatePhotoRefs() dan updateProduct() pada CameraModel; CameraModel memeriksa foto melalui PHOTOS dan menyimpan kamera melalui DB, lalu daftar kamera terbaru ditampilkan.'),
         ('5.2', 'alt (false) (tidak valid):', 'CameraForm mengeksekusi method editorMessage() dan menampilkan pesan kesalahan kepada Admin YUNGROLL.')]),
}
for heading, (komp, steps, alts) in SEQ.items():
    ps = paras()
    h = next(i for i, p in enumerate(ps) if ptext(p).startswith(heading) and 'Heading3' in p)
    k = next(i for i in range(h, len(ps)) if ptext(ps[i]) == 'Komponen yang terlibat:')
    d = next(i for i in range(k, len(ps)) if ptext(ps[i]).startswith('Diagram menunjukkan'))
    head_p, item_p = ps[k], ps[k + 1]
    block = nopid(set_text(head_p, 'A. Komponen yang Terlibat:'))
    block += ''.join(nopid(set_rich(item_p, f'{n}.', lab, txt)) for n, (lab, txt) in enumerate(komp, 1))
    block += nopid(set_text(head_p, 'B. Rincian Pemetaan Aktivitas & Pemanggilan Function (Sebelum Gambar):'))
    block += ''.join(nopid(set_text(item_p, f'{n}.\t{t}')) for n, t in enumerate(steps, 1))
    block += nopid(set_text(head_p, 'Kondisi Alternatif (alt):'))
    block += ''.join(nopid(set_rich(item_p, num, lab, txt)) for num, lab, txt in alts)
    swap(''.join(ps[k:d]), block)
edit('Diagram menunjukkan unggah foto ke R2', 'Diagram menunjukkan unggah foto, validasi data kamera, pemeriksaan object key foto, dan penyimpanan kamera, sejajar dengan Class Diagram YGR-002 (Gambar 18). ApiRoutes memanggil CameraModel, dan hanya CameraModel yang mengakses Database (DB untuk data, PHOTOS untuk foto).')

# ------------------------------------------------------------------ 4. Riwayat Revisi
old = 'Sequence Diagram checkout dipecah menjadi tiga'
assert x.count(old) == 1
x = x.replace(old, old + '; mengikuti pola contoh yang lolos revisi: panah Class Diagram menuju controller, Database hanya variabel, dan uraian sequence A/B dengan alt bernomor')

files['word/document.xml'] = x.encode('utf8')
import xml.dom.minidom
xml.dom.minidom.parseString(files['word/document.xml'])
zo = zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED)
for it in zi.infolist():
    zo.writestr(it, files[it.filename])
zo.close()
print('selesai:', dst)
