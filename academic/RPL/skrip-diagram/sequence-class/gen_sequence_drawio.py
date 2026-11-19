# -*- coding: utf-8 -*-
"""Membuat Sequence-Diagram-YUNGROLL.drawio (5 halaman) dari transkripsi gambar final SRS (Gambar 20 sampai 24).
Pesan: c = panggilan (garis penuh), r = return (putus-putus), s = pesan ke diri sendiri, alt = kotak alt.
Lifeline dimulai tepat di bawah label simbol sehingga menyambung ke elemen paling atas (permintaan dosen)."""
from xml.sax.saxutils import quoteattr
import sys

W = 1344
c = lambda a, b, t: ('c', a, b, t)
r = lambda a, b, t='return': ('r', a, b, t)
s = lambda a, t: ('s', a, a, t)
note = lambda a, t: ('n', a, a, t)
alt = lambda *ops: ('alt', ops)

DIAGRAMS = [
 ('Sequence Gambar 20 - Checkout ke Database (P-005)', 'seq20',
  [('Pengunjung', 'actor'), ('CheckoutForm', 'boundary'), ('ApiRoutes', 'control'), ('CheckoutModel', 'entity'), ('Database', 'box')],
  [c(0,1,'Menekan Beli unit ini'), c(1,2,'api()'), c(2,3,'getProduct()'), c(3,4,'baca kamera (DB)'), r(4,3), r(3,2), r(2,1,'data kamera'),
   alt(('true', [c(1,0,'Menampilkan formulir')]), ('false', [s(1,'apiJson()'), c(1,0,'Pesan unit tidak tersedia')])),
   c(0,1,'Mengisi data lalu menekan Bayar dengan Midtrans'), s(1,'startPayment()'), c(1,2,'api()'), s(2,'requireSameOrigin()'), s(2,'limit()'),
   c(2,3,'validateBuyer()'), r(3,2),
   alt(('true', [c(2,3,'getProduct()'), c(3,4,'baca kamera (DB)'), r(4,3), r(3,2), c(2,4,'cek quote ongkir (DB)'), r(4,2)]),
       ('false', [r(2,1,'pesan kesalahan'), s(1,'apiJson()'), c(1,0,'Pesan data perlu diperbaiki')])),
   alt(('true', [c(2,4,'simpan order pending (DB)'), r(4,2), r(2,1,'orderId, status pending')]),
       ('false', [r(2,1,'pesan penolakan'), s(1,'apiJson()'), c(1,0,'Pesan unit atau ongkir')]))]),
 ('Sequence Gambar 21 - Checkout ke Biteship (P-005)', 'seq21',
  [('Pengunjung', 'actor'), ('CheckoutForm', 'boundary'), ('ApiRoutes', 'control'), ('CheckoutModel', 'entity'), ('Database', 'box'), ('BiteshipAPI', 'box')],
  [c(0,1,'Menekan Beli unit ini'), c(1,0,'Menampilkan formulir'), c(0,1,'Mencari wilayah'), c(1,2,'api()'),
   c(2,5,'biteship()'), s(5,'normalizeArea()'), r(5,2,'daftar wilayah'), r(2,1,'daftar wilayah'), s(1,'apiJson()'), c(1,0,'Pilihan wilayah'),
   c(0,1,'Menekan Cek ongkir'), c(1,2,'api()'), s(2,'requireSameOrigin()'), s(2,'limit()'), c(2,3,'getProduct()'), c(3,4,'baca kamera (DB)'), r(4,3), r(3,2),
   c(2,5,'biteship()'), r(5,2,'tarif ongkir'),
   alt(('true', [c(2,4,'simpan quote ongkir (DB)'), r(4,2), r(2,1,'pilihan ongkir'), s(1,'apiJson()'), c(1,0,'Pilihan ongkir')]),
       ('false', [r(2,1,'pesan gagal'), s(1,'apiJson()'), c(1,0,'Pesan gagal layanan')]))]),
 ('Sequence Gambar 22 - Checkout ke Midtrans (P-005)', 'seq22',
  [('Pengunjung', 'actor'), ('CheckoutForm', 'boundary'), ('ApiRoutes', 'control'), ('Database', 'box'), ('MidtransAPI', 'box')],
  [c(0,1,'Menekan Beli unit ini'), c(1,0,'Menampilkan formulir'), c(0,1,'Mengisi data lalu menekan Bayar dengan Midtrans'), s(1,'startPayment()'),
   c(1,2,'api()'), s(2,'requireSameOrigin()'), s(2,'limit()'), c(2,4,'createSnap()'), r(4,2,'token atau gagal'),
   alt(('true', [r(2,1,'token'), s(1,'loadSnap()'), c(1,0,'Pembayaran Midtrans')]),
       ('false', [c(2,3,'tandai order gagal (DB)'), r(3,2), r(2,1,'pesan gagal'), s(1,'apiJson()'), c(1,0,'Pesan gagal')]))]),
 ('Sequence Gambar 23 - Status Pembayaran dan Receipt (P-006)', 'seq23',
  [('Pengunjung', 'actor'), ('CheckoutForm', 'boundary'), ('ApiRoutes', 'control'), ('PaymentModel', 'entity'), ('Database', 'box'), ('MidtransAPI', 'box'), ('ResendAPI', 'box')],
  [c(0,1,'Periksa status pembayaran'), s(1,'checkStatus()'), c(1,2,'api()'), s(2,'limit()'), c(2,4,'baca order (DB)'), r(4,2),
   c(2,5,'checkAndSetPaid()'), s(5,'getMidtransStatus()'), c(5,4,'tulis status (DB)'), r(4,5), r(5,2,'status order'),
   alt(('true', [c(2,6,'maybeReceipt()'), c(6,4,'cek status receipt (DB)'), r(4,6)]),
       ('false', [note(2,'receipt tidak dikirim')])),
   alt(('true', [s(6,'sendResend()'), c(6,4,'tulis status receipt (DB)'), r(4,6), r(6,2,'accepted atau failed')]),
       ('false', [note(6,'receipt tidak dikirim ulang')])),
   c(2,4,'baca order terbaru (DB)'), r(4,2), c(2,3,'orderPublic()'), r(3,2), r(2,1,'status dan receipt'), c(1,0,'Menampilkan status')]),
 ('Sequence Gambar 24 - Mengelola Katalog dan Stok Kamera (YGR-002)', 'seq24',
  [('Admin YUNGROLL', 'actor'), ('CameraForm', 'boundary'), ('ApiRoutes', 'control'), ('CameraModel', 'entity'), ('Database', 'box')],
  [c(0,1,'Menekan Simpan ke database'), s(1,'photoProblem()'), s(1,'upload()'), c(1,2,'api()'), s(2,'requireAdmin()'), s(2,'validImage()'),
   c(2,4,'simpan foto (PHOTOS)'), r(4,2,'object key'), r(2,1,'object key foto'),
   c(1,2,'api()'), s(2,'requireAdmin()'), c(2,3,'validateProduct()'), r(3,2),
   alt(('true', [c(2,3,'validatePhotoRefs()'), c(3,4,'periksa foto (PHOTOS)'), r(4,3), r(3,2), c(2,3,'updateProduct()'), c(3,4,'simpan kamera (DB)'), r(4,3), r(3,2),
                 r(2,1,'daftar kamera terbaru'), c(1,0,'Menampilkan daftar')]),
       ('false', [r(2,1,'pesan kesalahan'), s(1,'editorMessage()'), c(1,0,'Pesan kesalahan')]))]),
]

