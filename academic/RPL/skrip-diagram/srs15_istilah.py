# -*- coding: utf-8 -*-
"""SRS (15): dari SRS (14) - istilah 'Arsip' untuk langkah publikasi diganti 'penyembunyian'
(sub-alur Tabel 14, kalimat Bab 3 dan 4.1, deskripsi admin), dan gambar Activity YGR-002 (Gambar 13) diganti PNG terbaru.
Pakai: python srs15_istilah.py <sumber.docx> <keluaran.docx> <png_gambar13>"""
import sys

import docx
from docx.oxml.ns import qn
from PIL import Image

SRC, DST, PNG = sys.argv[1:4]
d = docx.Document(SRC)


def paragraphs():
    seen = []
    cands = list(d.paragraphs)
    for t in d.tables:
        for r in t.rows:
            for c in r.cells:
                cands.extend(c.paragraphs)
    for p in cands:
        if any(x is p._p for x in seen):
            continue
        seen.append(p._p)
        yield p


def rep(p, old, new):
    if old not in p.text:
        return 0
    for r in p.runs:
        if old in r.text:
            r.text = r.text.replace(old, new)
            return 1
    p.runs[0].text = p.text.replace(old, new)
    for r in p.runs[1:]:
        r.text = ''
    return 1


REPL = [
    ('Menampilkan umpan balik pengarsipan.', 'Menampilkan umpan balik penyembunyian.'),
    ('Pengarsipan (menyembunyikan kamera dari katalog) hanya menonaktifkan publikasi',
     'Penyembunyian kamera (dari katalog publik) hanya menonaktifkan publikasi'),
    ('menangani rute produk, unggah foto, pengarsipan, dan penghapusan kamera.',
     'menangani rute produk, unggah foto, penyembunyian, dan penghapusan kamera.'),
    ('menambah, mengubah, mengarsipkan, dan memublikasikan kamera',
     'menambah, mengubah, menyembunyikan, dan memublikasikan kamera'),
]
log = {}
for old, new in REPL:
    log[old[:25]] = sum(rep(p, old, new) for p in paragraphs())
# judul sub-alur di Tabel 14
for p in paragraphs():
    if p.text.strip() == 'Arsipkan kamera':
        log['judul'] = rep(p, 'Arsipkan kamera', 'Sembunyikan kamera')

# gambar 13: ganti gambar pada paragraf tepat di atas keterangan 'Gambar 13.'
body = list(d.element.body)
for i, el in enumerate(body):
    if i == 0 or el.tag != qn('w:p'):
        continue
    t = ''.join(x.text or '' for x in el.iter(qn('w:t')))
    if not t.startswith('Gambar 13.'):
        continue
    prev = body[i - 1]
    blips = prev.xpath('.//a:blip')
    if not blips:
        continue
    rid, _ = d.part.get_or_add_image(PNG)
    blips[0].set(qn('r:embed'), rid)
    w, h = Image.open(PNG).size
    ext = prev.xpath('.//wp:extent')[0]
    ocx, ocy = int(ext.get('cx')), int(ext.get('cy'))
    sc = min(ocx / w, ocy / h)
    cx, cy = int(w * sc), int(h * sc)
    for e in prev.xpath('.//wp:extent | .//a:ext'):
        e.set('cx', str(cx)); e.set('cy', str(cy))
    log['gambar13'] = rid
d.save(DST)
print(log)
