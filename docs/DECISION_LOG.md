# DECISION LOG --- YUNGROLL & MUSKETEERS

Tanggal snapshot: 29 Oktober 2026. Keputusan yang belum dikonfirmasi
secara eksplisit ditandai sebagai usulan atau isu terbuka.

  --------------------------------------------------------------------------------
  ID                Keputusan/konteks     Status               Implikasi
  ----------------- --------------------- -------------------- -------------------
  D-001             Brand ditulis         Confirmed, sumber    Gunakan
                    **YUNGROLL**; domain  terbaru              `yungroll.com`;
                    yang dimiliki adalah                       jangan mengulang
                    `yungroll.com`. Arsip                      typo domain lama.
                    lama pernah menulis                        
                    `yungrol.com`.                             

  D-002             Website mendukung     Confirmed            Fakta bisnis
                    bisnis nyata                               disatukan, format
                    sekaligus RPL, MPTI,                       deliverable tetap
                    TPDB.                                      per mata kuliah.

  D-003             Pengembangan          Confirmed            Scope dan estimasi
                    dilakukan oleh satu                        harus realistis;
                    developer;                                 jangan mengarang
                    "Musketeers" adalah                        tim aktif/rapat.
                    label proyek                               
                    akademik.                                  

  D-004             Scope SRS saat ini    Confirmed in latest  Jangan mengubah
                    mencakup 9 use case   SRS                  ID/nama use case
                    YGR-001--YGR-009.                          tanpa alasan dan
                                                               sinkronisasi
                                                               dokumen.

  D-005             Rental hanya          Confirmed            Jangan menambahkan
                    informasi/ketentuan                        kalender booking
                    dan kontak; tidak ada                      seolah jadwal
                    booking atau                               nyata.
                    pembayaran rental                          
                    otomatis pada MVP.                         

  D-006             Target stack:         Confirmed as         Jangan menyebut
                    HTML/CSS/JS,          target/source-code   semua integrasi
                    Cloudflare Workers +  architecture         sudah diuji live.
                    Static Assets, D1,                         
                    R2; Biteship,                              
                    Midtrans, Resend,                          
                    WhatsApp.                                  

  D-007             Baseline visual yang  Confirmed            Pertahankan desain
                    dipilih adalah                             terakhir; jangan
                    **Flash Editorial**.                       mengganti dengan
                                                               desain retro-kartun
                                                               atau redesign
                                                               generik tanpa
                                                               diminta.
                                                               Lihat D-019.

  D-008             Redesign alternatif   Confirmed user       Fokus pada
                    yang dihasilkan       feedback             perbaikan terukur
                    sebelumnya dinilai                         pada desain
                    jelek dan ditolak                          terpilih, bukan
                    pengguna.                                  mengganti konsep.

  D-009             Editor produk harus   Confirmed, v10.4.3   Jangan menambahkan
                    simpel: Merek,                             kembali kategori,
                    Model/Unit, Harga                          memory card,
                    jual IDR, Status,                          resolusi, LCD tanpa
                    Deskripsi kondisi,                         permintaan.
                    foto.                                      

  D-010             Batas foto maksimum 4 Confirmed in v10.4.3 Preview bukan
                    MiB per file, preview README/tests         berarti foto sudah
                    lokal sebelum upload,                      tersimpan; upload
                    JPG/JPEG/PNG/WebP.                         terjadi saat
                                                               Simpan. HEIC perlu
                                                               dikonversi.

  D-011             Pembayaran website    Confirmed in source  Jangan memakai
                    saat ini menggunakan  code                 transaksi uang
                    Midtrans Sandbox.                          sungguhan atau
                                                               menyebut Production
                                                               aktif.

  D-012             Receipt Resend        Required behavior;   `accepted` bukan
                    dikirim setelah       live delivery        bukti Inbox. Cek
                    backend memverifikasi unverified           Resend dashboard
                    status pembayaran.                         dan domain sender.

  D-013             Tombol Uji Midtrans   Confirmed in         Tes receipt wajib
                    Rp10.000 hanya        README/source        lewat checkout
                    menguji koneksi dan                        kamera lengkap
                    tidak memicu receipt                       dengan email buyer.
                    pembelian.                                 

  D-014             Template SRS dosen    Confirmed user       Jangan mengubah
                    harus diikuti persis. preference for SRS   format lain dari
                    Untuk Bab 1, pengguna formatting           template. Periksa
                    menegaskan format                          lagi heading/daftar
                    subbagian `a.1`,                           isi sebelum
                    `a.2`, `a.3`, `a.4`;                       menyerahkan.
                    teks hitam dan tidak                       
                    italic; jangan                             
                    terlalu menjorok ke                        
                    kanan.                                     

  D-015             Judul tujuan dalam    Requested in         SRS generated copy
                    SRS diminta menjadi   conversation; full   masih memiliki
                    "Tujuan bagi Klien    consistency still    kalimat pembuka
                    (YUNGROLL)" dan       needs review         "Pemilik YUNGROLL";
                    "Tujuan bagi Tim                           cek konsistensi
                    Musketeers".                               istilah sebelum
                                                               final.

  D-016             Tahap MPTI dikerjakan Current stage per    Jangan mendahului
                    bertahap; terakhir    user                 CPM/network atau
                    pengguna menyatakan                        tahap lain kecuali
                    sedang pada manajemen                      diminta/diarahkan
                    risiko.                                    dosen.

  D-017             Dua risiko per        Current MPTI work    Pertahankan
                    subaktivitas WBS pada scope                struktur template
                    kegiatan 1 dan 2.                          dosen; tidak
                                                               berarti risiko
                                                               seluruh sprint
                                                               sudah dikerjakan.

  D-018             Jawaban harus hemat   Confirmed preference Hindari
                    token, minim revisi,                       pengulangan, banyak
                    langsung ke inti.                          alternatif, dan
                                                               generate ulang
                                                               total bila patch
                                                               cukup.

  D-019             Arah visual publik    Diputuskan pemilik;  Hanya di branch
                    v3: **Apple-clean**   penilaian visual     `redesign-v3`;
                    (putih/abu, aksen     akhir menunggu       `master` tetap
                    merah bata, Inter +   pemilik              Flash Editorial
                    DM Mono, tanpa                             sampai pemilik
                    gradient/blur)                             menyetujui merge.
                    menggantikan Flash                         Rollback: tag
                    Editorial atas                             `pre-v3`.
                    keputusan pemilik
                    (brief v3.2).

  D-020             Tag `<script          Deviasi terbukti     `/data.js` dibuat
                    src="data.js">`                            worker
                    dipertahankan meski                        (`run_worker_first`);
                    brief v3.2 menyuruh                        tanpa tag itu
                    hapus.                                     katalog, detail,
                                                               dan checkout
                                                               kosong.

  D-021             Warna matte PNG       Terukur              `drop-shadow` hanya
                    produk diukur dengan                       pada
                    canvas: `--matte:                          `hero-canon-cutout.png`;
                    #F1F1F1`. Panggung                         PNG bermatte akan
                    produk memakai warna                       menampakkan
                    ini.                                       bingkai.

  D-022             `css/base.css`         Terverifikasi lewat  Admin tidak memuat
                    dipangkas: aturan     sidik gaya           `css/base.css`. Bila
                    `[data-theme="flash"]`                     menambah class baru
                    dan class yang tak                         di `css/base.css`,
                    dipakai 8 halaman                          gunakan di halaman
                    publik dibuang;                            atau pindahkan ke
                    `v2.css`,                                  `css/style.css`.
                    `motion.css`,
                    `motion.js` dihapus.

  D-023             Merek tampil sebagai  Confirmed pemilik    Domain tetap
                    `yungroll` huruf                           `yungroll.com`
                    kecil di semua                             (D-001); label mono
                    tampilan (brief V4                         kapital dibiarkan.
                    §1).

  D-024             Navbar kapsul         Confirmed pemilik,   Urutan DOM = urutan
                    melayang: menu kiri,  diterapkan V4        Tab; ID/atribut
                    wordmark tengah, cari                      lama tetap; menu HP
                    kanan; maks 720px,                         lembar fixed,
                    border 1px, tanpa                          transform kapsul
                    blur.                                      dilepas saat
                                                               terbuka.

  D-025             Hero beranda: tiga    Confirmed pemilik    Menggantikan versi
                    kamera besar tanpa    (revisi 2026-10-30)  satu kamera bandul
                    kotak, susunan                             (kamera cutout dinilai
                    carousel, tanpa geser,                     jadul). Aset sama dengan
                    mengambang `translate`                     carousel; latar putih foto
                    ±6px, periode 7 s.                         menyatu dengan hero
                                                               putih (tanpa bingkai).

  D-026             Katalog dan rental    Arah: Confirmed      Foto produk perlu
                    tanpa kartu di latar  pemilik. Hapus       latar
                    putih; status teks    tombol: pilihan      putih/transparan;
                    bertitik warna;       implementasi V4,     PNG `*-float`
                    tombol "Lihat Detail" bisa dibatalkan      berbingkai abu akan
                    dihapus.                                   tampak kotak.

  D-027             Tahap 4 V4 (bagian    Usulan, ditunda      Baseline: maks dua
                    gelap tambahan/cerita                      pita `--dark` per
                    lebih dramatis)                            halaman; perlu aset
                    dilewati.                                  transparan dan
                                                               persetujuan
                                                               pemilik.
  --------------------------------------------------------------------------------

