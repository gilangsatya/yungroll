# -*- coding: utf-8 -*-
"""Class-Diagram: membuat 'Class Diagram Yungroll.drawio' (2 halaman) dari transkripsi Gambar 18 dan 19 SRS.
Simbol: kelas UML 3 kompartemen (nama, atribut, metode) dari pustaka UML draw.io, <<Interface>>, Dependency (garis putus-putus
berkepala terbuka), dan Association berkepala terbuka dengan multiplisitas 1 dan *. Semua garis terhubung ke kelas (source/target)."""
import sys
from xml.sax.saxutils import quoteattr as q

ROW = 20
HEAD = 28
HEAD_IF = 46
FS = 13


def cls(cid, name, attrs, methods, x, y, w, iface=False):
    """Satu kelas: swimlane (judul) + baris atribut + garis pemisah + baris metode. Mengembalikan (xml, tinggi)."""
    head = HEAD_IF if iface else HEAD
    h_attr = len(attrs) * ROW
    sep = 8 if (attrs and methods) else 0
    h_met = len(methods) * ROW
    total = head + h_attr + sep + h_met
    title = f'<i style="font-weight:normal">&lt;&lt;Interface&gt;&gt;</i><br>{name}' if iface else name
    out = [
        f'<mxCell id="{cid}" value={q(title)} style="swimlane;fontStyle=1;align=center;verticalAlign=top;childLayout=stackLayout;horizontal=1;startSize={head};horizontalStack=0;resizeParent=1;resizeParentMax=0;resizeLast=0;collapsible=0;marginBottom=0;html=1;fontSize={FS + 1};whiteSpace=wrap;" vertex="1" parent="1"><mxGeometry x="{x}" y="{y}" width="{w}" height="{total}" as="geometry"/></mxCell>'
    ]
    yy = head
    if attrs:  # kompartemen atribut; garis pemisah hanya bila ada atribut dan metode
        out.append(
            f'<mxCell id="{cid}a" value={q(chr(10).join(attrs))} style="text;strokeColor=none;fillColor=none;align=left;verticalAlign=top;spacingLeft=6;spacingRight=4;overflow=hidden;rotatable=0;points=[[0,0.5],[1,0.5]];portConstraint=eastwest;whiteSpace=wrap;html=0;fontSize={FS};" vertex="1" parent="{cid}"><mxGeometry y="{yy}" width="{w}" height="{h_attr}" as="geometry"/></mxCell>'
        )
        yy += h_attr
    if sep:
        out.append(
            f'<mxCell id="{cid}s" value="" style="line;strokeWidth=1;fillColor=none;align=left;verticalAlign=middle;spacingTop=-1;spacingLeft=3;spacingRight=3;rotatable=0;labelPosition=right;points=[];portConstraint=eastwest;strokeColor=inherit;" vertex="1" parent="{cid}"><mxGeometry y="{yy}" width="{w}" height="8" as="geometry"/></mxCell>'
        )
        yy += 8
    if methods:
      out.append(
        f'<mxCell id="{cid}m" value={q(chr(10).join(methods))} style="text;strokeColor=none;fillColor=none;align=left;verticalAlign=top;spacingLeft=6;spacingRight=4;overflow=hidden;rotatable=0;points=[[0,0.5],[1,0.5]];portConstraint=eastwest;whiteSpace=wrap;html=0;fontSize={FS};" vertex="1" parent="{cid}"><mxGeometry y="{yy}" width="{w}" height="{h_met}" as="geometry"/></mxCell>'
    )
    return ''.join(out), total


def dep(eid, src, tgt, label='Dependency', ex='', pts=()):
    """Dependency: garis putus-putus, kepala panah terbuka, label di tengah."""
    wp = ''.join(f'<mxPoint x="{a}" y="{b}"/>' for a, b in pts)
    arr = f'<Array as="points">{wp}</Array>' if pts else ''
    return f'<mxCell id="{eid}" value={q(label)} style="endArrow=open;endSize=12;dashed=1;html=1;rounded=0;fontSize={FS};labelBackgroundColor=default;{ex}" edge="1" parent="1" source="{src}" target="{tgt}"><mxGeometry relative="1" as="geometry">{arr}</mxGeometry></mxCell>'


