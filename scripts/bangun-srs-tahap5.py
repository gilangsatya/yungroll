# Tahap 5 penyelarasan SRS: penjelasan ringkas di bawah setiap Activity Diagram (ketentuan dosen poin e) dan gambar Use Case Admin
# dengan garis <<include>> tanpa kepala panah (Use Case Diagram seluruhnya tanpa panah; panah hanya pada Activity Diagram).
# Pakai: python -I scripts/bangun-srs-tahap5.py <srs-lama.docx> <srs-baru.docx>
import re, sys, zipfile

src, dst = sys.argv[1], sys.argv[2]
zi = zipfile.ZipFile(src)
x = zi.read('word/document.xml').decode('utf8')
files = {it.filename: zi.read(it.filename) for it in zi.infolist()}
esc = lambda s: s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
nopid = lambda p: re.sub(r' w14:paraId="[^"]*"| w14:textId="[^"]*"', '', p)
txt = lambda b: ''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', b))
blocks = lambda: re.findall(r'<w:tbl>.*?</w:tbl>|<w:p[ >].*?</w:p>', x[x.index('<w:body>'):], re.S)
def rep(old, new):
    global x
    assert x.count(old) == 1, old[:90]
    x = x.replace(old, new)

DESC = {
  'P-001': 'Pengunjung membuka halaman katalog, lalu Aplikasi mengambil kamera berstatus Publish dari D1. Jika data gagal dimuat, Aplikasi menampilkan pilihan mencoba kembali; jika belum ada kamera, Aplikasi menampilkan pesan katalog kosong; selain itu daftar kamera ditampilkan.',
  'P-002': 'Pengunjung mengisi kata kunci atau filter, lalu Aplikasi menampilkan kamera yang sesuai atau pesan tidak ditemukan. Pengunjung dapat mengurutkan harga atau mengatur ulang filter.',
  'P-003': 'Pengunjung memilih kamera dari katalog. Aplikasi menampilkan detail dan foto bila kamera ditemukan dan dipublikasikan; bila tidak, Aplikasi menampilkan pesan unit tidak tersedia. Pengunjung dapat memilih foto pada galeri.',
  'P-004': 'Pengunjung membuka menu Rental, lalu Aplikasi menampilkan unit, harga contoh, dan ketentuan. Setelah pengunjung memilih unit atau tanggal, Aplikasi menyiapkan pesan WhatsApp karena konfirmasi rental dilakukan manual.',
  'P-005': 'Pengunjung memilih kamera Ready, mengisi data, memilih ongkir, lalu menekan Bayar. Aplikasi memeriksa data, wilayah, quote, dan unit pada setiap tahap; bila salah satu gagal, checkout ditolak dengan pesan. Bila valid, order pending disimpan dan pembayaran Midtrans ditampilkan.',
  'P-006': 'Pengunjung memeriksa status pembayaran, lalu Aplikasi mengambil status dari Midtrans. Bila lunas, unit menjadi Sold dan receipt dikirim sekali melalui Resend; bila belum lunas, receipt tidak dikirim.',
  'P-007': 'Pengunjung menekan tautan WhatsApp, lalu Aplikasi menyiapkan tautan wa.me berisi pesan awal dan mengarahkan pengunjung ke aplikasi WhatsApp.',
  'P-008': 'Pengunjung membuka halaman Guide, lalu Aplikasi menampilkan panduan dan daftar isi, atau pilihan mencoba kembali bila gagal dimuat. Memilih bagian pada daftar isi menggulir halaman ke bagian tersebut.',
  'YGR-001': 'Admin mengisi password pada halaman login. Aplikasi memvalidasi password dan batas percobaan; bila valid, sesi dan token CSRF dibuat dan dashboard ditampilkan, bila tidak, login ditolak. Admin dapat keluar untuk mengakhiri sesi.',
  'YGR-002': 'Admin menambah atau mengubah kamera melalui formulir. Aplikasi memvalidasi data dan file, mengunggah foto ke R2, lalu menyimpan data ke D1; bila validasi atau penyimpanan gagal, Aplikasi menampilkan pesan.',
  'YGR-003': 'Admin membuka daftar pesanan dan memverifikasi status ke Midtrans. Bila lunas, order diperbarui, unit menjadi Sold, dan receipt diproses; admin dapat memperbaiki email atau mengirim ulang receipt, dan Aplikasi mencegah pengiriman ganda.',
}
tpl = next(b for b in blocks() if txt(b).startswith('Activity diagram menggunakan dua swimlane'))
def para(t):
    p = nopid(tpl)
    p = re.sub(r'(<w:r[ >].*?<w:t[^>]*>)[^<]*(</w:t></w:r>)', lambda m: m.group(1) + esc(t) + m.group(2), p, count=1, flags=re.S)
    return re.sub(r'(</w:t></w:r>).*(</w:p>)$', r'\1\2', p, flags=re.S)  # buang run sisa
for code, d in DESC.items():
    cap = next(b for b in blocks() if re.match(r'Gambar \d+\. Activity Diagram .*\(%s\)$' % code, txt(b)))
    rep(cap, cap + para(d))

# Gambar Use Case Admin baru (tanpa kepala panah pada <<include>>), ukuran tetap.
files['word/media/uc_admin.png'] = open('docs/diagram/usecase-admin.png', 'rb').read()

files['word/document.xml'] = x.encode('utf8')
import xml.dom.minidom; xml.dom.minidom.parseString(files['word/document.xml'])
zo = zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED)
for it in zi.infolist(): zo.writestr(it, files[it.filename])
zo.close(); print('selesai:', dst)
