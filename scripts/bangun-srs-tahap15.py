# Tahap 15 penyelarasan SRS dengan revisi dosen (Musketeers):
# 1) Checkout bertahap: dimulai dari tombol "Beli unit ini", lalu formulir, wilayah, ongkir, bayar (4.1, use case deskripsi P-005, activity P-005)
# 2) Class Diagram: semua panah dependency ke atas, satu controller (ApiRoutes), Database/BiteshipAPI/MidtransAPI sebagai class sendiri
# 3) Sequence Diagram: tanpa label GET/SQL (diganti nama function pada class diagram); checkout dipecah tiga: ke Database, Biteship, Midtrans
# Penomoran gambar: sequence P-005 menjadi Gambar 20-22, P-006 menjadi 23, YGR-002 menjadi 24.
# Pakai: python -I scripts/bangun-srs-tahap15.py <srs-lama.docx> <srs-baru.docx>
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


def set_text(p, new):
    """Ganti seluruh teks paragraf (format run pertama dipertahankan); \\t menjadi tab Word."""
    first = next(r for r in re.findall(r'<w:r[ >].*?</w:r>', p, re.S) if '<w:t' in r)
    rpr = re.search(r'<w:rPr>.*?</w:rPr>', first, re.S)
    content = '<w:tab/>'.join(f'<w:t xml:space="preserve">{esc(t)}</w:t>' for t in new.split('\t'))
    return p[: re.search(r'<w:r[ >]', p).start()] + f'<w:r>{rpr.group(0) if rpr else ""}{content}</w:r></w:p>'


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


def sized(p, png):
    cx, cy = fit(png)
    p = re.sub(r'(<wp:extent cx=")\d+(" cy=")\d+(")', rf'\g<1>{cx}\g<2>{cy}\g<3>', p)
    return re.sub(r'(<a:ext cx=")\d+(" cy=")\d+(")', rf'\g<1>{cx}\g<2>{cy}\g<3>', p)


def replace_figure(caption_prefix, png_path):
    """Ganti isi gambar tepat di atas keterangan; ukuran mengikuti rasio gambar baru."""
    ps = paras()
    ci = next(i for i, p in enumerate(ps) if ptext(p).startswith(caption_prefix) and not is_toc(p))
    img = ps[ci - 1]
    rid = re.search(r'r:embed="(rId\d+)"', img).group(1)
    tgt = re.search(r'Target="([^"]+)"', re.search(r'<Relationship [^>]*Id="%s"[^>]*/>' % rid, rels).group(0)).group(1)
    assert rels.count('Target="%s"' % tgt) == 1, 'gambar dipakai ganda'
    png = open(png_path, 'rb').read()
    files['word/' + tgt] = png
    swap(img, sized(img, png))


# ------------------------------------------------------------------ 0. Penomoran ulang: seq P-006 21 -> 23, seq YGR-002 22 -> 24
x = x.replace('Gambar 20 dan 21', '@@A@@')
x = re.sub(r'Gambar 22\b', 'Gambar 24', x)
x = re.sub(r'Gambar 21\b', 'Gambar 23', x)
x = x.replace('@@A@@', 'Gambar 20 sampai 23')

# ------------------------------------------------------------------ 1. Checkout bertahap (4.1, use case, activity)
items = [p for p in paras() if re.match(r'^[a-g]\.(Tambah data pembeli melalui formulir|Tambah alamat lengkap|Tampil tombol Cek ongkir|Tampil ringkasan pesanan|Tampil tombol Bayar dengan Midtrans|Tampil tombol Periksa status pembayaran|Tampil pemberitahuan pembayaran berhasil)', ptext(p))]
assert len(items) == 7, len(items)
first_item = items[0]
for k, p in enumerate(items):
    swap(p, set_text(p, 'bcdefgh'[k] + '.\t' + ptext(p)[2:]))
new_a = nopid(set_text(first_item, 'a.\tTampil halaman checkout beserta formulir untuk satu unit setelah Pengunjung menekan tombol Beli unit ini (P-005).'))
swap(set_text(first_item, 'b.\t' + ptext(first_item)[2:]), new_a + set_text(first_item, 'b.\t' + ptext(first_item)[2:]))

