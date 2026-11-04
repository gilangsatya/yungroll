# Membuat SRS_YUNGROLL_RPL_REVISED.docx dari salinan SRS Musketeers (RPL) (6).docx.
# Hanya mengisi bagian placeholder (4.5, 4.6, Bab 5, Bab 6) + penyesuaian teks seperlunya; struktur/gaya template dipertahankan.
# Jalankan: python build_srs.py <path SRS sumber> <folder output>
import re, sys, zipfile, struct, os
from xml.sax.saxutils import escape

SRC = sys.argv[1]
OUT_DIR = sys.argv[2]
DIAG = os.path.join(OUT_DIR, 'diagrams')
OUT = os.path.join(OUT_DIR, 'SRS_YUNGROLL_RPL_REVISED.docx')

# ---------- utilitas ----------
def body_spans(d):
    b0 = d.index('<w:body>') + len('<w:body>'); b1 = d.rindex('</w:body>')
    spans = []; tok = re.compile(r'<(/?)w:(p|tbl|sectPr)\b[^>]*?(/?)>'); depth = 0; cur = None
    for m in tok.finditer(d, b0, b1):
        close, name, selfc = m.group(1), m.group(2), m.group(3)
        if name == 'tbl':
            if not close:
                if depth == 0 and cur is None: cur = ('tbl', m.start())
                depth += 1
            else:
                depth -= 1
                if depth == 0 and cur and cur[0] == 'tbl': spans.append(('tbl', cur[1], m.end())); cur = None
        elif name == 'p' and depth == 0:
            if selfc: spans.append(('p', m.start(), m.end()))
            elif not close: cur = ('p', m.start())
            elif cur and cur[0] == 'p': spans.append(('p', cur[1], m.end())); cur = None
        elif name == 'sectPr' and depth == 0 and cur is None and not close:
            e = m.end() if selfc else d.index('</w:sectPr>', m.end()) + len('</w:sectPr>')
            spans.append(('sectPr', m.start(), e))
    return spans

def png_size(path):
    with open(path, 'rb') as f:
        h = f.read(24)
    return struct.unpack('>II', h[16:24])

def t(text): return escape(text)
def para(text, bold=False):
    b = '<w:b w:val="1"/><w:bCs w:val="1"/>' if bold else ''
    return ('<w:p><w:pPr><w:rPr>%s</w:rPr></w:pPr><w:r><w:rPr>%s<w:rtl w:val="0"/></w:rPr><w:t xml:space="preserve">%s</w:t></w:r></w:p>' % (b, b, t(text)))
def caption_table(text):
    return ('<w:p><w:pPr><w:spacing w:before="140" w:lineRule="auto"/><w:jc w:val="center"/><w:rPr/></w:pPr><w:r><w:rPr><w:rtl w:val="0"/></w:rPr><w:t xml:space="preserve">%s</w:t></w:r></w:p>' % t(text))
def caption_fig(text):
    return ('<w:p><w:pPr><w:spacing w:after="180" w:lineRule="auto"/><w:jc w:val="center"/><w:rPr/></w:pPr><w:r><w:rPr><w:rtl w:val="0"/></w:rPr><w:t xml:space="preserve">%s</w:t></w:r></w:p>' % t(text))

_fig_id = [100]
def figure(rid, fname, w_px, h_px, alt):
    _fig_id[0] += 1
    cx = 5500000; cy = int(cx * h_px / w_px)
    return ('<w:p><w:pPr><w:jc w:val="center"/><w:rPr/></w:pPr><w:r><w:rPr/><w:drawing><wp:inline distB="114300" distT="114300" distL="114300" distR="114300">'
            '<wp:extent cx="%d" cy="%d"/><wp:effectExtent b="0" l="0" r="0" t="0"/><wp:docPr id="%d" name="%s" descr="%s"/>'
            '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="0" name="%s"/><pic:cNvPicPr preferRelativeResize="0"/></pic:nvPicPr>'
            '<pic:blipFill><a:blip r:embed="%s"/><a:srcRect b="0" l="0" r="0" t="0"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>'
            '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="%d" cy="%d"/></a:xfrm><a:prstGeom prst="rect"/><a:ln/></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>'
            % (cx, cy, _fig_id[0], fname, t(alt), fname, rid, cx, cy))

