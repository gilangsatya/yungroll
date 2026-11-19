# -*- coding: utf-8 -*-
"""SRS (38): ERD memakai pilihan 1 dari aturan dosen (hanya ERD notasi Chen, 1 gambar); Physical Model (Gambar 17) dan tabel Struktur Tabel
dihapus karena tidak ada di Template SRS dosen dan tidak diminta soal UTS (soal: 'Entity Relationship Diagram dan class diagrams').
Penomoran gambar dan tabel setelahnya digeser (Gambar 18-24 -> 17-23, Tabel 18 -> 17); rujukan yang diketik manual ikut diperbarui.
Pakai: python srs38_tanpa_physical.py <sumber.docx> <keluaran.docx>"""
import re
import sys
import docx
from docx.oxml import OxmlElement

SRC, DST = sys.argv[1:3]
d = docx.Document(SRC)
W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'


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


body = list(d.element.body)
log = {}

# 1. paragraf pembuka ERD
p = next(e for e in body if e.tag == W + 'p' and txt(e).startswith('ERD dibuat dari sebelas tabel'))
set_text(p, 'ERD dibuat dari sebelas tabel pada migration 0001_schema.sql, 0003_quiz.sql, 0004_hero.sql, 0005_visitors.sql, dan 0006_reviews.sql. '
            'ERD digambarkan dengan notasi Chen (Gambar 16): persegi panjang adalah entitas (tabel), elips adalah atribut (kolom), dan belah ketupat adalah relasi; '
            '* menandai Primary Key (digarisbawahi), ** menandai Foreign Key, dan 1 serta N adalah kardinalitas. '
            'Kolom photo pada tabel reviews (migration 0007_review_photo.sql) belum dipakai website sehingga tidak dimodelkan.')

# 2. hapus Gambar 17 (gambar + keterangan), dua paragraf penjelasan, keterangan Tabel 17, dan tabelnya
cap17 = next(e for e in body if e.tag == W + 'p' and sty(e) == 'JudulGambar' and txt(e).startswith('Gambar 17.'))
i = body.index(cap17)
hapus = [body[i - 1], cap17]           # paragraf gambar + keterangan
assert body[i - 1].find('.//' + W + 'drawing') is not None
j = i + 1
while True:
    e = body[j]
    if e.tag == W + 'p' and sty(e) == 'JudulTabel' and txt(e).startswith('Tabel 17.'):
        hapus += [e, body[j + 1]]       # keterangan dan tabel
        assert body[j + 1].tag == W + 'tbl'
        break
    if e.tag == W + 'p' and sty(e).startswith('Heading'):
        raise SystemExit('Tabel 17 tidak ditemukan sebelum judul berikutnya')
    hapus.append(e)                     # paragraf penjelasan Gambar 17 dan pengantar tabel
    j += 1
for e in hapus:
    e.getparent().remove(e)
log['dihapus'] = len(hapus)

# 3. geser rujukan manual: Gambar 18-24 -> 17-23, Tabel 18 -> 17 (keterangan SEQ diperbarui oleh Word)
n = 0
for p in d.element.body.iter(W + 'p'):
    if sty(p) in ('JudulGambar', 'JudulTabel', 'TableofFigures') or sty(p).startswith('TOC'):
        continue
    for t in p.iter(W + 't'):
        old = t.text or ''
        def geser(m):
            a1 = int(m.group(1)); a1 = a1 - 1 if 18 <= a1 <= 24 else a1
            if m.group(2):
                a2 = int(m.group(2)); a2 = a2 - 1 if 18 <= a2 <= 24 else a2
                return f'Gambar {a1} sampai {a2}'
            return f'Gambar {a1}'
        new = re.sub(r'Gambar (\d+)(?: sampai (\d+))?', geser, old)
        new = new.replace('Tabel 18', 'Tabel 17')
        if new != old:
            t.text = new; n += 1
log['rujukan'] = n

# 4. Bab 6: rujukan struktur data
for p in d.element.body.iter(W + 'p'):
    for t in p.iter(W + 't'):
        if t.text and 'Entity Relationship Diagram dan Physical Model di Bab 4' in t.text:
            t.text = t.text.replace('Entity Relationship Diagram dan Physical Model di Bab 4', 'Entity Relationship Diagram di Bab 4'); log['bab6'] = 1

d.save(DST)
print(log)