edit('Pengunjung memilih kamera Ready, mengisi data, memilih ongkir', 'Pengunjung menekan Beli unit ini, lalu Aplikasi memeriksa unit dan menampilkan formulir checkout. Pengunjung mengisi data pembeli, mencari wilayah, memilih ongkir, lalu menekan Bayar. Aplikasi memeriksa data, wilayah, quote, dan unit pada setiap tahap; jika salah satu gagal, checkout ditolak dengan pesan. Jika valid, order pending disimpan dan pembayaran Midtrans ditampilkan.')
replace_figure('Gambar 7. Activity Diagram Melakukan Checkout', 'docs/diagram/activity-baru/activity-P-005.png')

# Tabel use case deskripsi P-005: tiga alur bertahap (Memulai checkout; Mengisi formulir dan memilih ongkir; Membayar)
tbl = next(t for t in re.findall(r'<w:tbl>.*?</w:tbl>', x, re.S) if ptext(t).startswith('Nama Use CaseMelakukan Checkout'))
rows = re.findall(r'<w:tr[ >].*?</w:tr>', tbl, re.S)
title_t, label_t, step_both, step_app, alt_t = rows[5], rows[6], rows[7], rows[8], rows[12]


def set_cell(tc, new):
    """Isi teks satu sel (paragraf pertama); sel kosong diberi run baru berformat sama dengan paragrafnya."""
    if re.search(r'<w:t[ >]', tc):
        ts = list(re.finditer(r'(<w:t[^>]*>)([^<]*)(</w:t>)', tc))
        out = tc[: ts[0].start()] + ts[0].group(1) + esc(new) + ts[0].group(3) + tc[ts[0].end():]
        for m in reversed(list(re.finditer(r'<w:r[ >](?:(?!</w:r>).)*?<w:t[^>]*>[^<]*</w:t></w:r>', out, re.S))[1:]):
            out = out[: m.start()] + out[m.end():]
        return out
    rpr = re.search(r'<w:rPr>.*?</w:rPr>', tc, re.S)
    run = f'<w:r>{rpr.group(0) if rpr else ""}<w:t xml:space="preserve">{esc(new)}</w:t></w:r>'
    return re.sub(r'(</w:p>)(?!.*</w:p>)', run + r'\1', tc, count=1, flags=re.S)


def row_with(tr, texts):
    tcs = re.findall(r'<w:tc>.*?</w:tc>', tr, re.S)
    new = tr
    for tc, t in zip(tcs, texts):
        new = new.replace(tc, set_cell(tc, t), 1)
    return nopid(new)


FLOWS = [
    ('Memulai checkout', [('Menekan tombol Beli unit ini pada halaman detail kamera.', 'Memeriksa status kamera dari D1.'), (None, 'Menampilkan halaman checkout beserta formulir untuk satu unit.')],
     'Jika kamera tidak lagi Ready/Publish atau sedang ditahan pembeli lain maka Aplikasi menampilkan pesan unit tidak tersedia dan tautan kembali ke katalog.'),
    ('Mengisi formulir dan memilih ongkir', [('Mengisi nama, nomor HP, email, konfirmasi email, dan alamat.', 'Memeriksa data pembeli.'), ('Mencari wilayah tujuan.', 'Mengambil daftar wilayah dari Biteship.'),
                                          ('Memilih layanan ongkir.', 'Mengambil tarif Biteship dengan berat/dimensi dari konfigurasi server.'), (None, 'Menyimpan shipping quote selama tiga menit.')],
     'Jika data pembeli tidak valid atau konfirmasi email berbeda maka Aplikasi menampilkan bagian data yang perlu diperbaiki; jika wilayah atau tarif Biteship gagal diperoleh maka Aplikasi menampilkan pesan kegagalan layanan dan tidak membuat order.'),
    ('Membayar', [('Menekan tombol Bayar.', 'Memeriksa quote, menggunakannya satu kali, lalu menghitung total di server.'), (None, 'Menahan unit dengan menyimpan order berstatus pending.'), (None, 'Membuat token transaksi Midtrans dan menampilkan pembayaran.')],
     'Jika kamera tidak lagi Ready/Publish, quote kedaluwarsa atau sudah digunakan, atau unit sedang ditahan pembeli lain maka Aplikasi menolak checkout dan meminta pembeli memilih unit atau menghitung ongkir kembali; jika Midtrans gagal membuat token maka Aplikasi menampilkan pesan kegagalan, order tidak dibuat, dan pembayaran tidak dinyatakan berhasil.'),
]
body = ''
for title, steps, alt in FLOWS:
    body += row_with(title_t, [title]) + label_t
    a = b = 0
    for left, right in steps:
        b += 1
        if left:
            a += 1
            body += row_with(step_both, [f'{a}. {left}', f'{b}. {right}'])
        else:
            body += row_with(step_app, ['', f'{b}. {right}'])
    body += row_with(alt_t, ['Alur alternatif :', alt])