def table(widths, header, rows):
    """Tabel bergaya Tabel 1 (garis tunggal, font 9,5 pt, tanpa isian warna)."""
    total = sum(widths)
    def cell(w, txt, first_col, header_row, last_row=False):
        top = 'single' if header_row else 'nil'
        left = 'single' if first_col else 'nil'
        return ('<w:tc><w:tcPr><w:tcW w:w="%d" w:type="dxa"/><w:tcBorders><w:top w:color="000000" w:space="0" w:sz="%d" w:val="%s"/><w:left w:color="000000" w:space="0" w:sz="%d" w:val="%s"/>'
                '<w:bottom w:color="000000" w:space="0" w:sz="19" w:val="single"/><w:right w:color="000000" w:space="0" w:sz="19" w:val="single"/></w:tcBorders>'
                '<w:tcMar><w:top w:w="0.0" w:type="dxa"/><w:left w:w="100.0" w:type="dxa"/><w:bottom w:w="0.0" w:type="dxa"/><w:right w:w="100.0" w:type="dxa"/></w:tcMar><w:vAlign w:val="top"/></w:tcPr>'
                '<w:p><w:pPr><w:spacing w:after="40" w:before="20" w:line="276" w:lineRule="auto"/><w:rPr>%s<w:sz w:val="19"/><w:szCs w:val="19"/></w:rPr></w:pPr>'
                '<w:r><w:rPr>%s<w:sz w:val="19"/><w:szCs w:val="19"/><w:rtl w:val="0"/></w:rPr><w:t xml:space="preserve">%s</w:t></w:r></w:p></w:tc>'
                % (w, 19 if header_row else 0, top, 19 if first_col else 0, left,
                   '<w:b w:val="1"/><w:bCs w:val="1"/>' if header_row else '', '<w:b w:val="1"/><w:bCs w:val="1"/>' if header_row else '', t(txt)))
    out = ['<w:tbl><w:tblPr><w:tblStyle w:val="Table2"/><w:tblW w:w="%d" w:type="dxa"/><w:jc w:val="left"/><w:tblBorders>'
           '<w:top w:color="000000" w:space="0" w:sz="0" w:val="nil"/><w:left w:color="000000" w:space="0" w:sz="0" w:val="nil"/><w:bottom w:color="000000" w:space="0" w:sz="0" w:val="nil"/>'
           '<w:right w:color="000000" w:space="0" w:sz="0" w:val="nil"/><w:insideH w:color="000000" w:space="0" w:sz="0" w:val="nil"/><w:insideV w:color="000000" w:space="0" w:sz="0" w:val="nil"/></w:tblBorders>'
           '<w:tblLayout w:type="fixed"/><w:tblLook w:val="0600"/></w:tblPr><w:tblGrid>%s</w:tblGrid>' % (total, ''.join('<w:gridCol w:w="%d"/>' % w for w in widths))]
    out.append('<w:tr><w:trPr><w:cantSplit w:val="1"/><w:trHeight w:val="330" w:hRule="atLeast"/><w:tblHeader w:val="1"/></w:trPr>' + ''.join(cell(w, h, i == 0, True) for i, (w, h) in enumerate(zip(widths, header))) + '</w:tr>')
    for r in rows:
        out.append('<w:tr><w:trPr><w:cantSplit w:val="1"/><w:trHeight w:val="400" w:hRule="atLeast"/></w:trPr>' + ''.join(cell(w, c, i == 0, False) for i, (w, c) in enumerate(zip(widths, r))) + '</w:tr>')
    out.append('</w:tbl>')
    return ''.join(out)

# ---------- baca sumber ----------
z = zipfile.ZipFile(SRC)
files = {i.filename: z.read(i.filename) for i in z.infolist()}
order = [i.filename for i in z.infolist()]
d = files['word/document.xml'].decode('utf8')
sp = body_spans(d)

def ptext(i):
    seg = d[sp[i][1]:sp[i][2]]
    return ''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', seg))
