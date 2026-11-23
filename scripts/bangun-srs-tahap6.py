# Tahap 6 penyelarasan SRS: ERD konseptual gaya radial (satu gambar, sepuluh tabel) menggantikan Gambar 16 dan 17 (dua ERD Chen lama).
# Gambar 17 lama dihapus, nomor Gambar 18-22 turun satu (jadi 17-21), teks pengantar/penjelasan relasi disesuaikan, dan baris Revisi 15 ditambahkan.
# Pakai: python -I scripts/bangun-srs-tahap6.py <srs-lama.docx> <srs-baru.docx>
import re, sys, zipfile

src, dst = sys.argv[1], sys.argv[2]
zi = zipfile.ZipFile(src)
x = zi.read('word/document.xml').decode('utf8')
files = {it.filename: zi.read(it.filename) for it in zi.infolist()}
txt = lambda b: ''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', b))
body_i = x.index('<w:body>')
BLK = r'<w:tbl>.*?</w:tbl>|<w:p[ >].*?</w:p>'


def block_starting(prefix):
    """Cari satu blok (paragraf/tabel) yang teksnya diawali prefix; harus tepat satu."""
    hit = [b for b in re.findall(BLK, x[body_i:], re.S) if txt(b).startswith(prefix)]
    assert len(hit) == 1, (prefix, len(hit))
    return hit[0]


def set_text(block, new):
    """Ganti seluruh teks paragraf dengan satu run (format run pertama dipertahankan)."""
    runs = re.findall(r'<w:r[ >].*?</w:r>', block, re.S)
    first = next(r for r in runs if '<w:t' in r)
    esc = new.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
    new_run = re.sub(r'(<w:t[^>]*>)[^<]*(</w:t>)', lambda m: '<w:t xml:space="preserve">' + esc + '</w:t>', first, count=1)
    head = block[: block.index(first)]
    return head + new_run + '</w:p>'


def swap(old, new):
    global x
    assert x.count(old) == 1, old[:80]
    x = x.replace(old, new)


# 1. Gambar 16: ganti isi gambar (image14.png) dengan ERD radial dan sesuaikan rasio ukuran.
png = open('docs/diagram/erd-radial.png', 'rb').read()
w, h = int.from_bytes(png[16:20], 'big'), int.from_bytes(png[20:24], 'big')
cx = 5753100
cy = round(cx * h / w)
img_p = next(b for b in re.findall(BLK, x[body_i:], re.S) if 'r:embed="rId19"' in b)
new_img_p = img_p.replace('cx="5082645" cy="8200000"', f'cx="{cx}" cy="{cy}"')
swap(img_p, new_img_p)
files['word/media/image14.png'] = png

# 2. Hapus Gambar 17 lama (paragraf gambar, keterangan, penjelasan) dan relasi gambarnya.
img17 = next(b for b in re.findall(BLK, x[body_i:], re.S) if 'r:embed="rId26"' in b)
cap17 = block_starting('Gambar 17. Entity Relationship Diagram Akun Pengunjung')
des17 = block_starting('Gambar 17 menunjukkan tabel akun Pengunjung')
for b in (img17, cap17, des17):
    swap(b, '')
rels = files['word/_rels/document.xml.rels'].decode('utf8')
rels = re.sub(r'<Relationship [^>]*Id="rId26"[^>]*/>', '', rels)
files['word/_rels/document.xml.rels'] = rels.encode('utf8')
files.pop('word/media/erd-pengunjung.png', None)