def assoc(eid, src, tgt, m_src, m_tgt, ex='', pts=()):
    """Association berarah (kepala terbuka) dengan multiplisitas di kedua ujung."""
    wp = ''.join(f'<mxPoint x="{a}" y="{b}"/>' for a, b in pts)
    arr = f'<Array as="points">{wp}</Array>' if pts else ''
    e = f'<mxCell id="{eid}" value="" style="endArrow=open;endFill=0;endSize=12;html=1;rounded=0;fontSize={FS};{ex}" edge="1" parent="1" source="{src}" target="{tgt}"><mxGeometry relative="1" as="geometry">{arr}</mxGeometry></mxCell>'
    for k, (t, pos) in enumerate(((m_src, -0.82), (m_tgt, 0.82))):
        e += f'<mxCell id="{eid}m{k}" value={q(t)} style="edgeLabel;html=1;align=center;verticalAlign=middle;resizable=0;points=[];fontSize={FS};labelBackgroundColor=none;" vertex="1" connectable="0" parent="{eid}"><mxGeometry x="{pos}" relative="1" as="geometry"><mxPoint y="-12" as="offset"/></mxGeometry></mxCell>'
    return e


def page(name, pid, w, h, body):
    return f'<diagram name={q(name)} id="{pid}"><mxGraphModel dx="1200" dy="800" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="{w}" pageHeight="{h}" math="0" shadow="0"><root><mxCell id="0"/><mxCell id="1" parent="0"/>{body}</root></mxGraphModel></diagram>'


def p18():
    """Gambar 18: Class Diagram Mengelola Katalog dan Stok Kamera (YGR-002). Nama method = fungsi asli di kode."""
    b = []
    cf, h_cf = cls('CameraForm', 'CameraForm', ['+ state', '+ MAX_PHOTO_BYTES', '+ PHOTO_TYPES'],
                   ['+ load()', '+ render()', '+ openEditor(id)', '+ makePreview(file)', '+ photoProblem(file)', '+ upload(file)',
                    '+ api(path, method, body)', '+ editorMessage(message)', '+ submit(event)'], 40, 40, 330)
    api, h_api = cls('ApiRoutes', 'ApiRoutes', [], ['+ api(req, env, ctx, path, url)', '+ adminRoutes(req, env, path)', '+ requireAdmin(req, env, write)',
                     '+ requireSameOrigin(req)', '+ limit(req, env, key, max, ms)', '+ validImage(buffer, type)'], 520, 40, 330, iface=True)
    cm, h_cm = cls('CameraModel', 'CameraModel', ['+ id, brand, model: String', '+ price: Integer', '+ status, condition: String',
                    '+ published, isDemo: Boolean', '+ img: String', '+ conditionPhotos, shots: Array'],
                   ['+ listProducts(env, all)', '+ getProduct(env, productId)', '+ validateProduct(body, prior)',
                    '+ validatePhotoRefs(env, p)', '+ updateProduct(env, p, isNew)'], 520, 330, 330)
    db, h_db = cls('Database', 'Database', ['+ DB: D1Database', '+ PHOTOS: R2Bucket'], [], 40, 480, 260)
    b += [cf, api, cm, db]
    b.append(dep('d1', 'CameraForm', 'ApiRoutes', ex='exitX=1;exitY=0;exitDx=0;exitDy=20;entryX=0;entryY=0;entryDx=0;entryDy=20;'))
    b.append(dep('d2', 'CameraModel', 'ApiRoutes', ex='exitX=0.5;exitY=0;exitDx=0;exitDy=0;entryX=0.5;entryY=1;entryDx=0;entryDy=0;'))
    b.append(assoc('a1', 'CameraModel', 'Database', '1', '*', ex='exitX=0;exitY=0;exitDx=0;exitDy=170;entryX=1;entryY=0;entryDx=0;entryDy=20;'))
    # ApiRoutes menyimpan foto ke R2 langsung (PHOTOS.put di adminRoutes), jadi ApiRoutes juga berasosiasi dengan Database
    b.append(assoc('a2', 'ApiRoutes', 'Database', '1', '*', ex='exitX=0;exitY=0;exitDx=0;exitDy=100;entryX=0.9;entryY=0;entryDx=0;entryDy=0;', pts=[(430, 140), (430, 440), (274, 440)]))
    return page('Class Diagram YGR-002 - Mengelola Katalog dan Stok Kamera (Gambar 18)', 'cls18', 900, 760, ''.join(b))


