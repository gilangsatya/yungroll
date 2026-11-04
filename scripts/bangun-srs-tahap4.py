# Tahap 4 penyelarasan SRS: Class Diagram (nama Inggris, panah dependency dan relasi db, Langkah 1 per project), Sequence Diagram gaya BCE
# dengan daftar komponen, referensi Visual Paradigm, dan baris riwayat revisi.
# Pakai: python -I scripts/bangun-srs-tahap4.py <srs-lama.docx> <srs-baru.docx>
import re, sys, zipfile, struct

src, dst = sys.argv[1], sys.argv[2]
zi = zipfile.ZipFile(src)
x = zi.read('word/document.xml').decode('utf8')
rels = zi.read('word/_rels/document.xml.rels').decode('utf8')
files = {it.filename: zi.read(it.filename) for it in zi.infolist()}
esc = lambda s: s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
nopid = lambda p: re.sub(r' w14:paraId="[^"]*"| w14:textId="[^"]*"', '', p)
txt = lambda b: ''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', b))
blocks = lambda: re.findall(r'<w:tbl>.*?</w:tbl>|<w:p[ >].*?</w:p>', x[x.index('<w:body>'):], re.S)
def settext(p, t): return re.sub(r'(<w:t[^>]*>)[^<]*(</w:t>)', lambda m: m.group(1) + esc(t) + m.group(2), p, count=1)
def rep(old, new):
    global x
    assert x.count(old) == 1, old[:90]
    x = x.replace(old, new)
