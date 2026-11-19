# -*- coding: utf-8 -*-
"""Menyelaraskan daftar fitur Konsep Project dengan SRS (39): nama fitur dan deskripsi diambil dari tabel Use Case Deskripsi SRS.
Pakai: python konsep_sinkron.py <konsep.docx> <srs.docx> <keluaran.docx>"""
import re, sys, docx
K, S, OUT = sys.argv[1:4]
srs = docx.Document(S)
ref = {}
for t in srs.tables:
    if t.rows[0].cells[0].text.strip() == 'Nama Use Case':
        d = {r.cells[0].text.strip(): r.cells[1].text.strip() for r in t.rows}
        m = re.match(r'^(.*) \(((?:P|YGR)-\d+)\)$', d['Nama Use Case'])
        ref[m.group(2)] = (m.group(1), d['Deskripsi'])
k = docx.Document(K)
n = 0
for p in k.paragraphs:
    m = re.match(r'^((?:P|YGR)-\d+) ', p.text)
    if m and m.group(1) in ref:
        nama, desk = ref[m.group(1)]
        baru = f'{m.group(1)} {nama}: {desk}'
        if baru != p.text:
            p.runs[0].text = baru
            for r in p.runs[1:]: r._r.getparent().remove(r._r)
            n += 1
k.save(OUT); print('diubah:', n, 'dari', len(ref))
