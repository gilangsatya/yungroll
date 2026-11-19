# -*- coding: utf-8 -*-
"""Rapatkan tata letak: tinggi gambar dibatasi agar muat satu halaman bersama judulnya, gambar sequence dipindah
tepat setelah Komponen (pola contoh dosen), kalimat pengantar menempel ke gambarnya, spasi daftar isi dipadatkan,
dan paragraf kosong yang tidak perlu dibuang."""
import os, re, shutil, sys, zipfile
from lxml import etree

W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
WP = 'http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing'
A = 'http://schemas.openxmlformats.org/drawingml/2006/main'
NS = {'w': W, 'wp': WP, 'a': A}
q = lambda t: '{%s}%s' % (W, t)
SRC, DST = sys.argv[1:3]
work = DST + '_dir'
if os.path.exists(work):
    shutil.rmtree(work)
zipfile.ZipFile(SRC).extractall(work)
tree = etree.parse(work + '/word/document.xml')
body = tree.getroot().find('w:body', NS)
MAXH = 6770000  # sekitar 7,4 inci: gambar + judul + pengantar + keterangan muat satu halaman


def txt(c):
    return ''.join(t.text or '' for t in c.iter(q('t')))


def sty(c):
    s = c.find('w:pPr/w:pStyle', NS)
    return s.get(q('val')) if s is not None else ''


def is_p(c):
    return etree.QName(c).localname == 'p'


def has_draw(c):
    return c.find('.//w:drawing', NS) is not None


def keep_next(p):
    ppr = p.find('w:pPr', NS)
    if ppr is None:
        ppr = etree.SubElement(p, q('pPr')); p.insert(0, ppr)
    if ppr.find('w:keepNext', NS) is None:
        kn = etree.Element(q('keepNext'))
        st = ppr.find('w:pStyle', NS)
        if st is not None:
            st.addnext(kn)
        else:
            ppr.insert(0, kn)


# 1. batasi tinggi gambar
n_img = 0
for dr in body.iter('{%s}inline' % WP):
    ext = dr.find('wp:extent', NS)
    cx, cy = int(ext.get('cx')), int(ext.get('cy'))
    if cy > MAXH:
        sc = MAXH / cy
        cx2, cy2 = int(cx * sc), MAXH
        ext.set('cx', str(cx2)); ext.set('cy', str(cy2))
        for e in dr.iter('{%s}ext' % A):
            if e.get('cx'):
                e.set('cx', str(cx2)); e.set('cy', str(cy2))
        n_img += 1

# 2. gambar sequence dipindah ke setelah daftar Komponen; kalimat pengantar mengikuti pola dosen
kids = list(body)
n_seq = 0
for k, c in enumerate(kids):
    if not (is_p(c) and sty(c) == 'Heading3' and txt(c).startswith('Sequence Diagram Fitur')):
        continue
    j = k + 1
    rincian = intro = img = cap = None
    while j < len(kids) and not (is_p(kids[j]) and sty(kids[j]).startswith('Heading')):
        t = txt(kids[j]) if is_p(kids[j]) else ''
        if t.startswith('B. Rincian') and rincian is None:
            rincian = kids[j]
        if t.startswith('Sequence diagram fitur') and intro is None:
            intro = kids[j]
        if is_p(kids[j]) and has_draw(kids[j]) and img is None:
            img = kids[j]
        if img is not None and cap is None and re.match(r'Gambar \d+\.', t):
            cap = kids[j]
        j += 1
    if not (rincian is not None and intro is not None and img is not None and cap is not None):
        continue
    t = txt(intro).replace(' digambarkan pada Gambar', ' dapat digambarkan pada Gambar')
    runs = [r for r in intro.findall('w:r', NS) if r.find('w:t', NS) is not None]
    for r in runs[1:]:
        intro.remove(r)
    runs[0].find('w:t', NS).text = t
    for el in (intro, img, cap):
        rincian.addprevious(el)
    n_seq += 1

# 3. kalimat pengantar menempel ke gambar; paragraf gambar menempel ke keterangannya
n_keep = 0
for p in body.iter(q('p')):
    t = txt(p)
    if re.match(r'(Activity|Sequence|Use case) diagram ', t) and re.search(r'Gambar \d+', t):
        keep_next(p); n_keep += 1
    if has_draw(p):
        keep_next(p)

# 4. buang paragraf kosong tepat sebelum judul (bukan pemisah tabel)
n_del = 0
for c in list(body):
    if not is_p(c) or txt(c).strip() or has_draw(c) or c.find('.//w:fldChar', NS) is not None \
            or c.find('.//w:br', NS) is not None or c.find('.//w:sectPr', NS) is not None:
        continue
    prev, nxt = c.getprevious(), c.getnext()
    if prev is None or nxt is None or not is_p(prev):
        continue
    if is_p(nxt) and (sty(nxt).startswith('Heading') or (not txt(nxt).strip() and not has_draw(nxt) and nxt.find('.//w:fldChar', NS) is None)):
        body.remove(c); n_del += 1

# 5. padatkan spasi daftar isi/tabel/gambar
sp = work + '/word/styles.xml'
st = open(sp, encoding='utf8').read()
n_toc = 0
for sid in ('TOC1', 'TOC2', 'TOC3', 'toc1', 'toc2', 'toc3'):
    m = re.search(r'(<w:style [^>]*w:styleId="%s".*?</w:style>)' % sid, st, re.S)
    if not m:
        continue
    blk = m.group(1)
    nb = re.sub(r'<w:spacing [^>]*/>', '', blk)
    if '<w:pPr>' in nb:
        nb = nb.replace('<w:pPr>', '<w:pPr><w:spacing w:after="40" w:line="240" w:lineRule="auto"/>', 1)
    else:
        nb = nb.replace('</w:name>', '</w:name>', 1)
        nb = re.sub(r'(<w:name [^>]*/>)', r'\1<w:pPr><w:spacing w:after="40" w:line="240" w:lineRule="auto"/></w:pPr>', nb, count=1)
    st = st.replace(blk, nb)
    n_toc += 1
open(sp, 'w', encoding='utf8').write(st)
# paragraf daftar isi yang membawa spasi sendiri
for p in body.iter(q('p')):
    if sty(p).lower().startswith('toc'):
        for s in p.findall('w:pPr/w:spacing', NS):
            s.set(q('after'), '40'); s.set(q('line'), '240'); s.set(q('lineRule'), 'auto')

print(f'gambar dibatasi {n_img}, sequence dipindah {n_seq}, keepNext {n_keep}, paragraf kosong dibuang {n_del}, gaya TOC {n_toc}')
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
