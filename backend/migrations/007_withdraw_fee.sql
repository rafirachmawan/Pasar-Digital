-- Migration 007: 3% Withdrawal Fee & Platform App Balance Tracking (Idempoten)

ALTER TABLE wallet_transactions
  ADD COLUMN IF NOT EXISTS fee_amount BIGINT NOT NULL DEFAULT 0;

ALTER TABLE wallet_transactions
  ADD COLUMN IF NOT EXISTS net_amount BIGINT NOT NULL DEFAULT 0;
