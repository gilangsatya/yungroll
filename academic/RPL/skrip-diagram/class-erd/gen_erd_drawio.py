# -*- coding: utf-8 -*-
"""ERD: membuat 'ERD Diagram Yungroll.drawio' (2 halaman) dari transkripsi Gambar 16 (ERD notasi Chen) dan Gambar 17 (Physical Model).
Struktur kolom diambil dari migrations/0001 sampai 0007. Catatan: pada Gambar 16 lama PK tabel orders tertulis 'id',
padahal kolom aslinya order_id (sesuai Gambar 17 dan migration); di sini ditulis order_id.
Simbol Chen: entitas = persegi panjang, atribut = elips (PK bergaris bawah dengan '*', FK dengan '**'), relasi = belah ketupat, kardinalitas 1 / N."""
import math
import sys
from xml.sax.saxutils import quoteattr as q

# nama tabel -> (daftar kolom [(nama, tipe SQL, 'PK'/'FK'/'')]) urutan sesuai Gambar 17
T = {
    'shipping_quotes': [('id', 'text NOT NULL', 'PK'), ('product_id', 'text NOT NULL', 'FK'), ('destination_area_id', 'text NOT NULL', ''), ('price', 'int NOT NULL', ''),
                        ('service_name', 'text NOT NULL', ''), ('expires_at', 'int NOT NULL', ''), ('used_at', 'int', '')],
    'cameras': [('id', 'text NOT NULL', 'PK'), ('brand', 'text NOT NULL', ''), ('model', 'text NOT NULL', ''), ('price', 'int NOT NULL', ''), ('status', 'text NOT NULL', ''),
                ('published', 'int NOT NULL', ''), ('data_json', 'text NOT NULL', ''), ('created_at', 'text NOT NULL', ''), ('updated_at', 'text NOT NULL', '')],
    'orders': [('order_id', 'text NOT NULL', 'PK'), ('kind', 'text NOT NULL', ''), ('amount', 'int NOT NULL', ''), ('product_id', 'text', 'FK'), ('product_name', 'text', ''),
               ('buyer_name', 'text', ''), ('buyer_phone', 'text', ''), ('buyer_email', 'text', ''), ('address', 'text', ''), ('destination_area_id', 'text', ''),
               ('shipping', 'int', ''), ('status', 'text NOT NULL', ''), ('receipt_status', 'text NOT NULL', ''), ('receipt_message', 'text', ''),
               ('created_at', 'text NOT NULL', ''), ('updated_at', 'text NOT NULL', ''), ('visitor_id', 'text', 'FK')],
    'receipt_attempts': [('id', 'text NOT NULL', 'PK'), ('order_id', 'text NOT NULL', 'FK'), ('email', 'text NOT NULL', ''), ('attempted_at', 'text NOT NULL', ''),
                         ('status', 'text NOT NULL', ''), ('provider_id', 'text', ''), ('message', 'text', '')],
    'reviews': [('id', 'text NOT NULL', 'PK'), ('name', 'text NOT NULL', ''), ('stars', 'int NOT NULL', ''), ('body', 'text NOT NULL', ''), ('product', 'text NOT NULL', ''),
                ('published', 'int NOT NULL', ''), ('position', 'int NOT NULL', ''), ('created_at', 'text NOT NULL', ''), ('updated_at', 'text NOT NULL', '')],
    'admin_sessions': [('id', 'text NOT NULL', 'PK'), ('csrf', 'text NOT NULL', ''), ('expires_at', 'int NOT NULL', '')],
    'rate_limits': [('id', 'text NOT NULL', 'PK'), ('cnt', 'int NOT NULL', ''), ('expires_at', 'int NOT NULL', '')],
    'quiz_config': [('id', 'int NOT NULL', 'PK'), ('data_json', 'text NOT NULL', ''), ('updated_at', 'text NOT NULL', '')],
    'hero_config': [('id', 'int NOT NULL', 'PK'), ('data_json', 'text NOT NULL', ''), ('updated_at', 'text NOT NULL', '')],
    'visitors': [('id', 'text NOT NULL', 'PK'), ('google_sub', 'text NOT NULL', ''), ('email', 'text NOT NULL', ''), ('name', 'text NOT NULL', ''), ('created_at', 'text NOT NULL', ''),
                 ('last_login_at', 'text NOT NULL', '')],
    'visitor_sessions': [('id', 'text NOT NULL', 'PK'), ('visitor_id', 'text NOT NULL', 'FK'), ('csrf', 'text NOT NULL', ''), ('expires_at', 'int NOT NULL', '')],
}

