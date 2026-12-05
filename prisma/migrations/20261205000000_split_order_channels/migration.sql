-- Sauvegarder la base avant d'appliquer cette migration.
-- Commande devient CommandeEnLigne ; les ventes sur place sont déplacées dans CommandeSurPlace.

ALTER TABLE `CommandeLigne` DROP FOREIGN KEY `CommandeLigne_commande_id_fkey`;
RENAME TABLE `Commande` TO `CommandeEnLigne`;

CREATE TABLE `CommandeSurPlace` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `client_code` VARCHAR(191) NOT NULL,
  `client_nom` VARCHAR(191) NOT NULL,
  `client_email` VARCHAR(191) NULL,
  `client_tel` VARCHAR(191) NULL,
  `total` INTEGER NOT NULL,
  `statut` ENUM('en_attente', 'confirmee', 'en_preparation', 'prete', 'recuperee', 'annulee') NOT NULL DEFAULT 'recuperee',
  `note_globale` VARCHAR(191) NULL,
  `idempotency_key` VARCHAR(191) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL,
  UNIQUE INDEX `CommandeSurPlace_idempotency_key_key` (`idempotency_key`),
  INDEX `CommandeSurPlace_client_code_created_at_idx` (`client_code`, `created_at`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO `CommandeSurPlace` (
  `id`, `client_code`, `client_nom`, `client_email`, `client_tel`, `total`,
  `statut`, `note_globale`, `idempotency_key`, `created_at`, `updated_at`
)
SELECT
  `id`, `client_code`, `client_nom`, `client_email`, `client_tel`, `total`,
  `statut`, `note_globale`, `idempotency_key`, `created_at`, `updated_at`
FROM `CommandeEnLigne`
WHERE `canal` = 'sur_place';

DELETE FROM `CommandeEnLigne`
WHERE `canal` = 'sur_place';

ALTER TABLE `CommandeEnLigne`
  DROP INDEX `Commande_canal_created_at_idx`,
  DROP COLUMN `canal`;

ALTER TABLE `CommandeSurPlace`
  ADD CONSTRAINT `CommandeSurPlace_client_code_fkey`
  FOREIGN KEY (`client_code`) REFERENCES `Fiche_Client` (`Code Référence`)
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `CommandeLigne`
  ADD CONSTRAINT `CommandeLigne_commande_id_fkey`
  FOREIGN KEY (`commande_id`) REFERENCES `CommandeEnLigne` (`id`)
  ON DELETE CASCADE ON UPDATE CASCADE;
