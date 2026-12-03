-- Sauvegarder la base avant d'appliquer cette migration.
-- Les prix et totaux sont convertis en centimes ; les valeurs non numériques deviennent 0.

UPDATE `Fiche_Client`
SET
  `Points Fidélités` = CASE WHEN TRIM(COALESCE(`Points Fidélités`, '')) REGEXP '^[0-9]+$' THEN CAST(TRIM(`Points Fidélités`) AS UNSIGNED) ELSE 0 END,
  `Bonus Acquis` = CASE WHEN TRIM(COALESCE(`Bonus Acquis`, '')) REGEXP '^[0-9]+$' THEN CAST(TRIM(`Bonus Acquis`) AS UNSIGNED) ELSE 0 END,
  `Achats` = CASE WHEN TRIM(COALESCE(`Achats`, '')) REGEXP '^[0-9]+$' THEN CAST(TRIM(`Achats`) AS UNSIGNED) ELSE 0 END;

UPDATE `Panier`
SET `prix` = CASE
  WHEN TRIM(COALESCE(`prix`, '')) REGEXP '^[0-9]+([.,][0-9]{1,2})?€?$'
  THEN ROUND(CAST(REPLACE(REPLACE(TRIM(`prix`), '€', ''), ',', '.') AS DECIMAL(12, 2)) * 100)
  ELSE 0
END;

UPDATE `Commande`
SET `total` = CASE
  WHEN TRIM(COALESCE(`total`, '')) REGEXP '^[0-9]+([.,][0-9]{1,2})?€?$'
  THEN ROUND(CAST(REPLACE(REPLACE(TRIM(`total`), '€', ''), ',', '.') AS DECIMAL(12, 2)) * 100)
  ELSE 0
END;

UPDATE `CommandeLigne`
SET `prix` = CASE
  WHEN TRIM(COALESCE(`prix`, '')) REGEXP '^[0-9]+([.,][0-9]{1,2})?€?$'
  THEN ROUND(CAST(REPLACE(REPLACE(TRIM(`prix`), '€', ''), ',', '.') AS DECIMAL(12, 2)) * 100)
  ELSE 0
END;

UPDATE `Commande`
SET `statut` = 'en_attente'
WHERE `statut` NOT IN ('en_attente', 'confirmee', 'en_preparation', 'prete', 'recuperee', 'annulee');

ALTER TABLE `Fiche_Client`
  MODIFY `Points Fidélités` INT NOT NULL DEFAULT 0,
  MODIFY `Bonus Acquis` INT NOT NULL DEFAULT 0,
  MODIFY `Achats` INT NOT NULL DEFAULT 0;

ALTER TABLE `Panier` MODIFY `prix` INT NOT NULL;
ALTER TABLE `Commande`
  MODIFY `total` INT NOT NULL,
  MODIFY `statut` ENUM('en_attente', 'confirmee', 'en_preparation', 'prete', 'recuperee', 'annulee') NOT NULL DEFAULT 'en_attente',
  ADD COLUMN `idempotency_key` VARCHAR(191) NULL,
  ADD UNIQUE INDEX `Commande_idempotency_key_key` (`idempotency_key`);
ALTER TABLE `CommandeLigne` MODIFY `prix` INT NOT NULL;

CREATE INDEX `Panier_client_code_idx` ON `Panier` (`client_code`);
CREATE INDEX `Commande_client_code_created_at_idx` ON `Commande` (`client_code`, `created_at`);
CREATE INDEX `Logs_Points_Fidelite_client_code_created_at_idx` ON `Logs_Points_Fidelite` (`client_code`, `created_at`);

ALTER TABLE `CommandeLigne` DROP FOREIGN KEY `CommandeLigne_commande_id_fkey`;
ALTER TABLE `CommandeLigne`
  ADD CONSTRAINT `CommandeLigne_commande_id_fkey`
  FOREIGN KEY (`commande_id`) REFERENCES `Commande` (`id`)
  ON DELETE CASCADE ON UPDATE CASCADE;
