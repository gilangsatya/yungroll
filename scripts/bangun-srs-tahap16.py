# Tahap 16 penyelarasan SRS dengan revisi dosen (poin 2 dan 7):
# - Sequence checkout ke Biteship dan ke Midtrans juga dimulai dari "Beli unit ini" (formulir di tengah alur): gambar dan logika diganti
# - Tabel 18 "Pemetaan File ke Model, View, dan Controller" ditambahkan pada subbab Class Diagram
# Pakai: python -I scripts/bangun-srs-tahap16.py <srs-lama.docx> <srs-baru.docx>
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
    first = next(r for r in re.findall(r'<w:r[ >].*?</w:r>', p, re.S) if '<w:t' in r)
    rpr = re.search(r'<w:rPr>.*?</w:rPr>', first, re.S)
    content = '<w:tab/>'.join(f'<w:t xml:space="preserve">{esc(t)}</w:t>' for t in new.split('\t'))
    return p[: re.search(r'<w:r[ >]', p).start()] + f'<w:r>{rpr.group(0) if rpr else ""}{content}</w:r></w:p>'


def swap(old, new):
    global x
    assert x.count(old) == 1, old[:80]
    x = x.replace(old, new)


def set_cell(tc, new):
    if re.search(r'<w:t[ >]', tc):
        ts = list(re.finditer(r'(<w:t[^>]*>)([^<]*)(</w:t>)', tc))
        out = tc[: ts[0].start()] + ts[0].group(1) + esc(new) + ts[0].group(3) + tc[ts[0].end():]
        for m in reversed(list(re.finditer(r'<w:r[ >](?:(?!</w:r>).)*?<w:t[^>]*>[^<]*</w:t></w:r>', out, re.S))[1:]):
            out = out[: m.start()] + out[m.end():]
        return out
    rpr = re.search(r'<w:rPr>.*?</w:rPr>', tc, re.S)
    run = f'<w:r>{rpr.group(0) if rpr else ""}<w:t xml:space="preserve">{esc(new)}</w:t></w:r>'
    return re.sub(r'(</w:p>)(?!.*</w:p>)', run + r'\1', tc, count=1, flags=re.S)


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


def replace_logika(heading_prefix, steps):
    """Ganti butir di bawah 'Logika sequence:' pada bagian sequence yang judulnya diawali heading_prefix."""
    ps = paras()
    h = next(i for i, p in enumerate(ps) if ptext(p).startswith(heading_prefix) and 'Heading3' in p)
    l = next(i for i in range(h, len(ps)) if ptext(ps[i]) == 'Logika sequence:')
    e = next(i for i in range(l, len(ps)) if ptext(ps[i]).startswith('Diagram menunjukkan'))
    old = ps[l + 1 : e]
    swap(''.join(old), ''.join(nopid(set_text(old[0], f'{n})\t{t}')) for n, t in enumerate(steps, 1)))


# ------------------------------------------------------------------ 1. Sequence Biteship dan Midtrans mulai dari checkout
replace_figure('Gambar 21. Sequence Diagram Checkout Pembelian Digicam ke Biteship', 'docs/diagram/sequence-P-005-biteship.png')
replace_figure('Gambar 22. Sequence Diagram Checkout Pembelian Digicam ke Midtrans', 'docs/diagram/sequence-P-005-midtrans.png')
replace_logika('Sequence Diagram Fitur Melakukan Checkout Pembelian Digicam ke Biteship', [
    'Pengunjung menekan Beli unit ini; CheckoutForm menjalankan openCheckout sehingga halaman checkout dan formulir ditampilkan (Gambar 20).',
    'Pengunjung mencari wilayah tujuan; CheckoutForm menjalankan searchArea dan memanggil ApiRoutes (api).',
    'ApiRoutes meminta daftar wilayah ke BiteshipAPI (biteship), yang menyederhanakan datanya (normalizeArea); wilayah ditampilkan.',
    'Pengunjung memilih wilayah dan menekan Cek ongkir; CheckoutForm menjalankan getRates dan memanggil ApiRoutes (api).',
    'ApiRoutes mengambil data kamera (getProduct) lalu meminta tarif ke BiteshipAPI (biteship).',
    'Jika tarif diperoleh, CheckoutModel menyimpan quote ongkir (saveQuote) ke Database (run) dan pilihan ongkir ditampilkan; jika gagal, pesan kegagalan layanan ditampilkan lewat apiJson dan order tidak dibuat.'])