## Keputusan V5 (2026-10-30, `docs/BRIEF_V5_RINGAN.md`)

- **D-028** Tanpa aksen kuning dan tanpa latar titik (dikukuhkan dari revisi V4). Status: berlaku.
- **D-029** Hero beranda dua panel: kiri copy rata kiri + satu CTA merah berpanah, kanan carousel otomatis tak interaktif (unit Ready ↔ hasil foto, fallback aset demo). Tiga kamera mengambang dihapus. Status: diterapkan, lokal.
- **D-030** Kartu produk sama rata: kotak foto seragam (`contain`), badge status Inggris Ready/On hold/Sold (kontras ≥4,5:1), satu tautan "View details" per unit untuk pembaca layar. Status: diterapkan, lokal.
- **D-031** Galeri beranda: carousel tiga foto otomatis tanpa panah/titik; tombol **Jeda** dipertahankan demi WCAG 2.2.2 (gerak otomatis >5 dtk). Status: diterapkan; pemilik boleh meninjau.
- **D-032** Keamanan: header (HSTS, nosniff, Referrer-Policy, Permissions-Policy, COOP, X-Frame-Options, CSP) di semua respons (`public/_headers` + `security()`); CSP tanpa `unsafe-inline` kecuali `style-src` di checkout untuk Midtrans Snap; font host sendiri; body JSON wajib `application/json` ≤64 KiB; rate limit katalog dan webhook. Status: diterapkan, lokal; perilaku online dan Snap belum diverifikasi.
- **D-033** Ringkas: CSS mati dipangkas (−25%), aset tak terpakai dihapus, `V3/V4_PROGRESS` diringkas ke `PROGRESS_SUMMARY.md`. `flash.html` dihapus dan dialihkan 301 ke beranda lewat `public/_redirects` (disetujui pemilik 2026-10-30). `photo-*.svg` menunggu `update-demo-shots.sql --remote`. Status: sebagian.
- **D-034** Login Google OPSIONAL untuk pengunjung (diminta pemilik 2026-11-05; usulan kode fitur SRS **P-009**, belum dimasukkan ke SRS): checkout, katalog, dan rental tetap bisa tanpa login; tidak ada pembuatan akun username/password. Login Google (OIDC, scope `openid email profile`) mengisi nama dan email di checkout dan menautkan pesanan ke akun (`orders.visitor_id`), dengan halaman `orders.html` (Pesanan saya), logout, dan hapus akun (pesanan tetap tercatat, tautan dilepas). Tabel baru `visitors` dan `visitor_sessions` (migration `0005_visitors.sql`), sesi terpisah dari admin (cookie `__Host-yr_visitor`, SameSite=Lax, CSRF header `x-visitor-csrf`). Admin tetap memakai satu password. Tombol Masuk hanya tampil bila `GOOGLE_CLIENT_ID` dan `GOOGLE_CLIENT_SECRET` terpasang. Status: diterapkan lokal; Google live dan deploy belum diuji.
- **D-035** Ulasan pembeli DIKELOLA ADMIN di beranda (diminta pemilik 2026-11-05; usulan kode fitur SRS **YGR-004**, belum dimasukkan ke SRS) dan link X (Twitter) `https://x.com/_yungroll` di footer (kolom SOCIAL, semua halaman publik). Ulasan bukan kiriman pengunjung: admin menambah, mengubah, menyembunyikan, mengurutkan, dan menghapus (tab 06 di `admin.html`, `public/admin-reviews.js`); maks 12 tampil, bagian beranda tersembunyi otomatis bila kosong. Tabel `reviews` (`migrations/0006_reviews.sql`), rute `/api/admin/reviews` (sesi + CSRF), data publik lewat `/data.js` (`window.YR_REVIEWS`). Isi ulasan harus asli; jangan membuat ulasan palsu. Status: diterapkan lokal; migrasi online (`npm run db:remote`) dan deploy belum dijalankan.

## Konflik/hal terbuka yang tidak boleh diputuskan diam-diam

1.  SRS sumber menyebut tujuan "Pemilik YUNGROLL" pada kalimat
    pengantar, sedangkan subheading sudah diminta menjadi "Klien
    (YUNGROLL)". Sinkronkan dengan format dosen.
2.  Bagian 2.5 pada SRS sumber berisi delapan batasan a--h; percakapan
    kemudian membahas versi ringkas enam poin. Belum ada bukti bahwa
    versi enam poin sudah menggantikan isi di file final.
3.  Project Tracking minggu 3 dan 5 memiliki status/output yang tidak
    selaras; konfirmasi progres aktual sebelum memperbaiki.
4.  Milestone mencantumkan 8 minggu efektif dan rentang kalender minggu
    1--12 dengan penyesuaian UTS; pertahankan konteks ini, jangan
    menyamakan kedua skala.
5.  TPDB belum memiliki sumber resmi dalam paket saat ini.
6.  Tidak ada bukti email receipt telah benar-benar masuk Inbox atau
    website sudah Production.

## D-036 — Kartu testimoni dengan foto review + tombol utas X (5 Nov 2026)
- Keputusan pemilik: ulasan di beranda berupa kartu persegi panjang (username pembeli, screenshot review, bintang, deskripsi) dan tombol "Lihat semua testimoni di X" ke utas testimoni terpin (`https://x.com/_yungroll/status/2012454741519761819`). Memakai nama terbaru **yungroll**.
- Fakta yang boleh tampil di bagian kepercayaan (diberikan pemilik, bukan hasil verifikasi sistem): berjualan di X sejak September 2019, lebih dari 1.100 pengikut. Perbarui teks dan `tests/x-trust.test.js` bila angka berubah.
- Skema: migrasi `0007_review_photo.sql` (kolom `reviews.photo`, jalur `uploads/<uuid>.jpg|png|webp`). Wajib dijalankan sebelum deploy (`npm run db:remote`).
- Privasi: sensor nomor HP, alamat, dan wajah pada screenshot sebelum diunggah.

