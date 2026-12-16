-- Migration 004: Midtrans Checkout Group, Gateway Fee & QRIS/VA Metadata (Idempoten)

ALTER TABLE orders ADD COLUMN IF NOT EXISTS checkout_group_id TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS gateway_fee BIGINT NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS qr_image_url TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS bank_code TEXT;

CREATE INDEX IF NOT EXISTS idx_orders_checkout_group ON orders (checkout_group_id);