desc_row = rows[2].replace(set_cell(re.findall(r'<w:tc>.*?</w:tc>', rows[2], re.S)[1], 'x'), 'x') if False else None
new_tbl = tbl[: tbl.index(rows[5])] + body + '</w:tbl>'
r2 = re.findall(r'<w:tc>.*?</w:tc>', rows[2], re.S)[1]
new_tbl = new_tbl.replace(r2, set_cell(r2, 'Pengunjung memulai checkout dari tombol Beli unit ini, mengisi formulir data pembeli, memilih ongkir, dan membayar melalui Midtrans.'), 1)
swap(tbl, new_tbl)

# ------------------------------------------------------------------ 2. Class Diagram
replace_figure('Gambar 18. Class Diagram Mengelola Katalog', 'docs/diagram/class-diagram-YGR-002.png')
replace_figure('Gambar 19. Class Diagram Melakukan Checkout', 'docs/diagram/class-diagram-checkout.png')
edit('1)Database hanya memiliki variabel DB dan PHOTOS', '1)\tDatabase memiliki variabel DB dan PHOTOS serta function first(), all(), dan run() untuk D1, dan put() dan head() untuk R2.')
edit('a.Database: variabel DB (D1Database) untuk data', 'a.\tDatabase: variabel DB (D1Database) untuk data dan PHOTOS (R2Bucket) untuk foto. Function: first(), all(), run() = membaca dan menulis data D1; put(key, file) dan head(key) = menyimpan dan memeriksa foto di R2.')
edit('Nama class dan function pada diagram mengikuti file dan fungsi di source. Karena', 'Nama class dan function pada diagram mengikuti file dan fungsi di source. Karena source memakai fungsi JavaScript dan bukan class, class pada diagram bersifat konseptual. Semua panah dependency mengarah ke atas dan semua alur melalui satu controller (ApiRoutes). Hanya ApiRoutes dan CameraModel yang terhubung ke Database; CameraValidator tidak. Relasi antar tabel ada di ERD (Gambar 16), bukan di Class Diagram.')

