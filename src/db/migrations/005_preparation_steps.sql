-- Kitchen steps inside PREPARING, recorded by the shopkeeper. The customer's preparation animation
-- follows these real steps; nothing advances on a timer.
ALTER TABLE order_items
  ADD COLUMN preparation_step TEXT CHECK (preparation_step IN ('SLICING','FRYING','SEASONING')),
  ADD COLUMN preparation_started_at TIMESTAMPTZ,
  ADD COLUMN preparation_step_at TIMESTAMPTZ;

-- Fresh Banana Chips in a 100 g pack (₹50, about 15 minutes to prepare).
INSERT INTO products (shop_id, sku, name, unit_label, price_paise, preparation_type, available_quantity, image_url)
SELECT s.id, 'FRESH-BANANA-100', 'Fresh Banana Chips', '100 g pack', 5000, 'FRESH', 40, '/img/products/fresh-banana-chips.svg'
FROM shops s
WHERE s.name = 'Malabar Hot Chips'
  AND NOT EXISTS (SELECT 1 FROM products WHERE sku = 'FRESH-BANANA-100')
ORDER BY s.id
LIMIT 1;
