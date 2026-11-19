# -*- coding: utf-8 -*-
"""SRS (32): teks Class Diagram (Gambar 18-19) dan Sequence Diagram (Gambar 20-24) diselaraskan dengan diagram draw.io terbaru
yang memakai nama function asli dari kode (public/js/app.js, public/admin-panel.js, src/).
Perubahan inti: method 'konseptual' yang tidak ada di kode dihapus; checkAndSetPaid dipindah ke MidtransAPI; maybeReceipt ke ResendAPI;
pesan ke Database dari ApiRoutes/MidtransAPI/ResendAPI; guard alt [true]/[false].
Pakai: python srs32_diagram.py <sumber.docx> <keluaran.docx>"""
import copy
import sys
import docx
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

SRC, DST = sys.argv[1:3]
d = docx.Document(SRC)
W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'


def body():
    return list(d.element.body)


def txt(e):
    return ''.join(t.text or '' for t in e.iter(W + 't'))


def sty(e):
    s = e.find(W + 'pPr/' + W + 'pStyle')
    return s.get(W + 'val') if s is not None else ''


def left(e):
    i = e.find(W + 'pPr/' + W + 'ind')
    return i.get(qn('w:left')) if i is not None else None


def set_text(p, text):
    runs = p.findall(W + 'r')
    r = runs[0]
    for x in runs[1:]:
        p.remove(x)
    for t in r.findall(W + 't'):
        r.remove(t)
    t = OxmlElement('w:t'); t.text = text
    t.set('{http://www.w3.org/XML/1998/namespace}space', 'preserve')
    r.append(t)


def find(prefix, nth=0, after=None):
    items = [e for e in body() if e.tag == W + 'p' and txt(e).startswith(prefix)]
    if after is not None:
        bl = body()
        items = [e for e in items if bl.index(e) > bl.index(after)]
    assert len(items) > nth, prefix
    return items[nth]


def clone_after(p, text):
    el = copy.deepcopy(p)
    p.addnext(el)
    set_text(el, text)
    return el


def delete(p):
    p.getparent().remove(p)


def rep(prefix, new, nth=0, after=None):
    p = find(prefix, nth, after)
    set_text(p, new)
    return p


# ======================= CLASS DIAGRAM YGR-002 (Gambar 18) =======================
delete(find('savePhoto(env, file)'))
a = find('CameraModel dan Database (koneksi): relasi asosiasi')
clone_after(a, 'ApiRoutes dan Database (koneksi): relasi asosiasi; ApiRoutes menyimpan foto ke R2 melalui variabel PHOTOS pada rute unggah foto (adminRoutes).')
rep('Semua panah dependency menuju satu controller (ApiRoutes, <<Interface>>). Hanya CameraModel',
    'Semua panah dependency menuju satu controller (ApiRoutes, <<Interface>>). CameraModel dan ApiRoutes terhubung ke Database.') if any(
    txt(e).startswith('Semua panah dependency menuju satu controller (ApiRoutes, <<Interface>>). Hanya CameraModel') for e in body()) else None

# ======================= CLASS DIAGRAM CHECKOUT (Gambar 19) =======================
rep('CheckoutModel (Class Model):', 'CheckoutModel (Class Model): getProduct dan listProducts pada data/store.js, serta validateBuyer pada core.js.')
rep('PaymentModel (Class Model):', 'PaymentModel (Class Model): orderPublic pada data/store.js dan paymentState pada core.js.')
rep('ResendAPI (Class Layanan Luar):', 'ResendAPI (Class Layanan Luar): maybeReceipt() dan sendResend() pada integrations/email.js.')
rep('BiteshipAPI, MidtransAPI, dan ResendAPI hanya memiliki function',
    'BiteshipAPI hanya memiliki function untuk memanggil layanan luar dan tidak terhubung ke Database; MidtransAPI dan ResendAPI juga menulis status ke Database.')
