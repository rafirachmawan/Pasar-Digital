-- Migration 005: Order Disputes & Refund Center (Idempoten)

CREATE TABLE IF NOT EXISTS order_disputes (
  id VARCHAR(64) PRIMARY KEY,
  order_id VARCHAR(64) NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  buyer_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  store_id VARCHAR(64) NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  reason VARCHAR(120) NOT NULL,
  description TEXT NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'OPEN',
  admin_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ,
  CONSTRAINT uq_order_disputes_order UNIQUE (order_id)
);

CREATE INDEX IF NOT EXISTS idx_order_disputes_status ON order_disputes (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_disputes_buyer ON order_disputes (buyer_id, created_at DESC);