## D-037 — SRS memuat P-009 dan YGR-004 (5 Nov 2026)
- Keputusan pemilik: SRS dilengkapi agar sesuai website. P-009 Masuk dengan Google (opsional) dan YGR-004 Mengelola Ulasan Pembeli ditambah; ID lama tidak berubah.
- Dampak: Tabel 2, kebutuhan fungsional, use case diagram dan deskripsi, activity diagram, ERD (dua gambar), struktur tabel, ketentuan data, validasi AT-18 dan AT-19, batasan. Generator: scripts/gambar-usecase.mjs, gambar-activity.mjs, gambar-erd.mjs, gambar-erd-pengunjung.mjs, srs-spec.json.

## D-038 — Aturan bahasa teks tampilan: judul Inggris, deskripsi Indonesia (6 Nov 2026)
- Keputusan pemilik: judul/heading (h1/h2, eyebrow, label tombol singkat) pakai Inggris; deskripsi/kalimat penjelasan pakai Indonesia tanpa campur bahasa, mengikuti gaya ringan (iBox/Apple/Gojek).
- Diterapkan: hero beranda (deskripsi dirapikan, tidak campur Inggris), judul "Trusted by buyers on X." (dulu Indonesia), "My orders" (dulu "Pesanan saya", footer+title+h1+aria-label+pesan terkait), rent.html "Choose a camera"/"Pick your date", checkout.html empat judul langkah (Buyer details, Shipping address, Order notifications, Sandbox payment), gallery.html lead paragraph (dulu Inggris), camera.html keterangan white balance (dulu campur Inggris + typo "di sesuaikan").
- Tombol "Masuk" di navbar (login Google opsional) diubah dari pil warna jadi ikon orang polos (ukuran sama dengan ikon X/search), karena fiturnya opsional dan sebelumnya terlalu dominan dibanding logo di HP. Search tetap dipertahankan karena P-002 fitur inti, bukan dihapus.
- Tidak diubah: admin dashboard (internal, bukan bagian desain publik V3), nama fitur SRS/dokumen akademik.

## D-039 — Widget resmi "Follow" dari X di bagian kepercayaan beranda (6 Nov 2026)
- Keputusan pemilik: box kepercayaan X di beranda sebelumnya murni rekaan HTML/CSS; pemilik minta widget resmi X (live embed), bukan screenshot statis atau box rekaan saja.
- Diterapkan: tombol "Follow"/"Ikuti @_yungroll" resmi dari `platform.twitter.com/widgets.js`, tampil di samping tautan "Lihat @_yungroll di X" yang sudah ada (tidak menggantikan, keduanya tetap ada).
- CSP: dibuat `HOME_CSP` baru (hanya untuk `/` dan `/index.html`, lewat `run_worker_first` di wrangler.jsonc — sebelumnya dua path ini tidak pernah lewat Worker sama sekali, jadi CSP khusus apa pun di worker.js tidak pernah berlaku untuknya). HOME_CSP menambah domain X (platform.twitter.com, syndication.twitter.com, pbs/abs.twimg.com) ke script-src/frame-src/img-src/connect-src, dan `'unsafe-inline'` khusus style-src (pola sama seperti CHECKOUT_CSP untuk Midtrans Snap) karena widgets.js menyuntik inline style. script-src tetap tanpa unsafe-inline/unsafe-eval.
- Catatan jujur ke pemilik: X menghapus tampilan angka follower dari widget Follow di SEMUA situs sejak 2019 — jadi widget ini TIDAK menampilkan angka pengikut otomatis (cuma tombol "Follow", bukan kartu profil). Angka "1.100 pengikut" di teks tetap manual, perlu diperbarui manual kalau berubah jauh. Trade-off yang sudah disetujui pemilik: nambah loading kecil dan satu permintaan tracking ke syndication.twitter.com (sudah diverifikasi muncul di console, bukan bug — perilaku normal widget X).

## D-040 — Angka kepercayaan X dibulatkan gaya "1K" (6 Nov 2026)
- Keputusan pemilik: "1.100 pengikut" diganti gaya ringkas "1K followers"; ditambah jumlah post "6K posts". Data asli dicek langsung dari profil x.com/_yungroll (6.011 posts, 1.126 followers) sebelum dibulatkan.

## D-041 — SRS: tambah widget X ke daftar layanan eksternal (6 Nov 2026)
- Bukan fitur baru (tidak ada perubahan use case/diagram/tabel), tapi Bab 3.3 dan 3.4 SRS menyebut layanan eksternal secara lengkap. Widget Follow resmi X (platform.twitter.com) yang ditambah ke Beranda (D-039) ditambahkan ke daftar "layanan pendukung" (3.3.c) dan "karakteristik komunikasi" (3.4, butir baru e) agar SRS tetap sesuai source. File: SRS v6.

## D-042 — Tambah Physical Model ERD (Gambar 18), sesuai instruksi "opsi b" (6 Nov 2026)
- Riset: level ERD standar yang diajarkan (konseptual/Chen, logis, fisik) dicek via web search sebelum membuat.
- Temuan: Gambar 16-17 yang sudah ada levelnya konseptual (notasi Chen: entitas kotak, atribut elips, relasi belah ketupat) — bukan physical model. Opsi b instruksi dosen minta keduanya: ERD + physical model ERD (2 gambar) + struktur tabel (1 tabel/deliverable).
- Ditambahkan: Gambar 18 "Physical Model ERD Database YUNGROLL (D1)" — kotak tabel berisi daftar kolom+tipe data langsung, notasi crow's foot. Generator baru: scripts/gambar-erd-fisik.mjs. Gambar 18 (Class Diagram) dan seterusnya digeser jadi Gambar 19-21.
- Bonus: ditemukan dan dibenerin kalimat pembuka ERD (sebelum Gambar 16) yang salah menyebut notasi — sebelumnya menjelaskan notasi crow's foot/kotak-kolom padahal Gambar 16-17 aslinya notasi Chen (elips). Sekarang kalimat itu menjelaskan notasi masing-masing gambar dengan benar.
- File: SRS v7.

## D-043 — Class Diagram fitur Checkout ditambah (Gambar 20), sejajar dengan Sequence Diagram (6 Nov 2026)
- Temuan sebelumnya: Sequence Diagram (P-005/P-006) menyebut class CheckoutModel dan PaymentModel, tapi Class Diagram cuma ada untuk YGR-002 — melanggar alur kerja dosen (use case deskripsi + logic class + gambar class harus untuk fitur yang sama sebelum sequence digambar).
- Ditambahkan: Class Diagram baru (Gambar 20, subbab 4.5.2.2) untuk P-005/P-006 dengan 5 class (CheckoutForm, ApiRoutes, CheckoutModel, PaymentModel, Database), logika Langkah 1-4 lengkap (menentukan class, logic class, variabel/function, relasi), pola sama dengan Class Diagram YGR-002. Generator: scripts/gambar-class-diagram-checkout.mjs. Gambar Sequence Diagram digeser jadi 21 dan 22. Riwayat Revisi ditambah Revisi 14.
- Panduan tanya-jawab (docs/PANDUAN_LOGIKA_DAN_TANYA_JAWAB.md, docs/PANDUAN_PENJELASAN_KODE.md) dilengkapi: login Google (P-009), kelola ulasan (YGR-004), beda ERD konseptual vs Physical Model ERD, alasan Class Diagram checkout terpisah; jumlah tes diperbarui ke 130.
- File: SRS v8.

