# Tahap 10 penyelarasan SRS: koreksi Batasan butir g. Sebelumnya menulis foto hero tidak dikelola lewat dashboard, padahal
# kode memilikinya (migrations/0004_hero.sql, rute /api/admin/hero, public/admin-hero.js: lima foto carousel hero Beranda).
# Cakupan fitur tidak diubah: pengaturan hero dicatat sebagai pengecualian pada Batasan, bukan fitur baru.
# Pakai: python -I scripts/bangun-srs-tahap10.py <srs-lama.docx> <srs-baru.docx>
import re, sys, zipfile

src, dst = sys.argv[1], sys.argv[2]
zi = zipfile.ZipFile(src)
x = zi.read('word/document.xml').decode('utf8')
files = {it.filename: zi.read(it.filename) for it in zi.infolist()}
txt = lambda b: ''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', b))
nopid = lambda p: re.sub(r' w14:paraId="[^"]*"| w14:textId="[^"]*"', '', p)
esc = lambda s: s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
body_i = x.index('<w:body>')
blocks = re.findall(r'<w:tbl>.*?</w:tbl>|<w:p[ >].*?</w:p>', x[body_i:], re.S)

# Batasan g: cari paragrafnya lewat teks, ganti isi run (butir "g." + tab dipertahankan).
g = [b for b in blocks if txt(b).startswith('g.Data seed atau demo')]
assert len(g) == 1, len(g)
g = g[0]
NEW = ('Data seed atau demo adalah data contoh, bukan stok nyata; foto dekoratif situs (galeri beranda dan ilustrasi) berupa aset tetap '
       'dan tidak dikelola melalui dashboard. Pengecualian: lima foto carousel hero Beranda dapat diatur Admin YUNGROLL dari dashboard '
       '(pengaturan tambahan di luar fitur P-001 sampai YGR-004 dan tidak dijabarkan sebagai fitur tersendiri).')
runs = re.findall(r'<w:r[ >].*?</w:r>', g, re.S)
first = next(r for r in runs if '<w:t' in r)
rpr = re.search(r'<w:rPr>.*?</w:rPr>', first, re.S)
rpr = rpr.group(0) if rpr else ''
new_run = f'<w:r>{rpr}<w:t xml:space="preserve">g.</w:t><w:tab/><w:t xml:space="preserve">{esc(NEW)}</w:t></w:r>'
new_g = g[: g.index(first)] + new_run + '</w:p>'
assert x.count(g) == 1
x = x.replace(g, new_g)

# Baris Revisi 18 (salinan baris terakhir tabel Riwayat Revisi, teks diganti).
rev_tbl = next(b for b in re.findall(r'<w:tbl>.*?</w:tbl>', x, re.S) if 'Keterangan Revisi' in txt(b))
last = re.findall(r'<w:tr[ >].*?</w:tr>', rev_tbl, re.S)[-1]
vals = iter(['Revisi 18', '8 November 2026',
             'Koreksi Batasan butir g: foto carousel hero Beranda dapat diatur Admin YUNGROLL dari dashboard (sesuai source: migration hero_config, rute admin hero, dan editor hero); sebelumnya tertulis tidak dikelola melalui dashboard.',
             'Gilang Satya Kadarma'])
new_row = nopid(re.sub(r'(<w:t[^>]*>)[^<]*(</w:t>)', lambda m: m.group(1) + next(vals).replace('&', '&amp;') + m.group(2), last))
assert next(vals, None) is None
x = x.replace(rev_tbl, rev_tbl.replace(last, last + new_row))

files['word/document.xml'] = x.encode('utf8')
import xml.dom.minidom
xml.dom.minidom.parseString(files['word/document.xml'])
zo = zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED)
for it in zi.infolist():
    zo.writestr(it, files[it.filename])
zo.close()
print('selesai:', dst)
