# -*- coding: utf-8 -*-
"""SRS (35): format penulisan mengikuti SRS RPL (5) (contoh teman): teks deskriptif = PARAGRAF, daftar hanya untuk butir yang memang berupa daftar,
dan tanpa simbol bulat. Dikerjakan dari SRS (33) (sebelum konversi huruf):
- Paragraf deskriptif yang sebelumnya saya pecah menjadi poin dikembalikan menjadi paragraf (2.1, penjelasan ERD, intro dan penutup Class Diagram,
  notasi Sequence, catatan YGR-002, pengantar Ketentuan Data, pengantar Validasi).
- Daftar function di bawah class memakai nomor bersarang 'n.m' (seperti 2.1, 2.2 pada contoh teman).
- Butir ketentuan data per fitur memakai angka 1., 2., ... di bawah judul fitur berhuruf (seperti contoh teman). Kriteria AT-xx tanpa penanda tambahan.
Pakai: python srs35_gaya_teman.py <sumber.docx> <keluaran.docx>"""
import copy
import re
import sys
import docx
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

SRC, DST = sys.argv[1:3]
d = docx.Document(SRC)
W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
num = d.part.numbering_part.element
abst = {a.get(W + 'abstractNumId'): {l.get(W + 'ilvl'): (l.find(W + 'numFmt').get(W + 'val') if l.find(W + 'numFmt') is not None else '') for l in a.findall(W + 'lvl')} for a in num.findall(W + 'abstractNum')}
nmap = {n.get(W + 'numId'): n.find(W + 'abstractNumId').get(W + 'val') for n in num.findall(W + 'num')}


def txt(e):
    return ''.join(t.text or '' for t in e.iter(W + 't'))


def sty(e):
    s = e.find(W + 'pPr/' + W + 'pStyle')
    return s.get(W + 'val') if s is not None else ''


def left(e):
    i = e.find(W + 'pPr/' + W + 'ind')
    return int(i.get(qn('w:left'))) if i is not None and i.get(qn('w:left')) else 0


def is_bullet(e):
    if e.tag != W + 'p':
        return False
    n = e.find(W + 'pPr/' + W + 'numPr')
    return n is not None and abst[nmap[n.find(W + 'numId').get(W + 'val')]].get(n.find(W + 'ilvl').get(W + 'val')) == 'bullet'


def is_numbered_auto(e):
    if e.tag != W + 'p':
        return False
    n = e.find(W + 'pPr/' + W + 'numPr')
    return n is not None and abst[nmap[n.find(W + 'numId').get(W + 'val')]].get(n.find(W + 'ilvl').get(W + 'val')) == 'decimal'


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


# prototipe paragraf biasa (firstLine 450, rata kiri-kanan)
proto = next(e for e in d.element.body if e.tag == W + 'p' and txt(e).startswith('Gambar 16 memuat sebelas tabel'))


def new_par(text):
    el = copy.deepcopy(proto)
    set_text(el, text)
    return el


def sent(t):
    t = t.strip()
    return t if t.endswith(('.', ':', ';')) else t + '.'


def set_ind(p, l, hang):
    ppr = p.find(W + 'pPr')
    for x in ppr.findall(W + 'numPr'):
        ppr.remove(x)
    ind = ppr.find(W + 'ind')
    if ind is None:
        ind = OxmlElement('w:ind')
        jc = ppr.find(W + 'jc')
        (jc.addprevious(ind) if jc is not None else ppr.append(ind))
    for a in list(ind.attrib):
        del ind.attrib[a]
    ind.set(qn('w:left'), str(l)); ind.set(qn('w:hanging'), str(hang))


log = {'paragraf': 0, 'nm': 0, 'angka': 0}
body = list(d.element.body)

# ---------- blok butir bullet ----------
blocks, cur = [], []
for e in body:
    if is_bullet(e):
        cur.append(e)
    else:
        if cur:
            blocks.append(cur); cur = []
if cur:
    blocks.append(cur)

# ordinal kepala class (nomor otomatis) untuk penomoran bersarang n.m
head_ord = {}
ordv = 0
for e in body:
    if e.tag == W + 'p' and left(e) == 450 and re.match(r'^\d\. (Menentukan|Tentukan)', txt(e)):
        ordv = 0
    if e.tag == W + 'p' and is_numbered_auto(e) and left(e) == 1080:
        ordv += 1
    head_ord[id(e)] = ordv

