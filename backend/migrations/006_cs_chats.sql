-- Migration 006: Customer Service (CS) Chat between Stores/Users and Super Admin

CREATE TABLE IF NOT EXISTS cs_messages (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  store_id VARCHAR(64) REFERENCES stores(id) ON DELETE SET NULL,
  sender_role VARCHAR(16) NOT NULL,
  message TEXT NOT NULL,
  is_read_by_admin BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cs_messages_user_created ON cs_messages (user_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_cs_messages_unread ON cs_messages (is_read_by_admin, created_at DESC);
