-- Remove persisted German locale preferences and German-only setting variants.
-- Existing accounts are moved to the Persian default; their other data is unchanged.
UPDATE `User`
SET `locale` = 'fa'
WHERE `locale` = 'de';

UPDATE `Customer`
SET `locale` = 'fa'
WHERE `locale` = 'de';

-- German-only email, order-form and billing settings are no longer used.
DELETE FROM `Setting`
WHERE RIGHT(`key`, 3) = '_de';
