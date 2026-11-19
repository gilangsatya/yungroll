# -*- coding: utf-8 -*-
"""Sequence-Diagram-YUNGROLL.drawio versi 2: semua elemen TERHUBUNG supaya mudah diedit di draw.io.
- Tiap partisipan = satu bentuk umlLifeline (kepala + garis putus-putus jadi satu objek; menggeser kotak ikut menggeser lifeline).
- Activation bar = anak (child) dari lifeline-nya, sehingga ikut bergeser.
- Tiap pesan = edge dengan source/target ke activation bar (atau ke lifeline untuk aktor) lewat titik tambat exit/entry.
Isi dan urutan pesan sama dengan gen_sequence_drawio.py (transkripsi Gambar 20 sampai 24)."""
import sys
from xml.sax.saxutils import quoteattr

import gen_sequence_drawio as old  # memakai DIAGRAMS dan W dari generator lama

W = old.W
q = quoteattr
BAR_W = 12
HEAD = {  # jenis partisipan -> (participant, lebar, top)
    'actor': ('umlActor', 46, 24),
    'boundary': ('umlBoundary', 56, 24),
    'control': ('umlControl', 56, 24),
    'entity': ('umlEntity', 56, 24),
    'box': (None, 125, 36),
}
COMMON = 'shape=umlLifeline;perimeter=lifelinePerimeter;whiteSpace=wrap;html=1;container=1;collapsible=0;recursiveResize=0;outlineConnect=0;fontStyle=1;fontSize=15;strokeWidth=1.6;'


