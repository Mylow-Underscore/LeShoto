-- Initialise les prix du catalogue : mangas à 7,90 €, coques à 24,90 €.
UPDATE `Stock` SET `price_cents` = 790 WHERE `product_id` LIKE 'manga:%';
UPDATE `Stock` SET `price_cents` = 2490 WHERE `product_id` LIKE 'coque:%';