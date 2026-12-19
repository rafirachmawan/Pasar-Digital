-- Migration 010: Product Discount / Strikethrough Original Price (Lynk.id style)

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS original_price BIGINT;
