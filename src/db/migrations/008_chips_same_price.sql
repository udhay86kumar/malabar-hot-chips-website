-- All chips sell at the same price as Banana Chips: a 250 g pack for ₹125.
-- (The ready-made banana chips SKU keeps its old code, RM-BANANA-200, so past orders and links still match.)
UPDATE products SET price_paise = 12500 WHERE sku = 'FRESH-JACK-250';
UPDATE products SET unit_label = '250 g pack', price_paise = 12500 WHERE sku = 'RM-BANANA-200';
