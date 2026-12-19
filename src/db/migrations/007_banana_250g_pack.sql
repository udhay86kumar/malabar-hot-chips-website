-- Fresh Banana Chips are now sold as a 250 g pack for ₹125 (the same ₹50 per 100 g rate).
-- The 100 g pack comes off sale. It stays in the table, inactive, because past orders refer to it.
INSERT INTO products (shop_id, sku, name, unit_label, price_paise, preparation_type, available_quantity, image_url)
SELECT s.id, 'FRESH-BANANA-250', 'Fresh Banana Chips', '250 g pack', 12500, 'FRESH', 20, '/img/products/fresh-banana-chips.svg'
FROM shops s
WHERE s.name = 'Malabar Hot Chips'
  AND NOT EXISTS (SELECT 1 FROM products WHERE sku = 'FRESH-BANANA-250')
ORDER BY s.id
LIMIT 1;

UPDATE products SET unit_label = '250 g pack', price_paise = 12500, active = TRUE
WHERE sku = 'FRESH-BANANA-250';

UPDATE products SET active = FALSE WHERE sku = 'FRESH-BANANA-100';