PLACE = 'Belum dicantumkan dalam SRS terakhir'
place_idx = [i for i in range(len(sp)) if sp[i][0] == 'p' and PLACE in ptext(i)]
assert len(place_idx) == 11, place_idx
# urutan placeholder: 4.5.1, 4.5.2.1, 4.5.2.2, 4.6.1, 4.6.2, 5.1.1, 5.1.2.1, 5.1.2.2, 5.1.2.3, 6.1, 6.2
H = {'erd': place_idx[0], 'c1': place_idx[1], 'c2': place_idx[2], 's1': place_idx[3], 's2': place_idx[4], 'use': place_idx[5], 'perf': place_idx[6], 'space': place_idx[7], 'sec': place_idx[8], 'data': place_idx[9], 'val': place_idx[10]}

# ---------- gambar ----------
imgs = [('erd_yungroll.png', 'rId21'), ('class_checkout.png', 'rId22'), ('class_katalog_admin.png', 'rId23'), ('sequence_checkout.png', 'rId24'), ('sequence_admin.png', 'rId25')]
dims = {n: png_size(os.path.join(DIAG, n)) for n, _ in imgs}
rid = dict(imgs)
def fig(n, alt): return figure(rid[n], n, dims[n][0], dims[n][1], alt)

# ---------- isi ----------
B = {}
B['erd'] = ''.join([
    para('Basis data YUNGROLL menggunakan Cloudflare D1 (SQLite) dengan skema yang didefinisikan pada berkas migrasi database. Gambar 11 memperlihatkan entitas dan relasinya, sedangkan Tabel 13 merinci fungsi setiap entitas.'),
    fig('erd_yungroll.png', 'Entity Relationship Diagram database YUNGROLL'),
    caption_fig('Gambar 11. Entity Relationship Diagram Database YUNGROLL'),
    para('Relasi pada Gambar 11 bersifat logis. Skema D1 tidak mendefinisikan FOREIGN KEY, sehingga keterkaitan product_id dan order_id dijaga oleh logika Worker. Detail kamera selain merek, model, harga, status, dan publikasi (misalnya warna, deskripsi kondisi, serta referensi foto) disimpan sebagai JSON pada kolom data_json.'),
    caption_table('Tabel 13. Rincian Entitas Database'),
    table([1900, 4000, 2860], ['Entitas', 'Fungsi', 'Kunci dan Relasi'], [
        ['cameras', 'Data kamera yang dikelola admin. Hanya baris dengan published bernilai 1 yang tampil pada katalog publik.', 'PK id; berelasi 1:N dengan orders dan shipping_quotes melalui product_id.'],
        ['orders', 'Order checkout (kind checkout) dan transaksi uji (kind test) beserta status pembayaran dan status receipt.', 'PK order_id; FK logis product_id ke cameras.id.'],
        ['shipping_quotes', 'Tarif ongkir dari Biteship yang dipilih pengunjung; memiliki waktu kedaluwarsa dan hanya dapat dipakai satu kali.', 'PK id; FK logis product_id ke cameras.id.'],
        ['receipt_attempts', 'Riwayat percobaan pengiriman receipt melalui Resend, dicatat terpisah dari status pembayaran.', 'PK id; FK logis order_id ke orders.order_id.'],
        ['admin_sessions', 'Sesi login admin beserta token CSRF dan waktu kedaluwarsa.', 'PK id; tanpa relasi.'],
        ['rate_limits', 'Penghitung pembatasan percobaan permintaan, misalnya percobaan login.', 'PK id; tanpa relasi.'],
        ['quiz_config', 'Konfigurasi kuis rekomendasi kamera yang diatur dari dashboard admin (satu baris). [PERLU KONFIRMASI: kuis belum tercakup pada use case YGR-001 s.d. YGR-009.]', 'PK id (selalu 1); tanpa relasi.'],
    ]),
    para(' '),
])
B['c1'] = ''.join([
    para('Gambar 12 menampilkan kelas konseptual untuk fitur checkout dan pemeriksaan pembayaran. Kelas data (Camera, Order, ShippingQuote, ReceiptAttempt) mengikuti tabel D1, sedangkan CheckoutService serta kelas layanan eksternal memetakan fungsi dan rute backend pada Cloudflare Workers. Kode website ditulis berbasis fungsi JavaScript, bukan kelas berorientasi objek, sehingga diagram ini berfungsi sebagai model konseptual.'),
    fig('class_checkout.png', 'Class diagram fitur checkout dan pembayaran'),
    caption_fig('Gambar 12. Class Diagram Fitur Checkout dan Pembayaran (YGR-005, YGR-006)'),
    para('a. Order menyimpan status pembayaran (status) dan status receipt (receipt_status) secara terpisah, sesuai kebutuhan YGR-006.'),
    para('b. ShippingQuote memiliki waktu kedaluwarsa dan penanda penggunaan (used_at) sehingga satu tarif hanya dapat dipakai untuk satu order.'),
    para('c. Verifikasi pembayaran dilakukan CheckoutService melalui MidtransClient pada sisi server; hasilnya menentukan apakah ResendClient dipanggil.'),
])
B['c2'] = ''.join([
    para('Gambar 13 menampilkan kelas konseptual untuk fitur login admin dan pengelolaan katalog. AdminRoutes mewakili rute backend admin yang memakai AdminSession, RateLimit, ProductValidator, dan PhotoUploader sebelum data Camera disimpan.'),
    fig('class_katalog_admin.png', 'Class diagram fitur login admin dan pengelolaan katalog'),
    caption_fig('Gambar 13. Class Diagram Fitur Login Admin dan Pengelolaan Katalog (YGR-008, YGR-009)'),
    para('a. Rute tulis admin mensyaratkan sesi yang valid, token CSRF, dan origin yang sama melalui requireAdmin.'),
    para('b. ProductValidator memeriksa merek, model, harga, status, panjang deskripsi kondisi, serta jumlah foto sebelum data disimpan.'),
    para('c. PhotoUploader hanya menerima JPEG, PNG, dan WebP dengan ukuran maksimal 4 MiB dan menyimpan berkas ke R2 dengan nama acak.'),
])
B['s1'] = ''.join([
    para('Gambar 14 menunjukkan urutan interaksi dari pemilihan wilayah dan ongkir, pembuatan transaksi Midtrans, hingga pemeriksaan status pembayaran dan pengiriman receipt. Nama rute mengikuti implementasi backend.'),
    fig('sequence_checkout.png', 'Sequence diagram fitur checkout dan pembayaran'),
    caption_fig('Gambar 14. Sequence Diagram Fitur Checkout dan Pembayaran (YGR-005, YGR-006)'),
    para('Receipt hanya dikirim bila status pembayaran terverifikasi lunas (pesan 25 pada Gambar 14). Backend juga menyediakan rute notifikasi Midtrans untuk pembaruan status; rute tersebut tidak digambarkan agar diagram tetap ringkas dan keberhasilannya pada layanan live belum diuji.'),
])
B['s2'] = ''.join([
    para('Gambar 15 menunjukkan urutan interaksi login admin, pemuatan daftar kamera, unggah foto, dan penyimpanan data kamera.'),
    fig('sequence_admin.png', 'Sequence diagram fitur login admin dan pengelolaan katalog'),
    caption_fig('Gambar 15. Sequence Diagram Fitur Login Admin dan Pengelolaan Katalog (YGR-008, YGR-009)'),
    para('Unggah foto dan penyimpanan data memerlukan sesi login serta token CSRF (pesan 12 dan 16 pada Gambar 15).'),
])
B['use'] = ''.join([
    para('a. Pesan kesalahan dan petunjuk transaksi ditulis dalam bahasa Indonesia dan menjelaskan tindakan perbaikan yang perlu dilakukan pengguna.'),
    para('b. Tampilan harus dapat dipakai tanpa gulir horizontal pada lebar layar mulai 360 px hingga desktop.'),
    para('c. Elemen interaktif dirancang memiliki area sentuh sekitar 44 px, dan kolom isian memakai ukuran huruf 16 px agar browser seluler tidak memperbesar halaman secara otomatis.'),
    para('d. Fokus keyboard harus terlihat pada tautan, tombol, dan kolom isian; animasi dikurangi atau dimatikan bagi pengguna dengan preferensi reduced motion.'),
    para('e. Setiap operasi checkout dan admin memberikan umpan balik hasil (berhasil, gagal, atau menunggu).'),
    para('f. Pengujian kegunaan bersama pengguna nyata belum dilakukan. [PERLU KONFIRMASI: metode dan target, misalnya System Usability Scale.]'),
])
B['perf'] = ''.join([
    para('a. Data katalog disajikan Worker melalui /data.js dengan header cache no-store sehingga perubahan dari admin langsung terbaca pada kunjungan berikutnya.'),
    para('b. Aset statis dilayani oleh Cloudflare Static Assets. Font dihosting sendiri (empat berkas woff2) tanpa permintaan ke domain font eksternal, dan gambar di bawah layar awal dimuat tertunda (lazy loading).'),
    para('c. Animasi antarmuka hanya memakai properti transform dan opacity serta dijeda saat di luar layar atau tab tidak aktif.'),
    para('d. Pemanggilan layanan eksternal dari backend memakai batas waktu (misalnya 15 detik pada Midtrans) agar permintaan tidak menggantung.'),
    para('e. Target waktu muat halaman dan jumlah pengguna serentak belum ditetapkan dan belum diukur. [PERLU KONFIRMASI: target dan hasil pengukuran.]'),
])
B['space'] = ''.join([
    para('a. Berkas foto berukuran maksimal 4 MiB; setiap unit maksimal 4 foto kondisi dan 6 foto hasil jepretan, sehingga penggunaan R2 per unit paling banyak sekitar 40 MiB.'),
    para('b. Deskripsi kondisi maksimal 4.000 karakter dan isi permintaan JSON maksimal 64 KiB.'),
    para('c. Aset statis website (foto contoh, gambar kamera, dan font) berukuran sekitar 6 MB pada saat dokumen ini disusun.'),
    para('d. Sesi admin yang kedaluwarsa dihapus saat login berikutnya; penghitung pembatasan permintaan memiliki waktu kedaluwarsa sendiri.'),
    para('e. Kuota penyimpanan D1 dan R2 mengikuti paket Cloudflare yang dipilih. [PERLU KONFIRMASI: paket dan kuota yang digunakan.]'),
])
B['sec'] = ''.join([
    para('a. Login admin memakai password yang disimpan sebagai secret pada Cloudflare (bukan pada kode), minimal 14 karakter untuk lingkungan daring dan 10 karakter untuk lokal; nilai contoh bawaan ditolak.'),
    para('b. Sesi admin berlaku 8 jam melalui cookie HttpOnly dengan atribut SameSite=Strict dan, pada HTTPS, Secure serta awalan __Host-.'),
    para('c. Seluruh rute tulis admin wajib memiliki sesi valid, token CSRF (header X-Admin-CSRF), dan origin yang sama.'),
    para('d. Percobaan login dibatasi 6 kali dalam 15 menit; endpoint publik tertentu (katalog, wilayah, tarif, checkout, status pembayaran) juga dibatasi laju permintaannya.'),
    para('e. Permintaan JSON wajib bertipe application/json dengan ukuran maksimal 64 KiB; unggahan foto diperiksa tipe, ukuran 4 MiB, dan magic bytes, serta menolak SVG dan HTML.'),
    para('f. Harga dan ongkir tidak dipercaya dari browser. Total dihitung ulang di server, quote ongkir hanya berlaku sementara dan satu kali pakai, dan status pembayaran diverifikasi ke Midtrans dari server. Notifikasi Midtrans diverifikasi dengan signature SHA-512.'),
    para('g. Setiap respons membawa header keamanan: Content-Security-Policy tanpa unsafe-inline pada halaman publik dan admin (halaman checkout dilonggarkan hanya untuk Midtrans Snap Sandbox dan Turnstile), Strict-Transport-Security, X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy, dan Cross-Origin-Opener-Policy.'),
    para('h. Halaman admin dan API tidak diindeks mesin pencari (X-Robots-Tag dan robots.txt). Kunci API Midtrans, Biteship, dan Resend hanya disimpan sebagai secret dan tidak ditampilkan kepada pengunjung.'),
    para('i. Verifikasi anti-bot Cloudflare Turnstile didukung tetapi bersifat opsional dan belum diaktifkan pada konfigurasi saat ini.'),
    para('j. Pemeriksaan keamanan saat ini berupa uji otomatis berbasis mock dan pemeriksaan header; uji penetrasi belum dilakukan. Kebijakan privasi dan masa simpan data pembeli (nama, telepon, email, alamat) belum ditetapkan. [PERLU KONFIRMASI]'),
])
B['data'] = ''.join([
    para('Ketentuan data berikut mengikuti skema database dan aturan validasi backend. Seluruh data kamera pada lingkungan uji berstatus demo dan bukan stok nyata.'),
    caption_table('Tabel 14. Ketentuan Data'),
    table([2100, 2300, 4360], ['Data', 'Penyimpanan', 'Ketentuan'], [
        ['Merek', 'cameras.brand', 'Teks 2 sampai 60 karakter, wajib diisi.'],
        ['Model atau unit', 'cameras.model', 'Teks 2 sampai 100 karakter, wajib diisi.'],
        ['Harga', 'cameras.price', 'Bilangan bulat rupiah, 1.000 sampai 1.000.000.000.'],
        ['Status stok', 'cameras.status', 'Salah satu dari Ready, On hold, atau Sold.'],
        ['Publikasi', 'cameras.published', 'Bernilai 0 (draft) atau 1 (terbit); hanya nilai 1 yang tampil pada katalog publik.'],
        ['Kategori dan warna', 'data_json', 'Kategori maksimal 50 karakter (bawaan Digicam); warna maksimal 30 karakter.'],
        ['Deskripsi kondisi', 'data_json', 'Maksimal 4.000 karakter.'],
        ['Foto kondisi', 'data_json', 'Maksimal 4 foto.'],
        ['Foto hasil jepretan', 'data_json', 'Maksimal 6 foto.'],
        ['Berkas foto', 'Cloudflare R2', 'JPEG, PNG, atau WebP; maksimal 4 MiB; nama berkas acak (UUID).'],
        ['Nama penerima', 'orders.buyer_name', '3 sampai 100 karakter dan memuat huruf.'],
        ['Nomor HP', 'orders.buyer_phone', 'Nomor seluler Indonesia berformat 08xxxxxxxxxx (atau awalan +62 atau 62), 8 sampai 11 digit setelah angka 8.'],
        ['Email', 'orders.buyer_email', '6 sampai 120 karakter, berformat email valid, dan sama dengan isian konfirmasi email.'],
        ['Alamat', 'orders.address', '15 sampai 600 karakter.'],
        ['Wilayah tujuan', 'orders.destination_area_id', 'Dipilih dari hasil pencarian wilayah; 6 sampai 120 karakter berupa huruf, angka, garis bawah, atau tanda hubung.'],
        ['Status pembayaran', 'orders.status', 'Dipetakan dari status Midtrans: pending, paid, review, cancel, deny, expire, failure, refund, atau partial_refund.'],
        ['Status receipt', 'orders.receipt_status', 'Salah satu dari not_sent, sending, accepted, atau failed.'],
        ['Sesi admin', 'admin_sessions.expires_at', 'Berlaku 8 jam sejak login.'],
        ['Quote ongkir', 'shipping_quotes', 'Berlaku sementara (expires_at) dan hanya dapat dipakai satu kali (used_at).'],
    ]),
    para(' '),
])
B['val'] = ''.join([
    para('Validasi dilakukan pada backend (src/core.js dan src/worker.js) sehingga tidak bergantung pada pemeriksaan di browser. Kesalahan dari sisi pengguna dikembalikan dengan kode status 4xx dan pesan berbahasa Indonesia; kesalahan internal (5xx) hanya menampilkan pesan umum tanpa detail teknis.'),
    caption_table('Tabel 15. Aturan Validasi dan Pesan Kesalahan'),
    table([2300, 3000, 3460], ['Kondisi', 'Aturan', 'Pesan yang ditampilkan'], [
        ['Nama penerima salah', 'Kurang dari 3 atau lebih dari 100 karakter, atau tanpa huruf.', 'Nama penerima minimal 3 dan maksimal 100 karakter.'],
        ['Nomor HP salah', 'Tidak sesuai format seluler Indonesia.', 'Nomor HP Indonesia tidak valid. Gunakan 08xxxxxxxxxx.'],
        ['Email salah', 'Format atau panjang email tidak valid.', 'Isi alamat email yang valid.'],
        ['Konfirmasi email berbeda', 'Email dan konfirmasi email tidak sama.', 'Konfirmasi email tidak sama. Periksa kembali alamat email.'],
        ['Alamat salah', 'Kurang dari 15 atau lebih dari 600 karakter.', 'Alamat lengkap perlu 15–600 karakter, termasuk patokan/RT/RW jika ada.'],
        ['Wilayah belum dipilih', 'Identitas wilayah tidak sesuai ketentuan.', 'Pilih wilayah tujuan dari hasil pencarian.'],
        ['Unit tidak dapat dibeli', 'Kamera tidak terbit atau tidak berstatus Ready (kode 409).', 'Unit tidak tersedia untuk checkout.'],
        ['Quote ongkir tidak valid', 'Quote tidak ditemukan, kedaluwarsa, atau sudah dipakai (kode 409).', 'Quote ongkir sudah digunakan. Cek ongkir ulang.'],
        ['Manipulasi harga', 'Permintaan memuat bidang harga, ongkir, atau jumlah dari klien.', 'Manipulasi harga/ongkir tidak diizinkan.'],
        ['Data kamera salah', 'Merek, model, harga, atau status di luar ketentuan.', 'Periksa merek, model, harga dan status stok.'],
        ['Jumlah foto berlebih', 'Lebih dari 4 foto kondisi atau 6 foto hasil jepretan.', 'Daftar gambar tidak valid. Maksimal 4 foto kondisi dan 6 hasil jepretan.'],
        ['Format foto salah', 'Tipe bukan JPEG, PNG, atau WebP (kode 415).', 'Unggah JPG/PNG/WebP. Konversi HEIC menjadi JPEG.'],
        ['Isi foto tidak sesuai', 'Magic bytes tidak cocok dengan tipe yang dinyatakan (kode 415).', 'Isi file tidak sesuai format foto.'],
        ['Foto terlalu besar', 'Lebih dari 4 MiB (kode 413).', 'Foto maksimal 4 MB.'],
        ['Password salah', 'Password tidak cocok (kode 401).', 'Password tidak sesuai.'],
        ['Terlalu banyak percobaan', 'Melebihi batas permintaan (kode 429).', 'Terlalu banyak percobaan. Coba lagi sebentar.'],
        ['Sesi tidak valid', 'Tidak ada sesi aktif atau sesi kedaluwarsa (kode 401).', 'Sesi habis. Silakan login.'],
        ['Token CSRF salah', 'Header X-Admin-CSRF tidak cocok dengan sesi (kode 403).', 'Token CSRF tidak sesuai. Login ulang.'],
        ['Isi permintaan salah', 'Bukan application/json, JSON rusak, atau lebih dari 64 KiB.', 'Kirim data sebagai application/json. / Data JSON tidak valid. / Formulir terlalu besar.'],
    ]),
    para(' '),
])