def build(name, pid, life, msgs):
    n = len(life)
    xs = [round(100 + i * (W - 230) / (n - 1)) for i in range(n)]
    frames_cells, life_cells, edge_cells, text_cells = [], [], [], []
    idc = [100]

    def nid(p='c'):
        idc[0] += 1
        return f'{p}{idc[0]}'

    # ---- tata letak vertikal (sama dengan generator lama, header operand alt dilonggarkan agar guard tidak menimpa label pesan)
    rows, frames = [], []

    def lay(items, y):
        for it in items:
            if it[0] == 'alt':
                top = y
                y += 12
                ops = []
                for gi, (guard, body) in enumerate(it[1]):
                    if gi:
                        y += 8
                    gy = y
                    y += 54
                    sub, y = lay(body, y)
                    ops.append((guard, gy, sub, y))
                    y += 6
                frames.append((top, y, ops))
                y += 18
            else:
                k = it[0]
                rows.append((k, it[1], it[2], it[3], y))
                y += 58 if k == 's' else 46
        return rows, y

    _, yend = lay(msgs, 150)
    H = yend + 60

    # ---- activation bar (logika sama dengan generator lama)
    ev = sorted(rows, key=lambda t: t[4])
    open_, bars = [], []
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
    ys1 = [t[4] for t in ev if 1 in (t[1], t[2])]
    bars = [b for b in bars if b[0] != 1]
    if ys1:
        bars.append((1, min(ys1), max(ys1) + 4))
    merged = []
    for b in sorted(bars, key=lambda t: (t[0], t[1])):
        if merged and merged[-1][0] == b[0] and b[1] - merged[-1][2] <= 24:
            merged[-1] = (b[0], merged[-1][1], max(merged[-1][2], b[2]))
        else:
            merged.append(b)
    # Setiap ujung pesan pada lifeline non-aktor harus jatuh di dalam sebuah bar: bar terdekat diperpanjang bila perlu
    # (mis. bar ApiRoutes berlanjut melewati operand alt berikutnya); bila belum ada bar sama sekali dibuat bar baru.
    pts = sorted({(a_, t[4]) for t in ev if t[0] in 'crs' for a_ in {t[1], t[2]} if a_ != 0}, key=lambda z: z[1])
    for lf, yy in pts:
        cand = [i for i, m in enumerate(merged) if m[0] == lf]
        if any(merged[i][1] - 2 <= yy <= merged[i][2] + 2 for i in cand):
            continue
        if not cand:
            merged.append((lf, yy - 14, yy + 14))
            continue
        i = min(cand, key=lambda i: min(abs(merged[i][1] - yy), abs(merged[i][2] - yy)))
        merged[i] = (lf, min(merged[i][1], yy), max(merged[i][2], yy))
    bars = [(b, y0 - 4, max(14, y1 - y0 + 8)) for b, y0, y1 in merged]  # (lifeline, y atas absolut, tinggi)

    # ---- lifeline (satu objek per partisipan) dan bar sebagai anak
    lid, ltop, lw = {}, {}, {}
    for i, ((nm, kind), x) in enumerate(zip(life, xs)):
        part, w, top = HEAD[kind]
        lid[i], ltop[i], lw[i] = f'L{i}', top, w
        style = COMMON + (f'participant={part};verticalAlign=top;spacingTop=36;' if part else '')
        life_cells.append(
            f'<mxCell id="L{i}" value={q(nm)} style="{style}" vertex="1" parent="1"><mxGeometry x="{round(x - w / 2)}" y="{top}" width="{w}" height="{H - 30 - top}" as="geometry"/></mxCell>'
        )
    bar_id = []  # (lifeline, y atas, tinggi, id)
    for b, y0, h in bars:
        i = nid('B')
        bar_id.append((b, y0, h, i))
        life_cells.append(
            f'<mxCell id="{i}" value="" style="rounded=0;html=1;strokeWidth=1.4;fillColor=#ffffff;" vertex="1" parent="L{b}"><mxGeometry x="{round(lw[b] / 2 - BAR_W / 2)}" y="{y0 - ltop[b]}" width="{BAR_W}" height="{h}" as="geometry"/></mxCell>'
        )

    def bar_at(life_i, yy):
        for b, y0, h, i in bar_id:
            if b == life_i and y0 - 2 <= yy <= y0 + h + 2:
                return b, y0, h, i
        return None

    warn = [0]

    def anchor(life_i, yy, side):
        """(id, string constraint) untuk titik tambat di lifeline/bar pada tinggi yy; side = 'ex'/'en' (keluar/masuk), sisi 0 = kiri, 1 = kanan."""
        return None

    def con(kind, life_i, yy, side):
        bar = bar_at(life_i, yy) if life_i != 0 else None
        if bar:
            _, y0, h, i = bar
            return i, f'{kind}X={side};{kind}Y=0;{kind}Dx=0;{kind}Dy={round(yy - y0)};{kind}Perimeter=0;'
        if life_i != 0:
            warn[0] += 1
            print('    TANPA BAR (pesan):', life_i, yy)
        return f'L{life_i}', f'{kind}X=0.5;{kind}Y=0;{kind}Dx=0;{kind}Dy={round(yy - ltop[life_i])};{kind}Perimeter=0;'

    # ---- kotak alt (dibuat paling belakang) dan teks guard
    for top, bot, ops in frames:
        fid = nid('F')
        frames_cells.append(
            f'<mxCell id="{fid}" value="alt" style="shape=umlFrame;whiteSpace=wrap;html=1;width=56;height=26;boundedLbl=1;verticalAlign=top;align=left;spacingLeft=10;fontStyle=1;fontSize=14;strokeWidth=1.6;fillColor=none;" vertex="1" parent="1"><mxGeometry x="36" y="{round(top)}" width="{W - 72}" height="{round(bot - top)}" as="geometry"/></mxCell>'
        )
        for gi, (guard, gy, sub, gend) in enumerate(ops):
            gid = nid('G')
            text_cells.append(
                f'<mxCell id="{gid}" value={q("[" + guard + "]")} style="text;html=1;align=left;verticalAlign=middle;fontStyle=2;fontSize=14;fontColor=#555555;" vertex="1" parent="1"><mxGeometry x="100" y="{round(gy + 2)}" width="260" height="24" as="geometry"/></mxCell>'
            )
            if gi:
                sid = nid('S')
                frames_cells.append(
                    f'<mxCell id="{sid}" value="" style="shape=line;strokeWidth=1.4;dashed=1;html=1;" vertex="1" parent="1"><mxGeometry x="36" y="{round(gy - 8)}" width="{W - 72}" height="8" as="geometry"/></mxCell>'
                )

    # ---- pesan
    def edge(style, src, tgt, val, pts=(), dy=0):
        i = nid('E')
        wp = ''.join(f'<mxPoint x="{round(a)}" y="{round(b)}"/>' for a, b in pts)
        arr = f'<Array as="points">{wp}</Array>' if pts else ''
        off = f' y="{dy}"' if dy else ''
        edge_cells.append(
            f'<mxCell id="{i}" value={q(val)} style="{style}" edge="1" parent="1" source="{src}" target="{tgt}"><mxGeometry{off} relative="1" as="geometry">{arr}</mxGeometry></mxCell>'
        )

    for k, a, b, t, yy in ev:
        if k == 's':
            bar = bar_at(a, yy)
            if bar:
                _, y0, h, i = bar
                x = xs[a] + BAR_W / 2
                st = (
                    'endArrow=block;endFill=1;html=1;rounded=0;strokeWidth=1.6;edgeStyle=none;'
                    f'exitX=1;exitY=0;exitDx=0;exitDy={round(yy - y0)};exitPerimeter=0;entryX=1;entryY=0;entryDx=0;entryDy={round(yy + 24 - y0)};entryPerimeter=0;'
                )
                edge(st, i, i, '', pts=[(x + 56, yy), (x + 56, yy + 24)])
                # label pesan ke diri sendiri sebagai teks terpisah (edge sendiri tidak memuat label di atas garis)
                tid = nid('T')
                text_cells.append(
                    f'<mxCell id="{tid}" value={q(t)} style="text;html=1;align=left;verticalAlign=bottom;fontSize=14;" vertex="1" parent="1"><mxGeometry x="{round(x + 6)}" y="{round(yy - 20)}" width="220" height="20" as="geometry"/></mxCell>'
                )
            else:  # tanpa bar: ditambatkan ke lifeline
                warn[0] += 1
                print('    TANPA BAR (s):', a, t, yy)
        elif k == 'n':
            tid = nid('T')
            text_cells.append(
                f'<mxCell id="{tid}" value={q(t)} style="text;html=1;align=left;verticalAlign=middle;fontSize=14;" vertex="1" parent="1"><mxGeometry x="{xs[a] + 14}" y="{round(yy - 4)}" width="220" height="22" as="geometry"/></mxCell>'
            )
        else:
            right = xs[b] > xs[a]
            s_id, s_con = con('exit', a, yy, 1 if right else 0)
            t_id, t_con = con('entry', b, yy, 0 if right else 1)
            if k == 'c':
                st = 'endArrow=block;endFill=1;html=1;rounded=0;strokeWidth=1.6;fontSize=14;labelBackgroundColor=none;' + s_con + t_con
            else:
                st = 'endArrow=open;endFill=0;dashed=1;html=1;rounded=0;strokeWidth=1.3;fontSize=14;fontColor=#555555;labelBackgroundColor=none;' + s_con + t_con
            edge(st, s_id, t_id, t, dy=-11)

    cells = frames_cells + life_cells + edge_cells + text_cells
    print(f'  {name[:40]}: bar={len(bar_id)} pesan={sum(1 for e in ev if e[0] in "crs")} tanpa-bar={warn[0]}')
    return f'<diagram name={q(name)} id="{pid}"><mxGraphModel dx="1200" dy="800" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="{W}" pageHeight="{H}" math="0" shadow="0"><root><mxCell id="0"/><mxCell id="1" parent="0"/>{"".join(cells)}</root></mxGraphModel></diagram>'


if __name__ == '__main__':
    out = sys.argv[1]
    open(out, 'w', encoding='utf8').write('<mxfile host="app.diagrams.net">' + ''.join(build(*d) for d in old.DIAGRAMS) + '</mxfile>')
    print('ok', out)
