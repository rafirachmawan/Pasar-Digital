-- Migration 008: Super Admin Platform App Balance Withdrawals (Midtrans Iris / Payouts)

CREATE TABLE IF NOT EXISTS app_withdraws (
  id VARCHAR(64) PRIMARY KEY,
  amount BIGINT NOT NULL CHECK (amount > 0),
  bank_name VARCHAR(64) NOT NULL,
  account_number VARCHAR(64) NOT NULL,
  account_holder VARCHAR(120) NOT NULL,
  notes TEXT,
  status VARCHAR(32) NOT NULL DEFAULT 'COMPLETED',
  gateway_provider VARCHAR(32) NOT NULL DEFAULT 'MIDTRANS_SANDBOX_SIM',
  gateway_reference VARCHAR(120),
  gateway_response JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_app_withdraws_created ON app_withdraws (created_at DESC);
