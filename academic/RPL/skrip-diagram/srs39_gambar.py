# -*- coding: utf-8 -*-
"""SRS (22): mengganti gambar Activity (3-15), ERD (16), Physical Model (17), Class (18-19), dan Sequence (20-24)
dengan hasil ekspor file draw.io terbaru. Gambar dicocokkan lewat teks keterangan 'Gambar N.' (gambar berada tepat di atas keterangan).
Ukuran kotak gambar lama dipertahankan (gambar baru diskalakan agar muat) supaya jumlah halaman dan tata letak tidak berubah.
Pakai: python srs22_swap.py <SRS_sumber.docx> <SRS_keluaran.docx> <folder_png>
Nama PNG: activity-<KODE>.png, erd16.png, erd17.png, cls18.png, cls19.png, seq20..seq24.png"""
import os, re, shutil, sys, zipfile
from lxml import etree

W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
WP = 'http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing'
A = 'http://schemas.openxmlformats.org/drawingml/2006/main'
RN = 'http://schemas.openxmlformats.org/package/2006/relationships'
NS = {'w': W, 'wp': WP, 'a': A}
SRC, DST, IMG = sys.argv[1:4]

PETA = {  # nomor gambar -> berkas PNG (tanpa Physical Model: ERD = Gambar 16, Class 17-18, Sequence 19-23)
    1: 'uc1.png', 2: 'uc2.png',
    **{n: f'activity-{k}.png' for n, k in zip(range(3, 16), ['P-001', 'P-002', 'P-003', 'P-004', 'P-005', 'P-006', 'P-007', 'P-008', 'P-009', 'YGR-001', 'YGR-002', 'YGR-003', 'YGR-004'])},
    16: 'erd16.png', 17: 'cls18.png', 18: 'cls19.png', 19: 'seq20.png', 20: 'seq21.png', 21: 'seq22.png', 22: 'seq23.png', 23: 'seq24.png',
}
from PIL import Image

work = DST + '_dir'
if os.path.exists(work):
    shutil.rmtree(work)
zipfile.ZipFile(SRC).extractall(work)
tree = etree.parse(work + '/word/document.xml')
body = tree.getroot().find('w:body', NS)
rp = work + '/word/_rels/document.xml.rels'
rels = etree.parse(rp)
kids = list(body)
txt = lambda c: ''.join(c.itertext())
done = 0
for i, c in enumerate(kids):
    # gambar = paragraf berisi drawing yang langsung diikuti paragraf 'JudulGambar'; nomor dibaca dari field SEQ ('ARABIC 7.')
    dr = c.find('.//w:drawing', NS)
    if dr is None or i + 1 >= len(kids):
        continue
    m = re.search(r'ARABIC (\d+)\.', txt(kids[i + 1]))
    if not m or int(m.group(1)) not in PETA:
        continue
    n = int(m.group(1))
    png = os.path.join(IMG, PETA[n])
    nama = f'srs22_g{n}.png'
    shutil.copy(png, f'{work}/word/media/{nama}')
    rid = f'rIdS22g{n}'
    e = etree.SubElement(rels.getroot(), '{%s}Relationship' % RN)
    e.set('Id', rid)
    e.set('Type', 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image')
    e.set('Target', 'media/' + nama)
    w, h = Image.open(png).size
    ext0 = next(dr.iter('{%s}extent' % WP))
    ocx, ocy = int(ext0.get('cx')), int(ext0.get('cy'))
    sc = min(ocx / w, ocy / h)  # muat di kotak lama
    cx, cy = int(w * sc), int(h * sc)
    for ex in dr.iter('{%s}extent' % WP):
        ex.set('cx', str(cx)); ex.set('cy', str(cy))
    for ex in dr.iter('{%s}ext' % A):
        if ex.get('cx'):
            ex.set('cx', str(cx)); ex.set('cy', str(cy))
    for bl in dr.iter('{%s}blip' % A):
        bl.set('{%s}embed' % R, rid)
    done += 1
rels.write(rp, xml_declaration=True, encoding='UTF-8', standalone=True)
tree.write(work + '/word/document.xml', xml_declaration=True, encoding='UTF-8', standalone=True)
if os.path.exists(DST):
    os.remove(DST)
with zipfile.ZipFile(DST, 'w', zipfile.ZIP_DEFLATED) as z:
    z.write(work + '/[Content_Types].xml', '[Content_Types].xml')
    for root, _, fs in os.walk(work):
        for f in fs:
            full = os.path.join(root, f)
            arc = os.path.relpath(full, work).replace(os.sep, '/')
            if arc != '[Content_Types].xml':
                z.write(full, arc)
shutil.rmtree(work)
print('gambar diganti:', done, '(harus 23)')
assert done == 23
