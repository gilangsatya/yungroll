# -*- coding: utf-8 -*-
"""Susun ulang tabel Use Case Deskripsi (13 fitur) menjadi satu tabel per fitur, gaya contoh teman."""
import copy, os, re, sys, zipfile
from lxml import etree
W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
NS = {'w': W}
def q(t): return '{%s}%s' % (W, t)
def X(s): return etree.fromstring(re.sub(r'^<([\w:]+)', r'<\1 xmlns:w="%s"' % W, s.strip(), count=1))
def esc(s): return s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
def txt(c): return ''.join(c.itertext())
def sty(c):
    s = c.find('w:pPr/w:pStyle', NS); return s.get(q('val')) if s is not None else ''

SRC, DST = sys.argv[1], sys.argv[2]
work = DST + '_dir'
import shutil
if os.path.exists(work): shutil.rmtree(work)
zipfile.ZipFile(SRC).extractall(work)
tree = etree.parse(os.path.join(work, 'word/document.xml'))
body = tree.getroot().find('w:body', NS)

ENG = ['Get a recommendation', 'Reset filter', 'Send request via WhatsApp', 'Chat WhatsApp', 'My orders', 'Gallery', 'Guide', 'Catalog']
ENG_RE = re.compile('(' + '|'.join(re.escape(e) for e in ENG) + ')')
FONT = '<w:rFonts w:ascii="Arial" w:eastAsia="Arial" w:hAnsi="Arial" w:cs="Arial"/>'

def runs(text, bold=False):
    out = ''
    for part in ENG_RE.split(text):
        if not part: continue
        it = '<w:i/><w:iCs/>' if ENG_RE.fullmatch(part) else ''
        b = '<w:b/><w:bCs/>' if bold else ''
        out += f'<w:r><w:rPr>{FONT}{b}{it}<w:color w:val="000000"/><w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr><w:t xml:space="preserve">{esc(part)}</w:t></w:r>'
    return out

def para(text, bold=False, keep=False):
    kn = '<w:keepNext/>' if keep else ''
    return f'<w:p><w:pPr>{kn}<w:keepLines/><w:spacing w:before="60" w:after="60" w:line="259" w:lineRule="auto"/><w:jc w:val="left"/></w:pPr>{runs(text, bold)}</w:p>'

def cell(width, texts, span=1, fill=None, bold=False):
    keep = fill is not None
    shd = f'<w:shd w:val="clear" w:color="auto" w:fill="{fill}"/>' if fill else ''
    gs = f'<w:gridSpan w:val="{span}"/>' if span > 1 else ''
    ps = ''.join(para(t, bold, keep) for t in (texts or ['']))
    return f'<w:tc><w:tcPr><w:tcW w:w="{width}" w:type="dxa"/>{gs}{shd}</w:tcPr>{ps}</w:tc>'

def row(cells, header=False):
    return f'<w:tr><w:trPr><w:cantSplit/></w:trPr>{"".join(cells)}</w:tr>'

BLUE = 'B4C6E7'
def cell_texts(tc):
    ps = [txt(p).strip() for p in tc.findall('w:p', NS)]
    return [p for p in ps if p] or ['']

idx = [i for i, c in enumerate(list(body)) if etree.QName(c).localname == 'p' and sty(c) == 'Heading3' and txt(c).startswith('Use Case Deskripsi Fitur')]
assert len(idx) == 13
# proses dari belakang agar indeks tetap valid
for i in reversed(idx):
    kids = list(body)
    k = i + 1
    block = []
    while k < len(kids) and not (etree.QName(kids[k]).localname == 'p' and sty(kids[k]).startswith('Heading')):
        block.append(kids[k]); k += 1
    caption = block[0]; assert sty(caption) == 'JudulTabel'
    rest = block[1:]
    info = next(c for c in rest if etree.QName(c).localname == 'tbl')
    info_rows = info.findall('w:tr', NS)[1:]  # buang header Atribut/Keterangan
    xml_rows = []
    for r in info_rows:
        tcs = r.findall('w:tc', NS)
        label = cell_texts(tcs[0])[0].replace('Pre-condition', 'Pre-Condition').replace('Post-condition', 'Post-Condition')
        vals = cell_texts(tcs[1])
        is_name = label == 'Nama Use Case'
        xml_rows.append(row([cell(2300, [label], bold=is_name), cell(7050, vals, span=2, bold=is_name)]))
    # alur-alur: judul (p tebal), tabel langkah, paragraf alternatif
    pos = rest.index(info) + 1
    title = None; steps = None
    for c in rest[pos:]:
        tag = etree.QName(c).localname
        t = txt(c).strip()
        if tag == 'p' and not t: continue
        if tag == 'p' and t.startswith('Alur alternatif'):
            alt = re.sub(r'^Alur alternatif\s*:?\s*', '', t)
            xml_rows.append(row([cell(9350, [title or ''], span=3, fill=BLUE, bold=True)]))
            xml_rows.append(row([cell(4675, ['Aktor'], span=2, fill=BLUE, bold=True), cell(4675, ['Aplikasi'], fill=BLUE, bold=True)]))
            for r in steps.findall('w:tr', NS)[1:]:
                tcs = r.findall('w:tc', NS)
                xml_rows.append(row([cell(4675, cell_texts(tcs[0]), span=2), cell(4675, cell_texts(tcs[1]))]))
            xml_rows.append(row([cell(2300, ['Alur alternatif :'], bold=True), cell(7050, [alt], span=2)]))
            title = steps = None
        elif tag == 'p':
            title = t
        elif tag == 'tbl':
            steps = c
    assert title is None and steps is None, 'sisa alur tanpa alternatif'
    bord = ''.join(f'<w:{s} w:val="single" w:sz="6" w:space="0" w:color="000000"/>' for s in ('top', 'left', 'bottom', 'right', 'insideH', 'insideV'))
    tbl = X(f'<w:tbl><w:tblPr><w:tblW w:w="9350" w:type="dxa"/><w:jc w:val="left"/><w:tblInd w:w="0" w:type="dxa"/><w:tblBorders>{bord}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblLook w:val="0400" w:firstRow="0" w:lastRow="0" w:firstColumn="0" w:lastColumn="0" w:noHBand="0" w:noVBand="1"/></w:tblPr><w:tblGrid><w:gridCol w:w="2300"/><w:gridCol w:w="2375"/><w:gridCol w:w="4675"/></w:tblGrid>{"".join(xml_rows)}</w:tbl>')
    spacer = X('<w:p><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:p>')
    for c in rest: body.remove(c)
    cap_idx = list(body).index(caption)
    body.insert(cap_idx + 1, tbl)
    body.insert(cap_idx + 2, spacer)
tree.write(os.path.join(work, 'word/document.xml'), xml_declaration=True, encoding='UTF-8', standalone=True)
if os.path.exists(DST): os.remove(DST)
with zipfile.ZipFile(DST, 'w', zipfile.ZIP_DEFLATED) as z:
    z.write(os.path.join(work, '[Content_Types].xml'), '[Content_Types].xml')
    for root, _, files in os.walk(work):
        for f in files:
            full = os.path.join(root, f); arc = os.path.relpath(full, work).replace(os.sep, '/')
            if arc != '[Content_Types].xml': z.write(full, arc)
print('ok', DST)
