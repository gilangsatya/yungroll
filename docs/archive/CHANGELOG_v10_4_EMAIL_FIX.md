# v10.4 — Email receipt dan akses uji admin

Dasar: source v10.3 YUNGROLL (belum mengganti desain Flash Editorial).

1. Konfigurasi email lokal dipindahkan ke satu `.dev.vars` (ENABLE_SANDBOX_EMAIL, RECEIPT_FROM, YUNGROLL_WA_NUMBER, RESEND_API_KEY). `wrangler.jsonc` kini berisi setting publik / binding, bukan secret email.
2. Tombol dan tautan **Uji Email ↗** terlihat di header/hero admin. Blok uji email ditampilkan sebelum tabel katalog agar mudah ditemukan.
3. Pemeriksaan konfigurasi admin menampilkan status yang jelas, nama pengirim, keterbatasan onboarding@resend.dev, dan setting yang kurang; tidak membuka API key.
4. Resend HTTP 401/403/422/429 memberikan petunjuk diagnostik yang aman tanpa mencetak token ke browser.
5. Admin Order mendapat fungsi **Verifikasi Midtrans & cek receipt**: memverifikasi status via API Midtrans langsung, dan hanya memproses receipt jika status `paid`. Pengiriman idempoten untuk satu order, tidak terjadi lagi otomatis bila `accepted`.
6. Tester dapat menjalankan 03_UJI_KODE_OTOMATIS.cmd. Tes khusus untuk receipt paid vs pending vs akses admin ditambahkan.
7. Panduan launcher, salin data katalog lokal, status Sandbox, dan langkah verifikasi domain diperjelas.

**Tidak termasuk:** verifikasi SMTP Gmail nyata, deployment production, payment gateway nyata, kalender reservasi rental otomatis. API keys user tidak disertakan dalam file.
