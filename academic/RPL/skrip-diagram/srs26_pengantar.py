# -*- coding: utf-8 -*-
"""SRS (26): aturan dosen 'jika memakai tabel, beri pengantar sebelum tabel dan caption di atas tabel'.
Tabel Use Case Deskripsi (Tabel 4-16) sebelumnya langsung berada di bawah judul fitur tanpa kalimat pengantar; kalimat pengantar disisipkan
tepat di atas caption. Pakai: python srs26_pengantar.py <sumber.docx> <keluaran.docx>"""
import copy, re, sys
import docx
from docx.text.paragraph import Paragraph

SRC, DST = sys.argv[1:3]
d = docx.Document(SRC)
W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
body = list(d.element.body)


def txt(e):
    return ''.join(t.text or '' for t in e.iter(W + 't'))


def sty(e):
    s = e.find(W + 'pPr/' + W + 'pStyle')
    return s.get(W + 'val') if s is not None else ''


# paragraf contoh pengantar (gaya Normal) dari Tabel 1
tmpl = next(e for e in body if e.tag == W + 'p' and txt(e).startswith('Tabel 1 berisi istilah'))
n_ok = 0
for i, e in enumerate(body):
    if e.tag != W + 'p' or sty(e) != 'JudulTabel':
        continue
    prev = body[i - 1]
    if prev.tag != W + 'p' or sty(prev) != 'Heading3' or 'Use Case Deskripsi Fitur' not in txt(prev):
        continue
    m = re.match(r'Tabel (\d+)\. Use Case Deskripsi (.+)', txt(e))
    assert m, txt(e)
    nomor, fitur = m.group(1), m.group(2)
    aktor = 'Admin YUNGROLL' if 'YGR-' in txt(prev) else 'Pengunjung'
    el = copy.deepcopy(tmpl)
    e.addprevious(el)
    p = Paragraph(el, d._body)
    p.runs[0].text = f'Tabel {nomor} menjabarkan langkah {aktor} dan respons Website pada fitur {fitur}, termasuk alur alternatifnya.'
    for r in p.runs[1:]:
        r._r.getparent().remove(r._r)
    n_ok += 1
d.save(DST)
print('pengantar disisipkan:', n_ok)
assert n_ok == 13
