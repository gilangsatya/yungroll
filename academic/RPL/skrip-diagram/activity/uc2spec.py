# Ubah Use Case Deskripsi menjadi spesifikasi Activity Diagram 1:1:
# langkah Aktor -> lajur Aktor, langkah Aplikasi -> lajur Aplikasi, tiap klausa alur alternatif -> decision + aktivitas penanganan.
# Penanganan error kembali ke langkah Aplikasi yang menampilkan formulir (seperti contoh dosen); kalau tidak ada formulir, alur selesai.
import json, re

feats = json.load(open('uc.json', encoding='utf8'))
VER = ('Memvalidasi', 'Memverifikasi', 'Memeriksa', 'Mengecek')
SAVE = re.compile(r'^(Menyimpan|Mengunggah|Memperbarui|Mencatat|Membuat|Menahan)')


def clean(s):
    s = re.sub(r'^\d+\.\s*', '', s.strip())
    return s[:-1] if s.endswith('.') else s


def clauses(alt):
    out = []
    for part in re.split(r';\s*(?=jika )', alt, flags=re.I):
        m = re.match(r'\s*jika\s+(.*?)\s+maka\s+(?:Aplikasi\s+)?(.*)$', part, flags=re.I | re.S)
        if not m:
            continue
        cond = re.sub(r'\s*\([^)]*\)', '', m.group(1)).strip()
        act = re.split(r';', m.group(2).strip().rstrip('.'))[0]
        q = cond[0].upper() + cond[1:] + '?'
        if len(q) > 70:
            q = 'Data atau foto tidak valid?' if 'foto' in cond.lower() else 'Data tidak valid?'
        out.append((q, act[0].upper() + act[1:], 'gagal' in cond.lower()))
    return out



# Pertanyaan decision dibuat positif seperti contoh dosen/teman: "Ya" melanjutkan alur, "Tidak" menuju penanganan error lalu kembali ke formulir.
POSITIF = {
    'Tidak ada kamera yang dipublikasikan?': 'Ada kamera yang dipublikasikan?',
    'Data gagal dimuat?': 'Data berhasil dimuat?',
    'Tidak ada kamera yang sesuai?': 'Ada kamera yang sesuai?',
    'Kamera tidak ditemukan atau tidak dipublikasikan?': 'Kamera ditemukan dan dipublikasikan?',
    'Foto tidak tersedia atau gagal dimuat?': 'Foto tersedia dan berhasil dimuat?',
    'Informasi unit belum tersedia?': 'Informasi unit sudah tersedia?',
    'Data pembeli tidak valid atau konfirmasi email berbeda?': 'Data pembeli valid dan konfirmasi email sama?',
    'Wilayah atau tarif Biteship gagal diperoleh?': 'Wilayah dan tarif Biteship berhasil diperoleh?',
    'Midtrans gagal membuat token?': 'Token transaksi Midtrans berhasil dibuat?',
    'Status pembayaran belum lunas?': 'Status pembayaran sudah lunas?',
    'Resend gagal atau konfigurasi email belum siap?': 'Resend berhasil dan konfigurasi email siap?',
    'Receipt untuk email yang sama sudah accepted?': 'Receipt belum pernah accepted untuk email yang sama?',
    'Tautan WhatsApp tidak dapat dibuka pada perangkat?': 'Tautan WhatsApp dapat dibuka pada perangkat?',
    'Pengunjung hanya membuka tautan tanpa mengirim pesan?': 'Pengunjung mengirim pesan WhatsApp?',
    'Halaman Guide gagal dimuat?': 'Halaman Guide berhasil dimuat?',
    'Login dibatalkan atau gagal?': 'Login Google berhasil?',
    'Pengunjung belum masuk?': 'Pengunjung sudah masuk?',
    'Sesi sudah berakhir?': 'Sesi masih berlaku?',
    'Password tidak valid?': 'Password valid?',
    'Batas percobaan login tercapai?': 'Batas percobaan belum tercapai?',
    'Sesi kedaluwarsa?': 'Sesi masih berlaku?',
    'Sesi sudah kedaluwarsa?': 'Sesi masih berlaku?',
    'Data atau foto tidak valid?': 'Data dan foto valid?',
    'Penyimpanan D1 atau unggah R2 gagal?': 'Penyimpanan D1 dan unggah R2 berhasil?',
    'Validasi, unggahan, atau penyimpanan gagal?': 'Validasi, unggahan, dan penyimpanan berhasil?',
    'Penyimpanan gagal?': 'Penyimpanan berhasil?',
    'Status pembayaran belum lunas atau belum terverifikasi?': 'Status pembayaran sudah lunas dan terverifikasi?',
    'Data tidak valid?': 'Data valid?',
    'Ulasan tidak ditemukan?': 'Ulasan ditemukan?',
}
POSITIF_KHUSUS = {('P-005', 'Data tidak valid?'): 'Unit tersedia dan tarif ongkir masih berlaku?'}
# Urutan pemeriksaan yang logis (kata kunci pada kondisi): P-001 cek gagal-muat sebelum cek kosong; YGR-001 cek batas percobaan dulu.
URUT = {'P-001': ['gagal dimuat', 'tidak ada kamera'], 'YGR-001': ['batas percobaan', 'password', 'sesi kedaluwarsa']}

