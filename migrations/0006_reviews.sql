-- MVC: MODEL — skema dan data database D1.
-- YUNGROLL v10 — Ulasan pembeli yang DIKELOLA ADMIN (bukan kiriman pengunjung): admin menambah, mengubah, menyembunyikan, mengurutkan, dan menghapus.
-- published=1 tampil di beranda (lewat /data.js sebagai window.YR_REVIEWS); position kecil tampil lebih dulu.
CREATE TABLE IF NOT EXISTS reviews (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, stars INTEGER NOT NULL CHECK(stars BETWEEN 1 AND 5),
 body TEXT NOT NULL, product TEXT NOT NULL DEFAULT '',
 published INTEGER NOT NULL DEFAULT 1 CHECK(published IN (0,1)), position INTEGER NOT NULL DEFAULT 0,
 created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_reviews_live ON reviews(published, position, created_at);
