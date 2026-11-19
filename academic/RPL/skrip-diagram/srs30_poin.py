# -*- coding: utf-8 -*-
"""SRS (30): paragraf deskriptif panjang diubah menjadi poin-poin (isi kalimat tidak diubah, hanya dipecah).
- Kalimat per paragraf -> satu poin (bullet), langkah berurutan -> bernomor.
- Daftar function pada logic class -> satu function per poin.
- Kriteria AT-xx -> satu poin per kriteria.
Pakai: python srs30_poin.py <sumber.docx> <keluaran.docx>"""
import copy
import re
import sys
import docx
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

SRC, DST = sys.argv[1:3]
d = docx.Document(SRC)
W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
BUL = '2'  # numId bullet yang sudah ada di numbering.xml
log = {'bullet': 0, 'nomor': 0, 'paragraf': 0}


def txt(e):
    return ''.join(t.text or '' for t in e.iter(W + 't'))


def sty(e):
    s = e.find(W + 'pPr/' + W + 'pStyle')
    return s.get(W + 'val') if s is not None else ''


def set_ind(ppr, left, hanging):
    for x in ppr.findall(W + 'ind'):
        ppr.remove(x)
    ind = OxmlElement('w:ind')
    ind.set(qn('w:left'), str(left))
    ind.set(qn('w:hanging'), str(hanging))
    jc = ppr.find(W + 'jc')
    (jc.addprevious(ind) if jc is not None else ppr.append(ind))


def mk(src, text, kind, left=810):
    """Salin paragraf sumber (huruf dan spasi sama), ganti teks dan indentasi. kind: 'bullet' | 'nomor' | 'plain'."""
    el = copy.deepcopy(src)
    runs = el.findall(W + 'r')
    for r in runs[1:]:
        el.remove(r)
    for x in list(el):
        if x.tag not in (W + 'pPr', W + 'r'):
            el.remove(x)
    r = el.find(W + 'r')
    for t in r.findall(W + 't'):
        r.remove(t)
    for x in list(r):
        if x.tag not in (W + 'rPr',):
            r.remove(x)
    t = OxmlElement('w:t')
    t.text = text
    t.set('{http://www.w3.org/XML/1998/namespace}space', 'preserve')
    r.append(t)
    ppr = el.find(W + 'pPr')
    for tag in ('numPr', 'keepNext'):
        for x in ppr.findall(W + tag):
            ppr.remove(x)
    if kind == 'bullet':
        np_ = OxmlElement('w:numPr')
        il = OxmlElement('w:ilvl'); il.set(qn('w:val'), '0')
        ni = OxmlElement('w:numId'); ni.set(qn('w:val'), BUL)
        np_.append(il); np_.append(ni)
        sp = ppr.find(W + 'spacing')
        (sp.addprevious(np_) if sp is not None else ppr.insert(0, np_))
        set_ind(ppr, left, 360)
    elif kind == 'nomor':
        set_ind(ppr, left, 360)
    else:
        for x in ppr.findall(W + 'ind'):
            ppr.remove(x)
        ind = OxmlElement('w:ind'); ind.set(qn('w:firstLine'), '450')
        jc = ppr.find(W + 'jc')
        (jc.addprevious(ind) if jc is not None else ppr.append(ind))
    return el


def sentences(t):
    return [s.strip() for s in re.split(r'(?<=\.)\s+(?=[A-Z])', t.strip()) if s.strip()]


def replace(p, pieces):
    """pieces: daftar (teks, kind, left). Paragraf asli diganti rangkaian paragraf baru."""
    prev = p
    for text, kind, left in pieces:
        el = mk(p, text, kind, left)
        prev.addnext(el)
        prev = el
        log['bullet' if kind == 'bullet' else 'nomor' if kind == 'nomor' else 'paragraf'] += 1
    p.getparent().remove(p)


body = list(d.element.body)
first_line = lambda e: e.find(W + 'pPr/' + W + 'ind') is not None and e.find(W + 'pPr/' + W + 'ind').get(qn('w:firstLine')) == '450'


def h_sent(p, lead=None):
    ss = sentences(txt(p))
    out = []
    if lead:
        out.append((lead, 'plain', 0))
    out += [(s, 'bullet', 810) for s in ss]
    replace(p, out)


def h_steps(p):
    t = txt(p)
    m = re.match(r'^(.*?:)\s*(\(1\).*?)\.\s+(.*)$', t, re.S)
    if not m:  # intro Class Diagram fitur lain tanpa daftar langkah
        return h_sent(p)
    lead, steps_txt, rest = m.group(1), m.group(2), m.group(3)
    steps = [s.strip(' ,;') for s in re.split(r'\s*\(\d\)\s*', steps_txt) if s.strip(' ,;')]
    out = [(lead, 'plain', 0)] + [(f'{i}. {s[0].upper() + s[1:]}.', 'nomor', 810) for i, s in enumerate(steps, 1)]
    out += [(s, 'bullet', 810) for s in sentences(rest)]
    replace(p, out)


