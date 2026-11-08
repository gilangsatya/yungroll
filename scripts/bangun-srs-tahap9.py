# Tahap 9 penyelarasan SRS: subbab 4.1 Kebutuhan Fungsional disusun ulang PER HALAMAN (butir "Tampil ...", "Tombol ..."), mengikuti
# format contoh/ketentuan dosen, bukan lagi per fitur. Nama halaman, kolom, dan tombol diambil dari public/*.html dan public/js/*.js.
# Kode fitur (P-001..P-009, YGR-001..YGR-004) dicantumkan pada tiap butir supaya tetap terhubung ke Use Case dan Activity Diagram.
# Pakai: python -I scripts/bangun-srs-tahap9.py <srs-lama.docx> <srs-baru.docx>
import re, sys, zipfile

src, dst = sys.argv[1], sys.argv[2]
zi = zipfile.ZipFile(src)
x = zi.read('word/document.xml').decode('utf8')
files = {it.filename: zi.read(it.filename) for it in zi.infolist()}
txt = lambda b: ''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', b))
nopid = lambda p: re.sub(r' w14:paraId="[^"]*"| w14:textId="[^"]*"', '', p)
esc = lambda s: s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
body_i = x.index('<w:body>')
blocks = re.findall(r'<w:tbl>.*?</w:tbl>|<w:p[ >].*?</w:p>', x[body_i:], re.S)

intro_i = next(i for i, b in enumerate(blocks) if txt(b).startswith('Kebutuhan fungsional disusun secara garis besar'))
end_i = next(i for i, b in enumerate(blocks) if txt(b) == 'Use case Diagram' and 'Heading2' in b)
old = blocks[intro_i + 1 : end_i]
assert 40 <= len(old) <= 60, len(old)
RPR = '<w:rPr><w:rFonts w:ascii="Arial" w:eastAsia="Arial" w:hAnsi="Arial" w:cs="Arial"/></w:rPr>'
RPR_B = '<w:rPr><w:rFonts w:ascii="Arial" w:eastAsia="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:b/><w:bCs/></w:rPr>'


def para(ind, runs, bold=False, keep=False, before=0):
    """Satu paragraf Arial 360 line spacing rata kiri-kanan; ind = atribut <w:ind>; runs = daftar (teks | None untuk tab)."""
    r = RPR_B if bold else RPR
    out = ''
    for part in runs:
        out += f'<w:r>{r}' + ('<w:tab/>' if part is None else f'<w:t xml:space="preserve">{esc(part)}</w:t>') + '</w:r>'
    kn = '<w:keepNext/>' if keep else ''
    sp = f'<w:spacing w:before="{before}" w:after="0" w:line="360" w:lineRule="auto"/>'
    return f'<w:p><w:pPr>{kn}{sp}<w:ind {ind}/><w:jc w:val="both"/>{RPR}</w:pPr>{out}</w:p>'


def group(title):
    return para('w:left="0"', [title], bold=True, keep=True, before=120)


def page(n, title, items):
    """Halaman bernomor (butir level 1) beserta butir elemen/tombol (level 2, a. b. c. ...)."""
    res = [para('w:left="450" w:hanging="360"', [f'{n}.', None, title], keep=True)]
    for k, it in enumerate(items):
        res.append(para('w:left="810" w:hanging="360"', [f'{chr(97 + k)}.', None, it]))
    return ''.join(res)