def p19():
    """Gambar 19: Class Diagram Checkout dan Status Pembayaran (P-005, P-006). Nama method = fungsi asli di kode (public/js/app.js, src/)."""
    b = []
    cf, _ = cls('CheckoutForm', 'CheckoutForm', ['+ selectedArea: Object', '+ selectedRate: Object'],
                ['+ apiJson(response)', '+ startPayment(route, body)', '+ loadSnap(clientKey, url)', '+ checkStatus(orderId)',
                 '+ showPaidPopup(orderId)', '+ setCooldown(seconds)', '+ show(text, style)'], 40, 40, 330)
    api, _ = cls('ApiRoutes', 'ApiRoutes', [], ['+ api(req, env, ctx, path, url)', '+ requireSameOrigin(req)', '+ limit(req, env, key, max, ms)'], 470, 40, 340, iface=True)
    cmo, _ = cls('CheckoutModel', 'CheckoutModel', ['+ productId, destinationAreaId, shippingQuoteId: String'],
                 ['+ getProduct(env, productId)', '+ listProducts(env)', '+ validateBuyer(body)'], 40, 330, 330)
    pm, _ = cls('PaymentModel', 'PaymentModel', ['+ orderId, status, receiptStatus: String'],
                ['+ orderPublic(o)', '+ paymentState(status, fraud)'], 1000, 330, 300)
    bs, _ = cls('BiteshipAPI', 'BiteshipAPI', [], ['+ biteship(env, route, method, body)', '+ normalizeArea(a)'], 110, 560, 290)
    md, _ = cls('MidtransAPI', 'MidtransAPI', [], ['+ createSnap(env, orderId, amount, items, buyer)', '+ getMidtransStatus(env, order)',
                                                   '+ checkAndSetPaid(env, order)'], 430, 560, 330)
    rs, _ = cls('ResendAPI', 'ResendAPI', [], ['+ maybeReceipt(env, orderId, force)', '+ sendResend(env, mail)'], 800, 560, 270)
    db, _ = cls('Database', 'Database', ['+ DB: D1Database'], [], 600, 800, 280)
    b += [cf, api, cmo, pm, bs, md, rs, db]
    # Dependency (View dan Model ke controller; controller ke layanan luar)
    b.append(dep('d1', 'CheckoutForm', 'ApiRoutes', ex='exitX=1;exitY=0;exitDx=0;exitDy=20;entryX=0;entryY=0;entryDx=0;entryDy=20;'))
    b.append(dep('d2', 'CheckoutModel', 'ApiRoutes', ex='exitX=1;exitY=0;exitDx=0;exitDy=50;entryX=0;entryY=0;entryDx=0;entryDy=80;', pts=[(420, 380), (420, 120)]))
    b.append(dep('d3', 'PaymentModel', 'ApiRoutes', ex='exitX=0.5;exitY=0;exitDx=0;exitDy=0;entryX=1;entryY=0;entryDx=0;entryDy=20;', pts=[(1150, 60)]))
    b.append(dep('d4', 'ApiRoutes', 'BiteshipAPI', ex='exitX=0.08;exitY=1;exitDx=0;exitDy=0;entryX=0.5;entryY=0;entryDx=0;entryDy=0;', pts=[(497, 500), (255, 500)]))
    b.append(dep('d5', 'ApiRoutes', 'MidtransAPI', label='', ex='exitX=0.3;exitY=1;exitDx=0;exitDy=0;entryX=0.43;entryY=0;entryDx=0;entryDy=0;'))
    b.append(dep('d6', 'ApiRoutes', 'ResendAPI', label='', ex='exitX=1;exitY=0;exitDx=0;exitDy=70;entryX=0.5;entryY=0;entryDx=0;entryDy=0;', pts=[(935, 110)]))
    # Asosiasi ke Database (class yang menjalankan query D1)
    b.append(assoc('a1', 'CheckoutModel', 'Database', '1', '*', ex='exitX=0.06;exitY=1;exitDx=0;exitDy=0;entryX=0;entryY=0;entryDx=0;entryDy=24;', pts=[(60, 824)]))
    b.append(assoc('a2', 'ApiRoutes', 'Database', '1', '*', ex='exitX=0.91;exitY=1;exitDx=0;exitDy=0;entryX=0.64;entryY=0;entryDx=0;entryDy=0;'))
    b.append(assoc('a3', 'MidtransAPI', 'Database', '1', '*', ex='exitX=0.5;exitY=1;exitDx=0;exitDy=0;entryX=0.11;entryY=0;entryDx=0;entryDy=0;', pts=[(595, 740), (631, 740)]))
    b.append(assoc('a4', 'ResendAPI', 'Database', '1', '*', ex='exitX=0.5;exitY=1;exitDx=0;exitDy=0;entryX=0.89;entryY=0;entryDx=0;entryDy=0;', pts=[(935, 740), (849, 740)]))
    return page('Class Diagram Checkout dan Status Pembayaran (Gambar 19)', 'cls19', 1330, 900, ''.join(b))


if __name__ == '__main__':
    out = sys.argv[1]
    open(out, 'w', encoding='utf8').write('<mxfile host="app.diagrams.net">' + p18() + p19() + '</mxfile>')
    print('ok', out)
