-- MVC: MODEL — skema dan data database D1.
-- YUNGROLL v10 — Foto pada ulasan pembeli (opsional): jalur foto di R2 (uploads/<uuid>.jpg|png|webp) atau kosong bila tanpa foto.
ALTER TABLE reviews ADD COLUMN photo TEXT NOT NULL DEFAULT '';
