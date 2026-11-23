-- Publikasikan unit demo di DB online agar katalog tidak kosong.
-- Jalankan: npx wrangler d1 execute yungroll-test-db --remote --file=docs/publish-demo-units.sql
-- Dua unit Fujifilm dilewati karena fotonya masih berbingkai abu (ganti foto lewat admin dulu).
-- Ini data demo, bukan stok nyata.
UPDATE cameras
SET published = 1,
    data_json = json_set(data_json, '$.published', json('true'))
WHERE id IN ('a620-silver-01','w810-black-01','s200-silver-01','a620-silver-02','w810-black-02','s200-silver-02');
