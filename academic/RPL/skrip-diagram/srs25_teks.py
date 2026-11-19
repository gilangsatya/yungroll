# -*- coding: utf-8 -*-
"""SRS (25): menyelaraskan teks dengan diagram dan kode.
1. Class Diagram P-005/P-006: tambah ResendAPI (class layanan luar), sendResend pindah ke ResendAPI.
2. Sequence Gambar 20 dan 23: kondisi alternatif baru (data tidak valid, unit/quote ditolak; receipt belum/sudah accepted).
3. Notifikasi pembayaran berhasil: popup lalu Beranda -> notifikasi, lalu My orders (sudah masuk) atau Beranda (belum masuk) (D-051).
4. Istilah: 'backend' untuk program di sisi server; 'server' hanya untuk konfigurasi/hosting; 'Pengunjung' untuk pengguna website publik.
Pakai: python srs25_teks.py <sumber.docx> <keluaran.docx>"""
import copy
import sys
import docx
from docx.text.paragraph import Paragraph

SRC, DST = sys.argv[1:3]
d = docx.Document(SRC)
log = []


def paras():
    return list(d.element.body.iter('{http://schemas.openxmlformats.org/wordprocessingml/2006/main}p'))


def P(el):
    return Paragraph(el, d._body)


def full(p):
    return ''.join(r.text for r in p.runs)


def set_text(p, text):
    """Ganti seluruh teks paragraf; format run pertama dipertahankan."""
    rs = p.runs
    rs[0].text = text
    for r in rs[1:]:
        r._r.getparent().remove(r._r)


def find(prefix, contains=None, nth=0):
    hits = [P(e) for e in paras() if full(P(e)).startswith(prefix) and (contains is None or contains in full(P(e)))]
    assert len(hits) > nth, (prefix, contains, len(hits))
    return hits[nth]


def rep(prefix, old, new, contains=None, nth=0):
    p = find(prefix, contains, nth)
    t = full(p)
    assert old in t, (prefix, old)
    set_text(p, t.replace(old, new))
    log.append(f'ubah: {prefix[:40]}... [{old[:30]}]')


def clone_after(p, text):
    """Salin paragraf p (gaya dan penomoran sama), isi teks baru, sisipkan tepat sesudah p."""
    el = copy.deepcopy(p._p)
    p._p.addnext(el)
    q = P(el)
    set_text(q, text)
    return q


# ---------- 1. Class Diagram P-005/P-006 ----------
rep('Logika fitur disusun dulu sebelum menggambar Class Diagram. Fitur yang dipilih adalah P-005', 'layanan luar Biteship dan Midtrans digambarkan', 'layanan luar Biteship, Midtrans, dan Resend digambarkan')
rep('Khusus fitur checkout dan status pembayaran, class yang dibuat ada 7 class:', '7 class', '8 class')
p = find('PaymentModel (Class Model): query orders dan cameras')
set_text(p, 'PaymentModel (Class Model): query orders dan cameras pada routes/api.js serta pengaturan pengiriman receipt (maybeReceipt) pada integrations/email.js (konseptual).')
mid = find('MidtransAPI (Class Layanan Luar):')
clone_after(mid, 'ResendAPI (Class Layanan Luar): sendResend() pada integrations/email.js.')
rep('BiteshipAPI dan MidtransAPI hanya memiliki function', 'BiteshipAPI dan MidtransAPI', 'BiteshipAPI, MidtransAPI, dan ResendAPI')
p = find('PaymentModel (model): variabel orderId')
set_text(p, full(p).replace(' sendResend(env, mail) = memanggil Resend;', '').replace('sendResend(env, mail) = memanggil Resend; ', ''))
assert 'sendResend' not in full(p), full(p)
mid2 = find('MidtransAPI (layanan luar): createSnap')
clone_after(mid2, 'ResendAPI (layanan luar): sendResend(env, mail) = memanggil API Resend untuk mengirim email receipt.')
rel = find('BiteshipAPI, MidtransAPI, dan ApiRoutes: relasi dependency')
clone_after(rel, 'PaymentModel dan ResendAPI: relasi dependency; PaymentModel memanggil function sendResend() pada ResendAPI untuk mengirim receipt.')
p = find('Semua panah dependency menuju satu controller (ApiRoutes, <<Interface>>). Hanya CheckoutModel dan PaymentModel')
set_text(p, 'Panah dependency dari View dan Model menuju satu controller (ApiRoutes, <<Interface>>); ApiRoutes memanggil BiteshipAPI dan MidtransAPI, sedangkan PaymentModel memanggil ResendAPI. Hanya CheckoutModel dan PaymentModel yang terhubung ke Database; BiteshipAPI, MidtransAPI, dan ResendAPI tidak. Class bersifat konseptual karena source memakai fungsi JavaScript. Diagram ini melengkapi Sequence Diagram pada Gambar 20 sampai 23.')
log.append('class: ResendAPI ditambahkan (8 class)')

# ---------- 2a. Sequence Gambar 23 ----------
rep('Class Model (Entity): PaymentModel (query orders dan cameras, integrations/email.js)', 'integrations/email.js', 'maybeReceipt')
rep('Layanan Luar: MidtransAPI (integrations/midtrans.js) dan Resend API', 'dan Resend API', 'dan ResendAPI (integrations/email.js)')
a1 = find('[true] (paid): ApiRoutes memanggil method setSold()')
a2 = find('[false] (belum lunas): receipt tidak dikirim.')
set_text(a1, '[belum lunas]: receipt tidak dikirim.')
set_text(a2, '[lunas, receipt sudah accepted]: ApiRoutes memanggil method setSold() pada PaymentModel; receipt tidak dikirim ulang.')
clone_after(a2, '[lunas, receipt belum accepted]: ApiRoutes memanggil method setSold() dan maybeReceipt() pada PaymentModel; PaymentModel memanggil method sendResend() pada ResendAPI, lalu mencatat status receipt (updateReceipt()) ke Database melalui variabel DB. Hasil pengiriman dapat accepted atau failed.')
log.append('sequence 23: alt 3 operand')