replace_logika('Sequence Diagram Fitur Melakukan Checkout Pembelian Digicam ke Midtrans', [
    'Pengunjung menekan Beli unit ini; CheckoutForm menjalankan openCheckout sehingga halaman checkout dan formulir ditampilkan (Gambar 20).',
    'Setelah data pembeli dan ongkir terisi, Pengunjung menekan Bayar; CheckoutForm menjalankan submit lalu startPayment ke ApiRoutes.',
    'ApiRoutes memeriksa asal permintaan dan batas percobaan (requireSameOrigin, limit), lalu meminta transaksi ke MidtransAPI (createSnap).',
    'Jika token berhasil dibuat, token dikirim ke CheckoutForm dan pembayaran Midtrans ditampilkan (showPayment).',
    'Jika gagal, CheckoutModel menandai order gagal (markFailed) di Database (run) dan pesan gagal ditampilkan lewat apiJson.'])

# ------------------------------------------------------------------ 2. Tabel 18: pemetaan file ke Model, View, Controller
ROWS = [
    ('MODEL', 'src/core.js', 'Aturan validasi dan bentuk data (fungsi murni).'),
    ('MODEL', 'src/data/store.js', 'Akses data D1 dan R2.'),
    ('MODEL', 'src/rentals.js', 'Data unit rental (informasi saja).'),
    ('MODEL', 'migrations/*.sql', 'Skema dan data database D1.'),
    ('CONTROLLER', 'src/worker.js', 'Pintu masuk Worker dan pengatur jalur permintaan.'),
    ('CONTROLLER', 'src/routes/api.js', 'Rute API publik: katalog, ongkir, checkout, dan status pembayaran.'),
    ('CONTROLLER', 'src/routes/admin.js', 'Rute API admin: login, kamera, kuis, hero, ulasan, dan pesanan.'),
    ('CONTROLLER', 'src/routes/visitor.js', 'Rute akun Pengunjung: login Google dan My orders.'),
    ('CONTROLLER', 'src/lib/http.js, auth.js, google.js', 'Alat pendukung Controller: respons, header keamanan, batas laju, sesi, CSRF, dan login Google.'),
    ('VIEW', 'public/*.html', 'Halaman yang tampil di browser.'),
    ('VIEW', 'public/js/*.js, public/admin-*.js', 'Logika dan tampilan di browser.'),
    ('VIEW', 'public/css/*.css, public/admin-panel.css', 'Tampilan halaman.'),
    ('LAYANAN LUAR', 'src/integrations/*.js', 'Dipanggil Controller: Biteship, Midtrans, dan Resend (bukan Model, View, atau Controller).'),
]
t2 = next(t for t in re.findall(r'<w:tbl>.*?</w:tbl>', x, re.S) if ptext(t).startswith('Kategori PenggunaID FiturFitur'))
rows2 = re.findall(r'<w:tr[ >].*?</w:tr>', t2, re.S)


def row3(tr, vals):
    tcs = re.findall(r'<w:tc>.*?</w:tc>', tr, re.S)
    new = tr
    for tc, v in zip(tcs, vals):
        new = new.replace(tc, set_cell(tc, v), 1)
    return nopid(new)


body = row3(rows2[0], ('Peran', 'File', 'Tugas')) + ''.join(row3(rows2[1], r) for r in ROWS)
new_tbl = t2[: t2.index(rows2[0])] + body + '</w:tbl>'
cap_src = next(p for p in paras() if ptext(p).startswith('Tabel 17. Struktur Tabel') and not is_toc(p))
cap = nopid(cap_src).replace('Tabel 17.', 'Tabel 18.').replace('Struktur Tabel Database YUNGROLL (D1)', 'Pemetaan File ke Model, View, dan Controller')
assert 'Tabel 18. Pemetaan' in ptext(cap)
intro_src = next(p for p in paras() if ptext(p).startswith('Struktur tabel berikut mendukung'))
intro = nopid(set_text(intro_src, 'Pembagian peran Model, View, dan Controller pada file project ditunjukkan pada Tabel 18. Setiap file kode, HTML, CSS, dan migration juga diberi penanda MVC pada baris pertamanya.'))
h3 = next(p for p in paras() if ptext(p) == 'Class Diagram' and 'Heading3' in p)
swap(h3, h3 + intro + cap + new_tbl)

files['word/document.xml'] = x.encode('utf8')
import xml.dom.minidom
xml.dom.minidom.parseString(files['word/document.xml'])
zo = zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED)
for it in zi.infolist():
    zo.writestr(it, files[it.filename])
zo.close()
print('selesai:', dst)
