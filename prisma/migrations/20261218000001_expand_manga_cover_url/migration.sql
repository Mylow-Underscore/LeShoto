-- Les URL présignées peuvent dépasser 191 caractères.
ALTER TABLE `Manga`
  MODIFY `cover_url` TEXT NULL;
