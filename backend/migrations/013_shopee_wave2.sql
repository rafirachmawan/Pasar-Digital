-- =============================================================================
-- Digimart Wave 2 Shopee Features Migration
-- 1. Push Notifications (push_tokens)
-- 2. Image Attachments in Store Chat & CS Chat
-- 3. Review Photos & Seller Reply
-- 4. Flash Sale / Promo Berbatas Waktu (Pengajuan Toko -> ACC Super Admin)
-- =============================================================================

-- 1. Push notification tokens
CREATE TABLE IF NOT EXISTS push_tokens (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  platform TEXT NOT NULL DEFAULT 'android',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_push_tokens_user_id ON push_tokens(user_id);

-- 2. Image attachments in chat
ALTER TABLE store_messages ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE cs_messages ADD COLUMN IF NOT EXISTS image_url TEXT;

-- 3. Review photos & seller reply
ALTER TABLE product_reviews ADD COLUMN IF NOT EXISTS photo_urls JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE product_reviews ADD COLUMN IF NOT EXISTS seller_reply TEXT;
ALTER TABLE product_reviews ADD COLUMN IF NOT EXISTS seller_replied_at TIMESTAMPTZ;

-- 4. Flash sales (store request -> super admin approval)
CREATE TABLE IF NOT EXISTS flash_sales (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  original_price BIGINT NOT NULL CHECK (original_price > 0),
  flash_price BIGINT NOT NULL CHECK (flash_price > 0),
  quota INTEGER NOT NULL DEFAULT 10 CHECK (quota > 0),
  sold_count INTEGER NOT NULL DEFAULT 0 CHECK (sold_count >= 0),
  duration_hours INTEGER NOT NULL DEFAULT 24 CHECK (duration_hours > 0),
  start_at TIMESTAMPTZ,
  end_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'ENDED')),
  admin_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_flash_sales_status_end ON flash_sales(status, end_at);
CREATE INDEX IF NOT EXISTS idx_flash_sales_store_id ON flash_sales(store_id);
