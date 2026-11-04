# Tahap 3 penyelarasan SRS: Kebutuhan Fungsional (Bab 4.1) disederhanakan menjadi garis besar per fitur (judul bernomor + fungsi berhuruf),
# tanpa sub-subbab per fitur dan tanpa daftar elemen antarmuka; rincian alur ada pada Use Case Deskripsi dan Activity Diagram.
# Pakai: python -I scripts/bangun-srs-tahap3.py <srs-lama.docx> <srs-baru.docx>
import re, sys, zipfile

src, dst = sys.argv[1], sys.argv[2]
zi = zipfile.ZipFile(src)
x = zi.read('word/document.xml').decode('utf8')
files = {it.filename: zi.read(it.filename) for it in zi.infolist()}
esc = lambda s: s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
nopid = lambda p: re.sub(r' w14:paraId="[^"]*"| w14:textId="[^"]*"', '', p)
body = x[x.index('<w:body>'):]
blocks = re.findall(r'<w:tbl>.*?</w:tbl>|<w:p[ >].*?</w:p>', body, re.S)
txt = lambda b: ''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', b))
def settext(p, t): return re.sub(r'(<w:t[^>]*>)[^<]*(</w:t>)', lambda m: m.group(1) + esc(t) + m.group(2), p, count=1)

FEATURES = [
  ('Melihat Katalog Digicam (P-001)', ['Melihat daftar kamera yang dipublikasikan pada katalog.', 'Melihat status ketersediaan kamera (Ready, On hold, atau Sold).']),
  ('Mencari dan Memfilter Digicam (P-002)', ['Mencari kamera berdasarkan merek atau model/unit.', 'Memfilter kamera berdasarkan merek, warna, dan rentang harga.', 'Mengurutkan hasil berdasarkan harga dan mengatur ulang filter.', 'Membuka kuis rekomendasi kamera dari tombol rekomendasi.']),
  ('Melihat Detail dan Galeri Digicam (P-003)', ['Melihat detail kamera (merek, model/unit, harga, deskripsi kondisi, dan status).', 'Melihat galeri foto kondisi dan hasil jepretan.']),
  ('Melihat Informasi Rental (P-004)', ['Melihat informasi unit, harga contoh, dan ketentuan layanan rental.', 'Memilih tanggal pengajuan pada kalender yang dikirim lewat WhatsApp.']),
  ('Melakukan Checkout Pembelian Digicam (P-005)', ['Memilih kamera dan mengisi data pembeli.', 'Mencari wilayah tujuan dan memilih layanan ongkir.', 'Membayar melalui Midtrans.']),
  ('Memeriksa Status Pembayaran dan Receipt (P-006)', ['Memeriksa status pembayaran.', 'Menerima receipt melalui email setelah pembayaran lunas.']),
  ('Menghubungi YUNGROLL melalui WhatsApp (P-007)', ['Membuka percakapan WhatsApp dengan pesan awal yang sudah disiapkan.']),
  ('Membaca Panduan Kamera (P-008)', ['Membaca panduan penggunaan kamera.', 'Memilih bagian panduan dari daftar isi.']),
  ('Login Admin (YGR-001)', ['Login ke dashboard dengan password admin.', 'Keluar dari dashboard.']),
  ('Mengelola Katalog dan Stok Kamera (YGR-002)', ['Menambah data kamera.', 'Mengubah data kamera, harga, dan status stok.', 'Mengunggah foto kamera.', 'Mengarsipkan atau memublikasikan kamera.', 'Mengatur kuis rekomendasi pada Beranda.']),
  ('Memantau Pesanan dan Receipt (YGR-003)', ['Melihat daftar pesanan beserta status pembayaran dan receipt.', 'Memverifikasi status pembayaran ke Midtrans.', 'Memperbaiki email penerima dan mengirim ulang receipt.']),
]

a = next(i for i, b in enumerate(blocks) if txt(b).startswith('Kebutuhan fungsional dibagi per fitur'))
e = next(i for i, b in enumerate(blocks) if txt(b) == 'Use case Diagram')
tpl_intro = blocks[a]
tpl_item = next(b for b in blocks[a:e] if txt(b).startswith('1)Menampilkan kamera'))
def item(num, text, left):
    p = nopid(tpl_item).replace('w:left="810"', f'w:left="{left}"').replace('<w:t>1)</w:t>', f'<w:t>{num}</w:t>')
    return re.sub(r'(<w:tab/><w:t[^>]*>)[^<]*(</w:t>)', lambda m: m.group(1) + esc(text) + m.group(2), p, count=1)
new = nopid(settext(tpl_intro, 'Kebutuhan fungsional disusun secara garis besar per fitur (P-001 sampai P-008 dan YGR-001 sampai YGR-003). Rincian alur dan interaksi setiap fitur dijelaskan pada Use Case Deskripsi dan Activity Diagram.'))
for n, (title, funcs) in enumerate(FEATURES, 1):
    new += item(f'{n}.', title, 450)
    new += ''.join(item(f'{"abcdefgh"[k]}.', f, 810) for k, f in enumerate(funcs))
old = ''.join(blocks[a:e])
assert x.count(old) == 1
x = x.replace(old, new)

# Hapus entri daftar isi untuk subbab 4.1.x yang sudah tidak ada (nomor halaman lain diperbarui saat daftar isi di-update di Word).
for b in re.findall(r'<w:p[ >].*?</w:p>', x, re.S):
    if re.search(r'<w:pStyle w:val="TOC[34]"', b) and re.match(r'4\.1\.\d', txt(b)): x = x.replace(b, '', 1)

files['word/document.xml'] = x.encode('utf8')
import xml.dom.minidom; xml.dom.minidom.parseString(files['word/document.xml'])
zo = zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED)
for it in zi.infolist(): zo.writestr(it, files[it.filename])
zo.close(); print('selesai:', dst)