SYMBOL = {
 'actor': 'shape=umlActor;verticalLabelPosition=bottom;verticalAlign=top;html=1;outlineConnect=0;fontStyle=1;fontSize=15;strokeWidth=1.6;',
 'boundary': 'shape=umlBoundary;whiteSpace=wrap;html=1;verticalLabelPosition=bottom;verticalAlign=top;fontStyle=1;fontSize=15;strokeWidth=1.6;',
 'control': 'ellipse;shape=umlControl;whiteSpace=wrap;html=1;verticalLabelPosition=bottom;verticalAlign=top;fontStyle=1;fontSize=15;strokeWidth=1.6;',
 'entity': 'ellipse;shape=umlEntity;whiteSpace=wrap;html=1;verticalLabelPosition=bottom;verticalAlign=top;fontStyle=1;fontSize=15;strokeWidth=1.6;',
 'box': 'rounded=0;whiteSpace=wrap;html=1;fontStyle=1;fontSize=15;strokeWidth=1.6;',
}
q = quoteattr


def build(name, pid, life, msgs):
    n = len(life)
    xs = [round(100 + i * (W - 230) / (n - 1)) for i in range(n)]
    cells, idc = [], [100]

    def nid():
        idc[0] += 1
        return f'c{idc[0]}'

    def vtx(val, style, x, y, w, h):
        i = nid()
        cells.append(f'<mxCell id="{i}" value={q(val)} style="{style}" vertex="1" parent="1"><mxGeometry x="{round(x)}" y="{round(y)}" width="{round(w)}" height="{round(h)}" as="geometry"/></mxCell>')
        return i

    def edge(style, p0, p1, val='', pts=(), dy=0):
        i = nid()
        wp = f'<Array as="points">{"".join(f"<mxPoint x=\"{round(a)}\" y=\"{round(b)}\"/>" for a, b in pts)}</Array>' if pts else ''
        off = f' y="{dy}"' if dy else ''
        cells.append(f'<mxCell id="{i}" value={q(val)} style="{style}" edge="1" parent="1"><mxGeometry{off} relative="1" as="geometry"><mxPoint x="{round(p0[0])}" y="{round(p0[1])}" as="sourcePoint"/><mxPoint x="{round(p1[0])}" y="{round(p1[1])}" as="targetPoint"/>{wp}</mxGeometry></mxCell>')

    # ---- tata letak vertikal: hitung y tiap pesan
    y = 150
    rows = []  # (jenis, a, b, teks, y) atau frame
    frames = []
    def lay(items, y):
        for it in items:
            if it[0] == 'alt':
                top = y
                y += 12
                ops = []
                for gi, (guard, body) in enumerate(it[1]):
                    if gi: y += 8
                    gy = y
                    y += 30
                    sub, y = lay(body, y)
                    ops.append((guard, gy, sub, y))
                    y += 6
                frames.append((top, y, ops))
                rows.append(('frame', top, y, ops))
                y += 18
            else:
                k = it[0]
                step = 58 if k in ('s',) else 46
                rows.append((k, it[1], it[2], it[3], y))
                y += step
        return rows, y
    _, yend = lay(msgs, y)
    H = yend + 60

    # ---- simbol dan lifeline (mulai tepat di bawah label)
    for (nm, kind), x in zip(life, xs):
        w, h = (125, 40) if kind == 'box' else (46 if kind == 'actor' else 56, 62 if kind == 'actor' else 52)
        top = 24 if kind != 'box' else 36
        vtx(nm, SYMBOL[kind], x - w / 2, top, w, h)
        start = top + h + (24 if kind != 'box' else 0)
        edge('endArrow=none;dashed=1;html=1;rounded=0;strokeWidth=1.4;', (x, start), (x, H - 30))

    # ---- activation bar: panggilan -> return pasangannya
    flat = []
    def collect(items):
        for it in rows:
            pass
    ev = [rw for rw in rows if rw[0] != 'frame']
    # urutkan menurut y agar pasangan call/return benar (isi frame ikut tercatat di rows lewat lay)
    ev.sort(key=lambda t: t[4])
    open_ = []
    bars = []
    for k, a, b, t, yy in ev:
        if k == 'c' and b != 0:
            open_.append([b, yy, None])
        elif k == 'r':
            for o in reversed(open_):
                if o[0] == a and o[2] is None:
                    o[2] = yy
                    break
    for o in open_:
        bars.append((o[0], o[1], o[2] if o[2] else o[1] + 32))
    # View (lifeline 1) aktif menerus dari pesan pertama sampai pesan terakhir yang melibatkannya (seperti gambar final)
    ys1 = [t[4] for t in ev if 1 in (t[1], t[2])]
    bars = [b for b in bars if b[0] != 1]
    if ys1:
        bars.append((1, min(ys1), max(ys1) + 4))
    # gabungkan bar yang berdekatan pada lifeline yang sama (jarak <= 24 px) menjadi satu bar
    merged = []
    for b in sorted(bars, key=lambda t: (t[0], t[1])):
        if merged and merged[-1][0] == b[0] and b[1] - merged[-1][2] <= 24:
            merged[-1] = (b[0], merged[-1][1], max(merged[-1][2], b[2]))
        else:
            merged.append(b)
    bars = merged
    for b, y0, y1 in bars:
        vtx('', 'rounded=0;html=1;strokeWidth=1.4;fillColor=#ffffff;', xs[b] - 6, y0 - 4, 12, max(14, y1 - y0 + 8))

    # ---- kotak alt
    for top, bot, ops in frames:
        vtx('alt', 'shape=umlFrame;whiteSpace=wrap;html=1;width=56;height=26;boundedLbl=1;verticalAlign=top;align=left;spacingLeft=10;fontStyle=1;fontSize=14;strokeWidth=1.6;fillColor=none;', 36, top, W - 72, bot - top)
        for gi, (guard, gy, sub, gend) in enumerate(ops):
            vtx(f'[{guard}]', 'text;html=1;align=left;verticalAlign=middle;fontStyle=2;fontSize=14;fontColor=#555555;', 100 if gi else 100, gy - (0 if gi else -2) + (0 if gi else 0), 200, 24)
            if gi:
                edge('endArrow=none;dashed=1;html=1;strokeWidth=1.4;', (36, gy - 4), (W - 36, gy - 4))

    # ---- pesan
    for k, a, b, t, yy in ev:
        if k == 's':
            x = xs[a] + (6 if any(bb == a for bb, y0, y1 in bars if y0 - 6 <= yy <= y1 + 6) else 0)
            edge('endArrow=block;endFill=1;html=1;rounded=0;strokeWidth=1.6;edgeStyle=none;', (x, yy), (x, yy + 24), pts=[(x + 56, yy), (x + 56, yy + 24)])
            vtx(t, 'text;html=1;align=left;verticalAlign=bottom;fontSize=14;', x + 6, yy - 20, 220, 20)
        elif k == 'n':
            vtx(t, 'text;html=1;align=left;verticalAlign=middle;fontSize=14;', xs[a] + 14, yy - 4, 220, 22)
        else:
            bw = 6 if (a != 0 and b != 0) else 0
            x0 = xs[a] + (bw if xs[b] > xs[a] else -bw) if a != 0 else xs[a]
            x1 = xs[b] - (bw if xs[b] > xs[a] else -bw) if b != 0 else xs[b]
            if k == 'c':
                edge('endArrow=block;endFill=1;html=1;rounded=0;strokeWidth=1.6;fontSize=14;labelBackgroundColor=none;', (x0, yy), (x1, yy), t, dy=-11)
            else:
                edge('endArrow=open;endFill=0;dashed=1;html=1;rounded=0;strokeWidth=1.3;fontSize=14;fontColor=#555555;labelBackgroundColor=none;', (x0, yy), (x1, yy), t, dy=-11)
    return f'<diagram name={q(name)} id="{pid}"><mxGraphModel dx="1200" dy="800" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="{W}" pageHeight="{H}" math="0" shadow="0"><root><mxCell id="0"/><mxCell id="1" parent="0"/>{"".join(cells)}</root></mxGraphModel></diagram>'


if __name__ == '__main__':
    out = sys.argv[1]
    open(out, 'w', encoding='utf8').write('<mxfile host="app.diagrams.net">' + ''.join(build(*d) for d in DIAGRAMS) + '</mxfile>')
    print('ok', out)