for pre in ('saveQuote(env, quote)', 'useQuote(env, quoteId)', 'saveOrder(env, order)', 'markFailed(env, orderId)',
            'maybeReceipt(env, orderId, force) = menjalankan', 'getOrder(env, orderId)', 'updateStatus(env, orderId, status)',
            'setSold(env, productId)', 'updateReceipt(env, orderId, status)', 'checkAndSetPaid(env, order) = menentukan',
            'openCheckout(productId)', 'searchArea(keyword)', 'getRates()', 'showPayment(token)', 'submit(event) = mengirim formulir checkout',
            'PaymentModel dan ResendAPI: relasi dependency'):
    delete(find(pre))
# PaymentModel: function baru
op = find('orderPublic(o) = membentuk')
clone_after(op, 'paymentState(status, fraud) = menerjemahkan status mentah Midtrans (settlement, capture, expire, dan lainnya) menjadi status order.')
# CheckoutForm: function asli
ap = find('apiJson(response) = membaca balasan backend.')
set_text(ap, 'apiJson(response) = membaca balasan backend.')
sp = find('startPayment(route, body) = mengirim data checkout ke ApiRoutes.')
x = clone_after(sp, 'loadSnap(clientKey, url) = memuat Midtrans Snap lalu menampilkan pembayaran.')
y = clone_after(find('checkStatus(orderId) = memeriksa status pembayaran.'), 'showPaidPopup(orderId) = menampilkan notifikasi pembayaran berhasil lalu mengarahkan Pengunjung.')
z = clone_after(y, 'setCooldown(seconds) = menahan tombol sementara setelah permintaan.')
clone_after(z, 'show(text, style) = menampilkan pesan pada halaman checkout.')
# MidtransAPI dan ResendAPI (layanan luar)
mid = find('MidtransAPI (layanan luar):')
set_text(mid, 'MidtransAPI (layanan luar): createSnap(env, orderId, amount, items, buyer) = membuat transaksi Midtrans; getMidtransStatus(env, order) = meminta status transaksi ke Midtrans; checkAndSetPaid(env, order) = menentukan status bayar dari hasil Midtrans dan memperbarui order.')
res = find('ResendAPI (layanan luar):')
set_text(res, 'ResendAPI (layanan luar): maybeReceipt(env, orderId, force) = mengirim receipt bila order lunas dan belum accepted; sendResend(env, mail) = memanggil API Resend.')
# relasi
rep('CheckoutModel dan Database, serta PaymentModel dan Database: relasi asosiasi',
    'CheckoutModel dan Database: relasi asosiasi; ApiRoutes, MidtransAPI, dan ResendAPI juga berasosiasi dengan Database karena menjalankan query D1 secara langsung. Bisa mengakses 1 data atau banyak data.')
rep('BiteshipAPI, MidtransAPI, dan ApiRoutes: relasi dependency',
    'BiteshipAPI, MidtransAPI, ResendAPI, dan ApiRoutes: relasi dependency; ApiRoutes memanggil layanan luar untuk ongkir, transaksi, status pembayaran, dan receipt.')
rep('Panah dependency dari View dan Model menuju satu controller',
    'Panah dependency dari View dan Model menuju satu controller (ApiRoutes, <<Interface>>); ApiRoutes memanggil BiteshipAPI, MidtransAPI, dan ResendAPI.')
rep('Hanya CheckoutModel dan PaymentModel yang terhubung ke Database',
    'CheckoutModel, ApiRoutes, MidtransAPI, dan ResendAPI terhubung ke Database; PaymentModel dan BiteshipAPI tidak.')


