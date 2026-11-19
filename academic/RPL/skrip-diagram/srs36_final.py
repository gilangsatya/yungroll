# -*- coding: utf-8 -*-
"""SRS (36): perapian akhir setelah pemeriksaan menyeluruh.
1. Butir kondisi alternatif ([true]/[false]) pada Rincian Pemetaan Sequence tidak lagi ikut penomoran langkah (4, 5, 6, ...);
   diberi huruf a., b. per kelompok alt, menjorok di bawah judul 'Kondisi Alternatif'.
2. Kalimat Notasi diagram: huruf kecil setelah titik koma.
3. Riwayat Revisi: nama penanggung jawab Revisi 3 disamakan ('Gilang' -> 'Gilang Satya Kadarma').
4. Sampul: spasi ganda antara NIM dan nama dihapus.
Pakai: python srs36_final.py <sumber.docx> <keluaran.docx>"""
import re
import sys
import docx
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

SRC, DST = sys.argv[1:3]
d = docx.Document(SRC)
W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
log = {}


def txt(e):
    return ''.join(t.text or '' for t in e.iter(W + 't'))


def set_text(p, text):
    runs = p.findall(W + 'r')
    r = runs[0]
    for x in runs[1:]:
        p.remove(x)
    for t in r.findall(W + 't'):
        r.remove(t)
    t = OxmlElement('w:t'); t.text = text
    t.set('{http://www.w3.org/XML/1998/namespace}space', 'preserve')
    r.append(t)


body = list(d.element.body)
# 1. butir alt
grp = 0
n = 0
for e in body:
    ok = e.tag == W + 'p' and e.find(W + 'pPr/' + W + 'numPr') is not None and txt(e).startswith('[')
    if ok:
        grp += 1
        label = chr(ord('a') + grp - 1) + '. '
        ppr = e.find(W + 'pPr')
        ppr.remove(ppr.find(W + 'numPr'))
        ind = ppr.find(W + 'ind')
        if ind is None:
            ind = OxmlElement('w:ind')
            jc = ppr.find(W + 'jc')
            (jc.addprevious(ind) if jc is not None else ppr.append(ind))
        for a in list(ind.attrib):
            del ind.attrib[a]
        ind.set(qn('w:left'), '1440'); ind.set(qn('w:hanging'), '360')
        set_text(e, label + txt(e))
        n += 1
    else:
        grp = 0
log['alt'] = n

# 2. Notasi diagram
for e in body:
    if e.tag == W + 'p' and txt(e).startswith('Notasi diagram:'):
        t = txt(e).replace('; Panah solid', '; panah solid').replace('; Kotak alt', '; kotak alt')
        set_text(e, t)
        log['notasi'] = 1

# 3 dan 4
for e in d.element.body.iter(W + 'p'):
    t = txt(e)
    if t.strip() == 'Gilang':
        for x in e.iter(W + 't'):
            if x.text and x.text.strip() == 'Gilang':
                x.text = 'Gilang Satya Kadarma'; log['nama'] = log.get('nama', 0) + 1
    if t.startswith('24.12.3207') and '  ' in t:
        for x in e.iter(W + 't'):
            if x.text and '  ' in x.text:
                x.text = re.sub(' {2,}', ' ', x.text); log['sampul'] = 1
d.save(DST)
print(log)
