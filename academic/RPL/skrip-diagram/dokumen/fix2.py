# -*- coding: utf-8 -*-
"""Perbaikan konsistensi isi SRS: nama tombol sesuai website, angka seragam, dan kalimat status pengujian dihapus
(SRS memuat kebutuhan, bukan laporan progres). Gambar activity yang teksnya diperbaiki ikut diganti."""
import os, shutil, sys, zipfile, json, re
from lxml import etree
from PIL import Image

W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
WP = 'http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing'
A = 'http://schemas.openxmlformats.org/drawingml/2006/main'
RN = 'http://schemas.openxmlformats.org/package/2006/relationships'
NS = {'w': W, 'wp': WP, 'a': A}
q = lambda t: '{%s}%s' % (W, t)
SRC, DST, ACT = sys.argv[1:4]
work = DST + '_dir'
if os.path.exists(work):
    shutil.rmtree(work)
zipfile.ZipFile(SRC).extractall(work)
tree = etree.parse(work + '/word/document.xml')
body = tree.getroot().find('w:body', NS)


def txt(c):
    return ''.join(t.text or '' for t in c.iter(q('t')))


def set_text(p, new):
    runs = [r for r in p.findall('w:r', NS) if r.find('w:t', NS) is not None]
    first = runs[0]
    for r in runs[1:]:
        p.remove(r)
    for t in first.findall('w:t', NS)[1:]:
        first.remove(t)
    t = first.find('w:t', NS)
    t.text = new
    t.set('{http://www.w3.org/XML/1998/namespace}space', 'preserve')


# (teks lama, teks baru): diganti di paragraf mana pun, termasuk sel tabel
GANTI = [
    ('menekan tombol Beli Sekarang', 'menekan tombol Beli unit ini'),
    ('1. Menekan tombol Bayar.', '1. Menekan tombol Bayar dengan Midtrans.'),
    ('1. Menekan tombol Masuk pada navigasi.', '1. Menekan ikon Masuk dengan Google pada navigasi.'),
    ('2. Mengisi password dan menekan tombol Masuk.', '2. Mengisi password dan menekan tombol Masuk ke dashboard.'),
    ('Pengunjung mengisi data pembeli dan menekan Bayar;', 'Pengunjung mengisi data pembeli dan menekan Bayar dengan Midtrans;'),
    ('Pengunjung menekan Bayar;', 'Pengunjung menekan Bayar dengan Midtrans;'),
    ('memilih foto, dan menekan Simpan;', 'memilih foto, dan menekan Simpan ke database;'),
    ('serta satu sampai enam foto hasil jepretan', 'serta maksimal enam foto hasil jepretan'),
    ('lima belas menit', '15 menit'),
    ('a. Bahasa antarmuka utama adalah Bahasa Indonesia (sebagian label navigasi dan tombol berbahasa Inggris).',
     'a. Halaman publik memakai label navigasi dan judul berbahasa Inggris; formulir checkout, pesan, dan dashboard admin berbahasa Indonesia.'),
    ('c. Pembayaran memakai Midtrans mode Production, hanya pada metode yang sudah aktif. Transaksi uang sungguhan belum diuji.',
     'c. Pembayaran memakai Midtrans: mode Sandbox untuk uji coba dan mode Production hanya pada metode pembayaran yang sudah aktif.'),
    ('i. Website berjalan di mode Midtrans Production dengan kunci Production di konfigurasi rahasia server.',
     'i. Mode Midtrans (Sandbox atau Production) beserta kuncinya diatur di konfigurasi rahasia server.'),
    ('AT-10. Setelah deployment HTTPS, dashboard diuji melalui Safari iPhone; perubahan tersimpan di D1, foto di R2, dan terlihat pada katalog publik. Belum diuji pada deployment.',
     'AT-10. Dashboard dapat dipakai melalui Safari iPhone pada versi HTTPS; perubahan tersimpan di D1, foto di R2, dan terlihat pada katalog publik.'),
    (' Diuji pada pengembangan lokal dan dengan tes otomatis; pengujian pada deployment belum dicatat.', ''),
    (' Belum dilakukan karena metode pembayaran Midtrans masih menunggu aktivasi.', ''),
    (' Login Google berhasil dicoba pemilik pada versi online; pengujian terstruktur belum dilakukan.', ''),
    ('dan garis berkaki gagak (crow’s foot) menunjukkan relasi satu ke banyak.',
     'dan garis berkaki gagak (crow’s foot) menunjukkan relasi satu ke banyak. Kolom photo pada tabel reviews (migration 0007_review_photo.sql) belum dipakai aplikasi sehingga tidak dimodelkan.'),
]
hit = {o: 0 for o, _ in GANTI}
for p in body.iter(q('p')):
    t = txt(p)
    new = t
    for o, n in GANTI:
        if o in new:
            new = new.replace(o, n)
            hit[o] += 1
    if new != t:
        set_text(p, new)
for o, n in hit.items():
    print(n, '|', o[:70])

# hapus paragraf laporan pemeriksaan source (bukan isi SRS)
for p in list(body):
    if etree.QName(p).localname == 'p' and txt(p).startswith('Pemeriksaan source per 5 November 2026'):
        body.remove(p)
        print('paragraf status dihapus')

# urutkan AT-10 sebelum AT-12 dalam kelompok a
ps = [p for p in body.iter(q('p'))]
at12 = next(p for p in ps if txt(p).startswith('AT-12.'))
at10 = next(p for p in ps if txt(p).startswith('AT-10.'))
li12 = at12.getparent() if etree.QName(at12.getparent()).localname != 'body' else at12
li10 = at10.getparent() if etree.QName(at10.getparent()).localname != 'body' else at10
li12.addprevious(li10)
print('AT-10 dipindah sebelum AT-12')

# ganti gambar activity P-005, P-009, YGR-001
rp = work + '/word/_rels/document.xml.rels'
rels = etree.parse(rp)
size = json.load(open(ACT + '/ukuran.json'))
kids = list(body)
for code in ('P-005', 'P-009', 'YGR-001'):
    i = next(k for k, c in enumerate(kids) if etree.QName(c).localname == 'p' and txt(c).startswith('Activity Diagram Fitur') and txt(c).strip().endswith(f'({code})'))
    dr = next(c.find('.//w:drawing', NS) for c in kids[i + 1:i + 5] if c.find('.//w:drawing', NS) is not None)
    name = f'act2_{code}.png'
    shutil.copy(f'{ACT}/activity-{code}.png', f'{work}/word/media/{name}')
    rid = 'rIdA2' + code.replace('-', '')
    e = etree.SubElement(rels.getroot(), '{%s}Relationship' % RN)
    e.set('Id', rid); e.set('Type', 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image'); e.set('Target', 'media/' + name)
    w, h = size[code]
    sc = min(5943600 / (w * 9525), 7600000 / (h * 9525))
    cx, cy = int(w * 9525 * sc), int(h * 9525 * sc)
    for ex in dr.iter('{%s}extent' % WP):
        ex.set('cx', str(cx)); ex.set('cy', str(cy))
    for ex in dr.iter('{%s}ext' % A):
        if ex.get('cx'):
            ex.set('cx', str(cx)); ex.set('cy', str(cy))
    for bl in dr.iter('{%s}blip' % A):
        bl.set('{%s}embed' % R, rid)
    print('gambar activity', code, 'diganti')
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
