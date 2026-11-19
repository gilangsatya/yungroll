# -*- coding: utf-8 -*-
"""Perbaikan urutan logika decision pada spec_uc.json (dijalankan setelah uc2spec.py).
P-006 / YGR-003: cek duplikat sebelum kirim, cek hasil Resend sesudah kirim.
YGR-001: pemeriksaan sesi dipindah ke setelah dashboard terbuka (sesi baru ada setelah login berhasil)."""
import json
s = json.load(open('spec_uc.json', encoding='utf8'))
F = {f['code']: f for f in s['features']}

def setf(code, nodes, edges):
    F[code]['activity']['nodes'] = nodes
    F[code]['activity']['edges'] = edges

# ---- P-006
setf('P-006', [
    ['a1', 'A', 'Menekan tombol Periksa status pembayaran setelah transaksi dibuat', 'new'],
    ['s2', 'S', 'Mengambil status dan nominal transaksi dari Midtrans', 'same'],
    ['d6', 'S', 'Status pembayaran sudah lunas?', 'new', 'dec'],
    ['e7', 'T', 'Tidak mengirim receipt dan menampilkan status dari Midtrans', 'same'],
    ['s3', 'S', 'Memperbarui order dan mengubah status unit menjadi Sold', 'new'],
    ['d10', 'S', 'Receipt belum pernah accepted untuk email yang sama?', 'new', 'dec'],
    ['e11', 'T', 'Mencegah pengiriman duplikat (accepted bukan bukti email masuk Inbox)', 'same'],
    ['s4', 'S', 'Mengirim receipt melalui Resend', 'new'],
    ['d8', 'S', 'Resend berhasil dan konfigurasi email siap?', 'new', 'dec'],
    ['e9', 'T', 'Mencatat status failed atau not_sent beserta pesan tindak lanjut', 'same'],
    ['s5', 'S', 'Menampilkan status pembayaran dan status receipt secara terpisah', 'new'],
], [['st', 'a1'], ['a1', 's2'], ['s2', 'd6'], ['d6', 'e7', 'Tidak'], ['e7', 'en'], ['d6', 's3', 'Ya'], ['s3', 'd10'],
    ['d10', 'e11', 'Tidak'], ['e11', 'en'], ['d10', 's4', 'Ya'], ['s4', 'd8'], ['d8', 'e9', 'Tidak'], ['e9', 's5'],
    ['d8', 's5', 'Ya'], ['s5', 'en']])

# ---- YGR-003
a = F['YGR-003']['activity']
N = {n[0]: n for n in a['nodes']}
keep = [N[k] for k in ('a1', 's2', 'd3', 'e4', 'a5', 's6', 'd8', 'e9', 's7', 'a10', 's11')]
keep[-1][3] = 'same'
tail = [
    ['d16', 'S', N['d16'][2], 'new', 'dec'], ['e17', 'T', N['e17'][2], 'same'],
    ['s12', 'S', 'Memanggil Resend kembali', 'new'],
    ['d14', 'S', N['d14'][2], 'new', 'dec'], ['e15', 'T', N['e15'][2], 'same'],
    ['s13', 'S', 'Menampilkan status receipt terbaru', 'new'],
]
head_edges = [e for e in a['edges'] if e[0] in ('st', 'a1', 's2', 'd3', 'e4', 'a5', 's6', 'd8', 'e9', 's7', 'a10')]
setf('YGR-003', keep + tail, head_edges + [['s11', 'd16'], ['d16', 'e17', 'Tidak'], ['e17', 'en'], ['d16', 's12', 'Ya'], ['s12', 'd14'],
    ['d14', 'e15', 'Tidak'], ['e15', 's13'], ['d14', 's13', 'Ya'], ['s13', 'en']])

# ---- YGR-001
a = F['YGR-001']['activity']
N = {n[0]: n for n in a['nodes']}
order = ['a1', 's2', 'a3', 's4', 'd6', 'e7', 'd8', 'e9', 's5', 'd10', 'e11', 'a12', 's13', 'd14', 'e15']
nodes = [N[k] for k in order]
N['d10'][2] = 'Sesi admin masih berlaku saat dashboard dipakai?'
N['s5'][3] = 'new'
E = [['st', 'a1'], ['a1', 's2'], ['s2', 'a3'], ['a3', 's4'], ['s4', 'd6'], ['d6', 'e7', 'Tidak'], ['e7', 's2'], ['d6', 'd8', 'Ya'],
     ['d8', 'e9', 'Tidak'], ['e9', 's2'], ['d8', 's5', 'Ya'], ['s5', 'd10'], ['d10', 'e11', 'Tidak'], ['e11', 's2'],
     ['d10', 'a12', 'Ya'], ['a12', 's13'], ['s13', 'd14'], ['d14', 'e15', 'Tidak'], ['e15', 'en'], ['d14', 'en', 'Ya']]
setf('YGR-001', nodes, E)
import re
for f in s['features']:
    for n in f['activity']['nodes']:
        m = re.match(r'^Jika (?:valid|lunas), (.)(.*)$', n[2])
        if m:
            n[2] = m.group(1).upper() + m.group(2)
json.dump(s, open('spec_uc.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print('ok')