## D-044 — Audit silang RPL dan MPTI: 2 bug ditemukan dan dibenerin (7 Nov 2026)
- Cek silang semua dokumen RPL (Konsep Project, SRS v8) dan MPTI (Project Charter, WBS, Biaya, Milestone, Tracking, Risiko) buat cari angka/fitur yang nggak sinkron.
- **Bug 1 (serius):** Konsep Project masih bilang "11 fitur (8 Pengunjung, 3 Admin)" — ketinggalan P-009 dan YGR-004 yang ditambah ke SRS tanggal 5 Nov. Risiko nyata: soal UTS bilang kalau dokumen tidak selaras dengan topik/fitur yang dipilih, nilai dibatasi maksimal 3 poin per soal. Dibenerin jadi 13 fitur (9+4), P-009 dan YGR-004 ditambahkan ke daftar. File: Konsep Project v2.
- **Bug 2:** Paragraf "Catatan progres per 5 November 2026" di Milestone punya teks dobel — versi baru (130 tes, domain sudah ditautkan) nempel sama versi lama yang ketinggalan (95 tes, domain belum ditautkan, login admin online belum diatur). Run teks lama dihapus. File: Milestone v2.
- Dicek dan OK (tidak ada masalah): Biaya (matematika subtotal/total/untung/pajak/918.000 semua cocok), WBS vs Tracking vs Milestone (status minggu 2-13 identik di 3 dokumen), Risiko xlsx (48 baris cocok persis dengan tabel rincian di Milestone), Project Charter (sudah menyebut login Google dan ulasan pembeli).

