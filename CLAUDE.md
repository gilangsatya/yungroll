# CLAUDE.md

## Tujuan
YUNGROLL: website bisnis digicam (katalog, checkout, rental informatif) di Cloudflare Workers. Sumber terbaru yang diketahui adalah **v10.4.3**. Desain publik: **Apple-clean v3** di branch `redesign-v3` (keputusan pemilik, menggantikan Flash Editorial; `master` masih Flash Editorial sampai merge disetujui), diteruskan **V4** di branch `redesign-v4` (navbar kapsul, hero satu kamera, katalog tanpa kartu; tag awal `pre-v4`). Kerjakan secara bertahap. Pembayaran memakai **Midtrans Sandbox**, ongkir Biteship, receipt email Resend, dan tautan WhatsApp. Domain: **yungroll.com** (dua huruf L).

## Dokumen rujukan
Baca hanya yang relevan dengan tugas, lalu periksa file sumber sebenarnya sebelum mengedit:
- `docs/00_MASTER_HANDOFF.md`: titik awal
- `docs/CURRENT_SNAPSHOT.md`: status terkini dan bukti tes
- `docs/DECISION_LOG.md`: keputusan dan isu terbuka
- `docs/WEBSITE_CODE_HANDOFF.md`: setup, integrasi, alur receipt, catatan production
- `docs/UI_UX_BASELINE.md`: aturan UI
- `docs/CODE_MAP.md`: peta "fitur → file" (untuk presentasi)
- `docs/PANDUAN_PENJELASAN_KODE.md`: alur per fitur, alasan desain, dan tanya-jawab untuk menjelaskan kode ke dosen
- `docs/PANDUAN_LOGIKA_DAN_TANYA_JAWAB.md`: logika inti (pseudocode), keputusan desain, 20 pertanyaan latihan lisan
- `docs/PROGRESS_SUMMARY.md`: ringkasan V3+V4; `docs/V5_PROGRESS.md`: progres V5 (brief `docs/BRIEF_V5_RINGAN.md`)

Semua sudah ada di `docs/`, bersama `TESTING_CHECKLIST.md` dan draf SRS (`.docx`). Changelog v10.2–v10.4.3, progres V3/V4, dan brief lama ada di `docs/archive/`.

## Struktur Folder
```
YUNGROLL/
├── src/            # worker.js (titik masuk), routes/ (api.js publik, visitor.js akun Google opsional, admin.js), lib/ (http.js, auth.js, google.js), integrations/ (midtrans, biteship, email), data/store.js, core.js (validasi + template email), rentals.js, seed-cameras.json
├── public/         # halaman toko + admin (index, shop, camera, checkout, rent, gallery, guide, admin*), css/ (base.css, style.css), js/ (app.js = logika, effects/ = efek tampilan), assets/ (fonts/ = font host sendiri), _headers (header keamanan aset statis), _redirects (/flash → /), robots.txt
├── tests/          # 13 file *.test.js (node:test, memakai mock; v3/v4-contract menjaga kontrak tampilan, security.test.js menjaga header/CSP/admin/unggahan)
├── migrations/     # 0001_schema.sql … 0007_review_photo.sql (D1)
├── scripts/        # check-syntax.mjs (npm run check), local-config.mjs (config:init, config:check)
├── docs/           # handoff, snapshot, decision log, changelog, SRS
├── package.json, wrangler.jsonc, .dev.vars.example
└── 01/02/03_*.cmd  # setup, jalankan, uji kode (Windows)
```
Jalankan `npm install` bila `node_modules` belum ada (diperlukan untuk `npm run dev`; `check` dan `test` tidak memerlukannya).

## Teknologi
- HTML/CSS/JS vanilla, Cloudflare Workers + Static Assets, D1 (`env.DB`), R2 (`env.PHOTOS`)
- Integrasi: Biteship, Midtrans (Sandbox atau Production lewat `MIDTRANS_ENV`), Resend, tautan WhatsApp
- Backend (`src/`) dipecah per tanggung jawab. Seluruh JS diformat Prettier (`.prettierrc.json`: kutip tunggal, lebar 110, LF); jalankan `npx prettier --write` pada berkas JS yang diubah. Tes yang membaca teks sumber memakai pola sesuai format itu, jadi jangan ubah gaya tanpa menjalankan `npm test`. HTML/CSS tidak diformat otomatis (tes kontrak membaca teksnya). Setiap modul dan fungsi memakai komentar penjelas bahasa Indonesia; tambahkan komentar yang sama untuk fungsi baru.
- Ketergantungan modul searah: `worker.js` → `routes/api.js` → `routes/admin.js` → `integrations/*`, `data/store.js` → `lib/*` → `core.js`. Jangan membuat impor yang berputar.
- `public/js/app.js` satu IIFE dengan 9 bagian bernomor `=====`; tambah fitur baru di bagian yang sesuai.