PENGUNJUNG = [
    ('Halaman Beranda', [
        'Tampil daftar kamera yang dipublikasikan beserta status ketersediaannya (P-001).',
        'Tampil kolom pencarian kamera dan pilihan pengurutan (P-002).',
        'Tampil tombol Get a recommendation yang membuka kuis rekomendasi kamera (P-002).',
        'Tampil ulasan pembeli yang ditampilkan Admin YUNGROLL; bagian ini tersembunyi bila belum ada ulasan (YGR-004).',
        'Tampil tombol Masuk dengan Google yang bersifat opsional (P-009).',
        'Tampil tautan ke halaman Katalog, Rental, Gallery, Guide, dan My orders.',
        'Tampil tautan Chat WhatsApp yang membuka percakapan dengan pesan awal (P-007).',
    ]),
    ('Halaman Katalog', [
        'Tampil daftar kamera berstatus Publish dengan foto utama, merek, model/unit, harga, dan status (P-001).',
        'Tampil kolom pencarian kamera berdasarkan merek atau model/unit (P-002).',
        'Tampil pilihan filter merek, warna, dan rentang harga (P-002).',
        'Tampil pilihan pengurutan hasil berdasarkan harga (P-002).',
        'Tampil tombol Reset filter untuk mengatur ulang pencarian dan filter (P-002).',
        'Tampil tombol Get a recommendation yang membuka kuis rekomendasi kamera (P-002).',
    ]),
    ('Halaman Detail Kamera', [
        'Tampil detail kamera: merek, model/unit, harga, deskripsi kondisi, dan status (P-003).',
        'Tampil galeri foto kondisi dan hasil jepretan yang dapat diperbesar (P-003).',
        'Tampil tombol Beli unit ini yang membuka halaman Checkout (P-005).',
        'Tampil daftar kamera lain yang tersedia (P-003).',
    ]),
    ('Halaman Checkout', [
        'Tambah data pembeli melalui formulir: nama lengkap, nomor WhatsApp, email penerima receipt, dan konfirmasi email (P-005).',
        'Tambah alamat lengkap dan cari wilayah tujuan berdasarkan nama wilayah atau kode pos (P-005).',
        'Tampil tombol Cek ongkir yang menampilkan pilihan layanan ongkir dari Biteship (P-005).',
        'Tampil ringkasan pesanan berisi kamera, harga, ongkir, dan total (P-005).',
        'Tampil tombol Bayar dengan Midtrans yang membuka pembayaran Midtrans (P-005).',
        'Tampil tombol Periksa status pembayaran untuk memeriksa status pembayaran dan receipt (P-006).',
        'Tampil pemberitahuan pembayaran berhasil, lalu pengunjung diarahkan ke Beranda; receipt dikirim ke email setelah pembayaran lunas (P-006).',
    ]),
    ('Halaman Rental', [
        'Tampil informasi unit rental, harga contoh, dan ketentuan layanan (P-004).',
        'Tampil kalender untuk memilih tanggal ambil dan tanggal kembali (P-004).',
        'Tambah data pengajuan: kamera, nama, nomor WhatsApp, dan catatan (opsional) (P-004).',
        'Tampil tombol Send request via WhatsApp yang membuka WhatsApp dengan pesan pengajuan; konfirmasi dilakukan manual (P-004, P-007).',
    ]),
    ('Halaman Gallery', [
        'Tampil galeri foto hasil jepretan kamera yang dapat diperbesar (P-003).',
        'Tampil tautan menuju katalog kamera (P-001).',
    ]),
    ('Halaman Guide', [
        'Tampil panduan mengisi baterai, memformat kartu memori, dan memindahkan foto ke HP (P-008).',
        'Tampil daftar isi yang menggulir halaman ke bagian panduan yang dipilih (P-008).',
    ]),
    ('Halaman My orders (Pesanan saya)', [
        'Tampil tombol Masuk dengan Google bila pengunjung belum masuk (P-009).',
        'Tampil daftar pesanan milik akun Google yang masuk (P-009).',
        'Tampil tombol Keluar untuk mengakhiri sesi akun (P-009).',
        'Hapus akun melalui tombol Hapus akun saya; pesanan tetap tercatat (P-009).',
    ]),
]
ADMIN = [
    ('Halaman Login Admin', [
        'Tambah password admin pada kolom password (YGR-001).',
        'Tampil tombol Masuk ke dashboard yang membuka dashboard bila password benar; bila salah atau melebihi batas percobaan, login ditolak (YGR-001).',
    ]),
    ('Halaman Dashboard Admin: bagian Kamera & stok', [
        'Tampil tombol Keluar untuk mengakhiri sesi admin (YGR-001).',
        'Tampil daftar seluruh kamera, termasuk Draft, dengan tombol Refresh (YGR-002).',
        'Tampil kolom pencarian dan filter status Ready, On hold, Sold, Draft, dan Arsip (YGR-002).',
        'Tampil tombol Tambah kamera yang membuka formulir kamera (YGR-002).',
        'Tambah dan ubah data kamera melalui formulir: merek, warna, model/unit, harga, status stok, deskripsi kondisi, dan pilihan tampilkan di katalog publik (YGR-002).',
        'Tambah foto kondisi dan hasil jepretan kamera dengan pratinjau lokal (YGR-002).',
        'Tampil tombol Simpan ke database untuk menyimpan kamera (YGR-002).',
        'Tampil tombol Edit untuk mengubah kamera dan tombol Hapus untuk mengarsipkan kamera tanpa menghapus riwayatnya (YGR-002).',
    ]),
    ('Halaman Dashboard Admin: bagian Kuis di beranda', [
        'Tambah foto hasil jepretan dan merek yang tampil pada kuis rekomendasi kamera, dan hubungkan tiap foto ke unit yang menghasilkannya (YGR-002).',
        'Tampil tombol Simpan kuis dan tombol Hapus untuk menghapus foto kuis (YGR-002).',
    ]),
    ('Halaman Dashboard Admin: bagian Pesanan & receipt', [
        'Tampil daftar pesanan beserta status pembayaran dan status receipt dengan tombol Refresh order (YGR-003).',
        'Tampil tombol Verifikasi Midtrans & cek receipt untuk memverifikasi status pembayaran ke Midtrans (YGR-003).',
        'Ubah email penerima dan kirim ulang receipt melalui tombol Perbaiki email / kirim receipt (YGR-003).',
    ]),
    ('Halaman Dashboard Admin: bagian Ulasan di beranda', [
        'Tambah dan ubah ulasan pembeli melalui tombol Simpan ulasan dan Perbarui ulasan (YGR-004).',
        'Ubah tampilan ulasan di Beranda melalui tombol Tampilkan dan Sembunyikan (YGR-004).',
        'Ubah urutan ulasan melalui tombol Naikkan ulasan dan Turunkan ulasan (YGR-004).',
        'Hapus ulasan melalui tombol Hapus (YGR-004).',
    ]),
]

