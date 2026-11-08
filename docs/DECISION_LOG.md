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
