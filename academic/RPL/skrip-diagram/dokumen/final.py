# -*- coding: utf-8 -*-
"""Perbaikan akhir SRS sesuai pola contoh dosen: gambar use case dan ERD, kalimat pengantar gambar,
keterangan gambar/tabel, komponen sequence, dan format Struktur Tabel."""
import copy, os, re, shutil, sys, zipfile
from lxml import etree
from PIL import Image

W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
WP = 'http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing'
A = 'http://schemas.openxmlformats.org/drawingml/2006/main'
RN = 'http://schemas.openxmlformats.org/package/2006/relationships'
NS = {'w': W, 'wp': WP, 'a': A}
q = lambda t: '{%s}%s' % (W, t)
SRC, DST, HERE = sys.argv[1:4]
work = DST + '_dir'
if os.path.exists(work):
    shutil.rmtree(work)
zipfile.ZipFile(SRC).extractall(work)
tree = etree.parse(work + '/word/document.xml')
body = tree.getroot().find('w:body', NS)
rp = work + '/word/_rels/document.xml.rels'
rels = etree.parse(rp)


def txt(c):
    return ''.join(t.text or '' for t in c.iter(q('t')))


def sty(c):
    s = c.find('w:pPr/w:pStyle', NS)
    return s.get(q('val')) if s is not None else ''


def is_p(c):
    return etree.QName(c).localname == 'p'


def has_drawing(c):
    return c.find('.//w:drawing', NS) is not None


def set_text(p, new):
    """Ganti seluruh teks paragraf; format run pertama dipertahankan."""
    runs = [r for r in p.findall('w:r', NS) if r.find('w:t', NS) is not None]
    first = runs[0]
    for r in runs[1:]:
        p.remove(r)
    for t in first.findall('w:t', NS)[1:]:
        first.remove(t)
    t = first.find('w:t', NS)
    t.text = new
    t.set('{http://www.w3.org/XML/1998/namespace}space', 'preserve')


def replace_in(p, old, new):
    full = txt(p)
    if old not in full:
        return False
    for r in p.iter(q('t')):
        if r.text and old in r.text:
            r.text = r.text.replace(old, new)
            return True
    set_text(p, full.replace(old, new))
    return True


