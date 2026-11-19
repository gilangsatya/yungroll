# -*- coding: utf-8 -*-
"""SRS (33): struktur mengikuti Template SRS RPL SI 2026/2027 dan aturan dosen.
1. Teks judul disamakan dengan template: 'Use case Diagram', 'Use case Deskripsi', 'Use case deskripsi fitur ...',
   'Activity diagram fitur ...', 'Class Diagrams'.
2. Bab 5 Efficiency: Performance, Space, Security menjadi Heading 4 (seperti template).
3. Aturan dosen (rancangan database pilihan 2: ERD, Physical Model, DAN struktur tabel): ditambahkan satu tabel Struktur Tabel Database
   (dibangun dari migrations lewat gen_erd_drawio.T).
Pakai: python srs33_struktur.py <sumber.docx> <keluaran.docx>"""
import copy
import sys
import docx
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

sys.path.insert(0, 'C:/Users/gilan/Documents/YUNGROLL/YUNGROLL/academic/RPL/skrip-diagram/class-erd')
import gen_erd_drawio as G  # T = struktur tabel (nama kolom, tipe, key)

SRC, DST = sys.argv[1:3]
d = docx.Document(SRC)
W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'


def body():
    return list(d.element.body)


def txt(e):
    return ''.join(t.text or '' for t in e.iter(W + 't'))


def sty(e):
    s = e.find(W + 'pPr/' + W + 'pStyle')
    return s.get(W + 'val') if s is not None else ''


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


# ---- 1. teks judul sesuai template
ganti = [('Heading2', 'Use Case Diagram', 'Use case Diagram'), ('Heading2', 'Use Case Deskripsi', 'Use case Deskripsi'),
         ('Heading3', 'Class Diagram', 'Class Diagrams')]
n1 = 0
for e in body():
    if e.tag != W + 'p':
        continue
    t = txt(e)
    for st, a, b in ganti:
        if sty(e) == st and t == a:
            set_text(e, b); n1 += 1
    if sty(e) == 'Heading3' and t.startswith('Use Case Deskripsi Fitur '):
        set_text(e, t.replace('Use Case Deskripsi Fitur ', 'Use case deskripsi fitur ', 1)); n1 += 1
    if sty(e) == 'Heading3' and t.startswith('Activity Diagram Fitur '):
        set_text(e, t.replace('Activity Diagram Fitur ', 'Activity diagram fitur ', 1)); n1 += 1
print('judul diubah:', n1)

# ---- 2. Bab 5: Performance, Space, Security -> Heading 4
h4 = next(e for e in body() if e.tag == W + 'p' and sty(e) == 'Heading4')
n2 = 0
bl = body()
i5 = next(i for i, e in enumerate(bl) if e.tag == W + 'p' and sty(e) == 'Heading3' and txt(e) == 'Efficiency')
for e in bl[i5 + 1:i5 + 40]:
    if e.tag == W + 'p' and txt(e) in ('Performance', 'Space', 'Security'):
        new = copy.deepcopy(h4)
        set_text(new, txt(e))
        e.addprevious(new)
        e.getparent().remove(e)
        n2 += 1
print('heading 4 bab 5:', n2)

# ---- 3. tabel Struktur Tabel Database
anchor = next(e for e in body() if e.tag == W + 'p' and txt(e).startswith('Struktur setiap tabel, yaitu nama kolom'))
cap_t = next(e for e in body() if e.tag == W + 'p' and sty(e) == 'JudulTabel' and txt(e).startswith('Tabel 17.'))
ref_t = next(e for e in body() if e.tag == W + 'p' and txt(e).startswith('Pembagian peran Model, View, dan Controller'))
tbl_ref = next(e for e in body() if e.tag == W + 'tbl' and 'Peran' in txt(e)[:10])

set_text(anchor, 'Struktur kolom setiap tabel dirinci pada Tabel 17. Nilai Key diisi PK (primary key) atau FK (foreign key); kolom tanpa NOT NULL boleh kosong.')
# kalimat rujukan Tabel 17 (Pemetaan) menjadi Tabel 18
set_text(ref_t, txt(ref_t).replace('Tabel 17', 'Tabel 18'))
log_ref = txt(ref_t)

# keterangan tabel baru (salin keterangan Tabel 17 lama; field SEQ akan diperbarui Word)
cap_new = copy.deepcopy(cap_t)
anchor.addnext(cap_new)
for r in cap_new.findall('.//' + W + 't'):
    if 'Pemetaan' in (r.text or '') or 'Tabel' not in (r.text or ''):
        pass
