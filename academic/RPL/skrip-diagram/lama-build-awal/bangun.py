# -*- coding: utf-8 -*-
"""Gabungkan isi SRS (ekspor docx dari doc editable) ke template resmi dosen.
Template dipakai utuh untuk sampul, daftar isi, header, gaya, dan penomoran; isi bab diganti."""
import copy, os, re, shutil, sys, zipfile
from lxml import etree

BASE = os.path.dirname(os.path.abspath(__file__))
TPL, EXP, OUT = (os.path.join(BASE, d) for d in ('tpl', 'exp', 'out'))
W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
WP = 'http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing'
A = 'http://schemas.openxmlformats.org/drawingml/2006/main'
NS = {'w': W, 'r': R, 'wp': WP, 'a': A}
NSDECL = ' '.join(f'xmlns:{k}="{v}"' for k, v in NS.items())


def q(tag):
    p, n = tag.split(':')
    return '{%s}%s' % (NS[p], n)


def X(xml):
    """Buat elemen dari potongan XML ber-prefix w:/r:."""
    return etree.fromstring(re.sub(r'^<([\w:]+)', r'<\1 ' + NSDECL, xml.strip(), count=1))


CAP0 = re.compile(r'^(Tabel|Gambar) \d+\. ')


def text_of(el):
    return ''.join(el.itertext())


# ---------- siapkan folder keluaran dari template ----------
if os.path.exists(OUT):
    shutil.rmtree(OUT)
shutil.copytree(TPL, OUT)

doc = etree.parse(os.path.join(OUT, 'word/document.xml'))
body = doc.getroot().find('w:body', NS)
kids = list(body)
sect = kids[-1]
assert etree.QName(sect).localname == 'sectPr'

# ---------- sampul ----------
def set_text(p, new):
    runs = p.findall('.//w:r', NS)
    ts = [t for r_ in runs for t in r_.findall('w:t', NS)]
    ts[0].text = new
    ts[0].set('{http://www.w3.org/XML/1998/namespace}space', 'preserve')
    for t in ts[1:]:
        t.text = ''


set_text(kids[2], 'YUNGROLL')
set_text(kids[5], '24.12.3207  Gilang Satya Kadarma')
for i in (6, 7, 8, 9):
    body.remove(kids[i])
kids[14].append(etree.fromstring('<w:r xmlns:w="%s"><w:br w:type="page"/></w:r>' % W))

# ---------- daftar isi, daftar tabel, daftar gambar ----------
toc_sdt = kids[17]
daftar_isi = kids[15]
page_break_p = kids[19]
for t in page_break_p.findall('.//w:t', NS):
    t.text = ''  # buang catatan instruksi template, pertahankan page break


def judul_daftar(teks):
    p = copy.deepcopy(daftar_isi)
    set_text(p, teks)
    return p


def field_daftar(instr, placeholder):
    return X(
        f'<w:p><w:pPr><w:spacing w:after="100"/></w:pPr>'
        f'<w:r><w:fldChar w:fldCharType="begin" w:dirty="true"/></w:r>'
        f'<w:r><w:instrText xml:space="preserve"> {instr} </w:instrText></w:r>'
        f'<w:r><w:fldChar w:fldCharType="separate"/></w:r>'
        f'<w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/></w:rPr><w:t>{placeholder}</w:t></w:r>'
        f'<w:r><w:fldChar w:fldCharType="end"/></w:r></w:p>'
    )


def page_break():
    return X('<w:p><w:r><w:br w:type="page"/></w:r></w:p>')


content = toc_sdt.find('w:sdtContent', NS)
for c in list(content):
    content.remove(c)
content.append(field_daftar('TOC \o "1-3" \h \z \u', 'Perbarui daftar (klik kanan, Update Field).'))
idx = list(body).index(toc_sdt)
new_blocks = [
    page_break(),
    judul_daftar('DAFTAR TABEL'),
    field_daftar('TOC \\h \\z \\t "Judul Tabel,1"', 'Perbarui daftar (klik kanan, Update Field).'),
    page_break(),
    judul_daftar('DAFTAR GAMBAR'),
    field_daftar('TOC \\h \\z \\t "Judul Gambar,1"', 'Perbarui daftar (klik kanan, Update Field).'),
]
for k, b in enumerate(new_blocks):
    body.insert(idx + 1 + k, b)

