# Tahap 1 penyelarasan SRS dengan acuan dosen: use case diagram per pengguna, tabel use case deskripsi (sub-alur Aktor|Sistem),
# dan activity diagram baru. Membaca scripts/srs-spec.json dan gambar di docs/diagram, lalu menulis salinan SRS baru.
# Pakai: python -I scripts/bangun-srs-tahap1.py <srs-lama.docx> <srs-baru.docx>
import json, re, sys, zipfile, struct, io

src, dst = sys.argv[1], sys.argv[2]
spec = json.load(open('scripts/srs-spec.json', encoding='utf8'))
F = {f['code']: f for f in spec['features']}
zi = zipfile.ZipFile(src)
x = zi.read('word/document.xml').decode('utf8')
rels = zi.read('word/_rels/document.xml.rels').decode('utf8')
files = {it.filename: zi.read(it.filename) for it in zi.infolist()}

esc = lambda s: s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
nopid = lambda p: re.sub(r' w14:paraId="[^"]*"| w14:textId="[^"]*"', '', p)
body = x[x.index('<w:body>'):]
blocks = re.findall(r'<w:tbl>.*?</w:tbl>|<w:p[ >].*?</w:p>', body, re.S)
txt = lambda b: ''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', b))
find = lambda start: next(i for i, b in enumerate(blocks) if txt(b).startswith(start))
png_size = lambda b: struct.unpack('>II', b[16:24])

# 1) Penomoran gambar: use case diagram menjadi dua gambar, sehingga Gambar 2 dst. bergeser satu.
x = re.sub(r'Gambar (\d+)', lambda m: 'Gambar %d' % (int(m.group(1)) + 1) if int(m.group(1)) >= 2 else m.group(0), x)
blocks = [re.sub(r'Gambar (\d+)', lambda m: 'Gambar %d' % (int(m.group(1)) + 1) if int(m.group(1)) >= 2 else m.group(0), b) for b in blocks]

def rep(old, new):
    global x
    assert x.count(old) == 1, old[:80]
    x = x.replace(old, new)

# 2) Use case diagram: dua gambar (Pengunjung dan Admin YUNGROLL), tanpa kotak sistem.
i_intro = find('Gambar 1 menunjukkan'); i_img = i_intro + 1; i_cap = i_intro + 2; i_txt = i_intro + 3
p_intro, p_img, p_cap, p_txt = blocks[i_intro], blocks[i_img], blocks[i_cap], blocks[i_txt]
def settext(p, t): return re.sub(r'(<w:t[^>]*>)[^<]*(</w:t>)', lambda m: m.group(1) + esc(t) + m.group(2), p, count=1)
def imgpara(rid, name, did, cx, cy):
    p = nopid(p_img)
    p = re.sub(r'<wp:extent cx="\d+" cy="\d+"/>', f'<wp:extent cx="{cx}" cy="{cy}"/>', p)
    p = re.sub(r'<a:ext cx="\d+" cy="\d+"/>', f'<a:ext cx="{cx}" cy="{cy}"/>', p)
    p = re.sub(r'wp14:anchorId="[^"]*" wp14:editId="[^"]*"', '', p)
    p = p.replace('r:embed="rId7"', f'r:embed="{rid}"').replace('name="image1.png"', f'name="{name}"')
    return re.sub(r'<wp:docPr id="\d+"', f'<wp:docPr id="{did}"', p)
uc_p = open('docs/diagram/usecase-pengunjung.png', 'rb').read(); uc_a = open('docs/diagram/usecase-admin.png', 'rb').read()
files['word/media/uc_pengunjung.png'] = uc_p; files['word/media/uc_admin.png'] = uc_a
rels = rels.replace('</Relationships>', '<Relationship Id="rIdUC1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/uc_pengunjung.png"/><Relationship Id="rIdUC2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/uc_admin.png"/></Relationships>')
w1, h1 = png_size(uc_p); w2, h2 = png_size(uc_a)
cx1 = 4100000; cy1 = cx1 * h1 // w1; cx2 = 5400000; cy2 = cx2 * h2 // w2
new_uc = ''.join([
    nopid(settext(p_intro, 'Use case diagram untuk pengguna Pengunjung digambarkan pada Gambar 1 berikut.')),
    imgpara('rIdUC1', 'uc_pengunjung.png', 9101, cx1, cy1),
    nopid(settext(p_cap, 'Gambar 1. Use Case Diagram Pengguna Pengunjung')),
    nopid(settext(p_txt, 'Gambar 1 merupakan use case diagram untuk pengguna Pengunjung. Pengunjung dapat melihat katalog, mencari dan memfilter digicam, melihat detail dan galeri, melihat informasi rental, melakukan checkout, memeriksa status pembayaran dan receipt, menghubungi YUNGROLL melalui WhatsApp, dan membaca panduan kamera tanpa login (P-001 sampai P-008).')),
    nopid(settext(p_intro, 'Use case diagram untuk pengguna Admin YUNGROLL digambarkan pada Gambar 2 berikut.')),
    imgpara('rIdUC2', 'uc_admin.png', 9102, cx2, cy2),
    nopid(settext(p_cap, 'Gambar 2. Use Case Diagram Pengguna Admin YUNGROLL')),
    nopid(settext(p_txt, 'Gambar 2 merupakan use case diagram untuk pengguna Admin YUNGROLL. Admin YUNGROLL harus login (YGR-001) untuk mengakses fitur mengelola katalog dan stok kamera (YGR-002) serta memantau pesanan dan receipt (YGR-003); kedua fitur tersebut memiliki relasi <<include>> ke Login Admin.')),
])
rep(''.join(blocks[i_intro:i_txt + 1]), new_uc)
# Karena blok sudah diganti di x, perbarui daftar blok agar pencarian berikutnya tetap valid.
body = x[x.index('<w:body>'):]
blocks = re.findall(r'<w:tbl>.*?</w:tbl>|<w:p[ >].*?</w:p>', body, re.S)

