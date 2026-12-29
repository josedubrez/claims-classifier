-- Localize the display names of the three seeded demo users (shown in the UI).
-- Plain UPDATEs keyed by username: portable across PostgreSQL and H2, and idempotent.
UPDATE users SET display_name = 'Usuario Administrador' WHERE username = 'admin';
UPDATE users SET display_name = 'Usuario Analista' WHERE username = 'analyst';
UPDATE users SET display_name = 'Usuario Visor' WHERE username = 'viewer';
