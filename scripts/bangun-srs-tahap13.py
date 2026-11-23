# Tahap 13 penyelarasan SRS: ERD konseptual (Chen) diganti dua gambar tegak yang terbaca jelas (scripts/gambar-erd-vertikal.mjs):
# Gambar 16 = tabel toko, Gambar 17 = akun Pengunjung dan tabel pendukung. Gambar 17 s.d. 22 lama turun menjadi 18 s.d. 23,
# teks yang merujuk ERD disesuaikan. Daftar Gambar/Isi diperbarui lewat Word sesudahnya.
# Pakai: python -I scripts/bangun-srs-tahap13.py <srs-lama.docx> <srs-baru.docx>
import re, sys, zipfile

src, dst = sys.argv[1], sys.argv[2]
zi = zipfile.ZipFile(src)
x = zi.read('word/document.xml').decode('utf8')
files = {it.filename: zi.read(it.filename) for it in zi.infolist()}
unesc = lambda s: s.replace('&lt;', '<').replace('&gt;', '>').replace('&quot;', '"').replace('&amp;', '&')
ptext = lambda p: unesc(''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', p)))
esc = lambda s: s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
nopid = lambda p: re.sub(r' w14:paraId="[^"]*"| w14:textId="[^"]*"', '', p)
PS = r'<w:p[ >].*?</w:p>'


def set_text(p, new):
    """Ganti seluruh teks paragraf dengan satu run (format run pertama dipertahankan)."""
    runs = re.findall(r'<w:r[ >].*?</w:r>', p, re.S)
    first = next(r for r in runs if '<w:t' in r)
    rpr = re.search(r'<w:rPr>.*?</w:rPr>', first, re.S)
    head = p[: re.search(r'<w:r[ >]', p).start()]
    return head + f'<w:r>{rpr.group(0) if rpr else ""}<w:t xml:space="preserve">{esc(new)}</w:t></w:r></w:p>'


def edit(key, new):
    """Ganti paragraf yang teksnya diawali key (harus tepat satu)."""
    global x
    hit = [p for p in re.findall(PS, x, re.S) if ptext(p).startswith(key)]
    assert len(hit) == 1, (key, len(hit))
    x = x.replace(hit[0], set_text(hit[0], new))


# 1. Penomoran ulang Gambar 17-22 -> 18-23 (tabel Riwayat Revisi dilindungi; pasangan "20 dan 21" ditangani khusus).
rev = next(b for b in re.findall(r'<w:tbl>.*?</w:tbl>', x, re.S) if 'Keterangan Revisi' in ptext(b))
x = x.replace(rev, '@@REV@@')
x = x.replace('Gambar 20 dan 21', '@@P@@')
for n in range(22, 16, -1):  # turun dari 22 agar tidak bertabrakan
    x = re.sub(r'Gambar %d\b' % n, 'Gambar %d' % (n + 1), x)
x = x.replace('@@P@@', 'Gambar 21 dan 22')
rev = rev.replace('ERD konseptual gaya radial dalam satu gambar (10 tabel)', 'ERD konseptual notasi Chen dalam dua gambar tegak (toko, serta akun dan pendukung; 10 tabel)')
assert 'dua gambar tegak' in rev
x = x.replace('@@REV@@', rev)

# 2. Teks yang merujuk ERD.
edit('ERD dibuat dari sepuluh tabel', "ERD dibuat dari sepuluh tabel pada migration 0001_schema.sql, 0003_quiz.sql, 0005_visitors.sql, dan 0006_reviews.sql (tabel hero_config tidak dimasukkan). ERD digambarkan dalam dua bentuk: ERD konseptual notasi Chen (Gambar 16 dan 17) dan Physical Model ERD (Gambar 18). Pada Gambar 16 dan 17, persegi panjang adalah entitas (tabel), elips adalah atribut (kolom), dan belah ketupat adalah relasi; * menandai Primary Key (digarisbawahi), ** menandai Foreign Key, dan 1 serta N adalah kardinalitas. Pada Gambar 18, setiap kotak adalah tabel berisi kolom dan tipe data, dan garis crow's foot menunjukkan relasi satu ke banyak.")
rel_old = next(ptext(p) for p in re.findall(PS, x, re.S) if ptext(p).startswith('Relasi pada Gambar 16 bersifat logis'))
edit('Relasi pada Gambar 16 bersifat logis', rel_old.replace('Relasi pada Gambar 16 bersifat logis', 'Relasi pada Gambar 16 dan 17 bersifat logis'))
edit('Gambar 18 adalah Physical Model ERD', "Gambar 18 adalah Physical Model ERD: setiap kotak berisi kolom dan tipe data D1 secara langsung, dengan notasi crow's foot. Isinya sama dengan Gambar 16, Gambar 17, dan Struktur Tabel; hanya tingkat detailnya yang berbeda.")
edit('Struktur tabel berikut mendukung', 'Struktur tabel berikut mendukung Gambar 16, 17, dan 18 serta mengikuti migration D1. Nilai Nullable "Null" berarti kolom boleh kosong.')
cls = next(p for p in re.findall(PS, x, re.S) if 'ada di ERD (Gambar 16), bukan di Class Diagram' in ptext(p))
edit(ptext(cls)[:40], ptext(cls).replace('ada di ERD (Gambar 16), bukan', 'ada di ERD (Gambar 16 dan 17), bukan'))

# 3. Gambar 16 (toko): ganti gambar lama, perbarui keterangan dan penjelasan; lalu gandakan blok untuk Gambar 17 (akun).
ps = re.findall(PS, x, re.S)
ci = next(i for i, p in enumerate(ps) if ptext(p).startswith('Gambar 16. Entity Relationship Diagram') and 'w:pStyle w:val="TOC' not in p)
img, cap, desc = ps[ci - 1], ps[ci], ps[ci + 1]
assert 'r:embed' in img and ptext(desc).startswith('Gambar 16 memuat')
rid = re.search(r'r:embed="(rId\d+)"', img).group(1)
rels = files['word/_rels/document.xml.rels'].decode('utf8')
target = re.search(r'<Relationship [^>]*Id="%s"[^>]*/>' % rid, rels).group(0)
media = re.search(r'Target="([^"]+)"', target).group(1)


def fit(png, maxh=8200000):
    w, h = int.from_bytes(png[16:20], 'big'), int.from_bytes(png[20:24], 'big')
    cy = min(maxh, round(5753100 * h / w))
    return round(cy * w / h), cy


def sized(p, png):
    cx, cy = fit(png)
    p = re.sub(r'(<wp:extent cx=")\d+(" cy=")\d+(")', rf'\g<1>{cx}\g<2>{cy}\g<3>', p)
    return re.sub(r'(<a:ext cx=")\d+(" cy=")\d+(")', rf'\g<1>{cx}\g<2>{cy}\g<3>', p)


toko = open('docs/diagram/erd-toko.png', 'rb').read()
akun = open('docs/diagram/erd-akun.png', 'rb').read()
files['word/' + media] = toko
new_img16 = sized(img, toko)
new_cap16 = set_text(cap, 'Gambar 16. Entity Relationship Diagram Toko YUNGROLL (D1)')
new_desc16 = set_text(desc, 'Gambar 16 memuat tabel inti toko: shipping_quotes, cameras, orders, dan receipt_attempts.')
for old, new in ((img, new_img16), (cap, new_cap16), (desc, new_desc16)):
    assert x.count(old) == 1
    x = x.replace(old, new)

# Blok Gambar 17: salinan blok 16 dengan relasi gambar baru, id gambar unik, dan teks baru.
img17 = re.sub(r'r:embed="rId\d+"', 'r:embed="rId902"', nopid(new_img16))
img17 = re.sub(r'<wp:docPr id="\d+" name="[^"]*"', '<wp:docPr id="902" name="erd_akun.png"', img17)
img17 = re.sub(r'<pic:cNvPr id="\d+" name="[^"]*"', '<pic:cNvPr id="0" name="erd_akun.png"', img17)
img17 = sized(img17, akun)
cap17 = set_text(nopid(new_cap16), 'Gambar 17. Entity Relationship Diagram Akun Pengunjung dan Tabel Pendukung (D1)')
desc17 = set_text(nopid(new_desc16), 'Gambar 17 memuat tabel akun Pengunjung (visitors dan visitor_sessions), reviews, dan tabel pendukung (admin_sessions, rate_limits, quiz_config). Tabel orders hanya rujukan dari Gambar 16.')
x = x.replace(new_desc16, new_desc16 + img17 + cap17 + desc17)
assert 'rId902' not in rels
rels = rels.replace('</Relationships>', '<Relationship Id="rId902" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/erd_akun.png"/></Relationships>')
files['word/_rels/document.xml.rels'] = rels.encode('utf8')
files['word/media/erd_akun.png'] = akun

files['word/document.xml'] = x.encode('utf8')
import xml.dom.minidom
xml.dom.minidom.parseString(files['word/document.xml'])
zo = zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED)
names = {it.filename for it in zi.infolist()}
for it in zi.infolist():
    zo.writestr(it, files[it.filename])
zo.writestr('word/media/erd_akun.png', files['word/media/erd_akun.png'])
zo.close()
print('selesai:', dst, '| gambar lama diganti:', media)
