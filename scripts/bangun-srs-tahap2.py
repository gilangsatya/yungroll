# Tahap 2 penyelarasan SRS: ERD gaya tabel (crow's foot) dan Struktur Tabel per tabel D1, dari scripts/srs-db.json.
# Pakai: python -I scripts/bangun-srs-tahap2.py <srs-lama.docx> <srs-baru.docx>
import json, re, sys, zipfile, struct

src, dst = sys.argv[1], sys.argv[2]
db = json.load(open('scripts/srs-db.json', encoding='utf8'))
zi = zipfile.ZipFile(src)
x = zi.read('word/document.xml').decode('utf8')
rels = zi.read('word/_rels/document.xml.rels').decode('utf8')
files = {it.filename: zi.read(it.filename) for it in zi.infolist()}
esc = lambda s: s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
nopid = lambda p: re.sub(r' w14:paraId="[^"]*"| w14:textId="[^"]*"', '', p)
body = x[x.index('<w:body>'):]
blocks = re.findall(r'<w:tbl>.*?</w:tbl>|<w:p[ >].*?</w:p>', body, re.S)
txt = lambda b: ''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', b))
def settext(p, t): return re.sub(r'(<w:t[^>]*>)[^<]*(</w:t>)', lambda m: m.group(1) + esc(t) + m.group(2), p, count=1)
def rep(old, new):
    global x
    assert x.count(old) == 1, old[:80]
    x = x.replace(old, new)

i = next(k for k, b in enumerate(blocks) if txt(b).startswith('ERD disusun berdasarkan'))
p_note, p_img, p_cap, p_rel = blocks[i], blocks[i + 1], blocks[i + 2], blocks[i + 3]
assert txt(p_cap).startswith('Gambar') and txt(p_rel).startswith('Relasi pada Gambar')
gnum = re.search(r'Gambar (\d+)', txt(p_cap)).group(1)

# Gambar ERD baru (ukuran menyesuaikan rasio; lebar 6,3 inci).
png = open('docs/diagram/erd-yungroll-tabel.png', 'rb').read()
w, h = struct.unpack('>II', png[16:24]); cx = 5600000; cy = cx * h // w
target = re.search(r'Id="%s"[^>]*Target="([^"]+)"' % re.search(r'r:embed="([^"]+)"', p_img).group(1), rels).group(1)
files['word/' + target] = png
newimg = re.sub(r'<wp:extent cx="\d+" cy="\d+"/>', f'<wp:extent cx="{cx}" cy="{cy}"/>', p_img)
newimg = re.sub(r'<a:ext cx="\d+" cy="\d+"/>', f'<a:ext cx="{cx}" cy="{cy}"/>', newimg)

note = settext(p_note, f'ERD disusun berdasarkan tujuh tabel pada migration 0001_schema.sql dan 0003_quiz.sql (Gambar {gnum}). Notasi: kotak = tabel; kolom PK dan FK menandai Primary Key dan Foreign Key; garis berujung crow\'s foot menunjukkan relasi satu ke banyak, dengan ujung banyak pada sisi Foreign Key.')
rel = settext(p_rel, f'Relasi pada Gambar {gnum} bersifat logis berdasarkan nilai ID; migration tidak mendeklarasikan FOREIGN KEY. Relasi yang memiliki kolom penghubung: cameras 1 ke N shipping_quotes dan cameras 1 ke N orders melalui product_id; orders 1 ke N receipt_attempts melalui order_id. Tabel admin_sessions, rate_limits, dan quiz_config berdiri sendiri karena tidak memiliki kolom penghubung ke tabel lain. Tabel orders tidak menyimpan shipping_quote_id: quote divalidasi dan ditandai terpakai sebelum order dibuat, sedangkan order menyimpan destination_area_id dan nilai ongkir. Foto disimpan sebagai objek di R2; referensi object key berada pada data_json kamera. Tidak ada tabel foto terpisah di D1.')

# Struktur Tabel: satu tabel per tabel D1 (Nama Kolom, Tipe Data, Nullable, Nilai Default, Deskripsi).
BORD = '<w:tcBorders>' + ''.join(f'<w:{s} w:val="single" w:sz="6" w:space="0" w:color="000000"/>' for s in ('top', 'left', 'bottom', 'right')) + '</w:tcBorders>'
FNT = '<w:rFonts w:ascii="Arial" w:eastAsia="Arial" w:hAnsi="Arial" w:cs="Arial"/>'
WID = [1750, 1100, 1250, 1300, 3590]
def cell(t, w, bold=False, center=False):
    run = f'<w:r><w:rPr>{FNT}{"<w:b/><w:bCs/>" if bold else ""}<w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr><w:t xml:space="preserve">{esc(t)}</w:t></w:r>' if t else ''
    jc = '<w:jc w:val="center"/>' if center else ''
    return f'<w:tc><w:tcPr><w:tcW w:w="{w}" w:type="dxa"/>{BORD}<w:vAlign w:val="center"/></w:tcPr><w:p><w:pPr><w:keepLines/><w:spacing w:before="20" w:after="20"/>{jc}<w:rPr>{FNT}</w:rPr></w:pPr>{run}</w:p></w:tc>'
row = lambda cells, hdr=False: '<w:tr><w:trPr><w:cantSplit/>' + ('<w:tblHeader/>' if hdr else '') + '<w:jc w:val="center"/></w:trPr>' + ''.join(cells) + '</w:tr>'
def table(t):
    head = '<w:tbl><w:tblPr><w:tblW w:w="8990" w:type="dxa"/><w:jc w:val="center"/><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>' + ''.join(f'<w:gridCol w:w="{c}"/>' for c in WID) + '</w:tblGrid>'
    rows = [row([cell(h, WID[k], True, True) for k, h in enumerate(['Nama Kolom', 'Tipe Data', 'Nullable', 'Nilai Default', 'Deskripsi'])], True)]
    for n, ty, nl, df, ds, key in t['cols']:
        rows.append(row([cell(n, WID[0]), cell(ty, WID[1]), cell(nl, WID[2]), cell(df, WID[3]), cell(ds, WID[4])]))
    return head + ''.join(rows) + '</w:tbl>'
title = lambda s: nopid(re.sub(r'<w:t[^>]*>[^<]*</w:t>', f'<w:t>{esc(s)}</w:t>', p_cap.replace('<w:jc w:val="center"/>', '<w:jc w:val="left"/>').replace('<w:spacing w:before="120"', '<w:spacing w:before="240"'), count=1))
spacer = '<w:p><w:pPr><w:spacing w:after="0"/></w:pPr></w:p>'
intro = nopid(settext(p_note, f'Rancangan struktur tabel berikut mendukung ERD pada Gambar {gnum} dan mengikuti migration D1. Nilai Nullable "Null" berarti kolom boleh kosong.'))
struktur = intro + ''.join(title('Struktur Tabel ' + t['name']) + table(t) + spacer for t in db['tables'])

rep(p_note, note); rep(p_img, newimg); rep(p_rel, rel + struktur)
files['word/document.xml'] = x.encode('utf8')
import xml.dom.minidom; xml.dom.minidom.parseString(files['word/document.xml'])
zo = zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED)
for it in zi.infolist(): zo.writestr(it, files[it.filename])
zo.close(); print('selesai:', dst)
