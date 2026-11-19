# Peta MVC YUNGROLL (Model, View, Controller)

Dokumen ini menjawab catatan dosen: **"di dalam seluruh file project, bedakan antara Model, Controller, dan View."** Tiap file kode diberi penanda di baris pertamanya (`MVC: MODEL`, `MVC: CONTROLLER`, `MVC: VIEW`, atau `MVC: LAYANAN LUAR`). Tidak ada file yang dipindah, jadi aplikasi dan tes tidak berubah (`npm run check` 53 berkas lolos, `npm test` 130 dari 130 lulus).

## Aturan pembagian
- **Model:** aturan data dan akses data. Tidak tahu apa-apa soal tampilan.
- **View:** semua yang tampil di browser dan logika di browser.
- **Controller:** menerima permintaan, memeriksa, lalu memanggil Model dan layanan luar. **Satu controller pusat** (`ApiRoutes`, dari `routes/api.js` yang meneruskan ke `routes/admin.js` dan `routes/visitor.js`).
- **Layanan luar:** Biteship, Midtrans, Resend. Hanya dipanggil Controller.

## Peta file
| Peran | File | Tugas |
|---|---|---|
| MODEL | `src/core.js` | Aturan validasi dan bentuk data (fungsi murni) |
| MODEL | `src/data/store.js` | Akses data D1 dan R2 |
| MODEL | `src/rentals.js` | Data unit rental (informasi saja) |
| MODEL | `migrations/*.sql` | Skema dan data database D1 |
| CONTROLLER | `src/worker.js` | Pintu masuk Worker dan pengatur jalur |
| CONTROLLER | `src/routes/api.js` | Rute API publik: katalog, ongkir, checkout, status pembayaran |
| CONTROLLER | `src/routes/admin.js` | Rute API admin: login, kamera, kuis, hero, ulasan, pesanan |
| CONTROLLER | `src/routes/visitor.js` | Rute akun Pengunjung: login Google dan My orders |
| CONTROLLER | `src/lib/http.js`, `auth.js`, `google.js` | Alat pendukung: respons, header keamanan, batas laju, sesi, CSRF, login Google |
| VIEW | `public/*.html` | Halaman yang tampil di browser |
| VIEW | `public/js/*.js`, `public/admin-*.js` | Logika dan tampilan di browser |
| VIEW | `public/css/*.css`, `public/admin-panel.css` | Tampilan halaman |
| LAYANAN LUAR | `src/integrations/*.js` | Dipanggil Controller: Biteship, Midtrans, Resend |
| (bukan MVC) | `tests/`, `scripts/`, `docs/`, `wrangler.jsonc`, `package.json` | Pengujian, alat bantu, dokumen, dan konfigurasi |

File data JSON (`seed-cameras.json`) tidak bisa diberi komentar; perannya **Model** (data contoh).

## Alur satu permintaan (contoh checkout)
1. **View** (`checkout.html` dan `app.js`): Pengunjung menekan Bayar; `startPayment` mengirim data.
2. **Controller** (`worker.js` lalu `routes/api.js`): memeriksa asal permintaan dan batas laju.
3. **Model** (`core.js`, `store.js`): memvalidasi pembeli dan menyimpan order pending.
4. **Layanan luar** (`midtrans.js`): Controller meminta token transaksi.
5. Hasil kembali ke **View** untuk ditampilkan.

## Hubungan dengan SRS
- Class Diagram (Gambar 18 dan 19) memakai peran yang sama: `CheckoutForm` dan `CameraForm` (View), `ApiRoutes` (Controller), `CheckoutModel`, `PaymentModel`, `CameraModel` (Model), dan `Database` (class koneksi, hanya variabel), `BiteshipAPI`, `MidtransAPI` sebagai komponen sendiri. Semua panah dependency menuju `ApiRoutes`.
- SRS memuat pemetaan ini sebagai **Tabel 18**.

## Relasi database
Tidak ada relasi many-to-many. Semua relasi satu-ke-banyak: `cameras` ke `orders` dan `shipping_quotes`, `orders` ke `receipt_attempts`, `visitors` ke `visitor_sessions` dan `orders`. Tidak ada tabel penghubung (junction).