# ---------------- Halaman 1: ERD notasi Chen ----------------
CENTER = {  # pusat entitas
    'cameras': (400, 420), 'orders': (1100, 640), 'receipt_attempts': (1780, 360), 'visitors': (1100, 1390), 'visitor_sessions': (400, 1450),
    'shipping_quotes': (400, 960), 'reviews': (1830, 1300),
    'admin_sessions': (2320, 700), 'rate_limits': (2320, 1010), 'quiz_config': (2480, 1300), 'hero_config': (2480, 1610),
}
# relasi: (id, label, tengah (x,y), entitas1, kard1, entitas2, kard2)
REL = [
    ('r1', 'memiliki', (750, 520), 'cameras', '1', 'orders', 'N'),
    ('r2', 'diberi ongkir', (400, 690), 'cameras', '1', 'shipping_quotes', 'N'),
    ('r3', 'mengirim receipt', (1440, 500), 'orders', '1', 'receipt_attempts', 'N'),
    ('r4', 'memiliki', (1100, 1015), 'visitors', '1', 'orders', 'N'),
    ('r5', 'memiliki', (750, 1420), 'visitors', '1', 'visitor_sessions', 'N'),
]
AH, EH, RH = 40, 52, 70
FA = 15  # ukuran font atribut


def aw(label):
    return max(64, int(len(label) * 8.6) + 30)


def ew(name):
    return max(120, int(len(name) * 11) + 40)


def rw(label):
    return max(120, int(len(label) * 8.5) + 50)



def ang(a, b):
    return math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])) % 360


def place(ent):
    """Sebar atribut melingkar di sekeliling entitas, menghindari arah relasi; atribut banyak memakai dua lingkaran selang-seling."""
    cx, cy = CENTER[ent]
    cols = T[ent]
    n = len(cols)
    blocked = [ang((cx, cy), r[2]) for r in REL if ent in (r[3], r[5])]
    free = [a for a in range(360) if all(min(abs(a - b), 360 - abs(a - b)) > 24 for b in blocked)]
    # urutkan menurut arah putar mulai dari sudut bebas pertama setelah blokir
    start = blocked[0] + 24 if blocked else 0
    free.sort(key=lambda a: (a - start) % 360)
    pos = []
    for i in range(n):
        a = free[int((i + 0.5) * len(free) / n)]
        r = (170 if n <= 9 else (242 if i % 2 == 0 else 350)) if n > 3 else 150
        if n <= 9 and n > 6:
            r = 175 if i % 2 == 0 else 225
        pos.append((cx + r * math.cos(math.radians(a)) * 1.18, cy + r * math.sin(math.radians(a))))
    return pos


def chen():
    out = []
    # entitas
    for e, (cx, cy) in CENTER.items():
        EW = ew(e)
        out.append(f'<mxCell id="E_{e}" value={q(e)} style="whiteSpace=wrap;html=1;align=center;fontSize=17;strokeWidth=1;" vertex="1" parent="1"><mxGeometry x="{cx - EW // 2}" y="{cy - EH // 2}" width="{EW}" height="{EH}" as="geometry"/></mxCell>')
    # atribut
    for e in CENTER:
        for k, ((nm, tp, key), (ax, ay)) in enumerate(zip(T[e], place(e))):
            label = nm + ('*' if key == 'PK' else '**' if key == 'FK' else '')
            AW = aw(label)
            style = f'ellipse;whiteSpace=wrap;html=1;align=center;strokeWidth=1;fontSize={FA};' + ('fontStyle=4;' if key == 'PK' else '')
            out.append(f'<mxCell id="A_{e}_{k}" value={q(label)} style="{style}" vertex="1" parent="1"><mxGeometry x="{round(ax - AW / 2)}" y="{round(ay - AH / 2)}" width="{AW}" height="{AH}" as="geometry"/></mxCell>')
            out.append(f'<mxCell id="L_{e}_{k}" style="endArrow=none;html=1;rounded=0;strokeWidth=1;" edge="1" parent="1" source="E_{e}" target="A_{e}_{k}"><mxGeometry relative="1" as="geometry"/></mxCell>')
    # relasi
    for rid, lab, (rx, ry), e1, c1, e2, c2 in REL:
        RW = rw(lab)
        out.append(f'<mxCell id="{rid}" value={q(lab.title())} style="rhombus;whiteSpace=wrap;html=1;fontSize=13;strokeWidth=1;" vertex="1" parent="1"><mxGeometry x="{rx - RW // 2}" y="{ry - RH // 2}" width="{RW}" height="{RH}" as="geometry"/></mxCell>')
        for k, (e, c, pos) in enumerate(((e1, c1, -0.62), (e2, c2, -0.62))):
            src, dst = (f'E_{e}', rid) if k == 0 else (f'E_{e}', rid)
            out.append(f'<mxCell id="{rid}l{k}" style="endArrow=none;html=1;rounded=0;strokeWidth=1;" edge="1" parent="1" source="{src}" target="{dst}"><mxGeometry relative="1" as="geometry"/></mxCell>')
            out.append(f'<mxCell id="{rid}c{k}" value={q(c)} style="edgeLabel;html=1;align=center;verticalAlign=middle;resizable=0;points=[];fontSize=20;labelBackgroundColor=none;" vertex="1" connectable="0" parent="{rid}l{k}"><mxGeometry x="{pos}" relative="1" as="geometry"><mxPoint y="-14" as="offset"/></mxGeometry></mxCell>')
    return ''.join(out)


