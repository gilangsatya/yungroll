# Perbaikan SRS: gambar Class Diagram Checkout (Gambar 19) kosong sejak v8 karena relasi gambarnya menunjuk ke
# media/class-diagram-checkout.png yang tidak ada di dalam berkas .docx. Skrip ini memasang file PNG-nya dan menyambungkan blip gambar.
# Dipakai setelah Word menyimpan ulang berkas (Word membuang blip yang targetnya hilang menjadi <a:blip/>).
# Pakai: python -I scripts/perbaiki-gambar-class-checkout.py <srs.docx>   (berkas ditimpa; pastikan tidak sedang terbuka di Word)
import re, sys, zipfile, os, shutil

path = sys.argv[1]
zi = zipfile.ZipFile(path)
files = {it.filename: zi.read(it.filename) for it in zi.infolist()}
infos = zi.infolist()
x = files['word/document.xml'].decode('utf8')
txt = lambda b: ''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', b))
blocks = re.findall(r'<w:tbl>.*?</w:tbl>|<w:p[ >].*?</w:p>', x[x.index('<w:body>'):], re.S)

# Keterangan asli (bukan entri Daftar Gambar, yang berakhir dengan nomor halaman); gambarnya paragraf tepat di atasnya.
cap_i = next(i for i, b in enumerate(blocks) if txt(b).startswith('Gambar 19. Class Diagram Melakukan Checkout') and not re.search(r'\d$', txt(b)))
img = blocks[cap_i - 1]
assert '<w:drawing>' in img and '<a:blip/>' in img, 'blok gambar tidak seperti yang diharapkan'

png = open('docs/diagram/class-diagram-checkout.png', 'rb').read()
w, h = int.from_bytes(png[16:20], 'big'), int.from_bytes(png[20:24], 'big')
cx = 5753100
cy = round(cx * h / w)
new = img.replace('<a:blip/>', '<a:blip r:embed="rId901"/>')
new = re.sub(r'(<wp:extent cx=")\d+(" cy=")\d+(")', rf'\g<1>{cx}\g<2>{cy}\g<3>', new)
new = re.sub(r'(<a:ext cx=")\d+(" cy=")\d+(")', rf'\g<1>{cx}\g<2>{cy}\g<3>', new)
assert x.count(img) == 1
x = x.replace(img, new)
files['word/document.xml'] = x.encode('utf8')

rels = files['word/_rels/document.xml.rels'].decode('utf8')
assert 'rId901' not in rels
rels = rels.replace('</Relationships>', '<Relationship Id="rId901" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/class-diagram-checkout.png"/></Relationships>')
files['word/_rels/document.xml.rels'] = rels.encode('utf8')
files['word/media/class-diagram-checkout.png'] = png

import xml.dom.minidom
xml.dom.minidom.parseString(files['word/document.xml'])
tmp = path + '.tmp'
zo = zipfile.ZipFile(tmp, 'w', zipfile.ZIP_DEFLATED)
for it in infos:
    zo.writestr(it, files[it.filename])
zo.writestr('word/media/class-diagram-checkout.png', png)
zo.close()
shutil.move(tmp, path)
print('selesai:', path, f'(gambar {w}x{h}, tampil {cx}x{cy} EMU)')