spec = {'features': []}
for f in feats:
    code = re.search(r'\((P-\d+|YGR-\d+)\)', f['name']).group(1)
    nodes, edges = [], []
    cnt = [0]

    def nid(p):
        cnt[0] += 1
        return f'{p}{cnt[0]}'

    prev, prev_label = 'st', None
    for sub in f['subs']:
        steps = []  # (lajur, id, teks)
        for a, s in sub['rows']:
            if a.strip():
                steps.append(['A', nid('a'), clean(a)])
            if s.strip():
                steps.append(['S', nid('s'), clean(s)])
        app = [st for st in steps if st[0] == 'S']
        ver = [st for st in app if st[2].startswith(VER)]
        base = (ver[-1] if ver else app[0]) if app else None
        saves = [st for st in app if SAVE.match(st[2]) and base and steps.index(st) > steps.index(base)]
        # klausa ditempel ke anchor: klausa "gagal" setelah langkah simpan terakhir bila ada
        attach = {}
        for cl in clauses(sub['alt']) if base else []:
            anchor = saves[-1] if (cl[2] and saves) else base
            attach.setdefault(anchor[1], []).append(cl)
        if code in URUT:
            for k in attach:
                attach[k].sort(key=lambda c: next((n for n, w in enumerate(URUT[code]) if w in c[0].lower()), 99))

        def retry_target(anchor_id):
            i = next(k for k, st in enumerate(steps) if st[1] == anchor_id)
            acts = [k for k in range(i) if steps[k][0] == 'A']
            if not acts:
                return 'en'
            j = acts[-1]
            apps = [k for k in range(j) if steps[k][0] == 'S']
            return steps[apps[-1]][1] if apps else 'en'

        row_has_actor = False
        for st in steps:
            lane, i, t = st
            pos = 'same' if (lane == 'S' and nodes and nodes[-1][1] == 'A' and prev == nodes[-1][0]) else 'new'
            nodes.append([i, lane, t, pos])
            edges.append([prev, i, prev_label] if prev_label else [prev, i])
            prev, prev_label = i, None
            for q, act, _ in attach.get(i, []):
                d, e = nid('d'), nid('e')
                qp = POSITIF_KHUSUS.get((code, q)) or POSITIF.get(q)
                nodes.append([d, 'S', qp or q, 'new', 'dec'])
                nodes.append([e, 'T', act, 'same'])
                edges.append([prev, d, prev_label] if prev_label else [prev, d])
                edges.append([d, e, 'Tidak' if qp else 'Ya'])
                edges.append([e, retry_target(i)])
                prev, prev_label = d, ('Ya' if qp else 'Tidak')
    edges.append([prev, 'en', prev_label] if prev_label else [prev, 'en'])
    spec['features'].append({'code': code, 'name': f['name'], 'actor': f.get('Aktor', 'Pengunjung'),
                             'activity': {'nodes': nodes, 'edges': edges, 'endcol': 'S'}})
json.dump(spec, open('spec_uc.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
for f in spec['features']:
    a = f['activity']
    print(f['code'], len(a['nodes']), 'node,', sum(1 for n in a['nodes'] if len(n) > 4), 'decision')
