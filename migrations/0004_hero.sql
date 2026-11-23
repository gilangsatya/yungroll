-- MVC: MODEL — skema dan data database D1.
-- Konfigurasi foto hero beranda (satu baris, id=1), diatur dari dashboard admin.
-- Aman dijalankan ulang. Tanpa baris ini, beranda memakai foto contoh acak bawaan (public/js/hero-slides.js).
CREATE TABLE IF NOT EXISTS hero_config (id INTEGER PRIMARY KEY CHECK (id=1), data_json TEXT NOT NULL, updated_at TEXT NOT NULL);
