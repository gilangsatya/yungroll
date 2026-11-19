# -*- coding: utf-8 -*-
"""SRS (14) tahap rapi: samakan format sub-alur Hapus kamera dengan blok Arsipkan (huruf dan tebal),
dan kunci paragraf gambar Activity P-005 dan YGR-002 dengan keterangannya (keepNext) supaya tidak terpisah antarhalaman.
Pakai: python srs14_rapi.py <sumber.docx> <keluaran.docx>"""
import copy
import sys

import docx
from docx.oxml.ns import qn

SRC, DST = sys.argv[1:3]
d = docx.Document(SRC)
tbl = next(t for t in d.tables
           if t.rows[0].cells[0].text.strip() == 'Nama Use Case'
           and 'Mengelola Katalog dan Stok Kamera' in t.rows[0].cells[1].text)
rows = tbl._tbl.tr_lst


def row_text(tr):
    return ''.join(t.text or '' for t in tr.iter(qn('w:t'))).strip()


# cari baris Hapus kamera (blok kedua setelah Arsipkan)
idx = [i for i, tr in enumerate(rows) if row_text(tr).startswith('Hapus kamera')]
assert idx, 'baris Hapus kamera tidak ditemukan'
h = idx[0]
ref = rows[h - 2]  # baris '1. Memilih Hapus...' sebagai referensi format (sama seperti step di Arsipkan)
ref_rpr = None
for r in ref.iter(qn('w:r')):
    rp = r.find(qn('w:rPr'))
    if rp is not None and r.find(qn('w:t')) is not None:
        ref_rpr = copy.deepcopy(rp)
        break

fixed = 0
for tr in rows[h:h + 5]:
    for r in tr.iter(qn('w:r')):
        t = r.find(qn('w:t'))
        if t is None or not (t.text or '').strip():
            continue
        if r.find(qn('w:rPr')) is None and ref_rpr is not None:
            r.insert(0, copy.deepcopy(ref_rpr))
            fixed += 1
# judul Hapus kamera dibuat tebal seperti judul Arsipkan kamera
title_tr = rows[h]
for r in title_tr.iter(qn('w:r')):
    rp = r.find(qn('w:rPr'))
    if rp is None:
        rp = r.makeelement(qn('w:rPr'), {})
        r.insert(0, rp)
    if rp.find(qn('w:b')) is None:
        rp.insert(0, rp.makeelement(qn('w:b'), {}))

# kunci gambar dengan keterangannya
kunci = 0
body = list(d.element.body)
for i, el in enumerate(body):
    if el.tag != qn('w:p') or i + 1 >= len(body):
        continue
    if el.xpath('.//w:drawing') and ''.join(t.text or '' for t in body[i + 1].iter(qn('w:t'))).startswith(('Gambar 7.', 'Gambar 13.')):
        ppr = el.find(qn('w:pPr'))
        if ppr is None:
            ppr = el.makeelement(qn('w:pPr'), {})
            el.insert(0, ppr)
        if ppr.find(qn('w:keepNext')) is None:
            ppr.insert(0, ppr.makeelement(qn('w:keepNext'), {}))
            kunci += 1
d.save(DST)
print({'rpr_diisi': fixed, 'judul_tebal': True, 'gambar_dikunci': kunci})
