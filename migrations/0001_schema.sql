-- MVC: MODEL — skema dan data database D1.
-- YUNGROLL v10 — D1 SQL schema. Sandbox only, no buyer real payment.
CREATE TABLE IF NOT EXISTS cameras (
 id TEXT PRIMARY KEY, brand TEXT NOT NULL, model TEXT NOT NULL, price INTEGER NOT NULL CHECK(price>=1000),
 status TEXT NOT NULL CHECK(status IN ('Ready','On hold','Sold')),
 published INTEGER NOT NULL DEFAULT 0 CHECK(published IN (0,1)),
 data_json TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_cameras_live ON cameras(published,status,created_at);
CREATE TABLE IF NOT EXISTS orders (
 order_id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK(kind IN ('test','checkout')),
 amount INTEGER NOT NULL, product_id TEXT, product_name TEXT,
 buyer_name TEXT, buyer_phone TEXT, buyer_email TEXT,
 address TEXT, destination_area_id TEXT, shipping INTEGER,
 status TEXT NOT NULL DEFAULT 'pending', receipt_status TEXT NOT NULL DEFAULT 'not_sent',
 receipt_message TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at DESC);
CREATE TABLE IF NOT EXISTS shipping_quotes (
 id TEXT PRIMARY KEY, product_id TEXT NOT NULL, destination_area_id TEXT NOT NULL,
 price INTEGER NOT NULL, service_name TEXT NOT NULL, expires_at INTEGER NOT NULL, used_at INTEGER
);
CREATE TABLE IF NOT EXISTS admin_sessions(id TEXT PRIMARY KEY,csrf TEXT NOT NULL,expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS rate_limits (id TEXT PRIMARY KEY,cnt INTEGER NOT NULL,expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS receipt_attempts (
 id TEXT PRIMARY KEY,order_id TEXT NOT NULL,email TEXT NOT NULL,attempted_at TEXT NOT NULL,
 status TEXT NOT NULL, provider_id TEXT, message TEXT
);