# 3) Tabel use case deskripsi: sub-alur dengan kolom Aktor | Sistem, langkah dinomori per kolom, dan satu baris Alur alternatif.
BORD = '<w:tcBorders>' + ''.join(f'<w:{s} w:val="single" w:sz="6" w:space="0" w:color="000000"/>' for s in ('top', 'left', 'bottom', 'right')) + '</w:tcBorders>'
FNT = '<w:rFonts w:ascii="Arial" w:eastAsia="Arial" w:hAnsi="Arial" w:cs="Arial"/>'
FILL = 'BDD7EE'
def cell(t, w, bold=False, center=False, fill=None, span=None):
    tcpr = f'<w:tcW w:w="{w}" w:type="dxa"/>' + (f'<w:gridSpan w:val="{span}"/>' if span else '') + BORD + (f'<w:shd w:val="clear" w:color="auto" w:fill="{fill}"/>' if fill else '') + '<w:vAlign w:val="center"/>'
    run = f'<w:r><w:rPr>{FNT}{"<w:b/><w:bCs/>" if bold else ""}<w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr><w:t xml:space="preserve">{esc(t)}</w:t></w:r>' if t else ''
    return f'<w:tc><w:tcPr>{tcpr}</w:tcPr><w:p><w:pPr><w:keepLines/><w:spacing w:before="20" w:after="20"/>{"<w:jc w:val=\"center\"/>" if center else ""}<w:rPr>{FNT}</w:rPr></w:pPr>{run}</w:p></w:tc>'
row = lambda cells: '<w:tr><w:trPr><w:cantSplit/><w:jc w:val="center"/></w:trPr>' + ''.join(cells) + '</w:tr>'
LW, RW = 3300, 5690
def flow_rows(fl):
    out = [row([cell(fl['title'], LW + RW, bold=True, fill=FILL, span=2)]), row([cell('Aktor', LW, True, True, FILL), cell('Sistem', RW, True, True, FILL)])]
    na = ns = 0
    for a, s in fl['rows']:
        if a: na += 1
        if s: ns += 1
        out.append(row([cell(f'{na}. {a}' if a else '', LW), cell(f'{ns}. {s}' if s else '', RW)]))
    out.append(row([cell('Alur alternatif :', LW, True), cell(fl['alt'], RW)]))
    return out
tables = [b for b in blocks if b.startswith('<w:tbl>') and 'Alur Pengguna' in b]
assert len(tables) == 11, len(tables)
for tb in tables:
    code = re.search(r'\(((?:P|YGR)-\d{3})\)', txt(tb)).group(1)
    rows = re.findall(r'<w:tr[ >].*?</w:tr>', tb, re.S)
    head = tb[:tb.index('<w:tr')]
    new = head + ''.join(rows[:5]) + ''.join(r for fl in F[code]['flows'] for r in flow_rows(fl)) + '</w:tbl>'
    rep(tb, new)

# 4) Activity diagram: ganti gambar dan sesuaikan ukuran agar muat satu halaman; perbarui kalimat pengantar.
rid = {re.search(r'Id="([^"]+)"', m).group(1): re.search(r'Target="([^"]+)"', m).group(1) for m in re.findall(r'<Relationship [^>]*>', rels)}
for code, f in F.items():
    head = next(b for b in blocks if txt(b).startswith('Activity diagram fitur') and f'({code})' in txt(b))
    k = blocks.index(head)
    # gambar adalah blok pertama setelah judul (atau setelah paragraf pengantar pada P-001)
    j = k + 1
    while 'r:embed' not in blocks[j]: j += 1
    pb = blocks[j]; target = rid[re.search(r'r:embed="([^"]+)"', pb).group(1)]
    png = open(f'docs/diagram/activity-baru/activity-{code}.png', 'rb').read(); files['word/' + target] = png
    w, h = png_size(png); cx = min(5753100, 7400000 * w // h); cy = cx * h // w
    newp = re.sub(r'<wp:extent cx="\d+" cy="\d+"/>', f'<wp:extent cx="{cx}" cy="{cy}"/>', pb)
    newp = re.sub(r'<a:ext cx="\d+" cy="\d+"/>', f'<a:ext cx="{cx}" cy="{cy}"/>', newp)
    rep(pb, newp)
intro = next(b for b in blocks if txt(b).startswith('Activity Diagram menggunakan dua swimlane'))
rep(intro, settext(intro, 'Activity diagram menggunakan dua swimlane, yaitu Aktor dan Aplikasi. Simbol mengikuti acuan dosen dan Visual Paradigm: lingkaran hitam sebagai titik awal, persegi bersudut membulat sebagai aktivitas, belah ketupat sebagai decision dengan guard [Ya] dan [Tidak], panah terbuka sebagai alur, dan lingkaran bertitik sebagai titik akhir. Alur setiap diagram mengikuti Use Case Deskripsi.'))

# 5) Tulis berkas baru.
files['word/document.xml'] = x.encode('utf8'); files['word/_rels/document.xml.rels'] = rels.encode('utf8')
import xml.dom.minidom; xml.dom.minidom.parseString(files['word/document.xml'])
zo = zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED)
for it in zi.infolist(): zo.writestr(it, files[it.filename])
for k in ('word/media/uc_pengunjung.png', 'word/media/uc_admin.png'): zo.writestr(k, files[k])
zo.close(); print('selesai:', dst)
