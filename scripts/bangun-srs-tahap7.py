# Tahap 7 penyelarasan SRS: tambah Sequence Diagram YGR-002 (Gambar 22) sejajar Class Diagram YGR-002 (Gambar 18),
# supaya sisi Admin YUNGROLL juga punya sequence diagram. Blok P-006 dipakai sebagai cetakan format, lalu teks dan gambar diganti.
# Pakai: python -I scripts/bangun-srs-tahap7.py <srs-lama.docx> <srs-baru.docx>
import re, sys, zipfile

src, dst = sys.argv[1], sys.argv[2]
zi = zipfile.ZipFile(src)
x = zi.read('word/document.xml').decode('utf8')
files = {it.filename: zi.read(it.filename) for it in zi.infolist()}
txt = lambda b: ''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', b))
body_i = x.index('<w:body>')
BLK = r'<w:tbl>.*?</w:tbl>|<w:p[ >].*?</w:p>'
nopid = lambda p: re.sub(r' w14:paraId="[^"]*"| w14:textId="[^"]*"', '', p)


def set_text(block, new):
    """Ganti seluruh teks paragraf dengan satu run (format run pertama dipertahankan). Tanda \t pada teks menjadi tab Word
    (dipakai butir "1)<tab>isi"); seluruh isi run lama (teks dan tab) dibuang."""
    runs = re.findall(r'<w:r[ >].*?</w:r>', block, re.S)
    first = next(r for r in runs if '<w:t' in r)
    esc = new.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
    content = '<w:tab/>'.join('<w:t xml:space="preserve">%s</w:t>' % part for part in esc.split('	'))
    run_head = first[: first.index('</w:rPr>') + len('</w:rPr>')] if '</w:rPr>' in first else first[: first.index('>') + 1]
    return block[: block.index(first)] + run_head + content + '</w:r></w:p>'


# 1. Cetakan: dari judul Sequence P-006 sampai paragraf catatan sesudah gambarnya (12 blok).
blocks = re.findall(BLK, x[body_i:], re.S)
start = next(i for i, b in enumerate(blocks) if txt(b).startswith('Sequence Diagram Fitur Memeriksa Status Pembayaran dan Receipt'))
end = next(i for i, b in enumerate(blocks) if txt(b).startswith('Webhook Midtrans memvalidasi signature'))
tpl = blocks[start : end + 1]
assert len(tpl) == 12, len(tpl)
img_i = next(i for i, b in enumerate(tpl) if 'r:embed' in b)
assert img_i == 9 and txt(tpl[10]).startswith('Gambar 21.'), (img_i, txt(tpl[10])[:30])

# 2. Teks baru, urutan sama dengan cetakan.
texts = {
    0: 'Sequence Diagram Fitur Mengelola Katalog dan Stok Kamera (YGR-002)',
    1: 'Komponen yang terlibat:',
    2: '1)	Aktor (Admin YUNGROLL)',
    3: '2)	Class View (CameraForm: admin.html dan admin-panel.js)',
    4: '3)	Class Controller (ApiRoutes: routes/api.js, routes/admin.js, lib/auth.js, dan lib/http.js)',
    5: '4)	Class Model (CameraValidator: validasi data kamera pada core.js)',
    6: '5)	Class Model (CameraModel: fungsi data kamera pada data/store.js)',
    7: '6)	Class Database/koneksi (Database: D1 untuk data kamera dan R2 untuk foto)',
    8: 'Diagram menunjukkan unggah foto ke R2, validasi data kamera, pemeriksaan object key foto, dan penyimpanan kamera ke D1, sejajar dengan Class Diagram YGR-002 (Gambar 18). Mengikuti contoh dosen, hanya ApiRoutes (untuk foto) dan CameraModel (untuk data kamera) yang mengakses Database; CameraValidator tidak terhubung ke Database. Activation bar menandai pemrosesan pada pesan ke diri sendiri; kotak alt memakai simbol interaction heading dengan bagian true dan false.',
    10: 'Gambar 22. Sequence Diagram Mengelola Katalog dan Stok Kamera (YGR-002)',
    11: 'Setiap permintaan ubah data melewati requireAdmin (sesi valid, token CSRF, dan same-origin). Foto harus JPG/JPEG, PNG, atau WebP, maksimal 4 MiB, dengan isi file sesuai format. Merek 2-60 karakter, model/unit 2-100 karakter, dan harga Rp1.000 sampai Rp1.000.000.000. Jika validasi atau pemeriksaan object key foto gagal, penyimpanan ditolak dan website menampilkan pesan kesalahan. Pengarsipan menonaktifkan publikasi (published = 0) tanpa menghapus record kamera.',
}
new = []
for i, b in enumerate(tpl):
    b = nopid(b)
    if i in texts:
        b = set_text(b, texts[i])
    new.append(b)