ps = paras()
c = next(i for i, p in enumerate(ps) if ptext(p).startswith('Langkah 1. Menentukan class pada fitur P-005'))
d = next(i for i, p in enumerate(ps) if ptext(p).startswith('Class Diagram P-005 dan P-006 digambarkan'))
head_t, intro_t, item_t = ps[c], ps[c + 1], ps[c + 3]
intro_text = ptext(ps[c + 1])
L = [('h', 'Langkah 1. Menentukan class pada fitur P-005 dan P-006'), ('p', intro_text), ('p', 'Fitur ini memerlukan tujuh class berikut.'),
     ('i', '1)\tCheckoutForm (view): checkout.html dan bagian checkout pada app.js.'),
     ('i', '2)\tApiRoutes (controller): satu-satunya controller dan pusat seluruh alur; menangani rute publik untuk checkout, ongkir, dan status pembayaran, serta memanggil model dan layanan luar.'),
     ('i', '3)\tCheckoutModel (model, konseptual): fungsi data/store.js (getProduct, listProducts), validasi pembeli pada core.js (validateBuyer), serta query shipping_quotes dan orders pada routes/api.js.'),
     ('i', '4)\tPaymentModel (model, konseptual): query orders dan cameras pada routes/api.js serta pengiriman receipt pada integrations/email.js (maybeReceipt, sendResend).'),
     ('i', '5)\tBiteshipAPI (layanan luar): integrations/biteship.js (biteship, normalizeArea).'),
     ('i', '6)\tMidtransAPI (layanan luar): integrations/midtrans.js (createSnap, getMidtransStatus).'),
     ('i', '7)\tDatabase (penyimpanan): koneksi D1 (DB) dengan function first(), all(), dan run().'),
     ('h', 'Langkah 2. Menentukan logic class'),
     ('i', '1)\tDatabase memiliki variabel DB dan function first(), all(), dan run() untuk membaca dan menulis data.'),
     ('i', '2)\tCheckoutModel memiliki variabel data checkout (productId, destinationAreaId, shippingQuoteId) dan function yang mengakses Database.'),
     ('i', '3)\tPaymentModel memiliki variabel status pembayaran dan receipt, serta function yang mengakses Database dan mengirim receipt.'),
     ('i', '4)\tBiteshipAPI hanya memiliki function untuk memanggil Biteship API; tidak terhubung ke Database.'),
     ('i', '5)\tMidtransAPI hanya memiliki function untuk membuat transaksi dan memeriksa status ke Midtrans; tidak terhubung ke Database.'),
     ('i', '6)\tApiRoutes hanya memiliki function; menjadi pusat seluruh rute checkout dan pembayaran, dan satu-satunya yang memanggil BiteshipAPI dan MidtransAPI.'),
     ('i', '7)\tCheckoutForm memiliki variabel pilihan wilayah dan ongkir, serta function yang memanggil ApiRoutes lewat HTTP.'),
     ('h', 'Langkah 3. Menentukan variabel dan function'),
     ('i', 'a.\tDatabase: variabel DB (D1Database). Function: first() = mengambil satu baris; all() = mengambil banyak baris; run() = menjalankan perintah tulis.'),
     ('i', 'b.\tCheckoutModel: variabel productId, destinationAreaId, shippingQuoteId (text). Function: getProduct(env, productId) = mengambil data kamera; validateBuyer(body) = memeriksa data pembeli; listProducts(env) = mengambil daftar kamera Ready; saveQuote(env, quote) = menyimpan quote ongkir; useQuote(env, quoteId) = memeriksa quote dan menandainya terpakai; saveOrder(env, order) = menyimpan order pending; markFailed(env, orderId) = menandai order gagal.'),
     ('i', 'c.\tPaymentModel: variabel orderId, status, receiptStatus (text). Function: orderPublic(o) = membentuk data order yang aman ditampilkan di browser; maybeReceipt(env, orderId, force) = menjalankan pengiriman receipt jika order lunas; sendResend(env, mail) = memanggil Resend; getOrder(env, orderId) = mengambil order; updateStatus(env, orderId, status) = memperbarui status order; setSold(env, productId) = menandai kamera Sold; updateReceipt(env, orderId, status) = mencatat status receipt.'),
     ('i', 'd.\tApiRoutes: function api(req, env, ctx, path, url) = menerima seluruh permintaan publik dan meneruskannya ke model atau layanan luar; checkAndSetPaid(env, order) = menentukan status bayar dari hasil Midtrans; requireSameOrigin(req) dan limit(req, env, key, max, ms) = pemeriksaan keamanan dan rate limit.'),
     ('i', 'e.\tCheckoutForm: variabel selectedArea, selectedRate (object). Function: openCheckout(productId) = membuka halaman checkout dari tombol Beli unit ini; searchArea(keyword) = mencari wilayah; getRates() = meminta tarif ongkir; showPayment(token) = menampilkan pembayaran Midtrans; startPayment(route, body) = mengirim data checkout ke ApiRoutes; checkStatus(orderId) = memeriksa status pembayaran; apiJson(response) = membaca balasan server; submit(event) = mengirim formulir checkout.'),
     ('i', 'f.\tBiteshipAPI: function biteship(env, route, method, body) = memanggil API Biteship; normalizeArea(a) = menyederhanakan data wilayah.'),
     ('i', 'g.\tMidtransAPI: function createSnap(env, orderId, amount, items, buyer) = membuat transaksi Midtrans; getMidtransStatus(env, order) = meminta status transaksi ke Midtrans.'),
     ('h', 'Langkah 4. Menentukan relasi class'),
     ('i', '1)\tCheckoutForm dan ApiRoutes: dependency (garis putus-putus, panah ke atas); CheckoutForm memanggil function ApiRoutes lewat HTTP.'),
     ('i', '2)\tApiRoutes dan CheckoutModel: dependency; ApiRoutes memanggil function CheckoutModel untuk data kamera, pembeli, quote, dan order.'),
     ('i', '3)\tApiRoutes dan PaymentModel: dependency; ApiRoutes memanggil function PaymentModel untuk order, status, dan receipt.'),
     ('i', '4)\tApiRoutes dan BiteshipAPI: dependency; ApiRoutes memanggil Biteship untuk wilayah dan tarif.'),
     ('i', '5)\tApiRoutes dan MidtransAPI: dependency; ApiRoutes memanggil Midtrans untuk transaksi dan status pembayaran.'),
     ('i', '6)\tCheckoutModel dan Database: relasi db (garis penuh); CheckoutModel mengakses data kamera, quote, dan order di D1 (1 CheckoutModel, banyak data).'),
     ('i', '7)\tPaymentModel dan Database: relasi db (garis penuh); PaymentModel mengakses order, kamera, dan receipt_attempts di D1.'),
     ('i', '8)\tApiRoutes dan Database: relasi db (garis penuh); ApiRoutes memakai Database untuk batas percobaan (limit), sama dengan Class Diagram YGR-002.')]
