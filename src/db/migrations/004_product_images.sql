-- Product thumbnails shown in the storefront, order cards and shopkeeper dashboard.
ALTER TABLE products ADD COLUMN image_url TEXT;

UPDATE products SET image_url = CASE sku
  WHEN 'FRESH-BANANA-250' THEN '/img/products/fresh-banana-chips.svg'
  WHEN 'FRESH-JACK-250'   THEN '/img/products/fresh-jackfruit-chips.svg'
  WHEN 'RM-BANANA-200'    THEN '/img/products/ready-banana-chips.svg'
  WHEN 'KS-MIXTURE'       THEN '/img/products/kerala-mixture.svg'
END
WHERE image_url IS NULL;