# ---------- 2b. Sequence Gambar 20 ----------
for pre in ['ApiRoutes memanggil method useQuote() dan saveOrder() pada CheckoutModel; CheckoutModel menyimpan data ke Database', 'ApiRoutes mengembalikan orderId dan status order pending ke CheckoutForm.']:
    el = find(pre)._p
    el.getparent().remove(el)
f = find('[false] (kamera tidak tersedia): CheckoutForm mengeksekusi method apiJson()')
hdr = find('Kondisi Alternatif (alt)', nth=0)  # judul alt pertama (Gambar 20)
c = clone_after(f, 'Kondisi Alternatif kedua (alt)')
x1 = clone_after(c, '[data pembeli tidak valid]: ApiRoutes mengembalikan pesan kesalahan; CheckoutForm mengeksekusi method apiJson() dan menampilkan bagian data yang perlu diperbaiki.')
x2 = clone_after(x1, '[unit tidak tersedia atau quote tidak berlaku]: ApiRoutes memanggil method useQuote() pada CheckoutModel yang menolaknya; CheckoutForm mengeksekusi method apiJson() dan menampilkan pesan unit atau ongkir.')
clone_after(x2, '[data valid, unit tersedia, quote berlaku]: ApiRoutes memanggil method useQuote() dan saveOrder() pada CheckoutModel; CheckoutModel menyimpan order ke Database melalui variabel DB sehingga unit ditahan 15 menit, lalu ApiRoutes mengembalikan orderId dan status order pending ke CheckoutForm.')
log.append('sequence 20: alt kedua 3 operand')

# ---------- 3. Notifikasi pembayaran berhasil ----------
rep('YUNGROLL adalah bisnis penjualan kamera digital pocket', 'website menampilkan popup berhasil dan mengarahkan Pembeli ke Beranda, unit otomatis berstatus Sold, dan receipt dikirim ke email Pembeli',
    'website menampilkan notifikasi berhasil; Pembeli yang sudah masuk diarahkan ke halaman My orders, sedangkan yang belum masuk diarahkan ke Beranda dan detail order dikirim lewat email. Unit otomatis berstatus Sold dan receipt dikirim ke email Pembeli')
rep('h. Tampil pemberitahuan pembayaran berhasil', 'Tampil pemberitahuan pembayaran berhasil, lalu Pengunjung diarahkan ke Beranda;', 'Tampil notifikasi pembayaran berhasil, lalu Pengunjung diarahkan ke My orders (sudah masuk) atau Beranda (belum masuk);')
rep('AT-01: data pembeli divalidasi', 'AT-16: pembayaran lunas terverifikasi menampilkan popup Pembayaran berhasil lalu pindah ke Beranda, sedangkan status pending atau gagal tidak menampilkan popup.',
    'AT-16: pembayaran lunas terverifikasi menampilkan notifikasi pembayaran berhasil lalu pindah ke My orders (sudah masuk) atau Beranda (belum masuk), sedangkan status pending atau gagal tidak menampilkan notifikasi.')

# ---------- 4. Istilah ----------
for pre, old, new in [
    ('Tanda login yang disimpan server', 'Tanda login yang disimpan server', 'Tanda login yang disimpan backend'),
    ('2. Mengambil tarif Biteship', 'di server', 'di backend'),
    ('Harga, berat, dan dimensi paket dihitung server', 'dihitung server', 'dihitung backend'),
    ('Kata kunci berupa teks bebas', 'tanpa mengirim data ke server', 'tanpa mengirim data ke backend'),
    ('Data dibaca dari tabel cameras', 'ke server', 'ke backend'),
    ('Merek 2-60 karakter, model/unit 2-100', 'validasi di server', 'validasi di backend'),
    ('AT-01: data pembeli divalidasi', 'karena server menghitung', 'karena backend menghitung'),
    ('AT-01: data pembeli divalidasi', 'tidak mengirim jawaban ke server', 'tidak mengirim jawaban ke backend'),
    ('AT-03: endpoint admin', 'validasi di server', 'validasi di backend'),
    ('Tautan wa.me membuka aplikasi WhatsApp; pesan dikirim sendiri oleh pengguna', 'oleh pengguna', 'oleh Pengunjung'),
    ('Nomor WhatsApp admin dibaca dari konfigurasi server', 'dikirim pengguna sendiri', 'dikirim Pengunjung sendiri'),
]:
    try:
        rep(pre, old, new)
    except AssertionError:
        pass  # awalan paragraf bisa berbeda (sel tabel atau butir); dicek lewat audit istilah
# kalimat dalam sel tabel dan paragraf lain yang memuat 'menghitung total di server' / 'apiJson ... balasan server'
for el in paras():
    p = P(el)
    t = full(p)
    n = t
    n = n.replace('menghitung total di server', 'menghitung total di backend').replace('membaca balasan server', 'membaca balasan backend')
    n = n.replace('diatur sekali untuk seluruh fitur', 'diatur sekali untuk seluruh fitur')
    if n != t and p.runs:
        set_text(p, n)
        log.append('istilah (sel/butir): ' + t[:40])

d.save(DST)
print('\n'.join(log))
print('tersimpan', DST)
