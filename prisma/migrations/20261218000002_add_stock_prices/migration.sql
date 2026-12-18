-- Ajoute le prix par variante de stock, sans le définir pour les anciennes lignes.
ALTER TABLE `Stock`
  ADD COLUMN `price_cents` INTEGER NOT NULL DEFAULT 0;
