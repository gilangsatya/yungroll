# -*- coding: utf-8 -*-
"""SRS (14): salinan dari SRS (12) daftar otomatis dengan semua perbaikan hari ini.
1. Teks: 11 penggantian sesuai D-062 (arsip/hapus, kuis, SHA-512, timeout, penahanan, AT-17) + kalimat submit(event).
2. Tabel Use Case YGR-002: sub-alur 'Hapus kamera' disalin dari blok 'Arsipkan kamera' (struktur sel sama).
3. Gambar Activity P-005 (Gambar 7) dan YGR-002 (Gambar 13) diganti PNG hasil ekspor terbaru.
Pakai: python srs14_final.py <sumber.docx> <keluaran.docx> <folder_png>"""
import copy
import sys

import docx
from docx.oxml.ns import qn
from PIL import Image

SRC, DST, IMG = sys.argv[1:4]
d = docx.Document(SRC)
log = {}


def paragraphs():
    # simpan elemen asli agar tidak dipakai ulang oleh Python; bandingkan dengan identitas (is), bukan id()
    seen = []
    cands = list(d.paragraphs)
    for t in d.tables:
        for r in t.rows:
            for c in r.cells:
                cands.extend(c.paragraphs)
    for p in cands:
        if any(x is p._p for x in seen):
            continue
        seen.append(p._p)
        yield p


def replace_in_par(p, old, new):
    if old not in p.text:
        return 0
    runs = p.runs
    for r in runs:
        if old in r.text:
            r.text = r.text.replace(old, new)
            return 1
    runs[0].text = p.text.replace(old, new, 1)
    for r in runs[1:]:
        r.text = ''
    return 1


REPL = [
    ("Website menampilkan pesan kegagalan, order tidak dibuat, dan pembayaran tidak dinyatakan berhasil",
     "Website menampilkan pesan kegagalan, order ditandai gagal, dan pembayaran tidak dinyatakan berhasil"),
    ("tombol Hapus untuk mengarsipkan kamera tanpa menghapus riwayatnya (YGR-002)",
     "tombol Hapus untuk menghapus kamera secara permanen dari database (YGR-002)"),
    ("filter status Ready, On hold, Sold, Draft, dan Arsip (YGR-002)",
     "filter status Ready, On hold, Sold, Draft (belum dipublikasikan), dan Arsip (kamera berstatus Sold) (YGR-002)"),
    ("Menonaktifkan publikasi (published = 0) tanpa menghapus record kamera.",
     "Menonaktifkan publikasi (published = 0) sehingga kamera berstatus Draft dan tidak tampil di katalog, tanpa menghapus record kamera."),
    ("menangani rute produk, unggah foto, dan pengarsipan.",
     "menangani rute produk, unggah foto, pengarsipan, dan penghapusan kamera."),
    ("Pengarsipan hanya menonaktifkan publikasi (published = 0).",
     "Pengarsipan (menyembunyikan kamera dari katalog) hanya menonaktifkan publikasi (published = 0) sehingga kamera berstatus Draft, sedangkan tombol Hapus menghapus kamera secara permanen."),
    ("Pengunjung mencari kamera berdasarkan kata kunci dan menyaring katalog berdasarkan merek, warna, atau rentang harga.",
     "Pengunjung mencari kamera berdasarkan kata kunci, menyaring katalog berdasarkan merek, warna, atau rentang harga, serta membuka kuis rekomendasi kamera."),
    ("serta mengelola foto, harga, deskripsi kondisi, dan status unit.",
     "serta mengelola foto, harga, deskripsi kondisi, status unit, foto kuis rekomendasi, dan foto hero Beranda."),
    ("dibandingkan dengan hash SHA-512 secara waktu-konstan saat login; nilainya tidak pernah ditampilkan.",
     "dibandingkan secara waktu-konstan saat login (kedua nilai di-hash dengan SHA-512 lebih dulu); password tidak disimpan di database dan nilainya tidak pernah ditampilkan."),
    ("Permintaan ke layanan luar dibatasi sekitar 14-15 detik di backend.",
     "Permintaan ke layanan luar dibatasi di backend: 15 detik untuk Biteship dan Midtrans, 14 detik untuk Resend, 10 detik untuk Google, dan 7 detik untuk verifikasi anti-bot."),
    ("Unit ditahan 15 menit untuk satu pembeli agar",
     "Unit ditahan 15 menit (ditambah toleransi 2 menit pada pemeriksaan di server) untuk satu pembeli agar"),
    ("AT-17: satu transaksi uang sungguhan bernilai kecil melalui metode yang sudah aktif menghasilkan status lunas, unit Sold, dan receipt terkirim.",
     "AT-17: pada mode Sandbox, pembayaran uji menghasilkan status lunas, unit Sold, dan receipt terkirim; satu transaksi uang sungguhan bernilai kecil dilakukan hanya setelah mode Production diaktifkan pemilik."),
]
for old, new in REPL:
    log[old[:28]] = sum(replace_in_par(p, old, new) for p in paragraphs())