# teks keterangan: ganti bagian judul setelah 'Tabel N. '
ts = [t for t in cap_new.iter(W + 't')]
joined = ''.join(t.text or '' for t in ts)
for t in ts:
    if 'Pemetaan File ke Model, View, dan Controller' in (t.text or ''):
        t.text = t.text.replace('Pemetaan File ke Model, View, dan Controller', 'Struktur Tabel Database')
assert 'Struktur Tabel Database' in txt(cap_new), joined


def cell(w, text, header=False, vmerge=None, center=False):
    tc = OxmlElement('w:tc')
    tcpr = OxmlElement('w:tcPr')
    tcw = OxmlElement('w:tcW'); tcw.set(qn('w:w'), str(w)); tcw.set(qn('w:type'), 'dxa'); tcpr.append(tcw)
    if vmerge:
        vm = OxmlElement('w:vMerge')
        if vmerge == 'restart':
            vm.set(qn('w:val'), 'restart')
        tcpr.append(vm)
    if header:
        shd = OxmlElement('w:shd'); shd.set(qn('w:val'), 'clear'); shd.set(qn('w:color'), 'auto'); shd.set(qn('w:fill'), 'C5E0B3'); tcpr.append(shd)
    va = OxmlElement('w:vAlign'); va.set(qn('w:val'), 'center'); tcpr.append(va)
    tc.append(tcpr)
    p = OxmlElement('w:p')
    ppr = OxmlElement('w:pPr')
    sp = OxmlElement('w:spacing'); sp.set(qn('w:after'), '0'); sp.set(qn('w:line'), '360'); sp.set(qn('w:lineRule'), 'auto'); ppr.append(sp)
    if header or center:
        jc = OxmlElement('w:jc'); jc.set(qn('w:val'), 'center'); ppr.append(jc)
    p.append(ppr)
    if text:
        r = OxmlElement('w:r')
        rpr = OxmlElement('w:rPr')
        f = OxmlElement('w:rFonts')
        for a in ('ascii', 'eastAsia', 'hAnsi', 'cs'):
            f.set(qn('w:' + a), 'Arial')
        rpr.append(f)
        if header:
            rpr.append(OxmlElement('w:b'))
        col = OxmlElement('w:color'); col.set(qn('w:val'), '000000'); rpr.append(col)
        for tag in ('w:sz', 'w:szCs'):
            s = OxmlElement(tag); s.set(qn('w:val'), '16'); rpr.append(s)
        r.append(rpr)
        t = OxmlElement('w:t'); t.text = text; t.set('{http://www.w3.org/XML/1998/namespace}space', 'preserve')
        r.append(t)
        p.append(r)
    tc.append(p)
    return tc


widths = [1900, 2400, 3290, 1400]  # jumlah 8990
tbl = OxmlElement('w:tbl')
tblpr = copy.deepcopy(tbl_ref.find(W + 'tblPr'))
for x in tblpr.findall(W + 'tblW'):
    x.set(qn('w:w'), '8990')
tbl.append(tblpr)
grid = OxmlElement('w:tblGrid')
for w in widths:
    gc = OxmlElement('w:gridCol'); gc.set(qn('w:w'), str(w)); grid.append(gc)
tbl.append(grid)


def row(cells, header=False, cant=True):
    tr = OxmlElement('w:tr')
    trpr = OxmlElement('w:trPr')
    if cant:
        trpr.append(OxmlElement('w:cantSplit'))
    if header:
        trpr.append(OxmlElement('w:tblHeader'))
    tr.append(trpr)
    for c in cells:
        tr.append(c)
    return tr


tbl.append(row([cell(widths[0], 'Tabel', True), cell(widths[1], 'Kolom', True), cell(widths[2], 'Tipe Data', True), cell(widths[3], 'Key', True)], header=True))
total = 0
for tname, cols in G.T.items():
    for i, (nm, tp, key) in enumerate(cols):
        tbl.append(row([cell(widths[0], tname if i == 0 else '', vmerge='restart' if i == 0 else 'cont'),
                        cell(widths[1], nm), cell(widths[2], tp), cell(widths[3], key, center=True)]))
        total += 1
cap_new.addnext(tbl)
print('baris kolom:', total, '| rujukan:', log_ref[:70])

d.save(DST)
print('selesai', DST)