# ======================= SEQUENCE DIAGRAM =======================
def seq_section(heading_prefix, komponen, rincian):
    """Ganti butir komponen (A) dan rincian (B) pada satu sequence. rincian: daftar (jenis, teks): 'b' bullet, 'h' judul alt."""
    hd = find(heading_prefix)
    bl = body()
    i0 = bl.index(hd)
    # A. Komponen: bullet 1080 antara 'A. Komponen yang Terlibat' dan paragraf pengantar
    a_head = next(e for e in bl[i0:] if e.tag == W + 'p' and txt(e).startswith('A. Komponen yang Terlibat'))
    ia = bl.index(a_head)
    olds = []
    for e in bl[ia + 1:]:
        if e.tag == W + 'p' and left(e) == '1080':
            olds.append(e)
        else:
            break
    tmpl = olds[0]
    prev = a_head
    for t in komponen:
        el = copy.deepcopy(tmpl); set_text(el, t); prev.addnext(el); prev = el
    for e in olds:
        delete(e)
    # B. Rincian: dari judul 'B. Rincian ...' sampai paragraf polos berikutnya (catatan penutup) atau judul berikutnya
    bl = body()
    b_head = next(e for e in bl[ia:] if e.tag == W + 'p' and txt(e).startswith('B. Rincian Pemetaan'))
    ib = bl.index(b_head)
    olds = []
    for e in bl[ib + 1:]:
        if e.tag == W + 'p' and (left(e) in ('1080', '450')) and sty(e) == '':
            olds.append(e)
        else:
            break
    t_b = next(e for e in olds if left(e) == '1080')
    t_h = next(e for e in olds if left(e) == '450')
    prev = b_head
    for kind, t in rincian:
        el = copy.deepcopy(t_b if kind == 'b' else t_h)
        set_text(el, t)
        prev.addnext(el); prev = el
    for e in olds:
        delete(e)


seq_section('Sequence Diagram Fitur Melakukan Checkout Pembelian Digicam ke Database (P-005)',
    ['Aktor: Pengunjung', 'Class View (Boundary): CheckoutForm (checkout.html dan app.js)', 'Class Controller (Control): ApiRoutes (routes/api.js)',
     'Class Model (Entity): CheckoutModel (data/store.js dan core.js)', 'Class Database/koneksi: Database (DB)'],
    [('b', 'Pengunjung menekan tombol Beli unit ini pada halaman detail kamera.'),
     ('b', 'CheckoutForm memanggil method api() pada ApiRoutes untuk meminta data kamera.'),
     ('b', 'ApiRoutes memanggil method getProduct() pada CheckoutModel; CheckoutModel membaca data kamera dari Database melalui variabel DB, lalu mengembalikan data ke ApiRoutes.'),
     ('h', 'Kondisi Alternatif pertama (alt)'),
     ('b', '[true] (kamera tersedia): CheckoutForm menampilkan formulir checkout kepada Pengunjung.'),
     ('b', '[false] (kamera tidak tersedia): CheckoutForm mengeksekusi method apiJson() dan menampilkan pesan unit tidak tersedia.'),
     ('b', 'Pengunjung mengisi data pembeli dan menekan Bayar dengan Midtrans; CheckoutForm mengeksekusi method startPayment() lalu memanggil method api() pada ApiRoutes.'),
     ('b', 'ApiRoutes mengeksekusi method requireSameOrigin() dan limit(), lalu memanggil method validateBuyer() pada CheckoutModel.'),
     ('h', 'Kondisi Alternatif kedua (alt)'),
     ('b', '[true] (data pembeli valid): ApiRoutes memanggil method getProduct() pada CheckoutModel, lalu memeriksa quote ongkir di Database melalui variabel DB.'),
     ('b', '[false] (data pembeli tidak valid): ApiRoutes mengembalikan pesan kesalahan; CheckoutForm mengeksekusi method apiJson() dan menampilkan bagian data yang perlu diperbaiki.'),
     ('h', 'Kondisi Alternatif ketiga (alt)'),
     ('b', '[true] (unit tersedia dan quote berlaku): ApiRoutes menyimpan order berstatus pending ke Database melalui variabel DB sehingga unit ditahan 15 menit, lalu mengembalikan orderId dan status pending ke CheckoutForm.'),
     ('b', '[false] (unit tidak tersedia atau quote tidak berlaku): ApiRoutes mengembalikan pesan penolakan; CheckoutForm mengeksekusi method apiJson() dan menampilkan pesan unit atau ongkir.')])

