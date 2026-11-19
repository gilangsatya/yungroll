# Tahap 14 penyelarasan SRS terhadap tugas dosen (Sequence Diagram, Kebutuhan Produk, Validasi Data):
# - ERD pilihan b: ERD 1 gambar (docs/diagram/erd-semua.png) + Physical Model ERD 1 gambar + Struktur Tabel dijadikan 1 tabel
# - Class Diagram Checkout dan Sequence P-005/P-006 diganti: semua fungsi pada sequence kini ada di class diagram
# - uraian "Logika sequence" ditambahkan di bawah daftar komponen tiap Sequence Diagram
# - Bab 5 hanya memuat hal yang pasti ada di produk (butir target performa dihapus, kalimat 'harus diuji' dibuang)
# Pakai: python -I scripts/bangun-srs-tahap14.py <srs-lama.docx> <srs-baru.docx>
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
    """Ganti seluruh teks paragraf (format run pertama dipertahankan); tanda \\t menjadi tab Word."""
    first = next(r for r in re.findall(r'<w:r[ >].*?</w:r>', p, re.S) if '<w:t' in r)
    rpr = re.search(r'<w:rPr>.*?</w:rPr>', first, re.S)
    content = '<w:tab/>'.join(f'<w:t xml:space="preserve">{esc(t)}</w:t>' for t in new.split('\t'))
    return p[: re.search(r'<w:r[ >]', p).start()] + f'<w:r>{rpr.group(0) if rpr else ""}{content}</w:r></w:p>'


def find(prefix, toc=False):
    hit = [p for p in paras() if ptext(p).startswith(prefix) and (toc or not is_toc(p))]
    assert len(hit) == 1, (prefix, len(hit))
    return hit[0]


def swap(old, new):
    global x
    assert x.count(old) == 1, old[:80]
    x = x.replace(old, new)


def edit(prefix, new):
    p = find(prefix)
    swap(p, set_text(p, new))


def fit(png):
    w, h = int.from_bytes(png[16:20], 'big'), int.from_bytes(png[20:24], 'big')
    cy = min(8200000, round(5753100 * h / w))
    return round(cy * w / h), cy


def replace_figure(caption_prefix, png_path):
    """Ganti isi gambar yang tepat di atas keterangan; ukuran mengikuti rasio gambar baru."""
    global x
    ps = paras()
    ci = next(i for i, p in enumerate(ps) if ptext(p).startswith(caption_prefix) and not is_toc(p))
    img = ps[ci - 1]
    rid = re.search(r'r:embed="(rId\d+)"', img).group(1)
    tgt = re.search(r'Target="([^"]+)"', re.search(r'<Relationship [^>]*Id="%s"[^>]*/>' % rid, rels).group(0)).group(1)
    assert rels.count('Target="%s"' % tgt) == 1, 'gambar dipakai ganda'
    png = open(png_path, 'rb').read()
    files['word/' + tgt] = png
    cx, cy = fit(png)
    new = re.sub(r'(<wp:extent cx=")\d+(" cy=")\d+(")', rf'\g<1>{cx}\g<2>{cy}\g<3>', img)
    new = re.sub(r'(<a:ext cx=")\d+(" cy=")\d+(")', rf'\g<1>{cx}\g<2>{cy}\g<3>', new)
    swap(img, new)


# 1. ERD satu gambar (pilihan b) dan gambar class/sequence yang sudah diselaraskan.
replace_figure('Gambar 16. Entity Relationship Diagram', 'docs/diagram/erd-semua.png')
replace_figure('Gambar 19. Class Diagram Melakukan Checkout', 'docs/diagram/class-diagram-checkout.png')
replace_figure('Gambar 20. Sequence Diagram Checkout', 'docs/diagram/sequence-P-005.png')
replace_figure('Gambar 21. Sequence Diagram Memeriksa', 'docs/diagram/sequence-P-006.png')
edit('Gambar 16 memuat sepuluh tabel', 'Gambar 16 memuat sepuluh tabel dalam satu gambar. Kolom kiri: tabel toko (shipping_quotes, cameras, orders, receipt_attempts). Kolom kanan: tabel akun Pengunjung (visitors, visitor_sessions), reviews, dan tabel pendukung (admin_sessions, rate_limits, quiz_config).')