## D-045 — SRS v9–v13: dibandingkan dengan SRS teman, 5 perbaikan (8 Nov 2026)
- Pemilik membandingkan SRS dengan SRS teman (Ndalem Cokro Go) yang mengikuti arahan dosen. Pemilik mengerjakan proyek sendiri, jadi usulan kontribusi/nama anggota tim tidak dipakai.
- **v9:** ERD konseptual gaya radial (atribut menyebar di sekeliling entitas, 10 tabel dalam satu gambar) menggantikan dua ERD Chen lama (Gambar 16-17). Gambar 17 lama dihapus, Gambar 18-22 turun satu. Generator: scripts/gambar-erd-radial.mjs; builder: scripts/bangun-srs-tahap6.py. Revisi 15.
- **v10:** Sequence Diagram YGR-002 (Gambar 22) sejajar Class Diagram YGR-002 (Gambar 18); sebelumnya sisi Admin tidak punya sequence diagram. Generator: scripts/gambar-sequence.mjs; builder: tahap7. Revisi 16.
- **v11:** Daftar Tabel dan Daftar Gambar otomatis (field TC + TOC lewat Word, scripts/tambah-daftar-gambar-tabel.ps1). Bug lama ikut diperbaiki: gambar Class Diagram Checkout (Gambar 19) kosong sejak v8 karena relasi gambarnya menunjuk file yang tidak ada di dalam .docx (scripts/perbaiki-gambar-class-checkout.py).
- **v12:** Kebutuhan Fungsional 4.1 disusun per halaman (Tampil/Tambah/Ubah/Hapus + tombol), mengikuti format SRS teman; nama halaman dan tombol diambil dari public/*.html dan public/js/*.js; kode fitur tetap pada tiap butir. Builder: tahap9. Revisi 17.
- **v13:** Koreksi Batasan g: foto carousel hero Beranda memang dapat diatur Admin dari dashboard (migrations/0004_hero.sql, /api/admin/hero, public/admin-hero.js). Dicatat sebagai pengecualian Batasan, bukan fitur baru. Builder: tahap10. Revisi 18.
- Terbuka: (1) hero dan "Uji notifikasi email" belum dijabarkan sebagai fitur/bagian 4.1; (2) label HTML checkout masih menyebut "Midtrans Sandbox" padahal mode Production; (3) tampilan v13 belum diperiksa visual di Word; (4) tombol dashboard berlabel "Hapus" sebenarnya mengarsipkan.
- File: SRS v13 (terbaru). Versi v9–v12 hanya cadangan.

## D-046 — Penyelarasan SRS dengan tugas dosen Sequence Diagram dan Kebutuhan Produk (8 Nov 2026)
- Tugas (due 9 Nov 13.00): ERD pilihan b = ERD 1 gambar + physical model ERD 1 gambar + struktur tabel 1 tabel; logic sequence dan gambar sequence mengikuti use case deskripsi, logic class, dan gambar class (fungsi pada sequence harus ada di class); kebutuhan produk hanya yang pasti ada di produk; validasi data. Tugas Activity Diagram (due 13 Nov 08.00): pendahuluan on point, kebutuhan fungsional sinkron dengan daftar fitur, caption dan penjelasan tiap gambar.
- ERD: satu gambar tegak dua kolom (kiri tabel toko, kanan akun dan pendukung), PK satu bintang (*) dan FK dua bintang (**); Physical Model ERD tetap Gambar 17; Struktur Tabel digabung menjadi satu tabel (Tabel 17). Generator: scripts/gambar-erd-vertikal.mjs.
- Temuan: fungsi pada Sequence P-005 dan P-006 (mis. cariWilayah, simpanQuote, getOrder) tidak ada di Class Diagram. Diperbaiki: Class Diagram Checkout ditambah fungsi model (saveQuote, useQuote, saveOrder, markFailed, getOrder, updateStatus, setSold, updateReceipt), sequence P-005/P-006 digambar ulang hanya dengan fungsi class, dan uraian "Logika sequence" ditambahkan untuk tiga sequence diagram.
- Bab 5: butir target performa (belum ditetapkan) dihapus dan kalimat "harus diuji" dibuang agar hanya memuat hal yang pasti ada di produk. Builder: scripts/bangun-srs-tahap14.py.
- File: SRS v17 dan FINAL; v16 (ERD dua gambar) tidak dipakai karena melanggar "2 gambar" pada pilihan b.

## D-047 — Revisi dosen (Musketeers): checkout bertahap, class diagram ke atas, sequence checkout dipecah tiga (10 Nov 2026)
- Catatan dosen: (1) di kebutuhan fungsional, kata "melihat" diganti "tampil/tampilkan" bila subjeknya sistem (subjek pembeli tetap "melihat"); (2) checkout bertahap, mulai dari tombol Beli unit ini, lalu formulir; (3) class diagram: semua panah dependency ke atas dan semua alur lewat satu controller; (4) Database, Biteship, dan Midtrans digambar sendiri-sendiri; (5) diagram tidak boleh menampilkan "GET", tampilkan nama function; (6) sequence checkout dipecah tiga: ke Database, Biteship, Midtrans.
- Pemeriksaan: kolom Aplikasi dan 4.1 tidak memakai "melihat" (sudah "Tampil/Menampilkan"); activity diagram tidak berisi "melihat" maupun GET/SQL. Label tombol "Beli Sekarang" pada use case P-005 diperbaiki menjadi "Beli unit ini" sesuai website.
- Dikerjakan: activity P-005 dan use case deskripsi P-005 bertahap (tiga alur); 4.1 halaman Checkout diawali "Tampil halaman checkout ... setelah menekan Beli unit ini"; Class Diagram YGR-002 dan checkout digambar ulang vertikal (scripts/gambar-class-vertikal.mjs) dengan BiteshipAPI dan MidtransAPI sebagai class sendiri dan Database berfungsi first/all/run (D1) dan put/head (R2); sequence P-005 menjadi tiga gambar (Gambar 20-22), P-006 Gambar 23, YGR-002 Gambar 24, label SQL dan GET diganti nama function; logika sequence ditambah untuk tiap sequence.
- Catatan jujur: sebagian function baru (saveQuote, useQuote, saveOrder, markFailed, getOrder, updateStatus, setSold, updateReceipt, openCheckout, searchArea, getRates, showPayment) bersifat konseptual; di source langkah itu berada di dalam rute dan app.js.
- File: SRS v18 dan FINAL. Builder: scripts/bangun-srs-tahap15.py.

## D-048 — Revisi dosen poin 7 dan 8, dan penyempurnaan poin 2 (10 Nov 2026)
- Poin 7 ("di seluruh file project, bedakan Model, Controller, View"): dipilih **label + peta MVC tanpa memindah file**. 58 file (src, public, migrations) diberi komentar penanda di baris pertama; dokumen docs/PETA_MVC.md dibuat; SRS memuat Tabel 18 (Pemetaan File ke Model, View, dan Controller). `npm run check` (53 berkas) dan `npm test` (130/130) lulus sesudah perubahan. Alasan tidak memindah folder: import, wrangler, dan tes bergantung pada path sekarang; risiko tinggi menjelang pengumpulan.
- Poin 8 ("hindari database many to many"): diperiksa di migrations; tidak ada relasi many-to-many dan tidak ada tabel penghubung, semua relasi satu-ke-banyak.
- Poin 2: sequence checkout ke Biteship dan ke Midtrans juga dimulai dari "Tekan Beli unit ini" lalu formulir tampil, baru langkah masing-masing (Gambar 21 dan 22).
- Catatan: selisih format Prettier pada src/lib/auth.js dan google.js sudah ada sebelum perubahan ini (diff sama di HEAD), tidak diubah.
- File: SRS v19 dan FINAL. Builder: scripts/bangun-srs-tahap16.py.

## D-049 — Class dan sequence mengikuti pola SRS teman yang lolos revisi (10 Nov 2026)
- Acuan: SRS teman (Ndalem Cokro Go) yang sudah lolos revisi dosen; perbandingan lengkap di docs/RENCANA_PERBAIKAN_DARI_CONTOH_TEMAN.md. Pemilik menyetujui semua saran.
- Class Diagram (scripts/gambar-class-vertikal.mjs, ditulis ulang): View di kiri atas -> Controller (<<Interface>>); Model dan layanan luar di bawah dengan panah naik **menuju** Controller; Database di bawah Model dengan asosiasi (garis penuh, 1 di Model, * di Database). Database hanya variabel (DB, PHOTOS), tanpa function. Ini membalik arah panah versi D-047 (dulu dari Controller ke Model).
- YGR-002 menjadi 4 class: CameraValidator digabung ke CameraModel (validateProduct); CameraModel juga mendapat savePhoto (konseptual; di source unggah foto ada di rute admin).
- Sequence (scripts/gambar-sequence.mjs): label ke Database memakai variabel DB/PHOTOS (setara $db pada contoh); batang aktivasi pada Controller dan Model; kotak alt tetap penuh kiri ke kanan (kesalahan contoh teman tidak ditiru).
- Uraian sequence: "A. Komponen yang Terlibat" (label tebal) dan "B. Rincian Pemetaan Aktivitas & Pemanggilan Function (Sebelum Gambar)" dengan "Kondisi Alternatif (alt)" bernomor n.1/n.2. Teks class: pola 1.1-4.3 dengan label Class Koneksi/Model/Controller/View.
- Use case Admin: garis <<include>> kini memakai kepala panah terbuka (UML), garis aktor tetap tanpa panah. Membatalkan keputusan lama "use case tanpa panah".
- Tidak dipakai: Controller memanggil function View (contoh teman) — panah balik tetap `return` sesuai aturan contoh dosen sebelumnya; "Aplikasi" tidak diganti "Website".
- File: SRS v20 dan FINAL (79 halaman). Builder: scripts/bangun-srs-tahap17.py.

## D-050 — Perapian to the point SRS v21 (11 Nov 2026)
- Pemeriksaan v20: 32 paragraf di luar tabel lebih dari 260 karakter. Dipadatkan 21 paragraf dan butir (deskripsi produk, penjelasan ERD dan relasi, pengantar class diagram, butir validasi AT-04/06/18/19, Order ID, pengajuan rental, penutup Bab 6) serta 5 sel alur alternatif dan 3 baris Riwayat Revisi. Baris Revisi 11 yang berantakan akibat penggantian sebelumnya ditulis ulang.
- Hasil: kata di luar tabel 8.816 -> 8.681, paragraf >260 karakter 32 -> 26, 79 -> 78 halaman. Fakta, angka, dan nama function tidak berubah.
- Sisa paragraf panjang sengaja dibiarkan: rincian function Class Diagram (format dosen), Definisi Istilah, dan referensi.
- File: SRS v21 dan FINAL. Builder: scripts/bangun-srs-tahap18.py.

## D-051 - Notifikasi sukses pembayaran: toast tengah-bawah (18 Nov 2026)
- Permintaan pemilik: pop-up tengah layar diganti toast tengah-bawah "Kamera berhasil dipesan". Sudah login: diarahkan ke halaman Pesanan (`orders.html`). Belum login: info bahwa detail order dikirim lewat email (cek Gmail), lalu ke Beranda. Jeda 5 detik.
- Kode: `showPaidPopup` di `public/js/app.js` (menunggu `meReady`), gaya `.paid-toast` di `public/css/style.css`, tes `tests/paid-popup.test.js` disesuaikan. Syarat tetap: hanya muncul setelah server memverifikasi LUNAS ke Midtrans.
- Dampak dokumen: SRS, TPDB, MPTI tidak diubah. Pemilik memutuskan "ubah kode saja"; cek keselarasan dengan SRS (P-005/P-006) dilakukan pemilik.
- Bukti: `npm run check` 53 berkas gagal 0, `npm test` 131/131 (mock). Tampilan di browser dan alur Midtrans nyata belum diuji; belum di-deploy.

## D-052 - Istilah "Website", bukan "Aplikasi" (18 Nov 2026)
- Keputusan pemilik: YUNGROLL adalah website. Kolom/lajur/subjek "Aplikasi" pada Use Case Deskripsi (26 tabel), kalimat alur alternatif, header lajur Activity Diagram (13 gambar), dan kalimat penjelas diganti "Website".
- Dikecualikan: judul template dosen ("Deskripsi Produk atau Aplikasi", dst.), template MPTI ("Spesifikasi Platform ... Aplikasi"), dan "aplikasi WhatsApp".
- Activity Diagram juga dirapikan: pertanyaan decision dibuat positif (Ya = lanjut, Tidak = penanganan error), urutan cek duplikat dan hasil kirim pada P-006/YGR-003, serta pemeriksaan sesi pada YGR-001 diperbaiki.
- Berkas: SRS (21) .docx/.pdf (67 halaman); laporan TPDB draf 9. Generator: academic/RPL/skrip-diagram/activity (uc2spec.py, fix_logic.py, gen_uc.mjs, swap.py).

## D-053 - File draw.io per jenis diagram dan SRS (22) (19 Nov 2026)
- Dosen meminta link draw.io tiap diagram. Dibuat 5 file lokal di academic/RPL/drawio/: Activity Diagram, Use Case Diagram, Sequence Diagram, Class Diagram, ERD Diagram (Chen + Physical Model). Dikerjakan dan diperiksa di lokal dulu; unggah ke draw.io web (Google Drive, Anyone with the link: Viewer) setelah aman.
- Simbol Activity mengikuti instruksi dosen: Initial node, Final node (hitam tetap), panah Association 3 (endArrow=open;endFill=1), decision lebih kecil, garis dan teks lebih tipis, lajur aktor lebih sempit, judul lajur tidak tebal. Cabang decision tetap keluar dari bawah (Ya) dan kanan (Tidak), karena cabang dari sudut memaksa tata letak zig-zag.
- Sequence: tiap partisipan satu objek umlLifeline, bar aktivasi sebagai anak, semua pesan terhubung (source/target) sehingga ikut bergeser. Bar diperpanjang melewati operand alt; teks guard tidak lagi menimpa label pesan.
- ERD: PK tabel orders ditulis order_id (sesuai migration dan Physical Model); Gambar 16 lama menulis id.
- SRS (22) (66 halaman): gambar 3-24 diganti dengan ekspor draw.io terbaru (Activity, ERD, Physical, Class, Sequence). Use Case (Gambar 1-2) tidak diubah.
- Berkas: SRS (22) .docx/.pdf. Generator: academic/RPL/skrip-diagram/ (activity/gen_uc_drawio.mjs, sequence-class/gen_sequence_drawio_v2.py, class-erd/gen_class_drawio.py dan gen_erd_drawio.py, srs22_swap.py).
- Lanjutan (19 Nov 2026): Gambar 16 (ERD Chen) dirapatkan, font diperbesar, dan halamannya dibuat landscape (seksi tersendiri) pada SRS (23), 68 halaman. SRS (22) berisi ERD portrait dan tidak dipakai lagi. Skrip: skrip-diagram/srs22_swap.py (ganti gambar), pemisah seksi dibuat lewat Word.
- ERD Chen disamakan dengan notasi contoh teman (19 Nov 2026): tanda * (PK) dan ** (FK) di belakang nama atribut, entitas berhuruf biasa dan garis tipis, label relasi Title Case, kardinalitas 1/N besar. SRS (24) memuat versi ini (68 halaman); (23) dan (22) tidak dipakai lagi.

## D-054 - Audit silang diagram dan SRS (25) (19 Nov 2026)
- Class Diagram P-005/P-006: ditambah class ResendAPI (sendResend), karena Sequence Gambar 23 memakai lifeline ResendAPI yang sebelumnya tidak ada di Class Diagram. shippingQuoteId ditambahkan ke atribut CheckoutModel (sesuai teks SRS).
- Sequence Gambar 20: alt untuk data pembeli tidak valid dan unit tidak tersedia/quote tidak berlaku; Gambar 23: alt lunas/receipt sudah accepted/belum accepted. Selaras dengan keputusan Activity P-005 dan P-006.
- Physical Model: tipe kolom cameras.brand/model dan visitors.email/name dilengkapi (text NOT NULL). ERD dan Physical dicocokkan dengan migration 0001-0007: nama kolom, PK, dan NOT NULL sama.
- Teks SRS: popup diganti notifikasi, tujuan setelah bayar sesuai kode (My orders bila sudah masuk, Beranda bila belum); istilah backend dan Pengunjung diseragamkan.
- Belum selesai: simbol diagram belum bisa dicocokkan dengan contoh resmi dosen (Login Musyrif) karena berkasnya tidak ada di komputer; judul lajur Activity tidak tebal (mengikuti contoh teman) padahal catatan lama menyebut dosen memakai tebal.

## D-055 - Activity gaya contoh dosen dan SRS (26) (19 Nov 2026)
- Contoh dosen (Login Musyrif) diterima sebagai gambar. Activity diselaraskan: judul lajur tebal dan berbentuk swimlane, decision keluar dari sudut (Ya dari sudut kiri lalu turun, Tidak dari sudut kanan), decision digeser kanan agar kotak Ya tetap satu kolom, kanvas 1160 px.
- Use Case draw.io: label <<include>> sebelumnya rusak (dibaca sebagai HTML); diperbaiki.
- SRS (26): kalimat pengantar ditambahkan di atas 13 tabel Use Case Deskripsi (aturan dosen: pengantar sebelum tabel). Tetap tidak diubah: label Ya/Tidak, nama lajur Website, nama class View berakhiran Form.

## D-056 - Pemadatan layout SRS (28) (19 Nov 2026)
- Bab 2 sampai 6 tidak lagi dipaksa mulai di halaman baru (pageBreakBefore dihapus; hanya Bab 1 yang tetap). Penjelasan Gambar 16 dipindah ke sebelum halaman landscape agar halaman 4.5 terisi.
- Hasil: 68 menjadi 64 halaman; halaman dengan sisa kosong lebih dari 18% (setelah halaman 6) turun dari 23 menjadi 12. Sisa celah berasal dari gambar besar (Activity per halaman, Sequence) yang tidak dipotong.
- Berkas: SRS (28) .docx/.pdf.
- Label decision Activity (19 Nov 2026): teks "Ya" dan "Tidak" benar, tetapi "Tidak" menimpa tepi kotak tujuan (terbaca "Tida"). Celah decision ke kotak diperlebar dan label diletakkan di tengah celah di atas garis. SRS (29), 64 halaman, memakai gambar ini; (28) tidak dipakai lagi.

## D-057 - Paragraf deskriptif panjang menjadi poin (30) (19 Nov 2026)
- Paragraf panjang diubah menjadi poin tanpa mengubah isi kalimat: Deskripsi Umum (2.1), penjelasan ERD (Gambar 16 dan 17), langkah dan logic class (function satu per poin), langkah dan notasi Sequence, Ketentuan Data per fitur, dan kriteria AT-01 sampai AT-18 (satu poin per kriteria).
- Hasil: SRS (30), 68 halaman (naik dari 64 karena poin memakai lebih banyak baris). Skrip: skrip-diagram/srs30_poin.py.

## D-058 - Diagram selaras kode, SRS (33) mengikuti template dosen (19 Nov 2026)
- Class dan Sequence memakai nama function asli dari kode (public/js/app.js, public/admin-panel.js, src/). Method konseptual yang tidak ada di kode dihapus (openCheckout, searchArea, getRates, showPayment, saveQuote, useQuote, saveOrder, markFailed, getOrder, updateStatus, setSold, updateReceipt, savePhoto). checkAndSetPaid dipindah ke MidtransAPI, maybeReceipt ke ResendAPI; PaymentModel berisi orderPublic dan paymentState. ApiRoutes, MidtransAPI, dan ResendAPI berasosiasi dengan Database karena menjalankan query D1 langsung. Tanpa perubahan kode.
- Sequence: guard alt [true]/[false] (2 operand per alt); alt bersyarat dipecah berurutan.
- SRS (33): format tabel dan keterangan tabel mengikuti Template SRS RPL SI 2026/2027 (4); judul bab disamakan dengan template; Efficiency memakai Heading 4 (Performance, Space, Security); ditambah Tabel Struktur Tabel Database (aturan dosen: ERD, Physical Model, struktur tabel); gambar 1 sampai 24 dari draw.io (termasuk Use Case); teks Class dan Sequence diselaraskan. 72 halaman.
- Daftar di SRS (34) (19 Nov 2026): tidak boleh memakai simbol bulat. Semua butir diubah menjadi huruf "a." dan angka "1)" mengikuti gaya Template SRS dosen; butir yang melanjutkan daftar bernomor memakai nomor lanjutan; kriteria AT-xx tanpa huruf. Skrip: skrip-diagram/srs34_huruf.py.
- Gaya penulisan mengikuti SRS RPL (5) milik teman (19 Nov 2026): teks deskriptif = paragraf, bukan poin. SRS (35) mengembalikan ke paragraf: 2.1, penjelasan ERD, intro dan penutup Class Diagram, notasi Sequence, catatan YGR-002, pengantar Ketentuan Data dan Validasi. Daftar function memakai nomor bersarang n.m; ketentuan data memakai angka di bawah judul fitur berhuruf. Tanpa simbol bulat. Skrip: skrip-diagram/srs35_gaya_teman.py. SRS (34) tidak dipakai.

## D-059 - Pemeriksaan menyeluruh dan SRS (37) final (19 Nov 2026)
- Diperiksa: placeholder/salah ketik (0), istilah (Website, Client, backend), penomoran tabel 1-18 dan gambar 1-24 berurutan, rujukan silang, teks Class dan Sequence vs diagram (nama method cocok dua arah), angka SRS vs kode (stok 15 menit, quote 3 menit, foto 4 MiB, password 10/14, sesi 8 jam dan 14 hari, ulasan 12, hero 5), 5 file draw.io (tersambung, tanpa id ganda), seluruh halaman PDF.
- Bug ditemukan dan diperbaiki: penomoran halaman direset (pgNumType start=1) di bagian landscape sehingga Daftar Isi dan Daftar Tabel memuat nomor halaman salah (mis. Tabel 17 tertulis halaman 1). Dihapus; daftar isi, tabel, dan gambar kini cocok dengan halaman sebenarnya.
- Perapian: butir [true]/[false] pada Rincian Sequence diberi huruf (tidak ikut penomoran langkah); kalimat Notasi; sampul. SRS (37) = 71 halaman.
- UTS RPL (19 Nov 2026): salinan bersih SRS (37) dibuat sebagai academic/RPL/UTS RPL.docx dan UTS RPL.pdf (tanpa komentar, revisi terlacak, atau teks tersembunyi). Soal UTS: 6 bagian SRS (poin 5/10/10/60/5/10), class dan sequence minimal 1 fitur, use case deskripsi dan activity wajib semua; dokumen hasil generate dinilai maksimal 1 poin per soal.

## D-060 - ERD pilihan 1, tanpa Physical Model (19 Nov 2026)
- Aturan dosen memberi dua pilihan ERD: (1) ERD notasi Chen saja, atau (2) ERD, Physical Model, dan struktur tabel. Template SRS dosen dan soal UTS hanya menyebut "Entity Relationship Diagram dan class diagrams". SRS (38) memakai pilihan 1: Gambar 17 (Physical Model) dan Tabel Struktur Tabel dihapus; gambar setelahnya menjadi Gambar 17-23 dan Tabel Pemetaan MVC menjadi Tabel 17. Riwayat Revisi 10 masih menyebut Physical Model (isian manual Gilang). Halaman Physical Model di file ERD draw.io dibiarkan sebagai cadangan (dipakai TPDB). 68 halaman. UTS RPL.docx dan UTS RPL.pdf diperbarui dari SRS (38).

## D-061 - Semua elemen diagram hitam eksplisit, SRS (39) (19 Nov 2026)
- Masalah: gambar draw.io hilang saat dipasang di Word karena warna bawaan (default/automatic) ikut tema gelap draw.io menjadi putih, sehingga garis dan teks putih tak terlihat di halaman Word putih.
- Perbaikan: skrip `skrip-diagram/hitam_semua.py` memberi warna eksplisit pada semua sel di 5 file draw.io (garis dan teks #000000, isi bentuk #FFFFFF, teks dan label tanpa isi/tepi). Diaudit: 0 sel tanpa warna eksplisit, tidak ada warna lain.
- SRS (39): 23 gambar diganti dengan hasil ekspor baru, baris Revisi 13 ditambahkan. 69 halaman, Daftar Isi/Tabel/Gambar cocok, tanpa simbol bulat. UTS RPL.docx dan UTS RPL.pdf diperbarui dari SRS (39).
- Ekspor manual dari draw.io: Appearance Light, jangan centang Transparent Background, Zoom 200%, Border 10.

## D-062 - Audit SRS (13) dan revisi Opsi B (20 Nov 2026)
- Audit terhadap aturan dosen dan kode: tidak ada pelanggaran aturan dosen; dua inkonsistensi nyata diperbaiki lewat teks di Google Docs (12 penggantian, masing-masing 1 kemunculan).
- P-005: use case "order tidak dibuat" jika token Midtrans gagal diganti "order ditandai gagal" (kode: order pending dibuat dulu, lalu status failed bila createSnap gagal; sesuai Sequence).
- YGR-002: tombol Hapus = hapus permanen (kode DELETE), bukan arsip; Draft = published=0; Arsip pada filter dashboard = status Sold. Teks 4.1, use case "Arsipkan kamera", Bab 6, dan adminRoutes disesuaikan.
- P-002 dan YGR-002: deskripsi use case memuat kuis rekomendasi dan foto kuis/hero. Diagram tidak diubah.
- SHA-512: kalimat Bab 3 dijelaskan (kedua nilai di-hash lalu dibandingkan waktu-konstan; password tidak disimpan di database). Implementasi tidak diubah.
- AT-17: ditambah syarat mode Sandbox; uang sungguhan hanya setelah Production diaktifkan. Timeout dan toleransi 2 menit penahanan dituliskan pasti.
- Belum diputuskan: arah panah dependency Model-ApiRoutes (perlu cek gambar contoh dosen); label diagram Activity YGR-002 "Menampilkan umpan balik pengarsipan" masih memakai istilah arsip.
- draw.io disinkronkan dengan D-062 (20 Nov 2026): Activity P-005 ("order ditandai gagal") dan Activity YGR-002 ("Menonaktifkan publikasi ... berstatus Draft") diubah di drawio dan spec_uc.json; PNG baru di academic/RPL/output/gambar-sinkron. Use Case, Sequence, Class, dan ERD tidak memerlukan perubahan teks. Gambar 7 dan 13 di Google Docs perlu diganti manual (Change image).
- Activity YGR-002 (20 Nov 2026): ditambah alur Hapus kamera (konfirmasi, hapus record D1, foto R2 tidak ikut dihapus, pesan gagal). Hanya halaman YGR-002 yang diganti; 12 halaman lain sudah dicek identik. PNG baru: output/gambar-sinkron/Gambar 13 - Activity YGR-002.png.

## D-063 - SRS (14) di Word: semua perbaikan 20 Nov 2026
- Dibuat dari SRS (12) daftar otomatis. Teks: 11 penggantian sesuai D-062 plus kalimat submit(event) di Class Diagram. Tabel 14: sub-alur Hapus kamera ditambahkan (disalin dari blok Arsipkan). Gambar 7 (P-005) dan 13 (YGR-002) diganti PNG baru, diperkecil 10% agar keterangan Gambar 13 tetap satu halaman dengan gambarnya.
- Daftar isi, tabel, dan gambar diperbarui lewat field Word dan dicocokkan: 35 entri cocok, 3 entri tabel awal dicek manual (halaman 9, 12, 13).
- UTS RPL.docx dan UTS RPL.pdf diperbarui dari SRS (14).
- Belum diselesaikan: istilah "Arsip" pada langkah publikasi (masih "pengarsipan"), dan arah panah dependency Model ke Controller di Class Diagram (menunggu contoh dosen).

## D-064 - Versi final SRS (15) dan draw.io (20 Nov 2026)
- Istilah: langkah publikasi "pengarsipan" menjadi "penyembunyian" (Draft = published 0, sembunyi dari katalog). "Arsip" hanya untuk kamera berstatus Sold di filter dashboard. Judul sub-alur Tabel 14 menjadi "Sembunyikan kamera". Diterapkan di SRS, label Activity YGR-002 (draw.io), dan spec_uc.json. Ini default dari saran saya, bukan hasil diskusi dengan dosen.
- Dibiarkan terbuka: arah panah dependency Model ke Controller di Class Diagram. Harus dicek dengan contoh dosen yang tidak bisa saya buka.
- Google Docs pribadi belum diubah sesuai D-064 (tidak bisa dibaca penuh). Sumber final: SRS (15).docx dan PDF-nya.
- UTS RPL.docx dan UTS RPL.pdf diperbarui dari SRS (15).

## D-065 - Class Diagram dicek ulang terhadap contoh dosen Login Musyrif (20 Nov 2026)
- Koreksi D-064: panah dependency Model dan View menuju controller (ApiRoutes, <<Interface>>) SUDAH sesuai contoh dosen (ModelLogin dan FormLogin menunjuk ke Auth). Tidak perlu diubah. Item "arah panah" dihapus dari daftar terbuka.
- Yang dicek: stereotype <<Interface>> untuk controller, class view dan model tanpa stereotype, asosiasi Model ke Database dengan multiplicity "*" di sisi Database dan "1" di sisi Model, penulisan atribut dan method, dan caption Gambar 17.
- Tidak ada perubahan pada diagram atau SRS dari pengecekan ini.

## D-066 - Kode disesuaikan dengan SRS Revisi 6 (30 Nov 2026, branch srs-revisi-6)
- Keputusan Gilang setelah review dosen: **pembelian wajib login Google**. `/api/shipping/rates` dan `/api/midtrans/create-checkout` memanggil `requireVisitor(req, env, true)` (sesi + same-origin + header `x-visitor-csrf`); tanpa login dibalas 401. Setiap order baru tertaut ke akun (`orders.visitor_id`). Mencari kamera, rental, dan halaman publik tetap tanpa login.
- Browser: tombol Beli unit ini untuk tamu mengarah ke `/api/auth/google/start?return=/checkout.html?product=...`; halaman checkout mengunci formulir dan menampilkan ajakan masuk; permintaan ongkir dan bayar mengirim token CSRF Pembeli. Teks "tetap bisa membeli tanpa akun" dihapus.
- Class diagram SRS Revisi 6: hanya Model yang mengakses database. OrderModel baru di `src/data/store.js` (`isHeld`, `saveQuote`, `useQuote`, `createOrder`, `getOrder`, `updatePayment`, `updateBuyerEmail`, `claimReceipt`, `updateReceipt`); CameraModel ditambah `savePhoto` dan `deleteProduct`. `integrations/midtrans.js` dan `integrations/email.js` tidak lagi menyentuh D1.
- Alur verifikasi lunas dan receipt dipindah ke controller baru `src/routes/pembayaran.js` (`checkAndSetPaid`, `sendReceipt`, menggantikan `maybeReceipt`). Teks SQL dan aturan anti-ganda (`receipt_status`, `idempotencyKey`) tidak berubah. `HOLD_MINUTES` pindah ke `core.js` (tetap diekspor ulang dari midtrans.js).
- Tes: stock-lock, visitor-login, security, dan midtrans-notif disesuaikan (checkout tamu sekarang 401); tes baru `tests/srs-revisi6.test.js`. Hasil: `npm run check` 0 gagal, `npm test` 139/139 (mock). Dicek di `wrangler dev` lokal sebagai tamu: rates dan checkout 401, tombol Beli mengarah ke login Google, checkout terkunci. Alur setelah login Google, Midtrans, dan Resend belum diuji live.
- Belum diperbarui: dokumen belajar lama (`PANDUAN_PENJELASAN_KODE.md`, `PETA_BELAJAR_CHECKOUT.md`, `CATATAN_BELAJAR_PER_FILE.md`, `BANK_PERTANYAAN_DOSEN.md`) masih menyebut `maybeReceipt`/checkout tanpa login. Rute admin lain (sesi, kuis, hero, ulasan, daftar order) masih memakai query langsung; di luar cakupan class diagram SRS.

## D-067 - Validasi form checkout lebih ketat (30 Nov 2026, branch srs-revisi-6)
- Permintaan Gilang: nama tanpa karakter khusus, nomor WhatsApp hanya angka, email wajib memakai @, konfirmasi email aturan sama dengan email.
- Aturan (satu sumber di `src/core.js`: `NAME_RE`, `PHONE_RE`, `EMAIL_RE`; browser memakai pola yang sama persis, dijaga `tests/srs-revisi6.test.js`):
  - Nama: 3 sampai 100 karakter, hanya huruf dan spasi (huruf beraksen seperti "José" boleh; angka, simbol, tanda hubung, titik, apostrof ditolak).
  - Nomor WhatsApp: hanya angka, `08xxxxxxxxxx` atau `628xxxxxxxxxx`. Sebelumnya `+62`, spasi, dan tanda hubung boleh; sekarang ditolak. Di browser, karakter bukan angka langsung dibuang saat mengetik atau menempel.
  - Email dan konfirmasi email: wajib `@` dengan domain benar; konfirmasi harus identik.
- Browser: pesan merah langsung di bawah kolom (`.field-error`, `aria-invalid`, `role=alert`), tombol bayar tetap menunggu semua valid. Server memeriksa ulang (`validateBuyer`, pesan berbahasa Indonesia).
- Dampak: nama dengan tanda hubung atau apostrof (misalnya "Siti-Aminah") sekarang ditolak sesuai permintaan; jika pembeli sungguhan mengeluh, longgarkan `NAME_RE`.
- Tes: `npm run check` 0 gagal, `npm test` 144/144 (mock). Dicek di `wrangler dev`: 14 kasus isian di browser sesuai.

## D-068 - Alamat pengiriman dipecah, SRS dirombak (30 Nov 2026, branch srs-revisi-6)
- Usulan Gilang: alamat, kode pos yang mengisi wilayah otomatis, lalu provinsi, kecamatan, kelurahan. Dosen mengizinkan SRS dirombak.
- Form checkout (02 Shipping address): Alamat (10-300 karakter: jalan, nomor rumah, RT/RW) -> Kode pos (hanya angka, 5 digit, memicu pencarian Biteship) -> Provinsi, Kota/Kabupaten, Kecamatan (terisi otomatis dari wilayah yang dipilih, baca-saja) -> Kelurahan (diisi pembeli). Cadangan: tautan "cari dengan nama kecamatan". Tombol Cek ongkir tetap menunggu wilayah dipilih (`destinationAreaId` dari Biteship tidak berubah).
- Kelurahan manual karena `normalizeArea` (Biteship) hanya menyediakan provinsi, kota/kabupaten, dan kecamatan. Kota/kabupaten ditambahkan sebagai saran (kurir butuh).
- Database tidak berubah: `validateBuyer` (src/core.js) memvalidasi kolom baru lalu menggabungkannya menjadi satu teks di `orders.address` ("Jl..., Kel. X, Kec. Y, Kota, Provinsi 16680"). ERD SRS tidak berubah. Kompromi: nama wilayah dikirim browser dan hanya diperiksa bentuknya, bukan dicocokkan ulang ke Biteship; hanya memengaruhi teks alamat, bukan harga atau ongkir (ongkir memakai `destinationAreaId` dan quote server).
- Aturan baru: `POSTAL_RE` (5 angka), `PLACE_RE` (huruf, spasi, titik, tanda hubung, 3-60 karakter). Batas alamat turun dari 15-600 menjadi 10-300 karakter karena wilayah punya kolom sendiri.
- Tes: `npm test` 146/146 (mock). Dicek di `wrangler dev` dengan Biteship ditiru di browser (tidak ada kunci Biteship lokal): kode pos membuang non-angka, memilih hasil mengisi provinsi/kota/kecamatan, fokus pindah ke kelurahan, pencarian nama kecamatan jalan. Belum diuji dengan Biteship live.
- SRS Revisi 6 diperbarui: kebutuhan fungsional P-004, use case Membeli Digicam (alur alamat dan kode pos, decision wilayah ditemukan), activity otomatis, class CheckoutForm (`startAreaSearch`), sequence, ketentuan data, dan validasi. Crosscheck otomatis 377 lulus.

## D-069 - Teks Sandbox/Production mengikuti mode aktif + deploy (30 Nov 2026, branch srs-revisi-6)
- `src/routes/pembayaran.js`: `sendReceipt` membaca `midtransEnv(env) !== 'production'`. Saat Production, subjek email tanpa kata "Sandbox" (`yungroll — Pembayaran Terverifikasi | ...`) dan `receiptHTML(..., false)` tanpa label `SANDBOX` / `simulasi` / `BUKAN BUKTI PEMBELIAN NYATA`.
- `public/checkout.html` & `public/js/app.js`: HTML bawaan checkout dinetralkan (`.sandbox-callout` diberi `hidden`, judul `04 Pembayaran`, tombol `Bayar dengan Midtrans`, label `Total checkout`). JS hanya menampilkan penanda Sandbox saat `cfg.sandbox === true`.
- Tes: `npm run check` 54 berkas (0 gagal), `npm test` 147/147 (mock, termasuk uji `sendReceipt` Production vs Sandbox di `tests/srs-revisi6.test.js`).
- Deploy: commit `6c320e3`, versi Worker `8639e5e3-5dfb-4064-a256-457413d9edd6` (`yungroll-test`).
- Verifikasi langsung di `https://yungroll.com`: `/api/health` 200 (`mode: PRODUCTION`), `/api/midtrans/config` 200 (`sandbox: false`), `POST /api/shipping/rates` tanpa login 401, hash SHA-256 `public/js/app.js` sama (`6a6e424...`), dan HTML `/checkout` sudah netral.

