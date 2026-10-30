-- Memperbarui contoh foto (shots) unit demo yang sudah ada di DB. Data uji, acak dengan seed tetap.
-- Lokal: npx wrangler d1 execute yungroll-test-db --local --file=docs/update-demo-shots.sql
-- Online: ganti --local dengan --remote (dijalankan pemilik).
UPDATE cameras SET data_json=json_set(data_json,'$.shots',json('["photos/hasil-09.jpeg","photos/hasil-24.jpeg","photos/hasil-02.jpeg"]')) WHERE id='a620-silver-01';
UPDATE cameras SET data_json=json_set(data_json,'$.shots',json('["photos/hasil-08.jpeg","photos/hasil-06.jpeg","photos/hasil-05.jpeg"]')) WHERE id='w810-black-01';
UPDATE cameras SET data_json=json_set(data_json,'$.shots',json('["photos/hasil-22.jpeg","photos/hasil-11.jpeg","photos/hasil-21.jpeg"]')) WHERE id='f710-silver-01';
UPDATE cameras SET data_json=json_set(data_json,'$.shots',json('["photos/hasil-14.jpeg","photos/hasil-04.jpeg","photos/hasil-19.jpeg"]')) WHERE id='s200-silver-01';
UPDATE cameras SET data_json=json_set(data_json,'$.shots',json('["photos/hasil-01.jpeg","photos/hasil-16.jpeg","photos/hasil-07.jpeg"]')) WHERE id='a620-silver-02';
UPDATE cameras SET data_json=json_set(data_json,'$.shots',json('["photos/hasil-18.jpeg","photos/hasil-13.jpeg","photos/hasil-10.jpeg"]')) WHERE id='w810-black-02';
UPDATE cameras SET data_json=json_set(data_json,'$.shots',json('["photos/hasil-03.jpeg","photos/hasil-15.jpeg","photos/hasil-17.jpeg"]')) WHERE id='f710-silver-02';
UPDATE cameras SET data_json=json_set(data_json,'$.shots',json('["photos/hasil-20.jpeg","photos/hasil-12.jpeg","photos/hasil-23.jpeg"]')) WHERE id='s200-silver-02';
