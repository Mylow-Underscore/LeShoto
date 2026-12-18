-- Crée les tables descriptives reliées à Stock sans modifier les quantités.
CREATE TABLE `Manga` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `stock_id` INTEGER NOT NULL,
  `title` VARCHAR(191) NOT NULL,
  `tome` INTEGER NOT NULL,
  `publisher` VARCHAR(191) NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `Manga_stock_id_key` (`stock_id`),
  UNIQUE INDEX `Manga_publisher_title_tome_key` (`publisher`, `title`, `tome`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `Coque` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `stock_id` INTEGER NOT NULL,
  `brand` VARCHAR(191) NOT NULL,
  `model` VARCHAR(191) NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `Coque_stock_id_key` (`stock_id`),
  UNIQUE INDEX `Coque_brand_model_key` (`brand`, `model`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT IGNORE INTO `Manga` (`stock_id`, `title`, `tome`, `publisher`)
SELECT
  `id`,
  SUBSTRING_INDEX(SUBSTRING_INDEX(`product_id`, ':', 3), ':', -1),
  CAST(SUBSTRING_INDEX(`product_id`, ':', -1) AS UNSIGNED),
  SUBSTRING_INDEX(SUBSTRING_INDEX(`product_id`, ':', 2), ':', -1)
FROM `Stock`
WHERE `product_id` LIKE 'manga:%';

INSERT IGNORE INTO `Coque` (`stock_id`, `brand`, `model`)
SELECT
  `id`,
  SUBSTRING_INDEX(SUBSTRING_INDEX(`product_id`, ':', 2), ':', -1),
  SUBSTRING_INDEX(`product_id`, ':', -1)
FROM `Stock`
WHERE `product_id` LIKE 'coque:%';

ALTER TABLE `Manga`
  ADD CONSTRAINT `Manga_stock_id_fkey`
  FOREIGN KEY (`stock_id`) REFERENCES `Stock` (`id`)
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `Coque`
  ADD CONSTRAINT `Coque_stock_id_fkey`
  FOREIGN KEY (`stock_id`) REFERENCES `Stock` (`id`)
  ON DELETE CASCADE ON UPDATE CASCADE;
