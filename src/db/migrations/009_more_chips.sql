-- Seven more chips go on sale, ready-made, at the shop's one chips price: 250 g for ₹125, 50 packs each.
INSERT INTO products (shop_id, sku, name, unit_label, price_paise, preparation_type, available_quantity, image_url)
SELECT s.id, v.sku, v.name, '250 g pack', 12500, 'READY_MADE', 50, v.image_url
FROM shops s
CROSS JOIN (VALUES
  ('RM-POTATO-250', 'Potato Chips', '/img/home/potato-chips.webp', 1),
  ('RM-TAPIOCA-250', 'Tapioca Chips', '/img/home/tapioca-chips.webp', 2),
  ('RM-PEPPER-250', 'Kerala Pepper Banana Chips', '/img/home/pepper-chips.webp', 3),
  ('RM-CHILLI-250', 'Chilli Masala Banana Chips', '/img/home/chilli-chips.webp', 4),
  ('RM-SHARKARA-250', 'Sharkara Varatti (Jaggery Banana Chips)', '/img/home/jaggery-chips.webp', 5),
  ('RM-ONION-250', 'Onion Chips', '/img/home/onion-chips.webp', 6),
  ('RM-BITTERGOURD-250', 'Bitter Gourd Chips', '/img/home/bittergourd-chips.webp', 7)
) AS v(sku, name, image_url, ord)
WHERE s.id = (SELECT id FROM shops WHERE name = 'Malabar Hot Chips' ORDER BY id LIMIT 1)
  AND NOT EXISTS (SELECT 1 FROM products p WHERE p.sku = v.sku)
ORDER BY v.ord;