# ---------- riwayat revisi ----------
rev_tbl = kids[21]
rows = rev_tbl.findall('w:tr', NS)
head, tmpl_row = rows[0], rows[1]
for r_ in rows[1:]:
    rev_tbl.remove(r_)
REV = [
    ('Revisi 1', '26 Oktober 2026', 'Penyesuaian isi dengan template dan koreksi simbol akhir Activity Diagram.'),
    ('Revisi 2', '28 Oktober 2026', 'Pemindahan isi ke template resmi dosen; penyesuaian tujuan client, kategori pengguna, dan batasan produk.'),
    ('Revisi 3', '30 Oktober 2026', 'Penyelarasan kebutuhan katalog, checkout, admin, email receipt, data, keamanan, dan validasi dengan source v10.4.3; perapian istilah, aktor, dan tabel Use Case Deskripsi.'),
    ('Revisi 4', '31 Oktober 2026', 'Penyesuaian instruksi tugas: penamaan diagram, logika sebelum Class Diagram, dan ketentuan data.'),
    ('Revisi 5', '1 November 2026', 'Audit Use Case Deskripsi dan Activity Diagram terhadap source; seluruh diagram dibuat ulang; Class Diagram dibatasi pada satu fitur (YGR-002).'),
    ('Revisi 6', '2 November 2026', 'Penyelarasan dengan source: filter katalog, rental dan WhatsApp, kuis rekomendasi, tabel quiz_config; Class Diagram dipisah menurut peran (view, controller, model, database).'),
    ('Revisi 7', '3 November 2026', 'Bab 1 dan 2 sesuai instruksi (referensi gaya IEEE, kode fitur P dan YGR); fitur P-008 dan YGR-003 ditambahkan; Kebutuhan Fungsional dengan elemen antarmuka; spesifikasi hardware dan software; kunci stok, Midtrans Production, dan HTTPS.'),
    ('Revisi 8', '4 November 2026', 'Penyelarasan dengan contoh dosen: Batasan dan Bab 3 diringkas, Use Case Diagram per pengguna, Use Case Deskripsi sub-alur Aktor dan Sistem, Activity Diagram UML, ERD gaya tabel dengan Struktur Tabel, Class Diagram dependency, dan Sequence Diagram gaya BCE.'),
    ('Revisi 9', '5 November 2026', 'Penyelarasan dengan catatan revisi dosen (usability, security, ketentuan data seluruh fitur, Class dan Sequence Diagram); penambahan fitur P-009 Masuk dengan Google dan YGR-004 Mengelola Ulasan Pembeli pada seluruh bagian terkait.'),
    ('Revisi 10', '6 November 2026', 'Penambahan Physical Model ERD dan Class Diagram Checkout dan Status Pembayaran (P-005/P-006).'),
    ('Revisi 11', '8 November 2026', 'Penambahan Sequence Diagram YGR-002, Daftar Tabel dan Daftar Gambar, Kebutuhan Fungsional per halaman website, dan koreksi Batasan g.'),
    ('Revisi 12', '12 November 2026', 'Penyelarasan dengan instruksi dosen: nama fitur P-002 dan P-004, fitur foto hero (YGR-002), istilah Sesi, CSRF, Same-origin, dan Batas Percobaan; Use Case Diagram, Activity Diagram, Class Diagram, ERD (11 tabel), dan Sequence Diagram (5 diagram) sesuai notasi dosen.'),
]
for rev in REV:
    row = copy.deepcopy(tmpl_row)
    cells = row.findall('w:tc', NS)
    for c, val in zip(cells, list(rev) + ['Gilang Satya Kadarma']):
        set_text(c.find('w:p', NS), val)
        for p in c.findall('w:p', NS)[1:]:
            c.remove(p)
    rev_tbl.append(row)
# sel riwayat: rata kiri untuk kolom alasan agar terbaca
for row in rev_tbl.findall('w:tr', NS)[1:]:
    for c in row.findall('w:tc', NS):
        for jc in c.findall('.//w:pPr/w:jc', NS):
            jc.set(q('w:val'), 'left')

