-- Distingue les commandes en ligne des ventes enregistrées sur place.
ALTER TABLE `Commande`
  ADD COLUMN `canal` ENUM('en_ligne', 'sur_place') NOT NULL DEFAULT 'en_ligne';

UPDATE `Commande`
SET `canal` = 'sur_place'
WHERE `idempotency_key` LIKE 'onsite:%';

CREATE INDEX `Commande_canal_created_at_idx` ON `Commande` (`canal`, `created_at`);