# 3. Gambar: relasi baru, rasio ukuran dari PNG, dan id gambar unik.
png = open('docs/diagram/sequence-YGR-002.png', 'rb').read()
w, h = int.from_bytes(png[16:20], 'big'), int.from_bytes(png[20:24], 'big')
cx = 5753100
cy = round(cx * h / w)
assert cy < 8200000, cy
img = new[9]
img = re.sub(r'r:embed="rId\d+"', 'r:embed="rId900"', img)
ext = re.search(r'<wp:extent cx="(\d+)" cy="(\d+)"', img)
img = img.replace(f'cx="{ext.group(1)}" cy="{ext.group(2)}"', f'cx="{cx}" cy="{cy}"')
img = re.sub(r'<wp:docPr id="\d+" name="[^"]*"', '<wp:docPr id="900" name="seq_ygr002.png"', img)
img = re.sub(r'<pic:cNvPr id="\d+" name="[^"]*"', '<pic:cNvPr id="0" name="seq_ygr002.png"', img)
new[9] = img
files['word/media/seq_ygr002.png'] = png
rels = files['word/_rels/document.xml.rels'].decode('utf8')
assert 'rId900' not in rels
rels = rels.replace('</Relationships>', '<Relationship Id="rId900" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/seq_ygr002.png"/></Relationships>')
files['word/_rels/document.xml.rels'] = rels.encode('utf8')

# 4. Sisipkan tepat setelah paragraf catatan P-006.
anchor = tpl[-1]
assert x.count(anchor) == 1
x = x.replace(anchor, anchor + ''.join(new))

# 5. Baris Revisi 16 pada tabel Riwayat Revisi (salinan baris terakhir, teks diganti).
rev_tbl = next(b for b in re.findall(r'<w:tbl>.*?</w:tbl>', x, re.S) if 'Keterangan Revisi' in txt(b))
last = re.findall(r'<w:tr[ >].*?</w:tr>', rev_tbl, re.S)[-1]
vals = iter(['Revisi 16', '8 November 2026',
             'Menambah Sequence Diagram fitur Mengelola Katalog dan Stok Kamera (YGR-002, Gambar 22) sejajar Class Diagram YGR-002 (Gambar 18), supaya sisi Admin YUNGROLL juga memiliki sequence diagram.',
             'Gilang Satya Kadarma'])
new_row = nopid(re.sub(r'(<w:t[^>]*>)[^<]*(</w:t>)', lambda m: m.group(1) + next(vals).replace('&', '&amp;') + m.group(2), last))
assert next(vals, None) is None
x = x.replace(rev_tbl, rev_tbl.replace(last, last + new_row))

files['word/document.xml'] = x.encode('utf8')
import xml.dom.minidom
xml.dom.minidom.parseString(files['word/document.xml'])
zo = zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED)
for it in zi.infolist():
    zo.writestr(it, files[it.filename])
zo.writestr('word/media/seq_ygr002.png', files['word/media/seq_ygr002.png'])
zo.close()
print('selesai:', dst)