# ---------- terapkan penggantian (dari belakang ke depan) ----------
edits = []   # (start, end, newxml)
for key, idx in H.items():
    edits.append((sp[idx][1], sp[idx][2], B[key]))

# judul subbab yang berisi xxxx
def retitle(idx, old, new):
    seg = d[sp[idx][1]:sp[idx][2]]
    assert old in seg, (idx, old)
    edits.append((sp[idx][1], sp[idx][2], seg.replace(old, new)))
heads = [i for i in range(len(sp)) if sp[i][0] == 'p' and 'Fitur xxxx' in ptext(i)]
# urutan kemunculan: TOC 4.5.2.1, TOC 4.5.2.2, TOC 4.6.1, TOC 4.6.2, lalu judul asli 4.5.2.1, 4.5.2.2, 4.6.1, 4.6.2
assert len(heads) == 8, heads
names = ['Class Diagram Fitur Checkout dan Pembayaran', 'Class Diagram Fitur Login dan Pengelolaan Katalog', 'Sequence Diagram Fitur Checkout dan Pembayaran', 'Sequence Diagram Fitur Login dan Pengelolaan Katalog']
olds = ['Class Diagram Fitur xxxx', 'Class Diagram Fitur xxxx', 'Sequence Diagram Fitur xxxx', 'Sequence Diagram Fitur xxxx']
for k, idx in enumerate(heads):
    retitle(idx, olds[k % 4], names[k % 4])