PAR_STARTS = ('Pengguna terdiri dari Pengunjung', 'ERD dibuat dari sebelas tabel', 'Website YUNGROLL memiliki 13 fitur', 'Logika fitur disusun dulu sebelum menggambar Class Diagram.',
              'Panah dependency dari View dan Model', 'Ikon boundary untuk Class View', 'Setiap perubahan data melewati requireAdmin',
              'Ketentuan data disusun per fitur', 'Validasi dilakukan di frontend dan backend')

for blk in blocks:
    first = txt(blk[0])
    prev = blk[0].getprevious()
    prev_t = txt(prev) if prev is not None else ''
    if any(first.startswith(s) for s in PAR_STARTS):
        items = [txt(e) for e in blk]
        lead = ''
        if first.startswith('Ikon boundary') and prev_t.startswith('Notasi diagram'):
            # 'Notasi diagram:' + butir -> satu paragraf
            text = 'Notasi diagram: ' + '; '.join(x.rstrip('. ').strip() for x in items).replace('Ikon boundary', 'ikon boundary', 1) + '.'
            prev.addprevious(new_par(text)); prev.getparent().remove(prev)
        else:
            text = ' '.join(sent(x) for x in items)
            blk[0].addprevious(new_par(text))
        for e in blk:
            e.getparent().remove(e)
        log['paragraf'] += 1
    elif first.startswith('Entitas cameras memiliki'):
        items = [(txt(e), left(e)) for e in blk]
        a_txt, b_txt = [], []
        cur_list = a_txt
        for t, L in items:
            if t.startswith('Relasi pada Gambar 16'):
                cur_list = b_txt
            cur_list.append((t, L))
        para_a = ' '.join(sent(t) for t, _ in a_txt if not t.startswith('Gambar 16 memuat'))
        # paragraf B: relasi; butir 1440 digabung dalam kalimat
        parts = []
        subs = []
        for t, L in b_txt:
            if L >= 1300:
                subs.append(t.rstrip('. '))
            else:
                if subs:
                    parts[-1] = parts[-1] + ' ' + '; '.join(subs) + '.'
                    subs = []
                parts.append(sent(t) if not t.endswith(':') else t)
        if subs:
            parts[-1] = parts[-1] + ' ' + '; '.join(subs) + '.'
        blk[0].addprevious(new_par(para_a))
        blk[0].addprevious(new_par(' '.join(parts)))
        for e in blk:
            e.getparent().remove(e)
        log['paragraf'] += 2
    elif re.search(r'\) = |\(\) = ', first):
        # daftar function: n.m (n = nomor kepala class)
        k = 0
        parent = None
        # kepala = paragraf bernomor otomatis terdekat sebelum blok
        p = blk[0].getprevious()
        while p is not None and not (p.tag == W + 'p' and is_numbered_auto(p) and left(p) == 1080):
            p = p.getprevious()
        n = head_ord.get(id(p), 0) if p is not None else 0
        for e in blk:
            k += 1
            set_text(e, f'{n}.{k} {txt(e)}')
            set_ind(e, 1440, 540)
            log['nm'] += 1
    elif re.match(r'^[a-n]\. Fitur |^n\. Struktur', prev_t) or prev_t.startswith('a. Kriteria') or prev_t.startswith(('b. Kriteria', 'c. Kriteria')):
        k = 0
        for e in blk:
            k += 1
            t = txt(e)
            if t.startswith('AT-'):
                set_text(e, t)
                set_ind(e, 810, 360)
            else:
                set_text(e, f'{k}. {t}')
                set_ind(e, 810, 360)
            log['angka'] += 1
    # blok lain (jika ada) dibiarkan untuk diperiksa

# ---------- 2.1: butir bernomor 1-6 (hasil konversi sebelumnya) -> paragraf ----------
bl = list(d.element.body)
h21 = next(e for e in bl if e.tag == W + 'p' and sty(e) == 'Heading2' and txt(e) == 'Deskripsi Umum Produk atau Aplikasi')
i21 = bl.index(h21)
items = []
for e in bl[i21 + 1:]:
    if e.tag == W + 'p' and re.match(r'^\d\. ', txt(e)) and left(e) == 810:
        items.append(e)
    else:
        break
if items:
    texts = [re.sub(r'^\d\. ', '', txt(e)) for e in items]
    half = (len(texts) + 1) // 2
    items[0].addprevious(new_par(' '.join(sent(t) for t in texts[:half])))
    items[0].addprevious(new_par(' '.join(sent(t) for t in texts[half:])))
    for e in items:
        e.getparent().remove(e)
    log['paragraf'] += 2

d.save(DST)
print(log)
