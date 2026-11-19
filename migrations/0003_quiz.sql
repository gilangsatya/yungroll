-- MVC: MODEL — skema dan data database D1.
-- Konfigurasi kuis "Bantu saya memilih kamera" yang diatur dari dashboard admin (satu baris, id=1).
-- Aman dijalankan ulang. Tanpa baris ini, beranda memakai data contoh bawaan.
CREATE TABLE IF NOT EXISTS quiz_config (id INTEGER PRIMARY KEY CHECK (id=1), data_json TEXT NOT NULL, updated_at TEXT NOT NULL);
