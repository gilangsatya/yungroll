# -*- coding: utf-8 -*-
"""SRS (34): semua butir berlambang bulat (numbering bullet) diganti huruf 'a.' dan angka '1)' mengikuti gaya Template SRS dosen
(template memakai 'a.', 'b.' dan '1)', '2)'; tanpa simbol bulat).
Aturan: blok butir berurutan; level utama = huruf (a., b., ...); sub-level di bawah butir utama = angka (1), 2), ...);
blok yang hanya berisi sub-level (daftar function di bawah class) memakai huruf.
Pakai: python srs34_huruf.py <sumber.docx> <keluaran.docx>"""
import sys
import docx
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

SRC, DST = sys.argv[1:3]
d = docx.Document(SRC)
W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
num = d.part.numbering_part.element
abst = {}
for a in num.findall(W + 'abstractNum'):
    abst[a.get(W + 'abstractNumId')] = {l.get(W + 'ilvl'): (l.find(W + 'numFmt').get(W + 'val') if l.find(W + 'numFmt') is not None else '') for l in a.findall(W + 'lvl')}
nmap = {n.get(W + 'numId'): n.find(W + 'abstractNumId').get(W + 'val') for n in num.findall(W + 'num')}


def is_bullet(e):
    if e.tag != W + 'p':
        return False
    np_ = e.find(W + 'pPr/' + W + 'numPr')
    if np_ is None:
        return False
    fmt = abst[nmap[np_.find(W + 'numId').get(W + 'val')]].get(np_.find(W + 'ilvl').get(W + 'val'))
    return fmt == 'bullet'


def left(e):
    i = e.find(W + 'pPr/' + W + 'ind')
    return int(i.get(qn('w:left'))) if i is not None and i.get(qn('w:left')) else 0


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
blocks, cur = [], []
for e in body:
    if is_bullet(e):
        cur.append(e)
    else:
        if cur:
            blocks.append(cur); cur = []
if cur:
    blocks.append(cur)

import re
n = 0
for blk in blocks:
    has_main = any(left(e) <= 900 for e in blk)
    a = 0; b = 0
    # blok yang langsung mengikuti daftar bernomor ('1. ... 6.') melanjutkan nomor tersebut (7., 8., ...) agar tidak terbaca sebagai anak butir terakhir
    prev = blk[0].getprevious()
    lanjut = None
    if prev is not None and prev.tag == W + 'p':
        m = re.match(r'^(\d+)\. ', ''.join(t.text or '' for t in prev.iter(W + 't')))
        if m and left(prev) == 810:
            lanjut = int(m.group(1))
    for e in blk:
        L = left(e)
        txt = ''.join(t.text or '' for t in e.iter(W + 't'))
        if lanjut is not None and L <= 900:
            lanjut += 1
            label = f'{lanjut}. '
        elif L <= 900 or not has_main:
            a += 1; b = 0
            label = chr(ord('a') + (a - 1) % 26) + '. '
        else:
            b += 1
            label = f'{b}) '
        ppr = e.find(W + 'pPr')
        for x in ppr.findall(W + 'numPr'):
            ppr.remove(x)
        # tanpa penanda daftar otomatis, gantung (hanging) harus ditulis sendiri agar huruf/angka sejajar dengan butir bernomor lain
        ind = ppr.find(W + 'ind')
        if ind is None:
            ind = OxmlElement('w:ind')
            jc = ppr.find(W + 'jc')
            (jc.addprevious(ind) if jc is not None else ppr.append(ind))
        ind.set(qn('w:left'), str(L)); ind.set(qn('w:hanging'), '360')
        if ind.get(qn('w:firstLine')) is not None:
            del ind.attrib[qn('w:firstLine')]
        if txt.startswith('AT-'):
            label = ''  # butir kriteria sudah berkode AT-xx; tidak perlu huruf lagi
        set_text(e, label + txt)
        n += 1
d.save(DST)
print('butir diubah:', n, '| blok:', len(blocks))