## Wajib Dipatuhi
1. Jangan membaca, mencetak, menyalin, atau merangkum isi `.dev.vars`, `.env`, atau `.wrangler/state`. Jangan meminta rahasia. Sebut nama variabel environment saja.
2. Jangan commit rahasia atau menaruhnya di dokumen, prompt, screenshot, atau ZIP.
3. Produk demo/seed bukan stok nyata.
4. Rental hanya informatif di MVP. Jangan menambah booking/pembayaran otomatis tanpa persetujuan eksplisit.
5. Midtrans: bawaan **Sandbox** (kunci berawalan `SB-Mid-`). Production hanya aktif bila `MIDTRANS_ENV=production` dengan kunci `Mid-server-`/`Mid-client-` yang dipasang pemilik di konfigurasi server (3 Nov 2026). Jangan menyimpan atau menampilkan kunci; jangan mengklaim Production terbukti sebelum tes transaksi nyata dilaporkan pemilik.
6. Tes mock/unit tidak membuktikan Biteship live, Inbox delivery, webhook publik, kompatibilitas browser/perangkat, atau kesiapan Production.
7. Pertahankan ID fitur SRS (Revisi 10, keputusan pemilik 3 Nov 2026): **P-001 sampai P-009** untuk Pengunjung dan **YGR-001 sampai YGR-004** untuk Admin YUNGROLL (P-009 Masuk dengan Google opsional dan YGR-004 Mengelola Ulasan Pembeli ditambah atas keputusan pemilik 5 Nov 2026). Kode lama YGR-001 sampai YGR-009 sudah tidak dipakai di SRS.
8. Patch kecil dan terarah. Jangan mendesain ulang arah visual (v3 Apple-clean, lihat `docs/UI_UX_BASELINE.md`) atau mengubah scope/skema tanpa menjelaskan dampaknya dan meminta persetujuan untuk perubahan besar. Tag `<script src="data.js">` wajib tetap: `/data.js` adalah rute dinamis worker.
9. Jalankan `npm run check` dan `npm test` bila tersedia. Laporkan persis apa yang dijalankan dan hasil sebenarnya.
10. Periksa interaksi nyata, validasi, aksesibilitas, dan kondisi gagal. Tampilan yang terlihat bukan bukti fungsi.

## Aturan Kode
- Rute tulis admin wajib `requireAdmin(req, env, true)` (sesi + CSRF + same-origin). Pertahankan `security()` dan `limit()`.
- Verifikasi nominal dan status pembayaran lewat Midtrans server-to-server (`getMidtransStatus`), bukan data klien.
- Status pembayaran dan status receipt terpisah. Resend `accepted` tidak menjamin sampai ke Inbox. Receipt tidak boleh terkirim ganda (`idempotencyKey`, `receipt_status`).
- Error ke pengguna lewat `err(...)`/`safeError`, bahasa Indonesia, tanpa detail internal untuk status 5xx.
- Editor produk: brand, model/unit, harga IDR, status, deskripsi kondisi, foto; maks 4 MiB/file; JPG/JPEG/PNG/WebP.
- Komentar dan teks tampilan memakai bahasa Indonesia.
- Setelah mengubah JS: `npm run check` (memeriksa semua berkas JS), lalu `npm test`. Perubahan email/receipt perlu tes baru dan catatan di `docs/`.

## Cara Menjalankan (setelah `package.json` tersedia)
- Setup sekali: `setup.cmd` (di terminal: `.\setup`). Jalankan: `run.cmd` (`.\run`) atau `npm run dev` (bukan `npm dev`). Uji: `test.cmd` (`.\test`).
- Lokal: `http://127.0.0.1:8787`, admin: `/admin-login.html`.

## Gaya Respons
Bahasa Indonesia ringkas. Pisahkan fakta, asumsi, saran, dan keputusan yang sudah dikonfirmasi.

## Status
- Terverifikasi 2026-10-29 setelah penggabungan v10.4.3: `npm run check` exit 0, `npm test` lulus 51/51 (mock, bukan layanan live). Pesan "endpoint failed ... 403" di output tes berasal dari tes penolakan yang memang diharapkan.
- Kesiapan Production belum diverifikasi.
- Redesign v3 (2026-10-30, branch `redesign-v3`, tag awal `pre-v3`): `npm run check` exit 0, `npm test` 54/54 (51 lama + 3 kontrak v3; mock). Ringkasan uji: `docs/PROGRESS_SUMMARY.md`. Belum di-merge ke `master`.
- V4 (2026-10-30, branch `redesign-v4`, tag awal `pre-v4`): `npm run check` exit 0, `npm test` 75/75 (mock). Ringkasan: `docs/PROGRESS_SUMMARY.md`. Belum di-merge.
- Redesign "Flash Diary" (2026-11-01, branch `redesign-claude`, tag awal `pre-redesign-claude`): `npm run check` exit 0, `npm test` 95/95 (mock). Ringkasan, rollback, dan daftar belum selesai: `docs/REDESIGN_CLAUDE_PROGRESS.md`.
- V5 (2026-10-30, branch `redesign-v4`): hero dua panel, kartu sama rata, keamanan (header/CSP semua respons, font host sendiri), CSS −25%. Hasil `npm run check`/`npm test` dan batasan: `docs/V5_PROGRESS.md`. Lokal, belum di-deploy.
