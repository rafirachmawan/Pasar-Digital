-- Add Storybook as a dedicated product category (separate from file format)
INSERT INTO categories (id, name)
VALUES ('storybook', 'Storybook')
ON CONFLICT (id) DO NOTHING;

-- Migrate existing STORYBOOK file_format products to category 'storybook' and format 'PDF'
UPDATE products
SET category_id = 'storybook',
    file_format = 'PDF'
WHERE UPPER(file_format) = 'STORYBOOK';