def swap_image(dr, png, name):
    shutil.copy(png, f'{work}/word/media/{name}')
    rid = 'rId' + name.split('.')[0].replace('_', '')
    e = etree.SubElement(rels.getroot(), '{%s}Relationship' % RN)
    e.set('Id', rid)
    e.set('Type', 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image')
    e.set('Target', 'media/' + name)
    w, h = Image.open(png).size
    sc = min(5943600 / (w * 9525), 7800000 / (h * 9525))
    cx, cy = int(w * 9525 * sc), int(h * 9525 * sc)
    for ex in dr.iter('{%s}extent' % WP):
        ex.set('cx', str(cx)); ex.set('cy', str(cy))
    for ex in dr.iter('{%s}ext' % A):
        if ex.get('cx'):
            ex.set('cx', str(cx)); ex.set('cy', str(cy))
    for bl in dr.iter('{%s}blip' % A):
        bl.set('{%s}embed' % R, rid)


kids = list(body)
log = []

# --- template paragraf isi (dipakai untuk kalimat pengantar baru) ---
tmpl = next(c for c in kids if is_p(c) and txt(c).startswith('Use case diagram untuk pengguna Pengunjung'))


def new_para(text):
    p = copy.deepcopy(tmpl)
    set_text(p, text)
    return p


# --- 1. Gambar use case (Gambar 1 dan 2) ---
i = next(k for k, c in enumerate(kids) if is_p(c) and sty(c) == 'Heading2' and txt(c).strip() == 'Use Case Diagram')
drs = [c.find('.//w:drawing', NS) for c in kids[i:i + 12] if is_p(c) and has_drawing(c)][:2]
swap_image(drs[0], f'{HERE}/uc1.png', 'uc_pengunjung.png')
swap_image(drs[1], f'{HERE}/uc2.png', 'uc_admin.png')
log.append('use case diganti')

# --- 2. Gambar ERD tanpa kotak keterangan ---
i = next(k for k, c in enumerate(kids) if is_p(c) and sty(c) == 'Heading3' and txt(c).startswith('Entity Relationship Diagram'))
dr = next(c.find('.//w:drawing', NS) for c in kids[i:i + 8] if is_p(c) and has_drawing(c))
swap_image(dr, f'{HERE}/erd4.png', 'erd_final.png')
log.append('ERD diganti')

# --- 3. Kalimat penjelasan sesuai pola dosen ---
for c in kids:
    if not is_p(c):
        continue
    t = txt(c)
    if t.startswith('Activity diagram memakai dua swimlane'):
        replace_in(c, 'belah ketupat (decision dengan guard [Ya] dan [Tidak])', 'belah ketupat (decision dengan cabang Ya dan Tidak)')
    if t.startswith('ERD dibuat dari sebelas tabel'):
        replace_in(c, 'dan garis berlabel 1 dan N menunjukkan relasi satu ke banyak', 'dan garis berkaki gagak (crow’s foot) menunjukkan relasi satu ke banyak')
    if t.startswith('Gambar 1 menunjukkan use case Pengunjung'):
        set_text(c, 'Gambar 1 merupakan use case diagram untuk pengguna Pengunjung (P-001 sampai P-009). Pengunjung tidak wajib login untuk mengakses fitur; login Google bersifat opsional.')
    if t.startswith('Gambar 2 menunjukkan use case Admin YUNGROLL'):
        set_text(c, 'Gambar 2 merupakan use case diagram untuk pengguna Admin YUNGROLL. Admin YUNGROLL harus login (YGR-001) untuk mengakses fitur mengelola katalog dan stok kamera (YGR-002), memantau pesanan dan receipt (YGR-003), dan mengelola ulasan pembeli (YGR-004).')
    if t.startswith('Sequence diagram dibuat mengikuti 8 langkah'):
        replace_in(c, 'entity untuk Class Model dan Database', 'entity untuk Class Model, kotak persegi untuk Database')
    if t.startswith('Class Database (Entity):'):
        set_text(c, t.replace('Class Database (Entity):', 'Class Database/koneksi:'))

# kalimat jumlah atribut per entitas (pola contoh ERD dosen)
g16 = next(c for c in body if is_p(c) and txt(c).startswith('Gambar 16 memuat sebelas tabel'))
g16.addnext(new_para(
    'Entitas cameras memiliki 8 atribut biasa dan 1 atribut primary key. Entitas shipping_quotes memiliki 5 atribut biasa, '
    '1 atribut primary key, dan 1 atribut foreign key. Entitas orders memiliki 14 atribut biasa, 1 atribut primary key, '
    'dan 2 atribut foreign key. Entitas receipt_attempts memiliki 5 atribut biasa, 1 atribut primary key, dan 1 atribut '
    'foreign key. Entitas visitors memiliki 5 atribut biasa dan 1 atribut primary key. Entitas visitor_sessions memiliki '
    '2 atribut biasa, 1 atribut primary key, dan 1 atribut foreign key. Entitas reviews memiliki 8 atribut biasa dan '
    '1 atribut primary key. Entitas admin_sessions, rate_limits, quiz_config, dan hero_config masing-masing memiliki '
    '2 atribut biasa dan 1 atribut primary key.'))
log.append('kalimat atribut ERD')

# --- 4. Kalimat pengantar sebelum tiap gambar activity dan sequence ---
kids = list(body)
cnt = 0
for k, c in enumerate(kids):
    if not (is_p(c) and sty(c) == 'Heading3'):
        continue
    h = txt(c).strip()
    if not (h.startswith('Activity Diagram Fitur') or h.startswith('Sequence Diagram Fitur')):
        continue
    # cari paragraf gambar dan keterangan Gambar N sebelum heading berikutnya
    j = k + 1
    img = cap = None
    while j < len(kids) and not (is_p(kids[j]) and sty(kids[j]).startswith('Heading')):
        if img is None and is_p(kids[j]) and has_drawing(kids[j]):
            img = kids[j]
        if img is not None and cap is None and is_p(kids[j]) and re.match(r'Gambar \d+\.', txt(kids[j])):
            cap = kids[j]
        j += 1
    n = re.match(r'Gambar (\d+)\.', txt(cap)).group(1)
    fitur = h.split('Fitur', 1)[1].strip()
    jenis = 'Activity diagram' if h.startswith('Activity') else 'Sequence diagram'
    img.addprevious(new_para(f'{jenis} fitur {fitur} digambarkan pada Gambar {n} berikut.'))
    cnt += 1
log.append(f'kalimat pengantar gambar: {cnt}')

# --- 5. Keterangan gambar/tabel: tanpa titik akhir, tanpa tebal, tanpa tanda pisah ---
for c in body:
    if not is_p(c):
        continue
    t = txt(c)
    if re.match(r'(Gambar|Tabel) \d+\. ', t) and sty(c) in ('JudulGambar', 'JudulTabel'):
        for b in list(c.iter(q('b'))) + list(c.iter(q('bCs'))):
            b.getparent().remove(b)
        if t.endswith('.'):
            last = [r for r in c.iter(q('t')) if r.text][-1]
            last.text = last.text[:-1]
        replace_in(c, 'Use Case Deskripsi - ', 'Use Case Deskripsi ')

# --- 6. Struktur Tabel: label "Struktur Tabel x", baris nama tabel di dalam tabel, header tanpa warna ---
kids = list(body)
nst = 0
for k, c in enumerate(kids):
    if etree.QName(c).localname != 'tbl':
        continue
    rows = c.findall('w:tr', NS)
    if not rows or txt(rows[0].findall('w:tc', NS)[0]).strip() != 'Nama Kolom':
        continue
    label = kids[k - 1]
    name = txt(label).strip().replace('Tabel ', '', 1)
    set_text(label, 'Struktur Tabel ' + name)
    head = rows[0]
    for shd in head.iter(q('shd')):
        shd.getparent().remove(shd)
    title = copy.deepcopy(head)
    tcs = title.findall('w:tc', NS)
    for tc in tcs[1:]:
        title.remove(tc)
    tcpr = tcs[0].find('w:tcPr', NS)
    gs = etree.SubElement(tcpr, q('gridSpan'))
    gs.set(q('val'), str(len(tcs)))
    w = tcpr.find('w:tcW', NS)
    if w is not None:
        w.set(q('w'), str(sum(int(x.find('w:tcPr/w:tcW', NS).get(q('w'))) for x in tcs)))
    p = tcs[0].find('w:p', NS)
    set_text(p, name)
    for jc in p.iter(q('jc')):
        jc.set(q('val'), 'left')
    head.addprevious(title)
    nst += 1
log.append(f'struktur tabel: {nst}')

rels.write(rp, xml_declaration=True, encoding='UTF-8', standalone=True)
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
print('\n'.join(log))
