# Progres redesign "Flash Diary" (branch `redesign-claude`)

Dikerjakan 2026-11-01 atas permintaan pemilik. Versi usulan; `redesign-v4` tidak diubah.
Detail aturan visual: `docs/UI_UX_BASELINE.md` (bagian "Usulan Flash Diary").

## Titik kembali (rollback)
| Tujuan | Cara |
|---|---|
| Versi V4/V5 asli | `git switch redesign-v4` (tag `pre-ui-claude`) |
| V4 + perbaikan UX kecil saja | `git switch ui-claude` |
| Sebelum rombakan penuh | tag `pre-redesign-claude` |
| Salinan folder penuh (tanpa rahasia) | `C:\CLAUDE\WORK\YUNGROLL\ARSIP YUNGROLL\YUNGROLL_backup_2026-11-01` |
| Worker online sebelum deploy ini | Version `982ca84f-634d-4eeb-810c-8ed0b999255c` (lihat `docs/V5_PROGRESS.md`) |

## Yang selesai
- **Publik:** `style.css` ditulis ulang mobile-first (HP bertumpuk, huruf ≥12px, area sentuh ≥44px, input 16px); `base.css` reset minimal; navbar bilah menempel; kartu produk bisa diklik penuh; filter HP satu baris yang bisa digeser; token oranye "flash" + titik REC.
- **Hero:** CTA kedua "Get a recommendation"; daftar poin keunggulan dihapus (permintaan pemilik); salah ketik "preferensi mu" diperbaiki.
- **Kuis:** tidak tampil otomatis; hanya dari tombol rekomendasi (hero dan katalog); "Skip to home" → "Close", setelah rekomendasi "Done" menutup tanpa pindah halaman; `intro-flag.js` dihapus.
- **Perbaikan UX:** panah ↗ hanya untuk tautan keluar; label foto kondisi + alt benar; petunjuk dinamis di bawah tombol bayar.
- **Email:** receipt dan email uji bergaya Flash Diary (tabel presentasi, titik REC, judul serif, tombol oranye); receipt merinci harga kamera + ongkir bila valid.
- **Admin:** `admin-panel.css` ditulis ulang (token dan font host sendiri; impor Google Fonts yang diblokir CSP dihapus); login dan backstage mobile-first.
- **SRS:** `docs/SRS_YUNGROLL_Draf_v0_3_Cloudflare_1Nov2026.docx` (41 tracked changes; v0.2 tidak diubah).
- **Bukti:** `npm run check` exit 0, `npm test` 95/95 (mock).

## Keputusan pemilik di sesi ini
- Fitur kelola foto dekoratif situs dari admin: **tidak dibangun** (di luar scope SRS).
- Foto dekoratif tetap aset tetap di kode (`hero-slides.js`, `app.js`, `index.html`, `src/rentals.js`).

## Deploy online (2026-11-01, atas permintaan pemilik)
- `npm run check` exit 0, `npm test` 95/95, lalu `wrangler deploy` dari branch `redesign-claude` (commit `fba9a76`) → `https://yungroll-test.yungroll-gilang.workers.dev`, **Version `927de81d-06ec-4d34-8cd2-75d00833f507`**. Tidak ada migrasi baru dan tidak ada perubahan rahasia.
- Diverifikasi dari luar: beranda 200; shop, detail kamera, checkout, rent, gallery, guide, admin-login 200 (setelah pengalihan `.html` → URL bersih); `/admin.html` tanpa sesi 302; header keamanan (CSP, HSTS, nosniff, DENY) ada; `style.css` memuat token baru; `intro-flag.js` 404; `admin-panel.css` tanpa Google Fonts; font Inter 200; `/api/health` ok. Midtrans tetap **Sandbox**.
- Belum diuji online: login admin, unggah foto, checkout Sandbox, Biteship, email (Resend belum dikonfigurasi di Worker online).
- **Rollback online:** `npx wrangler rollback 982ca84f-634d-4eeb-810c-8ed0b999255c` (versi V5 sebelumnya), atau `git switch redesign-v4` lalu `npm run deploy`.