tpl = {'h': head_t, 'p': intro_t, 'i': item_t}
old_region = ''.join(ps[c:d])
swap(old_region, ''.join(nopid(set_text(tpl[k], t)) for k, t in L))
edit('Nama class dan function mengikuti file dan fungsi di source, sama seperti', 'Nama class dan function mengikuti file dan fungsi di source, sama seperti Class Diagram YGR-002 (Gambar 18). Semua panah dependency mengarah ke atas dan semua alur melalui satu controller (ApiRoutes). Database, BiteshipAPI, dan MidtransAPI digambarkan sebagai class sendiri; hanya model dan ApiRoutes yang terhubung ke Database, sedangkan CheckoutForm (View) tidak. Diagram ini melengkapi Sequence Diagram pada Gambar 20 sampai 23.')

# ------------------------------------------------------------------ 3. Sequence Diagram: P-005 dipecah tiga; P-006 dan YGR-002 diselaraskan
ps = paras()
a = next(i for i, p in enumerate(ps) if ptext(p).startswith('Sequence Diagram Fitur Melakukan Checkout') and 'Heading3' in p)
b = next(i for i, p in enumerate(ps) if ptext(p).startswith('Sequence Diagram Fitur Memeriksa Status') and 'Heading3' in p)
sec = ps[a:b]
head_t, komp_t, item_t, logika_t = sec[0], sec[1], sec[2], next(p for p in sec if ptext(p) == 'Logika sequence:')
desc_t = next(p for p in sec if ptext(p).startswith('Diagram menunjukkan'))
img_t = next(p for p in sec if 'r:embed' in p)
cap_t = next(p for p in sec if ptext(p).startswith('Gambar 20.'))
note_t = sec[-1]
old_rid = re.search(r'r:embed="(rId\d+)"', img_t).group(1)
old_tgt = re.search(r'Target="([^"]+)"', re.search(r'<Relationship [^>]*Id="%s"[^>]*/>' % old_rid, rels).group(0)).group(1)
old_cap = ptext(cap_t)
SEQ = [
    dict(png='docs/diagram/sequence-P-005-database.png', rid='rId910', name='seq_p005_db.png', cap='Gambar 20. Sequence Diagram Checkout Pembelian Digicam ke Database (P-005)',
         head='Sequence Diagram Fitur Melakukan Checkout Pembelian Digicam ke Database (P-005)',
         komp=['Aktor (Pengunjung)', 'Class View (CheckoutForm: checkout.html dan app.js)', 'Class Controller (ApiRoutes: routes/api.js)', 'Class Model (CheckoutModel, konseptual: fungsi data/store.js serta query shipping_quotes dan orders pada routes/api.js)', 'Class Database (Database: D1)'],
         logika=['Pengunjung menekan Beli unit ini; CheckoutForm menjalankan openCheckout dan memanggil ApiRoutes (api).', 'ApiRoutes meminta data kamera ke CheckoutModel (getProduct), yang membacanya dari Database (first).',
                 'Jika kamera Publish, Ready, dan tidak ditahan pembeli lain, formulir checkout ditampilkan; jika tidak, pesan unit tidak tersedia ditampilkan.', 'Pengunjung mengisi data pembeli dan menekan Bayar; CheckoutForm menjalankan submit lalu startPayment ke ApiRoutes.',
                 'ApiRoutes memeriksa asal permintaan dan batas percobaan (requireSameOrigin, limit), lalu CheckoutModel memeriksa data pembeli (validateBuyer).', 'CheckoutModel menandai quote terpakai (useQuote) dan menyimpan order pending (saveOrder) ke Database (run), sehingga unit ditahan 15 menit.'],
         desc='Diagram menunjukkan pembukaan checkout dari tombol Beli unit ini, pemeriksaan data kamera, pemeriksaan data pembeli, dan penyimpanan order pending ke Database. Controller memanggil Model, dan hanya Model yang mengakses Database.',
         note='Quote ongkir berlaku tiga menit dan sekali pakai; unit ditahan 15 menit untuk satu pembeli. Pencarian wilayah dan ongkir dijelaskan pada Gambar 21, dan pembuatan pembayaran pada Gambar 22.'),
    dict(png='docs/diagram/sequence-P-005-biteship.png', rid='rId911', name='seq_p005_biteship.png', cap='Gambar 21. Sequence Diagram Checkout Pembelian Digicam ke Biteship (P-005)',
         head='Sequence Diagram Fitur Melakukan Checkout Pembelian Digicam ke Biteship (P-005)',
         komp=['Aktor (Pengunjung)', 'Class View (CheckoutForm: checkout.html dan app.js)', 'Class Controller (ApiRoutes: routes/api.js)', 'Layanan luar (BiteshipAPI: integrations/biteship.js)', 'Class Model (CheckoutModel, konseptual: fungsi data/store.js serta query shipping_quotes pada routes/api.js)', 'Class Database (Database: D1)'],
         logika=['Pengunjung mencari wilayah tujuan; CheckoutForm menjalankan searchArea dan memanggil ApiRoutes (api).', 'ApiRoutes meminta daftar wilayah ke BiteshipAPI (biteship), yang menyederhanakan datanya (normalizeArea); wilayah ditampilkan.',
                 'Pengunjung memilih wilayah dan menekan Cek ongkir; CheckoutForm menjalankan getRates dan memanggil ApiRoutes (api).', 'ApiRoutes mengambil data kamera (getProduct) lalu meminta tarif ke BiteshipAPI (biteship).',
                 'Jika tarif diperoleh, CheckoutModel menyimpan quote ongkir (saveQuote) ke Database (run) dan pilihan ongkir ditampilkan.', 'Jika gagal, pesan kegagalan layanan ditampilkan lewat apiJson dan order tidak dibuat.'],
         desc='Diagram menunjukkan pencarian wilayah dan permintaan tarif ke Biteship, serta penyimpanan quote ongkir. ApiRoutes memanggil BiteshipAPI langsung, sedangkan penyimpanan quote lewat CheckoutModel.',
         note='Harga, berat, dan dimensi paket dihitung server dari data kamera dan konfigurasi; browser tidak boleh mengirimnya. Quote ongkir berlaku tiga menit dan sekali pakai.'),
    dict(png='docs/diagram/sequence-P-005-midtrans.png', rid='rId912', name='seq_p005_midtrans.png', cap='Gambar 22. Sequence Diagram Checkout Pembelian Digicam ke Midtrans (P-005)',
         head='Sequence Diagram Fitur Melakukan Checkout Pembelian Digicam ke Midtrans (P-005)',
         komp=['Aktor (Pengunjung)', 'Class View (CheckoutForm: checkout.html dan app.js)', 'Class Controller (ApiRoutes: routes/api.js)', 'Layanan luar (MidtransAPI: integrations/midtrans.js)', 'Class Model (CheckoutModel, konseptual: fungsi data/store.js dan query orders pada routes/api.js)', 'Class Database (Database: D1)'],
         logika=['Pengunjung menekan Bayar; CheckoutForm menjalankan submit lalu startPayment ke ApiRoutes.', 'ApiRoutes memeriksa asal permintaan dan batas percobaan (requireSameOrigin, limit), lalu meminta transaksi ke MidtransAPI (createSnap).',
                 'Jika token berhasil dibuat, token dikirim ke CheckoutForm dan pembayaran Midtrans ditampilkan (showPayment).', 'Jika gagal, CheckoutModel menandai order gagal (markFailed) di Database (run) dan pesan gagal ditampilkan lewat apiJson.'],
         desc='Diagram menunjukkan pembuatan transaksi ke Midtrans setelah order pending tersimpan (Gambar 20), dan pembatalan order bila token gagal dibuat.',
         note='Pembayaran dinyatakan lunas hanya setelah backend memeriksa status ke Midtrans (Gambar 23), bukan dari browser. Checkout hanya membuat transaksi untuk satu unit kamera.'),
]
new_sec = ''
for s in SEQ:
    png = open(s['png'], 'rb').read()
    files['word/media/' + s['name']] = png
    rels = rels.replace('</Relationships>', f'<Relationship Id="{s["rid"]}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/{s["name"]}"/></Relationships>')
    img = re.sub(r'r:embed="rId\d+"', f'r:embed="{s["rid"]}"', nopid(img_t))
    img = re.sub(r'<wp:docPr id="\d+" name="[^"]*"', f'<wp:docPr id="{s["rid"][3:]}" name="{s["name"]}"', img)
    img = re.sub(r'<pic:cNvPr id="\d+" name="[^"]*"', f'<pic:cNvPr id="0" name="{s["name"]}"', img)
    new_sec += nopid(set_text(head_t, s['head'])) + nopid(komp_t)
    new_sec += ''.join(nopid(set_text(item_t, f'{n})\t{t}')) for n, t in enumerate(s['komp'], 1))
    new_sec += nopid(logika_t) + ''.join(nopid(set_text(item_t, f'{n})\t{t}')) for n, t in enumerate(s['logika'], 1))
    new_sec += nopid(set_text(desc_t, s['desc'])) + sized(img, png) + nopid(cap_t).replace(old_cap, s['cap']) + nopid(set_text(note_t, s['note']))
