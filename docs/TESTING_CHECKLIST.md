# Checklist Pengujian YUNGROLL v10.2 — isi berdasarkan hasil nyata

Status awal **BELUM DIUJI SECARA LANGSUNG** kecuali unit-test dan syntax check lokal.

| No | Skenario | Ekspektasi | Hasil |
|---|---|---|---|
| 01 | Wrangler lokal dan D1 migration | Admin dan halaman web terbuka | Dikonfirmasi pengguna untuk v10.1; v10.2 belum diuji langsung |
| 02 | Login admin, salah password berulang | Ditolak & kena batas percobaan | Belum diuji |
| 03 | Akses /admin.html tanpa login | Dialihkan ke login | Belum diuji |
| 04 | Tambah kamera sebagai draft tanpa foto | Data disimpan namun tak muncul di katalog | Belum diuji |
| 05 | Upload cover + 4 kondisi + 1-6 hasil | Gambar muncul di detail kamera | Belum diuji |
| 06 | Unggah foto palsu/HEIC/lebih 4MB | Ditolak dengan pesan jelas | Belum diuji |
| 07 | Edit harga dari iPhone lalu refresh katalog | Harga berubah termasuk di backend | Belum diuji |
| 08 | Email salah format | Tidak bisa submit | Belum diuji |
| 09 | Email konfirmasi berbeda | Tidak bisa submit | Belum diuji |
| 10 | Typo gmial.com | Muncul peringatan domain | Belum diuji |
| 11 | No HP invalid/Alamat pendek | Tidak bisa submit | Belum diuji |
| 12 | Masukkan harga palsu di API checkout | Ditolak server | Belum diuji |
| 13 | Memakai quote ongkir kadaluarsa/dua kali | Ditolak | Belum diuji |
| 14 | Midtrans Sandbox test Rp10.000 | Status sinkron dari provider; tidak ada receipt pembelian | Belum diuji |
| 15 | Checkout satu kamera dengan Sandbox | Total sesuai produk + ongkir dari backend | Belum diuji |
| 16 | Webhook ber-signature palsu | Ditolak | Belum diuji |
| 17 | Payment sukses status paid | Receipt email dipicu jika diaktifkan | Belum diuji |
| 18 | Email receipt di Inbox, Spam, link wa.me | Status provider dan tautan diperiksa | Belum diuji |
| 19 | Email typo diganti admin dan resend | Data order diperbarui dan resend dicatat | Belum diuji |
| 20 | Safari iPhone di mobile data setelah HTTPS deploy | Admin berjalan, data persisten | Belum diuji |
| 21 | Browser tanpa cookies atau koneksi putus | Ada pesan error tidak mengubah data diam-diam | Belum diuji |

**STOP / jangan pakai production sebelum:** ada stock reservation untuk unit unik, credential rotation, konfirmasi domain email, uji webhook end-to-end, audit keutuhan data, dan backup.

| 22 | API admin tanpa sesi | 401 + anjuran login, tidak membocorkan data | Tes mock otomatis |
| 23 | Publikasi demo lokal dengan sesi + CSRF | 1 produk tersedia di API katalog dan `/data.js` | Tes mock otomatis |
| 24 | Publikasi demo pada domain publik | Ditolak HTTP 403 | Tes mock otomatis |

| 19 | Email percobaan dari admin (v10.3) | Harus berlabel TEST ONLY / bukan receipt. Resend harus configured; cek provider + inbox/Spam. | Kode diuji mock; email nyata belum diuji |

## Tambahan v10.4

- [ ] Masuk dashboard → klik tautan **Uji Email** → cek kartu uji di atas inventory.
- [ ] Isi hanya `.dev.vars` dengan Resend/WA, restart server; pastikan status admin sesuai.
- [ ] Tes email ke alamat akun Resend sendiri via `onboarding@resend.dev`, cek Resend Emails dan Inbox/Spam.
- [ ] Setelah domain yungroll.com VERIFIED, gunakan `receipt@yungroll.com`; baru kirim ke penerima lain yang mengizinkan.
- [ ] Checkout penuh Sandbox; cek order paid; uji trigger otomatis status Midtrans.
- [ ] Gunakan tombol verifikasi order pada admin sebagai fallback; kirim receipt paling banyak sekali untuk order yang sama.
- [ ] Pastikan test Rp10.000 **tidak** memicu receipt.
- [ ] Jangan menganggap status `accepted` = `delivered`; cek penyedia email.
- [ ] Pastikan data kamera lokal versi lama tersalin/backup sebelum berpindah folder.

Pengujian JS: 40/40 lulus dalam lingkungan terisolasi dengan mock penyedia. Belum ada uji pengiriman Resend atau pembayaran Sandbox sungguhan pada paket v10.4 ini.
