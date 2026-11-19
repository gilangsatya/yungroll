# Mengubah biaya proyek pada dokumen MPTI dari sekitar Rp1.000.000 menjadi pagu Rp2.000.000-Rp2.500.000 (total rencana Rp2.376.000).
# Tarif per hari: 10.000/15.000/18.000 -> 30.000/40.000/50.000 (lama pengerjaan 37 hari tetap); lain-lain 250.000 -> 540.000; keuntungan dan pajak 10%.
# Berkas: Manajemen Biaya (docx, xlsx), Project Charter, Milestone. Berkas asli tidak ditimpa; hasil ditulis ke nama baru.
# Pakai: python -I scripts/ubah-biaya-mpti.py   (dijalankan dari akar repo)
import re, zipfile, shutil, os

D = 'academic/mpti/selaras-5nov/'
TARIF = {'10.000': 30000, '15.000': 40000, '18.000': 50000}
LAIN = {'Domain dan layanan cloud/email': 200000, 'Internet dan testing perangkat': 150000, 'Dokumentasi dan presentasi': 100000, 'Dana cadangan risiko': 90000}
rp = lambda n: f'{int(n):,}'.replace(',', '.')
num = lambda s: float(s.replace('.', '').replace(',', '.')) if re.fullmatch(r'[\d.,]+', s.strip()) else None
txt = lambda b: ''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', b))


def read(path):
    zi = zipfile.ZipFile(path)
    return zi, {it.filename: zi.read(it.filename) for it in zi.infolist()}


def write(zi, files, dst):
    zo = zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED)
    for it in zi.infolist():
        zo.writestr(it, files[it.filename])
    zo.close()
    print('ditulis:', dst)


def set_cell(tc, new):
    """Ganti teks sel tabel (satu paragraf) dengan new; format run pertama dipertahankan."""
    ts = list(re.finditer(r'(<w:t[^>]*>)([^<]*)(</w:t>)', tc))
    first = ts[0]
    out = tc[: first.start()] + first.group(1) + new + first.group(3) + tc[first.end():]
    for m in reversed(list(re.finditer(r'<w:r[ >](?:(?!</w:r>).)*?<w:t[^>]*>[^<]*</w:t></w:r>', out, re.S))[1:]):
        out = out[: m.start()] + out[m.end():]
    return out


def biaya_tabel(x):
    """Hitung ulang tabel Biaya Proyek: tarif, total per kegiatan, subtotal, lain-lain, total, keuntungan, pajak, total biaya."""
    tbl = next(t for t in re.findall(r'<w:tbl>.*?</w:tbl>', x, re.S) if 'Tarif Tenaga Kerja' in txt(t))
    new_tbl, sub, base = tbl, 0, None
    for tr in re.findall(r'<w:tr[ >].*?</w:tr>', tbl, re.S):
        tcs = re.findall(r'<w:tc>.*?</w:tc>', tr, re.S)
        cells = [txt(c).strip() for c in tcs]
        new_tr = tr
        if len(cells) == 6 and cells[3] in TARIF:
            tarif = TARIF[cells[3]]
            total = num(cells[2]) * tarif * num(cells[4])
            sub += total
            new_tcs = {3: rp(tarif), 5: rp(total)}
        elif len(cells) == 6 and cells[1] == 'Subtotal kegiatan':
            new_tcs = {5: rp(sub)}
        elif len(cells) == 6 and cells[1] in LAIN:
            new_tcs = {5: rp(LAIN[cells[1]])}
        elif len(cells) == 6 and cells[0] == 'Total':
            base = sub + sum(LAIN.values())
            new_tcs = {5: rp(base)}
        elif len(cells) == 6 and cells[0] in ('Keuntungan (10%)', 'Pajak (10%)'):
            new_tcs = {5: rp(base * 0.10)}
        elif len(cells) == 6 and cells[0] == 'Total Biaya':
            new_tcs = {5: rp(base * 1.2)}
        else:
            continue
        for k, v in new_tcs.items():
            new_tr = new_tr.replace(tcs[k], set_cell(tcs[k], v), 1)
        new_tbl = new_tbl.replace(tr, new_tr, 1)
    assert base == 1980000 and abs(base * 1.2 - 2376000) < 1, (sub, base)
    return x.replace(tbl, new_tbl)


def teks(x, pasangan):
    for a, b in pasangan:
        assert x.count(a) >= 1, a
        x = x.replace(a, b)
    return x