## Perapian kode untuk presentasi (2026-11-01, tag awal `pre-rapi-kode`)
- `src/worker.js` (282 baris) dipecah menjadi `worker.js` (titik masuk), `routes/api.js`, `routes/admin.js`, `lib/http.js`, `lib/auth.js`, `integrations/{midtrans,biteship,email}.js`, `data/store.js`. Baris kode **dipindah apa adanya** (hanya `export`, `import`, dan komentar penjelas ditambah); dibuat dengan skrip yang memeriksa batas baris, lalu diverifikasi: bundel esbuild lolos, pemeriksa nama tak terdeklarasi bersih, 95/95 tes lulus, `wrangler deploy --dry-run` lolos.
- `tests/security.test.js` kini membaca semua modul `src/` (kontrak teks sama) dan memeriksa urutan penjaga admin pada `routes/admin.js`.
- `npm run check` kini `scripts/check-syntax.mjs`: memeriksa **semua** berkas JS (36 berkas) otomatis, bukan daftar manual.
- `public/js/app.js`: dibagi 9 bagian bernomor "=====" dengan komentar tiap langkah checkout; **kode mati dihapus** (blok admin demo 20 baris, variabel tema lama `isShared/designs/theme`).
- Komentar header ditambah di `core.js`, `rentals.js`, `admin-panel.js`, `admin-login.js`.
- Dokumen baru `docs/PANDUAN_PENJELASAN_KODE.md` (alur per fitur, alasan desain, tanya-jawab, keterbatasan, demo 5 menit); `docs/CODE_MAP.md` ditulis ulang; `CLAUDE.md` diperbarui (struktur, gaya, aturan ketergantungan modul).
- **Sengaja tidak dilakukan:** memformat ulang baris padat (tes keamanan memeriksa teksnya) dan memecah `app.js` (satu IIFE yang berbagi variabel, dijaga tes teks). Keduanya butuh tes yang tidak bergantung format; usulan lanjutan.
- **Deploy (atas permintaan pemilik):** `wrangler deploy` → `https://yungroll-test.yungroll-gilang.workers.dev`, **Version `7a7c475c-23e3-4d10-9587-9304d2cadba0`** (sebelumnya `927de81d`). `npm run check` exit 0, `npm test` 95/95 sebelum deploy. Diverifikasi dari luar: semua halaman publik 200, header keamanan ada, `/admin.html` tanpa sesi 302, tulis admin tanpa sesi 401, `create-checkout` dengan `price` ditolak, `app.js` online memuat penanda bagian baru dan tanpa blok admin demo, `intro-flag.js` 404.
- **Temuan online:** `GET /api/admin/session` → `"configured": false`. Password admin di secret online kurang dari 14 karakter (minimum online), jadi login admin online ditolak (503). Logika tidak berubah; ini konfigurasi. Perbaikan oleh pemilik: `npx wrangler secret put ADMIN_PASSWORD` dengan password ≥14 karakter (nilai tidak boleh ditaruh di dokumen atau chat).
- **Rollback online:** `npx wrangler rollback 927de81d-06ec-4d34-8cd2-75d00833f507` (desain Flash Diary sebelum perapian) atau `982ca84f-634d-4eeb-810c-8ed0b999255c` (V5).

## SRS resmi Revisi 8 (2026-11-02)
- `docs/SRS_Musketeers_RPL_Revisi8_Selaras_2Nov2026.docx`: salinan SRS resmi (template dosen, Revisi 7 → 8) dengan 93 tracked changes (penulis "Claude"). Sumber: `SRS - Musketeers (RPL) (9).docx` (identik dengan PDF Tugas Class Diagram-Perbaikan SRS). Berkas asli di Downloads tidak diubah.
- Diselaraskan: identitas Flash Diary, filter katalog (merek, warna, harga; filter status dihapus), rental dengan kalender pengajuan + WhatsApp, tautan WhatsApp di halaman Rental, kuis opsional (tanpa ID use case baru), struktur modul backend (rujukan `worker.js` → `routes/admin.js`, `data/store.js`), tabel `quiz_config`, temuan double-sell antar pembeli, 95 tes, deployment uji workers.dev, AT-13 dan AT-14.
- ID YGR-001 sampai YGR-009 tidak berubah. Menolak semua revisi menghasilkan teks yang identik dengan aslinya (diverifikasi).
- **Gambar belum diubah** (butuh digambar ulang oleh pemilik bila ingin): Gambar 11 (ERD) tidak memuat `quiz_config` (sudah dijelaskan di teks); Gambar 5 (aktivitas rental) opsional ditambah "memilih tanggal". Gambar 3 dan 12 masih valid. Daftar isi perlu diperbarui di Word/Docs.
- Belum diuji membuka di Word/Google Docs (tidak ada LibreOffice di mesin ini).

