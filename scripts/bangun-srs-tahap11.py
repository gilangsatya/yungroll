# Tahap 11 penyelarasan SRS: Riwayat Revisi diringkas per hari (18 baris -> 11 baris, satu baris per tanggal) dengan garis besar
# perubahan sampai versi final; nomor revisi dibuat ulang berurutan.
# Pakai: python -I scripts/bangun-srs-tahap11.py <srs-lama.docx> <srs-baru.docx>
import re, sys, zipfile

src, dst = sys.argv[1], sys.argv[2]
zi = zipfile.ZipFile(src)
x = zi.read('word/document.xml').decode('utf8')
files = {it.filename: zi.read(it.filename) for it in zi.infolist()}
txt = lambda b: ''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', b))
nopid = lambda p: re.sub(r' w14:paraId="[^"]*"| w14:textId="[^"]*"', '', p)

PJ = 'Gilang Satya Kadarma'
ROWS = [
    ('26 Oktober 2026', 'Penyesuaian isi dengan template dan koreksi simbol akhir Activity Diagram.'),
    ('28 Oktober 2026', 'Pemindahan isi ke template resmi dosen; penyesuaian tujuan client, kategori pengguna, dan batasan produk.'),
    ('30 Oktober 2026', 'Penyelarasan kebutuhan katalog, checkout, admin, email receipt, data, keamanan, dan validasi dengan source v10.4.3; perapian istilah, aktor, dan tabel Use Case Deskripsi.'),
    ('31 Oktober 2026', 'Penyesuaian instruksi tugas: penamaan diagram, logika sebelum Class Diagram, dan ketentuan data.'),
    ('1 November 2026', 'Audit Use Case Deskripsi dan Activity Diagram terhadap source; seluruh diagram dibuat ulang; Class Diagram dibatasi pada satu fitur (YGR-002).'),
    ('2 November 2026', 'Penyelarasan dengan source: filter katalog, rental dan WhatsApp, kuis rekomendasi, tabel quiz_config; Class Diagram dipisah menurut peran (view, controller, model, database).'),
    ('3 November 2026', 'Bab 1 dan 2 sesuai instruksi (referensi gaya IEEE, kode fitur P dan YGR); fitur P-008 dan YGR-003 ditambahkan; Kebutuhan Fungsional dengan elemen antarmuka; spesifikasi hardware dan software; kunci stok, Midtrans Production, dan HTTPS.'),
    ('4 November 2026', 'Penyelarasan dengan contoh dosen: Batasan dan Bab 3 diringkas, Use Case Diagram per pengguna, Use Case Deskripsi sub-alur Aktor dan Sistem, Activity Diagram UML, ERD gaya tabel dengan Struktur Tabel, Class Diagram dependency, dan Sequence Diagram gaya BCE.'),
    ('5 November 2026', 'Penyelarasan dengan catatan revisi dosen (usability, security, ketentuan data seluruh fitur, Class dan Sequence Diagram); penambahan fitur P-009 Masuk dengan Google dan YGR-004 Mengelola Ulasan Pembeli pada seluruh bagian terkait.'),
    ('6 November 2026', 'Penambahan Physical Model ERD dan Class Diagram Checkout dan Status Pembayaran (P-005/P-006).'),
    ('8 November 2026', 'Versi final: ERD konseptual gaya radial dalam satu gambar (10 tabel), Sequence Diagram YGR-002, Daftar Tabel dan Daftar Gambar, Kebutuhan Fungsional (4.1) per halaman website, dan koreksi Batasan g (foto hero dapat diatur dari dashboard).'),
]

tbl = next(b for b in re.findall(r'<w:tbl>.*?</w:tbl>', x, re.S) if 'Keterangan Revisi' in txt(b))
rows = re.findall(r'<w:tr[ >].*?</w:tr>', tbl, re.S)
assert len(rows) == 19, len(rows)  # 1 judul + 18 revisi
header, tpl = rows[0], rows[-1]
new_rows = ''
for n, (tgl, ket) in enumerate(ROWS, 1):
    vals = iter([f'Revisi {n}', tgl, ket, PJ])
    new_rows += nopid(re.sub(r'(<w:t[^>]*>)[^<]*(</w:t>)', lambda m: m.group(1) + next(vals).replace('&', '&amp;') + m.group(2), tpl))
    assert next(vals, None) is None
head_end = tbl.index(rows[1])
tail_start = tbl.rindex(rows[-1]) + len(rows[-1])
new_tbl = tbl[:head_end] + new_rows + tbl[tail_start:]
assert x.count(tbl) == 1
x = x.replace(tbl, new_tbl)

files['word/document.xml'] = x.encode('utf8')
import xml.dom.minidom
xml.dom.minidom.parseString(files['word/document.xml'])
zo = zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED)
for it in zi.infolist():
    zo.writestr(it, files[it.filename])
zo.close()
print('selesai:', dst, '| baris revisi:', len(rows) - 1, '->', len(ROWS))
