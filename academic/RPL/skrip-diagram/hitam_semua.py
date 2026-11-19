# -*- coding: utf-8 -*-
"""Menjadikan SEMUA elemen draw.io berwarna eksplisit: garis dan teks hitam (#000000), isi bentuk putih (#FFFFFF) atau tanpa isi.
Penyebab gambar 'hilang' di Word: warna bawaan draw.io (default/automatic) berubah menjadi putih saat draw.io memakai tema gelap,
sehingga garis dan teks putih di atas halaman Word putih tidak terlihat. Warna eksplisit tidak ikut berubah.
Pakai: python hitam_semua.py <file1.drawio> <file2.drawio> ... (ditulis ulang di tempat)"""
import re
import sys
import xml.etree.ElementTree as ET

HITAM, PUTIH = '#000000', '#FFFFFF'


def pecah(style):
    d = {}
    urut = []
    for part in style.split(';'):
        if not part:
            continue
        if '=' in part:
            k, v = part.split('=', 1)
        else:
            k, v = part, None
        if k not in d:
            urut.append(k)
        d[k] = v
    return d, urut


def gabung(d, urut):
    return ';'.join((k if d[k] is None else f'{k}={d[k]}') for k in urut) + ';'


def proses(path):
    tree = ET.parse(path)
    n = 0
    for c in tree.getroot().iter('mxCell'):
        st = c.get('style')
        if st is None:
            continue
        d, urut = pecah(st)

        def setv(k, v):
            if k not in d:
                urut.append(k)
            d[k] = v

        edge = c.get('edge') == '1'
        label_tepi = 'edgeLabel' in d
        teks_saja = (not edge) and (urut[0] == 'text' or label_tepi)
        if teks_saja:
            # teks dan label garis: tanpa garis tepi dan tanpa isi (jangan diberi bingkai)
            setv('strokeColor', 'none')
            setv('fillColor', 'none')
        else:
            if d.get('strokeColor') != 'none':
                setv('strokeColor', HITAM)
            if not edge and 'fillColor' not in d:
                setv('fillColor', 'none' if d.get('shape') == 'line' else PUTIH)
        setv('fontColor', HITAM)
        # warna isi lain selain hitam, putih, none, dan hijau header tabel dipertahankan; abu-abu diputihkan
        fc = d.get('fillColor')
        if fc and fc.lower() in ('#555555', '#cccccc', '#999999'):
            d['fillColor'] = PUTIH
        if edge:
            # label garis: latar tidak boleh mengikuti tema
            setv('labelBackgroundColor', 'none')
        c.set('style', gabung(d, urut))
        n += 1
    tree.write(path, encoding='utf-8', xml_declaration=False)
    return n


for f in sys.argv[1:]:
    print(f.split('/')[-1], proses(f), 'sel diproses')