## Teks buatan pemilik (2026-11-02)
- Pemilik mengganti teks di `index.html` (label hero, subjudul, judul galeri), `camera.html` ("Results."), `gallery.html` (judul dan lead), `admin-login.html` (kicker). Dipertahankan atas permintaan pemilik.
- **Keterangan "aset demo / bukan hasil jepretan unit aktual" pada galeri dan detail kamera ikut dihapus** (keputusan pemilik). Konsekuensi: teks baru ("All the result are straigt out of camera") tidak lagi membedakan foto contoh dari hasil unit aktual; aturan UI_UX_BASELINE soal penanda demo perlu dipertimbangkan ulang.
- Dirapikan tanpa mengubah kata: teks yang terselip di luar `<p>` pada `camera.html` dan `gallery.html` dimasukkan ke paragraf, sisa `<p></p>` kosong dihapus.
- Tes: teks hero di `v4-contract` disesuaikan (panah CTA boleh simbol lain, kini 📸); tes "demo" di `ui-tidy-contract` diganti penjaga struktur paragraf. `npm test` 95/95.
- Belum di-deploy (online masih Version `7a7c475c`).

## Saran dosen dan koreksi (2026-11-02)
- Saran dosen: pahami alur dan seluruh kode, nilai lebih pada logika daripada hasil, kode lebih ringkas tanpa mengurangi isi SRS. Ditanggapi dengan `docs/PANDUAN_LOGIKA_DAN_TANYA_JAWAB.md` (10 logika inti, keputusan desain, keterbatasan, 20 pertanyaan latihan).
- Analisis pemadatan: **tidak ada kode mati** pada fungsi, ekspor, maupun CSS publik. Satu-satunya yang terbukti tak terpakai, 4 berkas `photo-*.svg`, dihapus. Pemadatan lebih jauh berarti memangkas fitur di luar SRS (efek tampilan, kuis, galeri, panduan); menunggu keputusan pemilik.
- **Koreksi SRS:** kode tidak mewajibkan jumlah minimum foto untuk publikasi (keputusan pemilik 2026-10-30, `tests/core.test.js`), tetapi SRS Revisi 7 menulis 4 foto kondisi dan 1 hasil jepretan wajib. Tujuh kalimat di SRS dikoreksi; teks bantuan editor admin (`admin.html`) yang menyebut "wajib terisi" dan "Minimal 1" juga dikoreksi. Berkas SRS: `..._Bertanda_...` (107 tracked changes) dan `..._Bersih_...`. Berkas lama `..._Selaras_...` terkunci saat disalin; sudah dilepas dari git, hapus manual.

## Aturan revisi SRS per bab (usulan pemilik, 2026-11-02)
- Mulai sekarang satu revisi = satu bab, dan baris Riwayat Revisi menyebut bab yang diubah. Revisi 8 mencakup penyelarasan menyeluruh (belum per bab); **Revisi 9 = Bab 4** (class diagram per peran, ERD, judul 4.5.2).
- ERD (Gambar 11) memakai notasi dosen: **\*** = Primary Key, **\*\*** = Foreign Key, dan memuat tabel ketujuh `quiz_config`. Sumber gambar: `docs/diagram/erd-database.{svg,png}`, pembuat: `scripts/gambar-erd.mjs`. Class diagram: `docs/diagram/class-diagram-YGR-009.*`, `scripts/gambar-class-diagram.mjs`.
- Notasi bintang ditafsirkan atas konfirmasi pemilik ("1 bintang PK dan 2 FK"). Contoh ERD dosen yang dilampirkan memakai gaya Chen (oval atribut); bila dosen menghendaki gaya itu, gambar perlu diubah gayanya.

## Belum selesai / belum terverifikasi
- Reservasi atomik unit (dua pembeli berbeda masih bisa membayar unit yang sama); dicatat di SRS §5.3.
- Email asli di Gmail/Outlook belum diuji; dashboard admin dalam keadaan login belum dilihat.
- Menyatukan isi SRS v0.3 ke dokumen Google Docs 40 halaman milik pemilik (template dosen): menunggu konektor Drive tersambung ke akun yang benar.
- Foto katalog: saran pemotretan latar putih/karton dan hapus latar massal (rembg, Photoroom) belum dikerjakan.
- Tidak ada migrasi baru; skema D1 tetap 0001–0003.

## Stok otomatis Sold (2 November 2026)
- `checkAndSetPaid` (`src/integrations/midtrans.js`): setelah Midtrans mengonfirmasi `paid`, kamera pada order itu otomatis berstatus `Sold` (`UPDATE cameras ... WHERE id=? AND status<>'Sold'`, idempoten). Berlaku untuk webhook, status publik, dan verifikasi admin karena ketiganya lewat fungsi ini.
- Checkout hanya menerima unit `Ready`, jadi unit Sold tidak bisa dibeli lagi.
- Belum ada reservasi: dua pembeli berbeda masih bisa membayar unit yang sama sebelum salah satunya lunas (batasan SRS 5.3). Tes mock saja; SRS belum direvisi untuk perilaku ini.