seq_section('Sequence Diagram Fitur Melakukan Checkout Pembelian Digicam ke Biteship (P-005)',
    ['Aktor: Pengunjung', 'Class View (Boundary): CheckoutForm (checkout.html dan app.js)', 'Class Controller (Control): ApiRoutes (routes/api.js)',
     'Class Model (Entity): CheckoutModel (data/store.js dan core.js)', 'Class Database/koneksi: Database (DB)', 'Layanan Luar: BiteshipAPI (integrations/biteship.js)'],
    [('b', 'Pengunjung menekan Beli unit ini; CheckoutForm menampilkan formulir checkout (Gambar 20).'),
     ('b', 'Pengunjung mencari wilayah tujuan; CheckoutForm memanggil method api() pada ApiRoutes.'),
     ('b', 'ApiRoutes memanggil method biteship() pada BiteshipAPI; BiteshipAPI mengeksekusi method normalizeArea() dan mengembalikan daftar wilayah; CheckoutForm mengeksekusi method apiJson() dan menampilkan pilihan wilayah.'),
     ('b', 'Pengunjung memilih wilayah dan menekan Cek ongkir; CheckoutForm memanggil method api() pada ApiRoutes.'),
     ('b', 'ApiRoutes mengeksekusi method requireSameOrigin() dan limit(), lalu memanggil method getProduct() pada CheckoutModel, yang membaca data kamera dari Database melalui variabel DB.'),
     ('b', 'ApiRoutes memanggil method biteship() pada BiteshipAPI untuk meminta tarif ongkir.'),
     ('h', 'Kondisi Alternatif (alt)'),
     ('b', '[true] (tarif diperoleh): ApiRoutes menyimpan quote ongkir ke Database melalui variabel DB dan mengembalikan pilihan ongkir; CheckoutForm mengeksekusi method apiJson() dan menampilkan pilihan ongkir.'),
     ('b', '[false] (gagal): ApiRoutes mengembalikan pesan gagal; CheckoutForm mengeksekusi method apiJson() dan menampilkan pesan gagal layanan.')])

seq_section('Sequence Diagram Fitur Melakukan Checkout Pembelian Digicam ke Midtrans (P-005)',
    ['Aktor: Pengunjung', 'Class View (Boundary): CheckoutForm (checkout.html dan app.js)', 'Class Controller (Control): ApiRoutes (routes/api.js)',
     'Class Database/koneksi: Database (DB)', 'Layanan Luar: MidtransAPI (integrations/midtrans.js)'],
    [('b', 'Pengunjung menekan Beli unit ini; CheckoutForm menampilkan formulir checkout (Gambar 20).'),
     ('b', 'Setelah data pembeli dan ongkir terisi, Pengunjung menekan Bayar dengan Midtrans; CheckoutForm mengeksekusi method startPayment() lalu memanggil method api() pada ApiRoutes.'),
     ('b', 'ApiRoutes mengeksekusi method requireSameOrigin() dan limit(), lalu memanggil method createSnap() pada MidtransAPI.'),
     ('h', 'Kondisi Alternatif (alt)'),
     ('b', '[true] (token berhasil): ApiRoutes mengembalikan token ke CheckoutForm, lalu CheckoutForm mengeksekusi method loadSnap() dan menampilkan pembayaran Midtrans.'),
     ('b', '[false] (gagal): ApiRoutes menandai order gagal di Database melalui variabel DB dan mengembalikan pesan gagal; CheckoutForm mengeksekusi method apiJson() dan menampilkan pesan gagal.')])

