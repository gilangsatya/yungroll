# -*- coding: utf-8 -*-
"""Mengganti tiga daftar hasil ekspor Google Docs (Daftar Isi, Daftar Tabel, Daftar Gambar) dengan field TOC Word asli
(bertitik-titik dan bisa diperbarui lewat Update Field), memberi gaya JudulTabel/JudulGambar pada keterangan, dan menjadikan
'1. Pendahuluan' Heading 1 bernomor otomatis. Teks isi lain tidak diubah.
Pakai: python daftar_field_word.py <masuk.docx> <keluar.docx>"""
import re, sys, zipfile
from lxml import etree
SRC, OUT = sys.argv[1:3]
W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
q = lambda t: '{%s}%s' % (W, t)
XML = '{http://www.w3.org/XML/1998/namespace}space'
z = zipfile.ZipFile(SRC)
root = etree.fromstring(z.read('word/document.xml'))
body = root.find(q('body'))
teks = lambda e: ''.join(t.text or '' for t in e.iter(q('t')))

def sub(parent, tag, **at):
    e = etree.SubElement(parent, q(tag))
    for k, v in at.items():
        e.set(q(k), v)
    return e

def field_par(instr):
    """Satu paragraf berisi field TOC (isi awal diganti Word saat Update)."""
    p = etree.Element(q('p'))
    for kind in ('begin',):
        sub(sub(p, 'r'), 'fldChar', fldCharType=kind)
    it = sub(sub(p, 'r'), 'instrText'); it.text = ' %s ' % instr; it.set(XML, 'preserve')
    sub(sub(p, 'r'), 'fldChar', fldCharType='separate')
    t = sub(sub(p, 'r'), 't'); t.text = 'Klik kanan lalu Update Field'
    sub(sub(p, 'r'), 'fldChar', fldCharType='end')
    return p

# 1. Pendahuluan -> Heading 1 bernomor otomatis
kids = list(body)
for p in kids:
    if p.tag == q('p') and teks(p).strip() == '1. Pendahuluan':
        ppr = p.find(q('pPr'))
        for x in list(ppr):
            if x.tag in (q('pStyle'), q('keepNext'), q('numPr'), q('ind')):
                ppr.remove(x)
        pb = ppr.find(q('pageBreakBefore'))
        ps = etree.Element(q('pStyle')); ps.set(q('val'), 'Heading1')
        kn = etree.Element(q('keepNext'))
        npr = etree.Element(q('numPr')); sub(npr, 'ilvl', val='0'); sub(npr, 'numId', val='1')
        ind = etree.Element(q('ind')); ind.set(q('left'), '360'); ind.set(q('hanging'), '360')
        ppr.insert(0, ps); ps.addnext(kn)
        (pb if pb is not None else kn).addnext(npr) if pb is None else pb.addnext(npr)
        sp = ppr.find(q('spacing')); (sp.addnext(ind) if sp is not None else ppr.append(ind))
        r0 = p.findall(q('r'))[0]
        assert teks(r0).strip() == '1.'
        p.remove(r0)
        break
else:
    raise SystemExit('Pendahuluan tidak ditemukan')

# 2. gaya keterangan
kids = list(body)
nt = ng = 0
for i, e in enumerate(kids):
    if e.tag != q('p'):
        continue
    t = teks(e).strip()
    style = None
    if re.match(r'^Tabel \d+\. ', t) and i + 1 < len(kids) and kids[i + 1].tag == q('tbl'):
        style = 'JudulTabel'; nt += 1
    elif re.match(r'^Gambar \d+\. ', t) and i > 0 and kids[i - 1].find('.//' + q('drawing')) is not None:
        style = 'JudulGambar'; ng += 1
    if style:
        ppr = e.find(q('pPr'))
        if ppr is None:
            ppr = etree.Element(q('pPr')); e.insert(0, ppr)
        old = ppr.find(q('pStyle'))
        if old is not None:
            ppr.remove(old)
        ps = etree.Element(q('pStyle')); ps.set(q('val'), style); ppr.insert(0, ps)
assert (nt, ng) == (17, 23), (nt, ng)

# 3. tiga sdt -> field TOC
sdts = body.findall(q('sdt'))
assert len(sdts) == 3
for s, instr in zip(sdts, (r'TOC \o "1-4" \h \z \u', r'TOC \h \z \t "Judul Tabel;1"', r'TOC \h \z \t "Judul Gambar;1"')):
    s.addprevious(field_par(instr)); body.remove(s)

data = etree.tostring(root, xml_declaration=True, encoding='UTF-8', standalone=True)

# 4. gaya JudulTabel/JudulGambar (dipakai sebagai sumber daftar; tampilan sama dengan teks biasa)
st = etree.fromstring(z.read('word/styles.xml'))
for sid, nama in (('JudulTabel', 'Judul Tabel'), ('JudulGambar', 'Judul Gambar')):
    s = sub(st, 'style', type='paragraph', styleId=sid)
    sub(s, 'name', val=nama); sub(s, 'basedOn', val='Normal'); sub(s, 'qFormat')
styles = etree.tostring(st, xml_declaration=True, encoding='UTF-8', standalone=True)
with zipfile.ZipFile(OUT, 'w', zipfile.ZIP_DEFLATED) as o:
    for it in z.infolist():
        o.writestr(it, data if it.filename == 'word/document.xml' else styles if it.filename == 'word/styles.xml' else z.read(it.filename))
print('keterangan tabel', nt, 'gambar', ng)