# teks pengantar yang perlu mengikuti isi dokumen
def retext(idx, old_sub, new_sub):
    seg = d[sp[idx][1]:sp[idx][2]]
    assert old_sub in seg, (idx, old_sub)
    edits.append((sp[idx][1], sp[idx][2], seg.replace(old_sub, new_sub)))
i_intro = next(i for i in range(len(sp)) if sp[i][0] == 'p' and ptext(i).startswith('Dokumen Spesifikasi Kebutuhan Perangkat Lunak (SRS) menjelaskan'))
retext(i_intro, 'Use Case Deskripsi, dan Activity Diagram sebagai acuan pengembangan dan pengujian.', 'Use Case Deskripsi, Activity Diagram, kebutuhan database, Sequence Diagram, kebutuhan non-fungsional, dan kebutuhan teknis implementasi coding sebagai acuan pengembangan dan pengujian.')
i_desc = next(i for i in range(len(sp)) if sp[i][0] == 'p' and ptext(i).startswith('Dokumen memuat Bab 1 Pendahuluan'))
old_full = ptext(i_desc)
retext(i_desc, old_full.split('Rancangan lanjutan')[0].rstrip() and 'Rancangan lanjutan dikerjakan sesuai tahapan penugasan RPL.', 'Bab 4 juga memuat Kebutuhan Database dan Sequence Diagram, diikuti Bab 5 Kebutuhan Non-Fungsional dan Bab 6 Kebutuhan Teknis Implementasi Coding.')