seq_section('Sequence Diagram Fitur Memeriksa Status Pembayaran dan Receipt (P-006)',
    ['Aktor: Pengunjung', 'Class View (Boundary): CheckoutForm (checkout.html dan app.js)', 'Class Controller (Control): ApiRoutes (routes/api.js)',
     'Class Model (Entity): PaymentModel (data/store.js dan core.js)', 'Class Database/koneksi: Database (DB)',
     'Layanan Luar: MidtransAPI (integrations/midtrans.js) dan ResendAPI (integrations/email.js)'],
    [('b', 'Pengunjung menekan Periksa status pembayaran; CheckoutForm mengeksekusi method checkStatus() lalu memanggil method api() pada ApiRoutes.'),
     ('b', 'ApiRoutes mengeksekusi method limit(), lalu membaca order dari Database melalui variabel DB.'),
     ('b', 'ApiRoutes memanggil method checkAndSetPaid() pada MidtransAPI; MidtransAPI mengeksekusi method getMidtransStatus() untuk mengambil status dan nominal, menulis status order ke Database, lalu mengembalikan status order.'),
     ('h', 'Kondisi Alternatif pertama (alt)'),
     ('b', '[true] (lunas): ApiRoutes memanggil method maybeReceipt() pada ResendAPI, yang memeriksa status receipt di Database.'),
     ('b', '[false] (belum lunas): receipt tidak dikirim.'),
     ('h', 'Kondisi Alternatif kedua (alt), hanya berlaku untuk order lunas'),
     ('b', '[true] (receipt belum accepted): ResendAPI mengeksekusi method sendResend(), menulis status receipt ke Database, lalu mengembalikan hasil accepted atau failed ke ApiRoutes.'),
     ('b', '[false] (receipt sudah accepted): receipt tidak dikirim ulang.'),
     ('b', 'ApiRoutes membaca order terbaru dari Database, memanggil method orderPublic() pada PaymentModel, lalu mengembalikan status pembayaran dan status receipt ke CheckoutForm untuk ditampilkan.')])

seq_section('Sequence Diagram Fitur Mengelola Katalog dan Stok Kamera (YGR-002)',
    ['Aktor: Admin YUNGROLL', 'Class View (Boundary): CameraForm (admin.html dan admin-panel.js)',
     'Class Controller (Control): ApiRoutes (routes/admin.js, lib/auth.js, dan lib/http.js)', 'Class Model (Entity): CameraModel (data/store.js dan core.js)',
     'Class Database/koneksi: Database (DB untuk data kamera, PHOTOS untuk foto)'],
    [('b', 'Admin YUNGROLL mengisi data kamera, memilih foto, dan menekan Simpan ke database; CameraForm mengeksekusi method photoProblem() dan upload(), lalu memanggil method api() pada ApiRoutes.'),
     ('b', 'ApiRoutes mengeksekusi method requireAdmin() dan validImage(), menyimpan foto ke Database melalui variabel PHOTOS, lalu mengembalikan object key foto ke CameraForm.'),
     ('b', 'CameraForm memanggil method api() pada ApiRoutes untuk menyimpan data kamera; ApiRoutes mengeksekusi method requireAdmin() lagi.'),
     ('b', 'ApiRoutes memanggil method validateProduct() pada CameraModel untuk memeriksa data kamera.'),
     ('h', 'Kondisi Alternatif (alt)'),
     ('b', '[true] (data valid): ApiRoutes memanggil method validatePhotoRefs() dan updateProduct() pada CameraModel; CameraModel memeriksa foto melalui PHOTOS dan menyimpan kamera melalui DB, lalu daftar kamera terbaru ditampilkan.'),
     ('b', '[false] (tidak valid): CameraForm mengeksekusi method editorMessage() dan menampilkan pesan kesalahan kepada Admin YUNGROLL.')])

d.save(DST)
print('selesai', DST)
