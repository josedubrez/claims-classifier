-- Nullable: claims created before authentication existed have no creator.
ALTER TABLE claims ADD COLUMN created_by VARCHAR(50);