# 3. Teks pengantar dan penjelasan.
intro = block_starting('ERD disusun berdasarkan sepuluh tabel')
swap(intro, set_text(intro, 'ERD disusun berdasarkan sepuluh tabel pada migration 0001_schema.sql, 0003_quiz.sql, 0005_visitors.sql, dan 0006_reviews.sql (tabel hero_config untuk foto Beranda tidak dimasukkan), digambarkan pada dua gambar: ERD konseptual notasi Chen (Gambar 16) serta Physical Model ERD (Gambar 17). Notasi Gambar 16: persegi panjang = entitas (tabel), elips = atribut (kolom) yang menyebar di sekeliling entitasnya, belah ketupat = relasi; * = Primary Key (digarisbawahi), ** = Foreign Key; 1 dan N = kardinalitas. Notasi Gambar 17: kotak = tabel berisi daftar kolom dan tipe data; garis berujung crow\'s foot menunjukkan relasi satu ke banyak, dengan ujung banyak pada sisi Foreign Key.'))
d16 = block_starting('Gambar 16 menunjukkan tabel inti toko')
swap(d16, set_text(d16, 'Gambar 16 menunjukkan seluruh sepuluh tabel dalam satu gambar: tabel inti toko (cameras, orders, shipping_quotes, receipt_attempts), tabel akun Pengunjung (visitors dan visitor_sessions), tabel reviews untuk ulasan pembeli yang dikelola Admin YUNGROLL, dan tabel pendukung (admin_sessions, rate_limits, quiz_config).'))
rel = block_starting('Relasi pada Gambar 16 bersifat logis')
t = txt(rel)
t = t.replace('dengan nama relasi dan kardinalitas 1 ke N pada Gambar 16: cameras memiliki orders (relasi memiliki), cameras dihitung ongkir oleh shipping_quotes (relasi dihitung ongkir), dan orders mengirim receipt_attempts (relasi kirim receipt), seluruhnya melalui kolom id/product_id atau order_id.',
              'dengan nama relasi dan kardinalitas 1 ke N pada Gambar 16: cameras memiliki orders (relasi memiliki, melalui product_id), cameras diberi ongkir pada shipping_quotes (relasi diberi ongkir, melalui product_id), orders mengirim receipt_attempts (relasi mengirim receipt, melalui order_id), visitors memiliki visitor_sessions (relasi memiliki, melalui visitor_id), dan visitors memiliki orders (relasi memiliki, melalui kolom opsional orders.visitor_id).')
t = t.replace(' Pada Gambar 17: visitors 1 ke N visitor_sessions (visitor_id) dan visitors 1 ke N orders (kolom opsional orders.visitor_id); tabel reviews dikelola admin dan tidak berelasi dengan tabel lain.',
              ' Tabel reviews dikelola admin dan juga berdiri sendiri.')
t = t.replace('Tabel admin_sessions, rate_limits, dan quiz_config berdiri sendiri', 'Tabel admin_sessions, rate_limits, dan quiz_config berdiri sendiri')
assert 'Gambar 17' not in t and 'dihitung ongkir' not in t, t
swap(rel, set_text(rel, t))
d18 = block_starting('Gambar 18 adalah Physical Model ERD')
t = txt(d18).replace('pada Gambar 16-17', 'pada Gambar 16')
swap(d18, set_text(d18, t))
tab = block_starting('Rancangan struktur tabel berikut mendukung ERD')
t = txt(tab).replace('Gambar 16-17 dan Physical Model ERD pada Gambar 18', 'Gambar 16 dan Physical Model ERD pada Gambar 17')
swap(tab, set_text(tab, t.replace('&quot;', '"')))

# 4. Penomoran ulang: Gambar 18-22 menjadi 17-21 (di luar tabel Riwayat Revisi, yang mencatat nomor pada masanya).
rev_tbl = next(b for b in re.findall(r'<w:tbl>.*?</w:tbl>', x, re.S) if 'Keterangan Revisi' in txt(b))
PH = '@@REVTBL@@'
swap(rev_tbl, PH)
def renum(s):
    for n in range(18, 23):
        s = re.sub(r'Gambar %d\b' % n, 'Gambar %d' % (n - 1), s)
    # Pasangan "Gambar 21 dan 22": setelah loop menjadi "Gambar 20 dan 22"; angka kedua perlu turun manual.
    return s.replace('Gambar 20 dan 22', 'Gambar 20 dan 21')
x = renum(x)

# 5. Baris Revisi 15 pada tabel Riwayat Revisi (salinan baris terakhir, teks diganti).
rows = re.findall(r'<w:tr[ >].*?</w:tr>', rev_tbl, re.S)
last = rows[-1]
vals = ['Revisi 15', '8 November 2026',
        'Mengganti dua ERD konseptual (Gambar 16 dan 17) dengan satu ERD notasi Chen gaya radial berisi sepuluh tabel (atribut menyebar di sekeliling entitas, mengikuti contoh dosen); nomor gambar sesudahnya turun satu.',
        'Gilang Satya Kadarma']
it = iter(vals)
def put(m):
    return m.group(1) + next(it).replace('&', '&amp;') + m.group(2)
new_row = re.sub(r'(<w:t[^>]*>)[^<]*(</w:t>)', put, last)
# Baris terakhir bisa memecah satu sel menjadi beberapa run; pastikan semua nilai terpakai.
assert next(it, None) is None
rev_tbl = rev_tbl.replace(last, last + re.sub(r' w14:paraId="[^"]*"| w14:textId="[^"]*"', '', new_row))
swap(PH, rev_tbl)

files['word/document.xml'] = x.encode('utf8')
import xml.dom.minidom
xml.dom.minidom.parseString(files['word/document.xml'])
zo = zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED)
for it_ in zi.infolist():
    if it_.filename in files:
        zo.writestr(it_, files[it_.filename])
zo.close()
print('selesai:', dst)