def para(start): return next(b for b in blocks() if txt(b).startswith(start))
def set_image(cap_start, png_path, maxw=5753100, maxh=7600000):
    bl = blocks(); k = next(i for i, b in enumerate(bl) if txt(b).startswith(cap_start))
    pb = bl[k - 1]; assert 'r:embed' in pb
    target = re.search(r'Id="%s"[^>]*Target="([^"]+)"' % re.search(r'r:embed="([^"]+)"', pb).group(1), rels).group(1)
    png = open(png_path, 'rb').read(); files['word/' + target] = png
    w, h = struct.unpack('>II', png[16:24]); cx = min(maxw, maxh * w // h); cy = cx * h // w
    newp = re.sub(r'<wp:extent cx="\d+" cy="\d+"/>', f'<wp:extent cx="{cx}" cy="{cy}"/>', pb)
    rep(pb, re.sub(r'<a:ext cx="\d+" cy="\d+"/>', f'<a:ext cx="{cx}" cy="{cy}"/>', newp))

# 1) Class Diagram: nama class berbahasa Inggris, relasi ke Database disebut relasi db, Langkah 1 memetakan file project.
for a, b in (('FormKamera', 'CameraForm'), ('ModelKamera', 'CameraModel'), ('ValidasiKamera', 'CameraValidator')): x = x.replace(a, b)
for b in blocks():
    t = txt(b)
    if re.match(r'\d\)(CameraModel|AdminRoutes) dan Database: asosiasi;', t): rep(b, b.replace('Database: asosiasi;', 'Database: relasi db (garis penuh);'))
    if re.match(r'\d\)(CameraForm|AdminRoutes) dan (AdminRoutes|CameraModel|CameraValidator): dependency;', t): rep(b, b.replace(': dependency;', ': dependency (garis putus-putus);'))
tpl_item = next(b for b in blocks() if re.match(r'1\)CameraForm \(view\)', txt(b)))
def item(num, text):
    p = nopid(tpl_item).replace('<w:t>1)</w:t>', f'<w:t>{num}</w:t>')
    return re.sub(r'(<w:tab/><w:t[^>]*>)[^<]*(</w:t>)', lambda m: m.group(1) + esc(text) + m.group(2), p, count=1)
intro = para('Logika fitur disusun terlebih dahulu')
rep(intro, intro.replace('</w:t></w:r></w:p>', ' Sesuai ketentuan tugas, nama class ditulis dalam bahasa Inggris, panah hanya dependency dan relasi database (relasi db), dan jumlah class menyesuaikan fitur yang digambar.</w:t></w:r></w:p>', 1))
five = para('Fitur ini memerlukan lima class berikut.')
proj = nopid(settext(five, 'Project YUNGROLL memakai JavaScript tanpa framework MVC, sehingga file dipetakan ke peran berikut:'))
proj += ''.join(item(n, t) for n, t in [
    ('1)', 'View: sembilan halaman HTML (index, shop, camera, checkout, rent, gallery, guide, admin-login, admin) beserta skrip browser app.js, admin-login.js, admin-panel.js, dan admin-quiz.js.'),
    ('2)', 'Controller: routes/api.js (rute publik) dan routes/admin.js (rute admin).'),
    ('3)', 'Model: data/store.js (akses data) dan core.js (validasi).'),
    ('4)', 'Integrasi layanan: integrations/midtrans.js, integrations/biteship.js, dan integrations/email.js.'),
    ('5)', 'Koneksi: binding DB (D1) dan PHOTOS (R2) pada wrangler.jsonc, diatur sekali untuk seluruh fitur.'),
    ('6)', 'Index: worker.js sebagai titik masuk seluruh permintaan.')])
rep(five, proj + five)
set_image('Gambar 15. Class Diagram', 'docs/diagram/class-diagram-YGR-002.png')

# 2) Sequence Diagram gaya BCE: gambar baru dan daftar komponen yang terlibat.
COMP = {
  'P-005': ['Aktor (Pengunjung)', 'Class View (CheckoutForm: checkout.html dan app.js)', 'Class Controller (ApiRoutes: routes/api.js)', 'Class Model (ProductModel: data/store.js)', 'Class Database/koneksi (Database: D1)', 'Layanan luar (Biteship API dan Midtrans API)'],
  'P-006': ['Aktor (Pengunjung)', 'Class View (CheckoutForm: checkout.html dan app.js)', 'Class Controller (ApiRoutes: routes/api.js)', 'Class Controller (PaymentService: integrations/midtrans.js dan integrations/email.js)', 'Class Database/koneksi (Database: D1)', 'Layanan luar (Midtrans API dan Resend API)'],
}
for code, start in (('P-005', 'Diagram menunjukkan pencarian wilayah'), ('P-006', 'Diagram menunjukkan pemeriksaan status')):
    p = para(start)
    lst = nopid(settext(p, 'Komponen yang terlibat:')) + ''.join(item(f'{k + 1})', c) for k, c in enumerate(COMP[code]))
    rep(p, lst + p)
set_image('Gambar 16. Sequence Diagram', 'docs/diagram/sequence-P-005.png')
set_image('Gambar 17. Sequence Diagram', 'docs/diagram/sequence-P-006.png')

# 3) Referensi Visual Paradigm sebagai acuan notasi activity diagram.
r16 = para('[16] ')
rep(r16, r16 + nopid(settext(r16, '[17] Visual Paradigm, "What is Activity Diagram?," Visual Paradigm Guide. [Daring]. Tersedia: https://www.visual-paradigm.com/guide/uml-unified-modeling-language/what-is-activity-diagram/. Diakses: 4 Nov. 2026.')))
act = para('Activity diagram menggunakan dua swimlane')
rep(act, act.replace('acuan dosen dan Visual Paradigm:', 'acuan dosen dan Visual Paradigm [17]:'))

# 4) Riwayat revisi: tambah baris Revisi 11.
tb = next(b for b in blocks() if b.startswith('<w:tbl>') and 'Keterangan Revisi' in txt(b))
last = re.findall(r'<w:tr[ >].*?</w:tr>', tb, re.S)[-1]
cells = re.findall(r'<w:tc>.*?</w:tc>', last, re.S)
vals = ['Revisi 11', '4 November 2026', 'Penyelarasan dengan contoh dosen: Batasan (2.5) dipangkas, 3.1 dan 3.4 diringkas, Kebutuhan Fungsional menjadi garis besar, Use Case Diagram per pengguna, Use Case Deskripsi dengan sub-alur Aktor dan Sistem, Activity Diagram dengan notasi UML, ERD gaya tabel beserta Struktur Tabel, Class Diagram berbahasa Inggris dengan panah dependency dan relasi db, serta Sequence Diagram gaya BCE.', txt(cells[3])]
newrow = last
for c, v in zip(cells, vals):
    nc = re.sub(r'(<w:p[ >].*?)</w:p>.*', lambda m: m.group(0), c, flags=re.S)
    nc = re.sub(r'<w:r>.*</w:r>|<w:r .*</w:r>', '', c, flags=re.S)  # buang run lama, sisipkan satu run baru
    rpr = re.search(r'<w:r>(<w:rPr>.*?</w:rPr>)', c, re.S); rpr = rpr.group(1) if rpr else ''
    nc = nc.replace('</w:p>', f'<w:r>{rpr}<w:t xml:space="preserve">{esc(v)}</w:t></w:r></w:p>', 1)
    newrow = newrow.replace(c, nc, 1)
rep(tb, tb.replace(last, last + nopid(newrow)))

files['word/document.xml'] = x.encode('utf8')
import xml.dom.minidom; xml.dom.minidom.parseString(files['word/document.xml'])
zo = zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED)
for it in zi.infolist(): zo.writestr(it, files[it.filename])
zo.close(); print('selesai:', dst)