# submit(event) setelah paragraf penjelasan dependency pada Class Diagram
SUB = (" Pada Class Diagram, submit(event) bukan nama function tersendiri di kode; "
       "ia adalah penangan event pengiriman formulir (addEventListener 'submit' di admin-panel.js).")
n = 0
for p in paragraphs():
    if p.text.startswith('Semua panah dependency menuju satu controller') and 'submit(event)' not in p.text:
        p.runs[-1].text = p.runs[-1].text + SUB
        n += 1
log['submit'] = n

# Tabel 14: sub-alur Hapus kamera
tbl = next(t for t in d.tables
           if t.rows[0].cells[0].text.strip() == 'Nama Use Case'
           and 'Mengelola Katalog dan Stok Kamera' in t.rows[0].cells[1].text)
rows = tbl._tbl.tr_lst
assert rows[19].xpath('string(.)').startswith('Arsipkan kamera'), 'baris 19 bukan Arsipkan'
assert rows[23].xpath('string(.)').startswith('Alur alternatif'), 'baris 23 bukan Alur alternatif'


def set_tc(tc, text):
    ps = tc.findall(qn('w:p'))
    for extra in ps[1:]:
        tc.remove(extra)
    p = ps[0]
    rs = p.findall(qn('w:r'))
    if rs:
        for extra in rs[1:]:
            p.remove(extra)
        t = rs[0].find(qn('w:t'))
        if t is None:
            t = rs[0].makeelement(qn('w:t'), {})
            rs[0].append(t)
        t.text = text
        t.set('{http://www.w3.org/XML/1998/namespace}space', 'preserve')
    else:
        r = p.makeelement(qn('w:r'), {})
        t = r.makeelement(qn('w:t'), {})
        t.text = text
        r.append(t)
        p.append(r)


copies = [copy.deepcopy(rows[i]) for i in (19, 20, 21, 22, 23)]
isi = [
    ['Hapus kamera'],
    ['Aktor', 'Website'],
    ['1. Memilih Hapus pada salah satu unit, lalu mengonfirmasi penghapusan.',
     '1. Menampilkan konfirmasi penghapusan permanen.'],
    ['2. Menekan OK pada konfirmasi.',
     '2. Menghapus record kamera dari D1; foto di R2 tidak ikut dihapus, lalu menampilkan umpan balik penghapusan.'],
    [None,
     'Jika konfirmasi dibatalkan maka data kamera tidak berubah; jika penghapusan gagal maka Website menampilkan pesan kegagalan dan kamera tetap ada.'],
]
last = rows[-1]
for tr, tx in zip(copies, isi):
    tcs = tr.findall(qn('w:tc'))
    if len(tx) == 1:
        set_tc(tcs[0], tx[0])
    else:
        for tc, t in zip(tcs, tx):
            if t is not None:
                set_tc(tc, t)
    last.addnext(tr)
    last = tr
log['tabel_baris_baru'] = len(copies)

# Gambar 7 dan 13: ganti gambar di paragraf tepat di atas keterangan
swap = {'Gambar 7. ': 'Gambar 7 - Activity P-005.png', 'Gambar 13. ': 'Gambar 13 - Activity YGR-002.png'}
body = list(d.element.body)
for i, el in enumerate(body):
    if el.tag != qn('w:p') or i == 0:
        continue
    txt = ''.join(t.text or '' for t in el.iter(qn('w:t')))
    for key, png in swap.items():
        if not txt.startswith(key):
            continue
        prev = body[i - 1]
        blips = prev.xpath('.//a:blip')
        if not blips:
            continue
        path = IMG + '/' + png
        rid, _ = d.part.get_or_add_image(path)
        blips[0].set(qn('r:embed'), rid)
        w, h = Image.open(path).size
        ext = prev.xpath('.//wp:extent')[0]
        ocx, ocy = int(ext.get('cx')), int(ext.get('cy'))
        sc = min(ocx / w, ocy / h)
        cx, cy = int(w * sc), int(h * sc)
        for e in prev.xpath('.//wp:extent'):
            e.set('cx', str(cx)); e.set('cy', str(cy))
        for e in prev.xpath('.//a:ext'):
            e.set('cx', str(cx)); e.set('cy', str(cy))
        log['gambar ' + key.strip()] = rid
d.save(DST)
print(log)
