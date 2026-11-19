# -*- coding: utf-8 -*-
"""SRS (31): menyamakan format dengan Template SRS RPL SI 2026_2027 (4) dari dosen.
Perbedaan yang ditemukan dan disamakan:
1. Judul (Heading 1-4): spacing 'before' tambahan dihapus (template memakai nilai gaya bawaan).
2. Tabel: garis 0,5 pt (sz 4), indentasi tabel 360 (bukan rata tengah), lebar 8990 (Riwayat Revisi tetap 9350 tanpa indentasi),
   spasi paragraf sel after=0 dan line=360 (1,5), huruf 8 pt tetap, header hijau C5E0B3 tebal rata tengah.
3. Keterangan tabel: tebal, rata tengah, indent kiri 360, spasi 1,5.
Pakai: python srs31_template.py <sumber.docx> <keluaran.docx>"""
import copy, sys
import docx
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

SRC, DST = sys.argv[1:3]
d = docx.Document(SRC)
W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
log = {'judul': 0, 'tabel': 0, 'sel': 0, 'caption': 0}


def sty(p):
    x = p.find(W + 'pPr/' + W + 'pStyle')
    return x.get(W + 'val') if x is not None else ''


def txt(e):
    return ''.join(t.text or '' for t in e.iter(W + 't'))


# 1. judul bab: samakan spasi dengan template
for p in d.element.body.iter(W + 'p'):
    if sty(p) in ('Heading1', 'Heading2', 'Heading3', 'Heading4'):
        sp = p.find(W + 'pPr/' + W + 'spacing')
        if sp is not None and sp.get(qn('w:before')) is not None:
            del sp.attrib[qn('w:before')]
            log['judul'] += 1


def set_spacing_sel(p):
    ppr = p.find(W + 'pPr')
    if ppr is None:
        ppr = OxmlElement('w:pPr'); p.insert(0, ppr)
    sp = ppr.find(W + 'spacing')
    if sp is None:
        sp = OxmlElement('w:spacing')
        # urutan skema: spacing sebelum ind/jc/rPr
        nxt = next((x for x in ppr if x.tag in (W + 'ind', W + 'jc', W + 'rPr', W + 'contextualSpacing')), None)
        (nxt.addprevious(sp) if nxt is not None else ppr.append(sp))
    for a in list(sp.attrib):
        del sp.attrib[a]
    sp.set(qn('w:after'), '0')
    sp.set(qn('w:line'), '360')
    sp.set(qn('w:lineRule'), 'auto')


# 2. tabel
tables = [e for e in d.element.body if e.tag == W + 'tbl']
for ti, t in enumerate(tables):
    tp = t.find(W + 'tblPr')
    for tag in ('top', 'left', 'bottom', 'right', 'insideH', 'insideV'):
        b = tp.find(W + 'tblBorders/' + W + tag)
        if b is not None:
            b.set(qn('w:sz'), '4')
    riwayat = ti == 0 and 'Keterangan Revisi' in txt(t)
    if not riwayat:
        for x in tp.findall(W + 'jc'):
            tp.remove(x)
        for x in tp.findall(W + 'tblInd'):
            tp.remove(x)
        ind = OxmlElement('w:tblInd'); ind.set(qn('w:w'), '360'); ind.set(qn('w:type'), 'dxa')
        tw = tp.find(W + 'tblW')
        tw.addnext(ind)
        grid = t.find(W + 'tblGrid')
        cols = grid.findall(W + 'gridCol')
        total = sum(int(c.get(qn('w:w'))) for c in cols)
        f = 8990 / total
        for c in cols:
            c.set(qn('w:w'), str(round(int(c.get(qn('w:w'))) * f)))
        tw.set(qn('w:w'), '8990'); tw.set(qn('w:type'), 'dxa')
        for tc in t.iter(W + 'tcW'):
            tc.set(qn('w:w'), str(round(int(tc.get(qn('w:w'))) * f)))
    for p in t.iter(W + 'p'):
        set_spacing_sel(p)
        log['sel'] += 1
    log['tabel'] += 1

# 3. keterangan tabel (JudulTabel): tebal, rata tengah, indent 360
for p in d.element.body.iter(W + 'p'):
    if sty(p) != 'JudulTabel' or not txt(p).startswith('Tabel'):
        continue
    ppr = p.find(W + 'pPr')
    for tag in ('ind', 'jc', 'spacing'):
        for x in ppr.findall(W + tag):
            ppr.remove(x)
    sp = OxmlElement('w:spacing'); sp.set(qn('w:line'), '360'); sp.set(qn('w:lineRule'), 'auto')
    ind = OxmlElement('w:ind'); ind.set(qn('w:left'), '360')
    jc = OxmlElement('w:jc'); jc.set(qn('w:val'), 'center')
    anchor = ppr.find(W + 'rPr')
    for el in (sp, ind, jc):
        (anchor.addprevious(el) if anchor is not None else ppr.append(el))
    for r in p.iter(W + 'r'):
        rpr = r.find(W + 'rPr')
        if rpr is None:
            rpr = OxmlElement('w:rPr'); r.insert(0, rpr)
        if rpr.find(W + 'b') is None:
            b = OxmlElement('w:b')
            fonts = rpr.find(W + 'rFonts')
            (fonts.addnext(b) if fonts is not None else rpr.insert(0, b))
    log['caption'] += 1

d.save(DST)
print(log)