def h_steps_notasi(p):  # 510: 8 langkah lalu kalimat 'Notasi: ...'
    t = txt(p)
    head, notasi = t.split(' Notasi: ', 1)
    m = re.match(r'^(.*?:)\s*(\(1\).*)$', head, re.S)
    lead, steps_txt = m.group(1), m.group(2).rstrip('.')
    steps = [s.strip(' ,;') for s in re.split(r'\s*\(\d\)\s*', steps_txt) if s.strip(' ,;')]
    items = [x.strip() for x in notasi.rstrip('.').split(';')]
    out = [(lead, 'plain', 0)] + [(f'{i}. {s[0].upper() + s[1:]}.', 'nomor', 810) for i, s in enumerate(steps, 1)]
    out += [('Notasi diagram:', 'plain', 0)] + [(it[0].upper() + it[1:] + '.', 'bullet', 810) for it in items]
    replace(p, out)


def h_relasi(p):
    t = txt(p)
    ss = sentences(t)
    out = []
    for s in ss:
        if s.startswith('Relasi 1 ke N yang ada:'):
            lead, lst = s.split(':', 1)
            items = [x.strip(' .') for x in re.split(r',\s*(?:dan\s+)?(?=(?:cameras|orders|visitors)\s)', lst.strip())]
            out.append((lead + ':', 'bullet', 810))
            out += [(it + '.', 'bullet', 1440) for it in items]
        else:
            out.append((s, 'bullet', 810))
    replace(p, out)


def h_class(p):
    t = txt(p)
    head, rest = t.split(': ', 1)
    if ' Function: ' in rest:
        variabel, funcs = rest.split(' Function: ', 1)
        first = f'{head}: {variabel}'
        lead2 = 'Function:'
    else:
        first, funcs, lead2 = f'{head}:', rest, None
    items = [x.strip(' .') for x in funcs.split('; ') if x.strip(' .')]
    prev = p
    # paragraf kepala: salin utuh dengan pPr asli (penanda daftar asli dipertahankan)
    head_el = copy.deepcopy(p)
    runs = head_el.findall(W + 'r')
    for r in runs[1:]:
        head_el.remove(r)
    r = head_el.find(W + 'r')
    for t_ in r.findall(W + 't'):
        r.remove(t_)
    tt = OxmlElement('w:t'); tt.text = first; tt.set('{http://www.w3.org/XML/1998/namespace}space', 'preserve'); r.append(tt)
    prev.addnext(head_el); prev = head_el
    if lead2:
        l2 = mk(p, lead2, 'plain');
        # 'Function:' sebagai baris kecil tanpa penanda, sejajar dengan kepala
        ppr = l2.find(W + 'pPr')
        for x in ppr.findall(W + 'ind'): ppr.remove(x)
        ind = OxmlElement('w:ind'); ind.set(qn('w:left'), '1080')
        jc = ppr.find(W + 'jc'); (jc.addprevious(ind) if jc is not None else ppr.append(ind))
        prev.addnext(l2); prev = l2
    for it in items:
        e2 = mk(p, it + '.', 'bullet', 1440)
        prev.addnext(e2); prev = e2
        log['bullet'] += 1
    p.getparent().remove(p)


def h_at(p):
    t = txt(p)
    items = [x.strip() for x in re.split(r'\s+(?=AT-\d+:)', t) if x.strip()]
    replace(p, [(x, 'bullet', 810) for x in items])


START_SENT = ['ERD dibuat dari sebelas tabel', 'Entitas cameras memiliki', 'Panah dependency dari View dan Model', 'Setiap perubahan data melewati requireAdmin']
CLASS_START = ['CameraModel (model): variabel', 'ApiRoutes (controller): api(req, env, ctx, path, url) = menerima', 'CameraForm (view): variabel', 'CheckoutModel (model): variabel', 'PaymentModel (model): variabel', 'CheckoutForm (view): variabel']

# daerah Bab 6 (Ketentuan Data dan Validasi)
h2 = [(i, txt(e)) for i, e in enumerate(body) if e.tag == W + 'p' and sty(e) == 'Heading2']
i_ket = next(i for i, t in h2 if t == 'Ketentuan Data')
i_val = next(i for i, t in h2 if t == 'Validasi')
n_total = len(body)

for i, e in enumerate(list(body)):
    if e.tag != W + 'p' or not txt(e).strip():
        continue
    t = txt(e)
    if sty(e) not in ('', 'Normal'):
        continue
    if t.startswith('YUNGROLL adalah bisnis penjualan kamera'):
        ss = sentences(t)
        replace(e, [(f'{k}. {s}', 'nomor', 810) for k, s in enumerate(ss, 1)])
        continue
    if t.startswith('Pengguna terdiri dari Pengunjung dan Admin'):
        h_sent(e)
    elif t.startswith('Relasi pada Gambar 16'):
        h_relasi(e)
    elif t.startswith('Logika fitur disusun dulu'):
        h_steps(e)
    elif t.startswith('Sequence diagram dibuat mengikuti 8 langkah'):
        h_steps_notasi(e)
    elif any(t.startswith(s) for s in START_SENT):
        h_sent(e)
    elif any(t.startswith(s) for s in CLASS_START):
        h_class(e)
    elif i_ket < i < n_total and first_line(e) and len(t.split()) >= 30 and len(sentences(t)) >= 2 and 'AT-' not in t[:6]:
        # isi Bab 6: Ketentuan Data (per fitur) dan butir Validasi yang berupa paragraf
        h_sent(e)
    elif t.startswith('AT-0') or t.startswith('AT-1'):
        h_at(e)

d.save(DST)
print(log)
