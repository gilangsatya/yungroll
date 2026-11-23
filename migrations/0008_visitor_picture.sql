-- MVC: MODEL — skema dan data database D1.
-- YUNGROLL v10 — Foto profil akun Google (opsional). Hanya URL foto dari Google yang disimpan (bukan file foto);
-- URL dicek ulang di server sebelum dipakai, dan foto ditampilkan lewat /api/me/picture (satu asal, tanpa CSP baru).
ALTER TABLE visitors ADD COLUMN picture TEXT NOT NULL DEFAULT '';