# 2. Class Diagram Checkout: fungsi model yang dipanggil sequence ditambahkan pada logika Langkah 3.
edit('b.CheckoutModel: variabel productId', 'CheckoutModel: variabel productId, destinationAreaId, shippingQuoteId (text). Function: getProduct(env, productId) = mengambil data kamera; validateBuyer(body) = memeriksa data pembeli; listProducts(env) = mengambil daftar kamera Ready; saveQuote(env, quote) = menyimpan quote ongkir; useQuote(env, quoteId) = memeriksa quote dan menandainya terpakai; saveOrder(env, order) = menyimpan order pending; markFailed(env, orderId) = menandai order gagal.')
edit('c.PaymentModel: variabel orderId', 'PaymentModel: variabel orderId, status, receiptStatus (text). Function: orderPublic(o) = membentuk data order yang aman ditampilkan di browser; maybeReceipt(env, orderId, force) = mengirim receipt jika order lunas; sendResend(env, mail) = memanggil Resend; getOrder(env, orderId) = mengambil order; updateStatus(env, orderId, status) = memperbarui status order; setSold(env, productId) = menandai kamera Sold; updateReceipt(env, orderId, status) = mencatat status receipt.')
# prefiks butir tetap: edit() memakai set_text tanpa nomor, jadi kembalikan nomor butir a./b. yang hilang
for key, pre in (('CheckoutModel: variabel productId', 'b.'), ('PaymentModel: variabel orderId', 'c.')):
    p = find(key)
    swap(p, set_text(p, pre + '\t' + ptext(p)))

# 3. Uraian Logika sequence di bawah daftar komponen tiap sequence diagram.
LOGIK = {
    '6)Layanan luar (Biteship API dan Midtrans API)': [
        'Pengunjung mengisi data dan mencari wilayah; CheckoutForm memanggil ApiRoutes (api), yang meminta wilayah dan tarif ke Biteship.',
        'ApiRoutes mengambil data kamera lewat CheckoutModel (getProduct), lalu menyimpan quote ongkir (saveQuote) yang berlaku tiga menit.',
        'Pengunjung memilih ongkir dan menekan Bayar; CheckoutForm menjalankan submit lalu startPayment ke ApiRoutes.',
        'ApiRoutes memeriksa asal permintaan dan batas percobaan (requireSameOrigin, limit), lalu CheckoutModel memeriksa data pembeli (validateBuyer).',
        'CheckoutModel menandai quote terpakai (useQuote) dan menyimpan order pending sehingga unit ditahan 15 menit (saveOrder).',
        'ApiRoutes membuat transaksi ke Midtrans (createSnap). Jika berhasil, token pembayaran dikirim ke CheckoutForm dan pembayaran Midtrans ditampilkan.',
        'Jika gagal, CheckoutModel menandai order gagal (markFailed) dan CheckoutForm menampilkan pesan lewat apiJson.'],
    '6)Layanan luar (Midtrans API dan Resend API)': [
        'Pengunjung menekan Periksa status pembayaran; CheckoutForm menjalankan checkStatus lalu memanggil ApiRoutes (api).',
        'ApiRoutes mengambil order lewat PaymentModel (getOrder) dan memeriksa status ke Midtrans (checkAndSetPaid).',
        'PaymentModel memperbarui status order (updateStatus).',
        'Jika lunas, PaymentModel menandai kamera Sold (setSold) dan mengirim receipt lewat Resend satu kali (maybeReceipt, sendResend), lalu mencatat status receipt (updateReceipt).',
        'Jika belum lunas, receipt tidak dikirim.',
        'ApiRoutes mengembalikan status pembayaran dan status receipt ke CheckoutForm untuk ditampilkan.'],
    '6)Class Database/koneksi (Database: D1 untuk data kamera dan R2 untuk foto)': [
        'Admin YUNGROLL mengisi data kamera dan memilih foto; CameraForm memeriksa foto (photoProblem) lalu mengunggahnya (upload).',
        'ApiRoutes memeriksa sesi dan CSRF (requireAdmin) dan isi file (validImage), lalu menyimpan foto ke R2 dan mengembalikan object key.',
        'CameraForm mengirim data kamera ke ApiRoutes (api); requireAdmin dijalankan lagi, lalu CameraValidator memeriksa data (validateProduct).',
        'Jika valid, CameraModel memeriksa object key foto di R2 (validatePhotoRefs) dan menyimpan kamera ke D1 (updateProduct); daftar kamera terbaru ditampilkan.',
        'Jika tidak valid, ApiRoutes mengembalikan pesan kesalahan dan CameraForm menampilkannya (editorMessage).'],
}
ps = paras()
for last, steps in LOGIK.items():
    item = next(p for p in ps if ptext(p).startswith(last) and not is_toc(p))
    # judul "Logika sequence:" memakai paragraf "Komponen yang terlibat:" terdekat sebelum item ini
    head_src = [p for p in ps[: ps.index(item)] if ptext(p) == 'Komponen yang terlibat:'][-1]
    block = nopid(set_text(head_src, 'Logika sequence:'))
    for n, s in enumerate(steps, 1):
        block += nopid(set_text(item, f'{n})\t{s}'))
    swap(item, item + block)

