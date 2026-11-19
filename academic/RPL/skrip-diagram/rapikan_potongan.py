# -*- coding: utf-8 -*-
"""Merapikan pemotongan halaman TANPA mengubah teks: judul bab tidak terpisah dari isinya, keterangan gambar/tabel menempel pada gambar/tabelnya,
baris tabel tidak terbelah, tabel Use Case tidak terpecah antarhalaman, dan Daftar Tabel tidak tebal. Hanya properti tata letak (keepNext, cantSplit, bold).
Pakai: python rapikan_potongan.py <masuk.docx> <keluar.docx>"""
import re, sys, zipfile
from lxml import etree
SRC, OUT = sys.argv[1:3]
W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
q = lambda t: '{%s}%s' % (W, t)
z = zipfile.ZipFile(SRC)
root = etree.fromstring(z.read('word/document.xml'))
body = root.find(q('body'))
teks = lambda e: ''.join(t.text or '' for t in e.iter(q('t')))
n = {'keep': 0, 'cant': 0, 'bold': 0}

def keep(p):
    ppr = p.find(q('pPr'))
    if ppr is None:
        ppr = etree.Element(q('pPr')); p.insert(0, ppr)
    if ppr.find(q('keepNext')) is None:
        k = etree.Element(q('keepNext'))
        # keepNext harus sebelum elemen pPr lain agar sesuai urutan skema
        ps = ppr.find(q('pStyle'))
        (ps.addnext(k) if ps is not None else ppr.insert(0, k)); n['keep'] += 1

kids = list(body)
for i, e in enumerate(kids):
    if e.tag != q('p'):
        continue
    t = teks(e).strip()
    st = e.find(q('pPr') + '/' + q('pStyle'))
    sv = st.get(q('val')) if st is not None else ''
    if sv.startswith('Heading'):
        keep(e)
    if re.match(r'^Tabel \d+\. ', t) and not t.endswith(tuple('0123456789')) or re.match(r'^Tabel \d+\. [^.]*$', t) and i + 1 < len(kids) and kids[i + 1].tag == q('tbl'):
        keep(e)                                   # keterangan tabel menempel pada tabelnya
        if i > 0 and kids[i - 1].tag == q('p') and re.match(r'^Tabel \d+ ', teks(kids[i - 1]).strip()):
            keep(kids[i - 1])                    # kalimat pengantar menempel pada keterangan
    if re.match(r'^Gambar \d+\. ', t) and i > 0 and kids[i - 1].find('.//' + q('drawing')) is not None:
        keep(kids[i - 1])                         # gambar menempel pada keterangannya
for tbl in body.iter(q('tbl')):
    rows = tbl.findall(q('tr'))
    for r in rows:
        trpr = r.find(q('trPr'))
        if trpr is None:
            trpr = etree.Element(q('trPr')); r.insert(0, trpr) if r.find(q('tblPrEx')) is None else r.find(q('tblPrEx')).addnext(trpr)
        if trpr.find(q('cantSplit')) is None:
            trpr.insert(0, etree.Element(q('cantSplit'))); n['cant'] += 1
    first = teks(rows[0].findall(q('tc'))[0]).strip()
    if first == 'Nama Use Case':                  # tabel Use Case dijaga utuh pada satu halaman
        for r in rows[:-1]:
            for p in r.iter(q('p')):
                keep(p)
# Daftar Tabel (sdt kedua): tebal dimatikan agar sama dengan Daftar Gambar
sdts = list(body.findall(q('sdt')))
if len(sdts) > 1:
    for r in sdts[1].iter(q('r')):
        rpr = r.find(q('rPr'))
        if rpr is None:
            rpr = etree.Element(q('rPr')); r.insert(0, rpr)
        for tag in ('b', 'bCs'):
            x = rpr.find(q(tag))
            if x is None:
                x = etree.Element(q(tag)); rpr.insert(0, x)
            x.set(q('val'), '0')
        n['bold'] += 1
data = etree.tostring(root, xml_declaration=True, encoding='UTF-8', standalone=True)
with zipfile.ZipFile(OUT, 'w', zipfile.ZIP_DEFLATED) as o:
    for it in z.infolist():
        o.writestr(it, data if it.filename == 'word/document.xml' else z.read(it.filename))
print(n)
