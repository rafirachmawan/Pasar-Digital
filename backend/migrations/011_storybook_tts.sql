-- Migration 011: Interactive Storybook Text Content (with TTS Reader)

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS story_content TEXT;