PAGU = [('estimasi minimal Rp900.000 dan maksimal Rp1.000.000', 'estimasi minimal Rp2.000.000 dan maksimal Rp2.500.000'),
        ('di dalam pagu Rp1.000.000', 'di dalam pagu Rp2.500.000')]

# --- Manajemen Biaya (docx)
src = D + 'Manajemen Biaya - Musketeers (MPTI) - Selaras 5Nov.docx'
zi, f = read(src)
x = f['word/document.xml'].decode('utf8')
x = teks(biaya_tabel(x), PAGU)
f['word/document.xml'] = x.encode('utf8')
write(zi, f, D + 'Manajemen Biaya - Musketeers (MPTI) - Selaras 5Nov v2.docx')

# --- Milestone (memuat ulang bagian Biaya + ringkasan di tabel awal)
src = D + 'Milestone - Musketeers (MPTI) - Selaras 5Nov v2.docx'
zi, f = read(src)
x = f['word/document.xml'].decode('utf8')
x = teks(biaya_tabel(x), PAGU + [('Rp1.000.000 (estimasi anggaran, bukan realisasi pengeluaran)', 'Rp2.000.000 sampai Rp2.500.000 (estimasi anggaran, bukan realisasi pengeluaran)')])
f['word/document.xml'] = x.encode('utf8')
write(zi, f, D + 'Milestone - Musketeers (MPTI) - Selaras 5Nov v3.docx')

# --- Project Charter
src = D + 'Project Charter - Musketeers (MPTI) - Selaras 5Nov.docx'
zi, f = read(src)
x = f['word/document.xml'].decode('utf8')
x = teks(x, [('Rp1.000.000 (estimasi anggaran proyek, bukan realisasi pengeluaran)', 'Rp2.000.000 sampai Rp2.500.000 (estimasi anggaran proyek, bukan realisasi pengeluaran)')])
f['word/document.xml'] = x.encode('utf8')
write(zi, f, D + 'Project Charter - Musketeers (MPTI) - Selaras 5Nov v2.docx')

# --- Manajemen Biaya (xlsx): tarif dan lain-lain diganti, nilai tersimpan (cache) dihitung ulang; Excel juga menghitung ulang saat dibuka
src = D + 'Manajemen Biaya (xlsx) - Musketeers (MPTI) - Selaras 5Nov.xlsx'
zi, f = read(src)
x = f['xl/worksheets/sheet1.xml'].decode('utf8')


def cell(ref):
    return re.search(r'<c r="%s"[^>]*?(?:/>|>.*?</c>)' % ref, x, re.S)


def val(ref):
    m = cell(ref)
    v = re.search(r'<v>([^<]*)</v>', m.group(0)) if m else None
    return float(v.group(1)) if v else None


def setv(ref, value):
    global x
    m = cell(ref)
    assert m, ref
    c = m.group(0)
    c2 = re.sub(r'<v>[^<]*</v>', f'<v>{value:g}</v>' if isinstance(value, float) and value != int(value) else f'<v>{int(value)}</v>', c)
    x = x.replace(c, c2, 1)


rows = sorted({int(re.search(r'\d+', c).group(0)) for c in re.findall(r'<c r="([A-Z]+\d+)"', x)})
sub = 0
for r in rows:
    d = val(f'D{r}')
    if d is not None and str(int(d)) in {'10000', '15000', '18000'}:
        nd = {10000: 30000, 15000: 40000, 18000: 50000}[int(d)]
        setv(f'D{r}', float(nd))
        tot = val(f'C{r}') * nd * val(f'E{r}')
        setv(f'F{r}', tot)
        sub += tot
setv('F33', sub)
for r, v in zip((35, 36, 37, 38), (200000, 150000, 100000, 90000)):
    setv(f'F{r}', float(v))
base = sub + 540000
setv('F39', base); setv('F40', base * 0.1); setv('F41', base * 0.1); setv('F42', base * 1.2)
assert sub == 1440000 and base == 1980000, (sub, base)
f['xl/worksheets/sheet1.xml'] = x.encode('utf8')
wb = f['xl/workbook.xml'].decode('utf8')
if 'fullCalcOnLoad' not in wb:
    wb = re.sub(r'<calcPr([^>]*)/>', r'<calcPr\1 fullCalcOnLoad="1"/>', wb) if '<calcPr' in wb else wb.replace('</workbook>', '<calcPr fullCalcOnLoad="1"/></workbook>')
f['xl/workbook.xml'] = wb.encode('utf8')
write(zi, f, D + 'Manajemen Biaya (xlsx) - Musketeers (MPTI) - Selaras 5Nov v2.xlsx')
