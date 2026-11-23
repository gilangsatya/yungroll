-- MVC: MODEL — skema dan data database D1.
-- YUNGROLL v10 — Akun pengunjung OPSIONAL (login Google). Checkout tetap bisa tanpa login; tidak ada password yang disimpan.
-- visitors: satu baris per akun Google (google_sub unik). visitor_sessions: sesi login pengunjung (terpisah dari admin_sessions).
-- orders.visitor_id: kolom opsional penaut pesanan ke akun; NULL untuk pembeli tanpa login (relasi logis, tanpa FOREIGN KEY seperti tabel lain).
CREATE TABLE IF NOT EXISTS visitors (
 id TEXT PRIMARY KEY, google_sub TEXT NOT NULL UNIQUE, email TEXT NOT NULL, name TEXT NOT NULL,
 created_at TEXT NOT NULL, last_login_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS visitor_sessions (id TEXT PRIMARY KEY, visitor_id TEXT NOT NULL, csrf TEXT NOT NULL, expires_at INTEGER NOT NULL);
ALTER TABLE orders ADD COLUMN visitor_id TEXT;
CREATE INDEX IF NOT EXISTS idx_orders_visitor ON orders(visitor_id, created_at DESC);
