-- Ajoute les informations de couverture sans modifier les données existantes.
ALTER TABLE `Manga`
  ADD COLUMN `cover_key` VARCHAR(191) NULL,
  ADD COLUMN `cover_url` VARCHAR(191) NULL,
  ADD COLUMN `cover_source` VARCHAR(191) NULL,
  ADD COLUMN `cover_status` VARCHAR(191) NOT NULL DEFAULT 'pending',
  ADD COLUMN `cover_checked_at` DATETIME(3) NULL;