assert old_cap in cap_t
swap(''.join(sec), new_sec)
rels = re.sub(r'<Relationship [^>]*Id="%s"[^>]*/>' % old_rid, '', rels)
files.pop('word/' + old_tgt, None)
files['word/_rels/document.xml.rels'] = rels.encode('utf8')

# P-006 dan YGR-002 (gambar baru, teks diselaraskan)
replace_figure('Gambar 23. Sequence Diagram Memeriksa', 'docs/diagram/sequence-P-006.png')
replace_figure('Gambar 24. Sequence Diagram Mengelola Katalog', 'docs/diagram/sequence-YGR-002.png')
edit('6)Layanan luar (Midtrans API dan Resend API)', '6)\tLayanan luar (MidtransAPI: integrations/midtrans.js, dan Resend API)')
edit('2)ApiRoutes mengambil order lewat PaymentModel (getOrder)', '2)\tApiRoutes mengambil order lewat PaymentModel (getOrder), lalu memeriksa status ke Midtrans (checkAndSetPaid dan getMidtransStatus pada MidtransAPI).')
edit('Diagram menunjukkan pemeriksaan status oleh backend', 'Diagram menunjukkan pemeriksaan status ke Midtrans oleh ApiRoutes, pembaruan status order, dan pengiriman receipt lewat Resend setelah status paid terverifikasi. Hanya Model yang mengakses Database.')

# ------------------------------------------------------------------ 4. Riwayat Revisi
old = 'dan fungsi pada Sequence Diagram P-005 dan P-006 diselaraskan dengan Class Diagram beserta uraian logika sequence'
assert x.count(old) == 1
x = x.replace(old, 'serta revisi dosen: checkout bertahap, panah Class Diagram ke atas dengan satu controller, dan Sequence Diagram checkout dipecah menjadi tiga')

files['word/document.xml'] = x.encode('utf8')
import xml.dom.minidom
xml.dom.minidom.parseString(files['word/document.xml'])
zo = zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED)
seen = set()
for it in zi.infolist():
    if it.filename in files:
        zo.writestr(it, files[it.filename]); seen.add(it.filename)
for name in files:
    if name not in seen:
        zo.writestr(name, files[name])
zo.close()
print('selesai:', dst)
