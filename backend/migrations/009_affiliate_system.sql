-- Migration 009: Affiliate System (Idempoten)

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS affiliate_enabled BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS affiliate_commission_pct INT NOT NULL DEFAULT 0;

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS affiliate_balance BIGINT NOT NULL DEFAULT 0;

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS affiliate_user_id VARCHAR(64) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS affiliate_commission_amount BIGINT NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS affiliate_links (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id VARCHAR(64) NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  code VARCHAR(64) NOT NULL UNIQUE,
  clicks INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_affiliate_links_user_product UNIQUE (user_id, product_id)
);

CREATE TABLE IF NOT EXISTS affiliate_earnings (
  id VARCHAR(64) PRIMARY KEY,
  order_id VARCHAR(64) NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id VARCHAR(64) NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  affiliate_user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount BIGINT NOT NULL,
  commission_pct INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_affiliate_earnings_order UNIQUE (order_id)
);

CREATE INDEX IF NOT EXISTS idx_affiliate_links_user ON affiliate_links (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_affiliate_earnings_user ON affiliate_earnings (affiliate_user_id, created_at DESC);
