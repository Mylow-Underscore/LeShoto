-- Crée la table de stock sans insérer de quantités.
-- product_id correspond à l'identifiant unique du produit dans src/lib/catalog.ts.

CREATE TABLE `Stock` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `product_id` VARCHAR(191) NOT NULL,
  `quantity` INTEGER NOT NULL DEFAULT 0,
  `reserved` INTEGER NOT NULL DEFAULT 0,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL,

  UNIQUE INDEX `Stock_product_id_key` (`product_id`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `Stock`
  ADD CONSTRAINT `Stock_quantity_non_negative` CHECK (`quantity` >= 0),
  ADD CONSTRAINT `Stock_reserved_non_negative` CHECK (`reserved` >= 0),
  ADD CONSTRAINT `Stock_reserved_not_above_quantity` CHECK (`reserved` <= `quantity`);