# 4. Struktur Tabel dijadikan satu tabel (pilihan b: ERD, physical model, dan 1 tabel struktur).
blocks = [m for m in re.finditer(r'<w:tbl>.*?</w:tbl>|' + PS, x, re.S)]
pairs = []
for i, m in enumerate(blocks[:-1]):
    t = m.group(0)
    if not t.startswith('<w:tbl>') and ptext(t).startswith('Struktur Tabel ') and not is_toc(t) and blocks[i + 1].group(0).startswith('<w:tbl>'):
        pairs.append((t, blocks[i + 1].group(0), ptext(t).replace('Struktur Tabel ', '').strip()))
assert len(pairs) == 10, len(pairs)
first_tbl = pairs[0][1]
rows0 = re.findall(r'<w:tr[ >].*?</w:tr>', first_tbl, re.S)
header, sample = rows0[0], rows0[1]


def label_row(name):
    """Baris judul tabel: salinan baris data dengan sel pertama berisi nama tabel dan sel lain kosong."""
    ts = iter(range(10 ** 6))
    return nopid(re.sub(r'(<w:t[^>]*>)[^<]*(</w:t>)', lambda m: m.group(1) + (esc('Tabel ' + name) if next(ts) == 0 else '') + m.group(2), sample))


body = ''
for _, tbl, name in pairs:
    body += label_row(name) + ''.join(re.findall(r'<w:tr[ >].*?</w:tr>', tbl, re.S)[1:])
merged = first_tbl[: first_tbl.index(rows0[0])] + header + body + '</w:tbl>'
cap_src = find('Tabel 16. Use Case Deskripsi')
cap = nopid(cap_src).replace('Tabel 16.', 'Tabel 17.').replace('Use Case Deskripsi - Mengelola Ulasan Pembeli', 'Struktur Tabel Database YUNGROLL (D1)')
assert 'Tabel 17. Struktur Tabel' in ptext(cap)
for k, (title, tbl, _) in enumerate(pairs):
    if k == 0:
        swap(title + first_tbl, cap + merged)
    else:
        swap(title + tbl, '')

# 5. Bab 5: hanya hal yang pasti ada di produk.
swap(find('d.Target waktu respons belum ditetapkan'), '')
edit('i.Website berjalan di mode Midtrans Production', 'g.' if False else 'i.\tWebsite berjalan di mode Midtrans Production dengan kunci Production di konfigurasi rahasia server. Unit ditahan 15 menit untuk satu pembeli agar pembayaran ganda atas unit yang sama dicegah.')

# 6. Riwayat Revisi (baris terakhir).
old = 'ERD konseptual gaya radial dalam satu gambar (10 tabel)'
assert x.count(old) == 1
x = x.replace(old, 'ERD konseptual notasi Chen dalam satu gambar tegak (10 tabel), Struktur Tabel dijadikan satu tabel, dan fungsi pada Sequence Diagram P-005 dan P-006 diselaraskan dengan Class Diagram beserta uraian logika sequence')

files['word/document.xml'] = x.encode('utf8')
import xml.dom.minidom
xml.dom.minidom.parseString(files['word/document.xml'])
zo = zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED)
for it in zi.infolist():
    zo.writestr(it, files[it.filename])
zo.close()
print('selesai:', dst)