# riwayat revisi: tambah baris Revisi 3
i_rev = next(i for i in range(len(sp)) if sp[i][0] == 'tbl' and 'Keterangan Revisi' in ptext(i))
tb = d[sp[i_rev][1]:sp[i_rev][2]]
rows = re.findall(r'<w:tr>.*?</w:tr>', tb, re.S)
last = rows[-1]
new = last
for old_t, new_t in [('Revisi 2', 'Revisi 3'), ('28 Oktober 2026', '30 Oktober 2026')]:
    assert old_t in new, old_t
    new = new.replace(old_t, new_t)
m = re.search(r'Pemindahan ke template resmi[^<]*', new); assert m
new = new.replace(m.group(0), 'Melengkapi subbab 4.5 (ERD, class diagram), 4.6 (sequence diagram), Bab 5 (kebutuhan non-fungsional), dan Bab 6 (ketentuan data dan validasi) berdasarkan skema dan kode website.')
new = re.sub(r'w14:paraId="[0-9A-F]+"', '', new)
edits.append((sp[i_rev][1], sp[i_rev][2], tb.replace(last, last + new)))

# terapkan dari belakang
edits.sort(key=lambda e: e[0], reverse=True)
for s0, e0, xml in edits:
    d = d[:s0] + xml + d[e0:]

# ---------- paket ----------
files['word/document.xml'] = d.encode('utf8')
rels = files['word/_rels/document.xml.rels'].decode('utf8')
add = ''.join('<Relationship Id="%s" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/%s"/>' % (rid[n], n) for n, _ in imgs)
files['word/_rels/document.xml.rels'] = rels.replace('</Relationships>', add + '</Relationships>').encode('utf8')
ct = files['[Content_Types].xml'].decode('utf8')
if 'Extension="png"' not in ct:
    ct = ct.replace('<Default ContentType="image/gif" Extension="gif"/>', '<Default ContentType="image/gif" Extension="gif"/><Default ContentType="image/png" Extension="png"/>')
files['[Content_Types].xml'] = ct.encode('utf8')
for n, _ in imgs:
    files['word/media/' + n] = open(os.path.join(DIAG, n), 'rb').read(); order.append('word/media/' + n)
os.makedirs(OUT_DIR, exist_ok=True)
with zipfile.ZipFile(OUT, 'w', zipfile.ZIP_DEFLATED) as zo:
    first = '[Content_Types].xml'
    for name in [first] + [n for n in order if n != first]:
        zo.writestr(name, files[name])
print('ditulis', OUT, len(d))