new = ''
new += group('Pengunjung')
new += para('w:firstLine="450"', ['Kebutuhan fungsional pengguna Pengunjung terdiri dari:'])
for n, (t, it) in enumerate(PENGUNJUNG, 1):
    new += page(n, t, it)
new += group('Admin YUNGROLL')
new += para('w:firstLine="450"', ['Kebutuhan fungsional pengguna Admin YUNGROLL terdiri dari:'])
for n, (t, it) in enumerate(ADMIN, 1):
    new += page(n, t, it)
new += para('w:firstLine="450"', ['Pengunjung dapat membuka seluruh halaman publik tanpa login; halaman My orders memerlukan masuk dengan Google (opsional bagi pembelian). Admin YUNGROLL harus login terlebih dahulu untuk mengakses seluruh bagian Dashboard Admin.'], before=120)

# Paragraf pengantar baru; butir lama (per fitur) diganti seluruhnya.
intro = blocks[intro_i]
new_intro = re.sub(r'(<w:t[^>]*>)[^<]*(</w:t>)', lambda m: '<w:t xml:space="preserve">' + esc('Kebutuhan fungsional disusun per halaman website dan dikelompokkan menurut kategori pengguna. Kode fitur (P-001 sampai P-009 dan YGR-001 sampai YGR-004) dicantumkan pada setiap butir; rincian alur dan interaksi setiap fitur dijelaskan pada Use Case Deskripsi dan Activity Diagram.') + '</w:t>', intro, count=1)
region = ''.join([intro] + old)
assert x.count(region) == 1, 'wilayah 4.1 tidak cocok persis'
x = x.replace(region, new_intro + new)

# Baris Revisi 17.
rev_tbl = next(b for b in re.findall(r'<w:tbl>.*?</w:tbl>', x, re.S) if 'Keterangan Revisi' in txt(b))
last = re.findall(r'<w:tr[ >].*?</w:tr>', rev_tbl, re.S)[-1]
vals = iter(['Revisi 17', '8 November 2026',
             'Kebutuhan Fungsional (4.1) disusun ulang per halaman website (Beranda, Katalog, Detail Kamera, Checkout, Rental, Gallery, Guide, My orders, Login Admin, dan bagian Dashboard Admin) dengan butir tampil, tambah, ubah, hapus, dan tombol, sesuai format yang diminta dosen; kode fitur tetap dicantumkan pada tiap butir.',
             'Gilang Satya Kadarma'])
new_row = nopid(re.sub(r'(<w:t[^>]*>)[^<]*(</w:t>)', lambda m: m.group(1) + next(vals).replace('&', '&amp;') + m.group(2), last))
assert next(vals, None) is None
x = x.replace(rev_tbl, rev_tbl.replace(last, last + new_row))

files['word/document.xml'] = x.encode('utf8')
import xml.dom.minidom
xml.dom.minidom.parseString(files['word/document.xml'])
zo = zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED)
for it in zi.infolist():
    zo.writestr(it, files[it.filename])
zo.close()
print('selesai:', dst, '| butir lama dihapus:', len(old))