# ---------------- Halaman 2: Physical Model ----------------
POS = {  # kiri-atas tiap tabel
    'shipping_quotes': (40, 40), 'cameras': (500, 40), 'orders': (960, 40), 'receipt_attempts': (1420, 40),
    'reviews': (40, 400), 'admin_sessions': (500, 470), 'rate_limits': (500, 650), 'quiz_config': (40, 740), 'hero_config': (40, 900),
    'visitors': (960, 680), 'visitor_sessions': (1420, 680),
}
TW, PKW, RH_ = 380, 44, 30
# relasi fisik: (PK tabel, FK tabel, kolom FK, warna)
FK = [('cameras', 'shipping_quotes', 'product_id', '#ED9A4F'), ('cameras', 'orders', 'product_id', '#1E9E8A'), ('orders', 'receipt_attempts', 'order_id', '#2347C8'),
      ('visitors', 'orders', 'visitor_id', '#5BA03E'), ('visitors', 'visitor_sessions', 'visitor_id', '#6A4FC8')]


def physical():
    out = []
    for t, (x, y) in POS.items():
        cols = T[t]
        h = 30 + len(cols) * RH_
        out.append(f'<mxCell id="T_{t}" value={q(t)} style="shape=table;startSize=30;container=1;collapsible=0;childLayout=tableLayout;fixedRows=1;rowLines=0;fontStyle=1;align=center;resizeLast=1;html=1;fontSize=14;strokeWidth=2;" vertex="1" parent="1"><mxGeometry x="{x}" y="{y}" width="{TW}" height="{h}" as="geometry"/></mxCell>')
        for i, (nm, tp, key) in enumerate(cols):
            rid = f'R_{t}_{nm}'
            last = 'bottom=1;' if i == 0 else 'bottom=0;'
            out.append(f'<mxCell id="{rid}" value="" style="shape=tableRow;horizontal=0;startSize=0;swimlaneHead=0;swimlaneBody=0;fillColor=none;collapsible=0;dropTarget=0;points=[[0,0.5],[1,0.5]];portConstraint=eastwest;top=0;left=0;right=0;{last}" vertex="1" parent="T_{t}"><mxGeometry y="{30 + i * RH_}" width="{TW}" height="{RH_}" as="geometry"/></mxCell>')
            out.append(f'<mxCell id="{rid}k" value="{key}" style="shape=partialRectangle;connectable=0;fillColor=none;top=0;left=0;bottom=0;right=0;overflow=hidden;whiteSpace=wrap;html=1;fontSize=13;" vertex="1" parent="{rid}"><mxGeometry width="{PKW}" height="{RH_}" as="geometry"><mxRectangle width="{PKW}" height="{RH_}" as="alternateBounds"/></mxGeometry></mxCell>')
            out.append(f'<mxCell id="{rid}v" value={q(nm + " " + tp)} style="shape=partialRectangle;connectable=0;fillColor=none;top=0;left=0;bottom=0;right=0;align=left;spacingLeft=6;overflow=hidden;whiteSpace=wrap;html=1;fontSize=13;{"fontStyle=4;" if key == "PK" else ""}" vertex="1" parent="{rid}"><mxGeometry x="{PKW}" width="{TW - PKW}" height="{RH_}" as="geometry"><mxRectangle width="{TW - PKW}" height="{RH_}" as="alternateBounds"/></mxGeometry></mxCell>')
    for k, (pk, fk, col, color) in enumerate(FK):
        pkcol = T[pk][0][0]
        out.append(f'<mxCell id="F{k}" value="" style="edgeStyle=entityRelationEdgeStyle;fontSize=12;html=1;endArrow=ERoneToMany;startArrow=ERmandOne;endFill=0;startFill=0;strokeColor={color};strokeWidth=2;rounded=0;" edge="1" parent="1" source="R_{pk}_{pkcol}" target="R_{fk}_{col}"><mxGeometry relative="1" as="geometry"/></mxCell>')
    return ''.join(out)


def page(name, pid, w, h, body):
    return f'<diagram name={q(name)} id="{pid}"><mxGraphModel dx="1200" dy="800" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="{w}" pageHeight="{h}" math="0" shadow="0"><root><mxCell id="0"/><mxCell id="1" parent="0"/>{body}</root></mxGraphModel></diagram>'


if __name__ == '__main__':
    out = sys.argv[1]
    xml = '<mxfile host="app.diagrams.net">' + page('ERD Chen - Database YUNGROLL D1 (Gambar 16)', 'erd16', 2800, 2000, chen()) + page('Physical Model ERD - Database YUNGROLL D1 (Gambar 17)', 'erd17', 1900, 1100, physical()) + '</mxfile>'
    open(out, 'w', encoding='utf8').write(xml)
    print('ok', out)
