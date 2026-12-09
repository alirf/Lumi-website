-- New accounts default to Persian. Existing account preferences are preserved.
ALTER TABLE `User` ALTER COLUMN `locale` SET DEFAULT 'fa';
ALTER TABLE `Customer` ALTER COLUMN `locale` SET DEFAULT 'fa';
