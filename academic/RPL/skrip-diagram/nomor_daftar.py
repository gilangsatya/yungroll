# -*- coding: utf-8 -*-
"""Memperbarui HANYA nomor halaman pada Daftar Isi, Daftar Tabel, dan Daftar Gambar (blok sdt) sesuai hasil ekspor PDF.
Bagian dokumen lain disalin apa adanya (edit langsung di document.xml).
Pakai: python nomor_daftar.py <asli.docx> <asli.pdf> <keluaran.docx>"""
import re, sys, zipfile
from lxml import etree
import pymupdf as fitz
SRC, PDF, OUT = sys.argv[1:4]
W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
q = lambda t: '{%s}%s' % (W, t)
pages = [re.sub(r'\s+', ' ', p.get_text()) for p in fitz.open(PDF)]
z = zipfile.ZipFile(SRC)
root = etree.fromstring(z.read('word/document.xml'))
ubah = tak = 0
for sdt in root.iter(q('sdt')):
    for p in sdt.iter(q('p')):
        runs = [r for r in p.iter(q('r'))]
        teks = ''.join(t.text or '' for t in p.iter(q('t')))
        m = re.match(r'^(.*?)(\d+)\s*$', teks)
        if not (m and teks.strip()):
            continue
        judul = re.sub(r'\s+', ' ', m.group(1)).strip()
        nyata = next((i + 1 for i in range(6, len(pages)) if judul in pages[i]), None)
        if nyata is None:
            tak += 1; print('TIDAK DITEMUKAN:', judul[:60]); continue
        if nyata != int(m.group(2)):
            # nomor ada pada run terakhir yang berisi teks
            tr = [t for t in p.iter(q('t'))][-1]
            assert tr.text.strip() == m.group(2), (tr.text, m.group(2))
            tr.text = str(nyata); ubah += 1
data = etree.tostring(root, xml_declaration=True, encoding='UTF-8', standalone=True)
with zipfile.ZipFile(OUT, 'w', zipfile.ZIP_DEFLATED) as o:
    for it in z.infolist():
        o.writestr(it, data if it.filename == 'word/document.xml' else z.read(it.filename))
print('nomor diubah:', ubah, '| tidak ditemukan:', tak)
