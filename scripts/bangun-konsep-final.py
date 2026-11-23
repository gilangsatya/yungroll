# Menyelaraskan Konsep Project dengan SRS final: deskripsi, 13 fitur (P-001..P-009, YGR-001..YGR-004), metode (2 sprint pada konsep, 4 sprint pada MPTI),
# dan baris jadwal Sprint 2. Tata letak dokumen asli dipertahankan; hanya teks paragraf dan butir fitur yang diganti.
# Pakai: python -I scripts/bangun-konsep-final.py <konsep-lama.docx> <konsep-baru.docx>
import re, sys, zipfile

src, dst = sys.argv[1], sys.argv[2]
zi = zipfile.ZipFile(src)
x = zi.read('word/document.xml').decode('utf8')
files = {it.filename: zi.read(it.filename) for it in zi.infolist()}
unesc = lambda s: s.replace('&lt;', '<').replace('&gt;', '>').replace('&quot;', '"').replace('&amp;', '&')
ptext = lambda p: unesc(''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', p)))
esc = lambda s: s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
nopid = lambda p: re.sub(r' w14:paraId="[^"]*"| w14:textId="[^"]*"', '', p)
PS = r'<w:p[ >].*?</w:p>'


def set_text(p, new):
    """Ganti seluruh teks paragraf dengan satu run; format run pertama dipertahankan."""
    first = next(r for r in re.findall(r'<w:r[ >].*?</w:r>', p, re.S) if '<w:t' in r)
    rpr = re.search(r'<w:rPr>.*?</w:rPr>', first, re.S)
    return p[: re.search(r'<w:r[ >]', p).start()] + f'<w:r>{rpr.group(0) if rpr else ""}<w:t xml:space="preserve">{esc(new)}</w:t></w:r></w:p>'


ps = re.findall(PS, x, re.S)
txt = [ptext(p) for p in ps]
idx = lambda pre: next(i for i, t in enumerate(txt) if t.startswith(pre))

DESK = ('Proyek ini membuat website YUNGROLL untuk menjual kamera digicam dan menampilkan informasi rental. Admin YUNGROLL mengelola produk, harga, stok, '
        'dan foto lewat dashboard; data disimpan di Cloudflare D1 dan foto di Cloudflare R2. Pengunjung dapat mencari dan memfilter kamera, melihat detail dan galeri, '
        'lalu checkout dengan ongkir Biteship dan pembayaran Midtrans yang diverifikasi dari server; receipt dikirim lewat email (Resend). Rental bersifat informasi saja: '
        'pengajuan dikirim lewat WhatsApp, lalu ketersediaan dan biayanya dikonfirmasi admin secara manual, tanpa booking atau pembayaran otomatis.')
FITUR = [
    'P-001 Melihat Katalog Digicam: menampilkan kamera yang dipublikasikan beserta foto utama, merek, model, harga, dan status.',
    'P-002 Mencari dan Memfilter Digicam: pencarian, filter merek, warna, dan rentang harga, serta urutan harga.',
    'P-003 Melihat Detail dan Galeri Digicam: menampilkan kondisi, harga, status, foto kondisi, dan contoh hasil jepretan.',
    'P-004 Melihat Informasi Rental: menampilkan unit rental, harga contoh, dan ketentuan; informatif tanpa booking otomatis.',
    'P-005 Melakukan Checkout Pembelian Digicam: mengisi data pembeli, memilih ongkir Biteship, dan membayar lewat Midtrans.',
    'P-006 Memeriksa Status Pembayaran dan Receipt: status pembayaran diverifikasi dari server dan receipt dikirim lewat email.',
    'P-007 Menghubungi YUNGROLL melalui WhatsApp: tautan WhatsApp untuk bertanya, mengajukan rental, atau meminta bantuan pesanan.',
    'P-008 Membaca Panduan Kamera: panduan singkat mengisi baterai, memformat kartu memori, dan memindahkan foto.',
    'P-009 Masuk dengan Google (Opsional): Pengunjung dapat masuk dengan akun Google untuk melihat riwayat pesanan; checkout tetap bisa tanpa login.',
    'YGR-001 Login Admin: Admin YUNGROLL masuk ke dashboard dengan password dan sesi yang dilindungi.',
    'YGR-002 Mengelola Katalog dan Stok Kamera: Admin YUNGROLL mengelola data, harga, foto, status, dan publikasi kamera.',
    'YGR-003 Memantau Pesanan dan Receipt: Admin YUNGROLL memantau status pembayaran dan receipt, serta mengirim ulang receipt bila perlu.',
    'YGR-004 Mengelola Ulasan Pembeli: Admin YUNGROLL menambah, mengubah, menyembunyikan, mengurutkan, dan menghapus ulasan yang tampil di Beranda.',
]
METODE = ('Metode pengembangan yang digunakan adalah Scrum yang disesuaikan dengan durasi dan kebutuhan proyek. Pengerjaan pada rencana awal dibagi dalam 2 sprint, '
          'masing-masing mencakup perencanaan, pengembangan fitur, pengujian, dan evaluasi (review dan retrospective). Pada Project Charter, WBS, dan Milestone (MPTI), '
          'pekerjaan yang sama dirinci menjadi 4 sprint: Database, Admin, dan Katalog; Pencarian, Detail, dan Galeri; Checkout, Email Receipt, dan Informasi Rental; '
          'serta Pengujian dan Penyempurnaan Produk.')


def swap(old, new):
    global x
    assert x.count(old) == 1, old[:60]
    x = x.replace(old, new)


# 1. Deskripsi singkat
i = idx('Proyek ini mengembangkan')
swap(ps[i], set_text(ps[i], DESK))
# 2. Daftar fitur: paragraf pengantar + butir fitur lama diganti 13 butir (cetakan = butir pertama)
j = idx('Jumlah fitur yang akan kami kerjakan')
k = idx('Metode Pengembangan')
old_items = ps[j + 1 : k]
assert len(old_items) >= 3, len(old_items)
swap(ps[j], set_text(ps[j], 'Jumlah fitur yang akan kami kerjakan ada 13 fitur (9 fitur Pengunjung dan 4 fitur Admin YUNGROLL) yaitu:'))
region = ''.join(old_items)
swap(region, ''.join(nopid(set_text(old_items[0], t)) for t in FITUR))
# 3. Metode pengembangan (paragraf sesudah judul)
m = idx('Metode pengembangan yang digunakan')
swap(ps[m], set_text(ps[m], METODE))
# 4. Baris jadwal Sprint 2
assert 'Sprint 2: Kalender, Google Sheets, WhatsApp' in x
x = x.replace('Sprint 2: Kalender, Google Sheets, WhatsApp', 'Sprint 2: Checkout, Pembayaran, Receipt, Rental, WhatsApp')

files['word/document.xml'] = x.encode('utf8')
import xml.dom.minidom
xml.dom.minidom.parseString(files['word/document.xml'])
zo = zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED)
for it in zi.infolist():
    zo.writestr(it, files[it.filename])
zo.close()
print('selesai:', dst, '| butir fitur lama diganti:', len(old_items), '->', len(FITUR))
