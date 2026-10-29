# Progres Redesign v3.2 (Apple-clean)

Catatan singkat per tahap agar pekerjaan bisa dilanjutkan bila konteks terpotong. Brief: `docs/BRIEF_REDESIGN_V3_2.md`.
Branch kerja: `redesign-v3`. Titik awal: tag `pre-v3` (= `809b54c`, HEAD `redesign-interaktif` saat mulai).

## Tahap 0 — Persiapan (selesai)
- `git tag pre-v3`, `git switch -c redesign-v3`.
- Baseline: `npm run check` exit 0; `npm test` 51 lulus, 0 gagal (mock; pesan "endpoint failed ... 403" berasal dari tes penolakan yang memang diharapkan).
- **Deviasi dari brief (data.js):** brief §2 menyebut `data.js` tidak ada (404). Faktanya `/data.js` adalah rute dinamis worker (`wrangler.jsonc` `run_worker_first` memuat `/data.js`; `src/worker.js` membangun `window.YR_PRODUCTS`/`window.YR_RENTALS`; tes `worker.mock.test.js` "GET /data.js contains dynamic product data"). Server lokal: `GET /data.js 200 OK`. Menghapus tag-nya akan mengosongkan katalog, detail, dan checkout, sehingga melanggar §1. **Tag `<script src="data.js">` dipertahankan.** 404 hanya muncul bila halaman dibuka tanpa worker (mis. server statis atau file://).
- Matte aset (diukur dengan canvas, bukan ditebak): `product-{canon,sony,nikon,fuji}-float.png` punya bingkai terang bersudut bulat, nilai RGB netral 240–242 (modus 241) → token `--matte: #F1F1F1`. `hero-canon-cutout.png` adalah potongan bersih tanpa matte (tepi opak berwarna bodi kamera, 52% piksel opak).
  - Konsekuensi: `filter: drop-shadow` hanya aman pada `hero-canon-cutout.png`. Pada PNG bermatte, bayangan mengikuti alpha bingkai dan menampakkan kotaknya, jadi tidak dipakai.
  - Kontras `--muted #6E6E73` di atas `--matte` = 4,49:1 (< 4,5). Teks di atas panggung matte memakai `--ink` atau token `--muted-strong`.
- Cascade: admin hanya memuat `admin-panel.css`, jadi `designs.css` khusus halaman publik. 118 aturan `designs.css` dibatasi `[data-theme="flash"]`; `site.js` hanya memasang `data-theme="flash"` bila body punya `data-shared`, dan variabel `theme` tidak dipakai di tempat lain. Rencana: body publik `class="v3" data-theme="v3"` tanpa `data-shared`, sehingga aturan tema flash tidak aktif tanpa mengubah logika `site.js`. Aturan dasar `designs.css` ditimpa oleh selektor `.v3 …` di `v3.css`.
- CSP hanya dipasang worker pada `/admin.html`; halaman publik boleh memuat Google Fonts.
- Data lokal saat ini: 1 produk demo (`a620-silver-01`, Ready), 3 unit rental demo.
- UI Pro Max (offline) merekomendasikan gaya Minimalism & Swiss: tanpa bayangan/gradient, kontras 4,5:1, fokus terlihat, reduced motion. Sejalan dengan brief.
- `.claude/launch.json` dibuat untuk pratinjau lokal (`npm run dev`); tidak di-commit.

## Tahap 1 — Token, dasar, navbar, footer (selesai)
- Baru: `public/v3.css` (token §3 brief + `--matte`, `--muted-strong`, `--ink-strong`, permukaan status; dasar; tipografi Inter/DM Mono; tombol `.v3-btn`/`.pill-dark`; tautan garis-bawah-tumbuh; field/pil/select; navbar; footer gelap; dialog cari; toast; reveal; view transition; reduced motion).
- Baru: `public/v3.js` (satu rAF bersama, navbar menyusut 72→56px via transform, menu HP lembar penuh: kunci scroll + `inert` + fokus masuk/kembali, reveal IntersectionObserver dengan stagger 60ms).
- 7 halaman publik: muat Google Fonts (Inter 400–700, DM Mono 400/500) + `v3.css` setelah `designs.css`; lepas `v2.css`, `motion.css`, `motion.js`; body `class="v3" data-theme="v3"` (tanpa `data-shared`); skrip `localStorage yr-design` di index dihapus; navbar dan footer baru (label navigasi Indonesia; ID/atribut kontrak tetap; tombol menu memakai ikon garis yang berubah jadi ×).
- Tag `data.js` tetap. File `v2.css`, `motion.css`, `motion.js` belum dihapus (tahap 6).
- Uji: `node --check public/v3.js` OK; `npm run check` exit 0; `npm test` 51/51. Browser 375px: menu buka/tutup, Esc, fokus kembali, tanpa scroll horizontal. Catatan: pane browser tersembunyi sehingga transisi CSS tidak berjalan saat diukur; nilai akhir diverifikasi lewat CSS terhitung.