# ---------- buang isi template mulai dari "Pendahuluan" ----------
kids = list(body)
start = next(i for i, c in enumerate(kids) if etree.QName(c).localname == 'p' and text_of(c) == 'Pendahuluan')
# hapus juga paragraf kosong di antara riwayat dan page break (page break sebelum 'Pendahuluan' dipertahankan)
pb_idx = start - 1
assert kids[pb_idx].findall('.//w:br[@w:type="page"]', NS), 'page break sebelum Pendahuluan tidak ditemukan'
for c in kids[start:-1]:
    body.remove(c)
# rapikan baris kosong sisa antara riwayat revisi dan page break
for c in list(body):
    if c is rev_tbl:
        nxt = c.getnext()
        while nxt is not None and etree.QName(nxt).localname == 'p' and not text_of(nxt) and not nxt.findall('.//w:br', NS):
            n2 = nxt.getnext(); body.remove(nxt); nxt = n2
        break

# ---------- baca ekspor ----------
ex = etree.parse(os.path.join(EXP, 'word/document.xml'))
ebody = ex.getroot().find('w:body', NS)
echildren = [c for c in ebody if etree.QName(c).localname != 'sectPr']
# buang judul, tabel info kosong, dan baris tanggal
assert text_of(echildren[0]).startswith('Software Requirement Specification')
assert etree.QName(echildren[1]).localname == 'tbl'
echildren = echildren[3:]
_f = []
for _i, c in enumerate(echildren):
    prev = echildren[_i - 1] if _i else None
    if etree.QName(c).localname == 'p' and prev is not None and prev.find('.//w:drawing', NS) is not None and not CAP0.match(text_of(c)):
        continue
    _f.append(c)
echildren = _f

# relasi gambar ekspor
erels = etree.parse(os.path.join(EXP, 'word/_rels/document.xml.rels')).getroot()
img_target = {r_.get('Id'): r_.get('Target') for r_ in erels if r_.get('Type').endswith('/image')}
trels_path = os.path.join(OUT, 'word/_rels/document.xml.rels')
trels = etree.parse(trels_path)
os.makedirs(os.path.join(OUT, 'word/media'), exist_ok=True)
img_map = {}
for rid, tgt in img_target.items():
    new = 'rIdSrs' + rid[3:]
    shutil.copy(os.path.join(EXP, 'word', tgt), os.path.join(OUT, 'word/media', 'srs_' + os.path.basename(tgt)))
    e = etree.SubElement(trels.getroot(), '{http://schemas.openxmlformats.org/package/2006/relationships}Relationship')
    e.set('Id', new)
    e.set('Type', 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image')
    e.set('Target', 'media/srs_' + os.path.basename(tgt))
    img_map[rid] = new
trels.write(trels_path, xml_declaration=True, encoding='UTF-8', standalone=True)

ct_path = os.path.join(OUT, '[Content_Types].xml')
ct = open(ct_path, encoding='utf8').read()
if 'Extension="png"' not in ct:
    ct = ct.replace('<Default Extension="xml"', '<Default Extension="png" ContentType="image/png"/><Default Extension="xml"', 1)
open(ct_path, 'w', encoding='utf8').write(ct)

# ---------- penomoran daftar (gabungkan numbering ekspor) ----------
tn_path = os.path.join(OUT, 'word/numbering.xml')
tn = open(tn_path, encoding='utf8').read()
en = open(os.path.join(EXP, 'word/numbering.xml'), encoding='utf8').read()
abs_new, num_new = '', ''
for m in re.finditer(r'<w:abstractNum w:abstractNumId="(\d+)".*?</w:abstractNum>', en, re.S):
    blk = m.group(0).replace(f'w:abstractNumId="{m.group(1)}"', f'w:abstractNumId="{900 + int(m.group(1))}"', 1)
    blk = re.sub(r'<w:nsid [^>]*/>', '', blk)
    blk = re.sub(r'<w:tmpl [^>]*/>', '', blk)
    abs_new += blk
for m in re.finditer(r'<w:num w:numId="(\d+)"[^>]*>(.*?)</w:num>', en, re.S):
    inner = re.sub(r'<w:abstractNumId w:val="(\d+)"/>', lambda k: f'<w:abstractNumId w:val="{900 + int(k.group(1))}"/>', m.group(2))
    num_new += f'<w:num w:numId="{1000 + int(m.group(1))}">{inner}</w:num>'
first_num = tn.index('<w:num ')
tn = tn[:first_num] + abs_new + tn[first_num:]
end = tn.rindex('</w:numbering>')
mac = tn.find('<w:numIdMacAtCleanup')
ins = mac if mac != -1 else end
tn = tn[:ins] + num_new + tn[ins:]
open(tn_path, 'w', encoding='utf8').write(tn)

# cek level penomoran judul pada numId 2
m = re.search(r'<w:num w:numId="2"[^>]*><w:abstractNumId w:val="(\d+)"', tn)
ab = re.search(r'<w:abstractNum w:abstractNumId="%s".*?</w:abstractNum>' % m.group(1), tn, re.S).group(0)
print('lvlText judul:', re.findall(r'<w:lvlText w:val="([^"]*)"', ab)[:5])

# ---------- gaya baru untuk judul tabel dan gambar ----------
sp = os.path.join(OUT, 'word/styles.xml')
st = open(sp, encoding='utf8').read()
extra = (
    '<w:style w:type="paragraph" w:customStyle="1" w:styleId="JudulTabel"><w:name w:val="Judul Tabel"/><w:basedOn w:val="Normal"/><w:qFormat/></w:style>'
    '<w:style w:type="paragraph" w:customStyle="1" w:styleId="JudulGambar"><w:name w:val="Judul Gambar"/><w:basedOn w:val="Normal"/><w:qFormat/></w:style>'
)
st = st.replace('</w:styles>', extra + '</w:styles>')
open(sp, 'w', encoding='utf8').write(st)

# ---------- konversi isi ----------
ARIAL = '<w:rFonts w:ascii="Arial" w:eastAsia="Arial" w:hAnsi="Arial" w:cs="Arial"/>'
CAP = re.compile(r'^(Tabel|Gambar) \d+\. ')
BULLET_LIKE = re.compile(r'^([a-z]|\d+)\. ')
SUB_NON_HEADING = {'Performance', 'Space', 'Security'}
HEAD_NUM = re.compile(r'^\d+(\.\d+)*\.?\s+')
docpr = [0]


def style_of(p):
    s = p.find('w:pPr/w:pStyle', NS)
    return s.get(q('w:val')) if s is not None else None


def runs_of(p):
    return p.findall('.//w:r', NS)


def all_bold(p):
    rs = [r_ for r_ in runs_of(p) if r_.find('w:t', NS) is not None and (r_.find('w:t', NS).text or '').strip()]
    return bool(rs) and all(r_.find('w:rPr/w:b', NS) is not None for r_ in rs)


def fix_runs(p, size=None, bold=None, color_black=True):
    """Seragamkan huruf: Arial (kecuali font monospace), ukuran, dan pertahankan tebal/miring."""
    for r_ in runs_of(p):
        old = r_.find('w:rPr', NS)
        mono = None
        b = i = False
        if old is not None:
            f = old.find('w:rFonts', NS)
            if f is not None and 'Mono' in (f.get(q('w:ascii')) or '') or (f is not None and 'Consol' in (f.get(q('w:ascii')) or '')) or (f is not None and 'Courier' in (f.get(q('w:ascii')) or '')):
                mono = f.get(q('w:ascii'))
            b = old.find('w:b', NS) is not None
            i = old.find('w:i', NS) is not None
            r_.remove(old)
        rpr = etree.SubElement(r_, q('w:rPr'))
        r_.insert(0, rpr)
        fonts = etree.SubElement(rpr, q('w:rFonts'))
        face = mono or 'Arial'
        for a in ('ascii', 'eastAsia', 'hAnsi', 'cs'):
            fonts.set(q('w:' + a), face)
        if bold or (bold is None and b):
            etree.SubElement(rpr, q('w:b'))
        if i:
            etree.SubElement(rpr, q('w:i'))
        etree.SubElement(rpr, q('w:color')).set(q('w:val'), '000000')
        if size:
            etree.SubElement(rpr, q('w:sz')).set(q('w:val'), str(size))
            etree.SubElement(rpr, q('w:szCs')).set(q('w:val'), str(size))


def set_ppr(p, xml):
    old = p.find('w:pPr', NS)
    if old is not None:
        p.remove(old)
    p.insert(0, X(xml))


def convert_heading(p, level):
    txt = HEAD_NUM.sub('', text_of(p)).strip()
    for r_ in list(p):
        p.remove(r_)
    ind = {1: '<w:ind w:left="360"/>', 2: '<w:ind w:left="450" w:hanging="450"/>', 3: '<w:ind w:left="720" w:hanging="720"/>', 4: '<w:ind w:left="900" w:hanging="900"/>'}[level]
    p.append(X(
        f'<w:pPr><w:pStyle w:val="Heading{level}"/><w:numPr><w:ilvl w:val="{level - 1}"/><w:numId w:val="2"/></w:numPr>'
        f'<w:spacing w:before="{240 if level == 1 else 120}" w:after="0" w:line="360" w:lineRule="auto"/>{ind}'
        f'<w:rPr>{ARIAL}<w:color w:val="000000"/><w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr></w:pPr>'
    ))
    p.append(X(f'<w:r><w:rPr>{ARIAL}<w:color w:val="000000"/><w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr><w:t xml:space="preserve">{esc(txt)}</w:t></w:r>'))


def esc(s):
    return s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


def convert_image(p):
    dr = p.find('.//w:drawing', NS)
    ext = dr.find('.//wp:extent', NS)
    cx, cy = int(ext.get('cx')), int(ext.get('cy'))
    sc = min(1.0, 5943600 / cx, 8000000 / cy)
    cx2, cy2 = int(cx * sc), int(cy * sc)
    ext.set('cx', str(cx2)); ext.set('cy', str(cy2))
    for e in dr.iter('{%s}ext' % A):
        e.set('cx', str(cx2)); e.set('cy', str(cy2))
    docpr[0] += 1
    dp = dr.find('.//wp:docPr', NS)
    dp.set('id', str(docpr[0])); dp.set('name', f'Gambar {docpr[0]}')
    dp.attrib.pop('descr', None)
    for pn in dr.iter('{http://schemas.openxmlformats.org/drawingml/2006/picture}cNvPr'):
        pn.set('id', str(docpr[0])); pn.set('name', f'Gambar {docpr[0]}'); pn.attrib.pop('descr', None)
    for bl in dr.iter('{%s}blip' % A):
        k = bl.get(q('r:embed'))
        bl.set(q('r:embed'), img_map[k])
    set_ppr(p, '<w:pPr><w:keepNext/><w:spacing w:before="120" w:after="0"/><w:jc w:val="center"/></w:pPr>')


def convert_body_p(p, in_cell=False):
    """Paragraf non-judul di luar tabel."""
    t = text_of(p)
    num = p.find('w:pPr/w:numPr', NS)
    if p.find('.//w:drawing', NS) is not None:
        convert_image(p); return
    if CAP.match(t):
        is_tab = t.startswith('Tabel')
        kind = 'Tabel' if is_tab else 'Gambar'
        mnum = re.match(r'^(Tabel|Gambar) (\d+)\. (.*)$', t, re.S)
        num, rest = mnum.group(2), mnum.group(3)
        for r_ in list(p):
            p.remove(r_)
        rpr = f'<w:rPr>{ARIAL}<w:b/><w:color w:val="000000"/></w:rPr>'
        p.append(X(f'<w:pPr><w:pStyle w:val="{"JudulTabel" if is_tab else "JudulGambar"}"/>{"<w:keepNext/>" if is_tab else ""}<w:spacing w:before="120" w:after="120" w:line="360" w:lineRule="auto"/><w:jc w:val="center"/></w:pPr>'))
        p.append(X(f'<w:r>{rpr}<w:t xml:space="preserve">{kind} </w:t></w:r>'))
        p.append(X(f'<w:r>{rpr}<w:fldChar w:fldCharType="begin"/></w:r>'))
        p.append(X(f'<w:r>{rpr}<w:instrText xml:space="preserve"> SEQ {kind} \* ARABIC </w:instrText></w:r>'))
        p.append(X(f'<w:r>{rpr}<w:fldChar w:fldCharType="separate"/></w:r>'))
        p.append(X(f'<w:r>{rpr}<w:t>{num}</w:t></w:r>'))
        p.append(X(f'<w:r>{rpr}<w:fldChar w:fldCharType="end"/></w:r>'))
        p.append(X(f'<w:r>{rpr}<w:t xml:space="preserve">. {esc(rest)}</w:t></w:r>'))
        return
    if num is not None:
        oldid = int(num.find('w:numId', NS).get(q('w:val')))
        ilvl = num.find('w:ilvl', NS).get(q('w:val'))
        fix_runs(p)
        set_ppr(p, f'<w:pPr><w:numPr><w:ilvl w:val="{ilvl}"/><w:numId w:val="{1000 + oldid}"/></w:numPr><w:spacing w:after="0" w:line="360" w:lineRule="auto"/><w:ind w:left="1080" w:hanging="360"/><w:jc w:val="both"/></w:pPr>')
        return
    if not t.strip():
        set_ppr(p, '<w:pPr><w:spacing w:after="0"/></w:pPr>')
        return
    if all_bold(p) and len(t) < 160:
        fix_runs(p, bold=True)
        set_ppr(p, '<w:pPr><w:keepNext/><w:spacing w:before="120" w:after="0" w:line="360" w:lineRule="auto"/><w:ind w:left="450"/></w:pPr>')
        return
    fix_runs(p)
    if BULLET_LIKE.match(t):
        set_ppr(p, '<w:pPr><w:spacing w:after="0" w:line="360" w:lineRule="auto"/><w:ind w:left="810" w:hanging="360"/><w:jc w:val="both"/></w:pPr>')
    else:
        set_ppr(p, '<w:pPr><w:spacing w:after="0" w:line="360" w:lineRule="auto"/><w:ind w:firstLine="450"/><w:jc w:val="both"/></w:pPr>')


def convert_cell_p(p, header):
    num = p.find('w:pPr/w:numPr', NS)
    t = text_of(p)
    fix_runs(p, size=18, bold=True if header else None)
    jc = 'center' if header else 'left'
    if num is not None and not header:
        oldid = int(num.find('w:numId', NS).get(q('w:val')))
        set_ppr(p, f'<w:pPr><w:keepLines/><w:numPr><w:ilvl w:val="0"/><w:numId w:val="{1000 + oldid}"/></w:numPr><w:spacing w:before="20" w:after="20"/><w:ind w:left="340" w:hanging="340"/><w:jc w:val="left"/></w:pPr>')
    else:
        set_ppr(p, f'<w:pPr><w:keepLines/><w:spacing w:before="20" w:after="20"/><w:jc w:val="{jc}"/></w:pPr>')


def convert_table(tbl):
    grid = tbl.find('w:tblGrid', NS)
    n = len(grid.findall('w:gridCol', NS))
    widths = {2: [2300, 6700], 3: [2400, 3000, 3600], 4: [1800, 2400, 2400, 2400], 5: [1500, 1500, 1200, 1500, 3300]}.get(n)
    if n == 3:
        first = [text_of(c).strip() for c in tbl.find('w:tr', NS).findall('w:tc', NS)]
        widths = [2700, 3150, 3150] if first[0] in ('Kategori Pengguna', 'Nama Kolom') else [2400, 3000, 3600]
    if widths is None or sum(widths) != 9000:
        widths = [9000 // n] * n
    for old in list(tbl):
        if etree.QName(old).localname in ('tblPr', 'tblGrid'):
            tbl.remove(old)
    bord = ''.join(f'<w:{s} w:val="single" w:sz="6" w:space="0" w:color="000000"/>' for s in ('top', 'left', 'bottom', 'right', 'insideH', 'insideV'))
    tbl.insert(0, X(f'<w:tblPr><w:tblW w:w="9000" w:type="dxa"/><w:jc w:val="center"/><w:tblBorders>{bord}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblLook w:val="0400" w:firstRow="0" w:lastRow="0" w:firstColumn="0" w:lastColumn="0" w:noHBand="0" w:noVBand="1"/></w:tblPr>'))
    tbl.insert(1, X('<w:tblGrid>' + ''.join(f'<w:gridCol w:w="{w}"/>' for w in widths) + '</w:tblGrid>'))
    for ri, tr in enumerate(tbl.findall('w:tr', NS)):
        header = tr.find('w:trPr/w:tblHeader', NS) is not None
        old = tr.find('w:trPr', NS)
        if old is not None:
            tr.remove(old)
        tr.insert(0, X('<w:trPr><w:cantSplit/>' + ('<w:tblHeader/>' if header else '') + '</w:trPr>'))
        for ci, tc in enumerate(tr.findall('w:tc', NS)):
            oldp = tc.find('w:tcPr', NS)
            if oldp is not None:
                tc.remove(oldp)
            shd = '<w:shd w:val="clear" w:color="auto" w:fill="C5E0B3"/>' if header else ''
            tc.insert(0, X(f'<w:tcPr><w:tcW w:w="{widths[ci]}" w:type="dxa"/>{shd}<w:vAlign w:val="{"center" if header else "top"}"/></w:tcPr>'))
            for p in tc.findall('w:p', NS):
                convert_cell_p(p, header)
            if tc.find('w:p', NS) is None:
                tc.append(X('<w:p/>'))


# susun isi
out_blocks = []
for c in echildren:
    tag = etree.QName(c).localname
    c = copy.deepcopy(c)
    if tag == 'tbl':
        convert_table(c)
        out_blocks.append(c)
        # jarak setelah tabel
        out_blocks.append(X('<w:p><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:p>'))
        continue
    st_ = style_of(c)
    if st_ and st_.startswith('Heading'):
        lvl = int(st_[-1]) - 1  # H2 ekspor -> H1 template
        t = text_of(c).strip()
        if lvl >= 4 and t in SUB_NON_HEADING:
            fix_runs(c, bold=True)
            set_ppr(c, '<w:pPr><w:keepNext/><w:spacing w:before="120" w:after="0" w:line="360" w:lineRule="auto"/><w:ind w:left="450"/></w:pPr>')
            for r_ in runs_of(c):
                pass
        else:
            convert_heading(c, lvl)
        out_blocks.append(c)
        continue
    convert_body_p(c)
    out_blocks.append(c)

# page break sebelum tiap bab (H1) kecuali bab pertama (sudah ada page break)
final = []
seen_h1 = 0
for b in out_blocks:
    if etree.QName(b).localname == 'p' and style_of(b) == 'Heading1':
        seen_h1 += 1
        if seen_h1 > 1:
            b.find('w:pPr', NS).insert(1, X('<w:pageBreakBefore/>'))
    final.append(b)

pos = list(body).index(sect)
for k, b in enumerate(final):
    body.insert(pos + k, b)

doc.write(os.path.join(OUT, 'word/document.xml'), xml_declaration=True, encoding='UTF-8', standalone=True)

# metadata
cp = os.path.join(OUT, 'docProps/core.xml')
core = open(cp, encoding='utf8').read()
open(cp, 'w', encoding='utf8').write(core)

# ---------- kemas docx ----------
target = sys.argv[1] if len(sys.argv) > 1 else os.path.join(BASE, 'SRS_YUNGROLL_template.docx')
if os.path.exists(target):
    os.remove(target)
with zipfile.ZipFile(target, 'w', zipfile.ZIP_DEFLATED) as z:
    # [Content_Types].xml harus pertama
    z.write(os.path.join(OUT, '[Content_Types].xml'), '[Content_Types].xml')
    for root, _, files in os.walk(OUT):
        for f in files:
            full = os.path.join(root, f)
            arc = os.path.relpath(full, OUT).replace(os.sep, '/')
            if arc == '[Content_Types].xml':
                continue
            z.write(full, arc)
print('selesai', target, os.path.getsize(target), 'blok isi', len(final), 'gambar', docpr[0])
