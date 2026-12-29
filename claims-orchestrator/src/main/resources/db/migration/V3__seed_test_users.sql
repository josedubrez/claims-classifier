-- TEST-ONLY SEED USERS. These credentials are public (see the README/spec) and must NEVER be
-- used in a real environment: remove or rotate them before any non-demo deployment.
-- Passwords are stored as BCrypt (cost 10) hashes:
--   admin   / Admin123!   (ADMIN)
--   analyst / Analyst123! (ANALYST)
--   viewer  / Viewer123!  (VIEWER)
INSERT INTO users (username, password_hash, display_name, enabled) VALUES
    ('admin',   '$2a$10$mTXoUpm6ec8sVoLN66miNerMBbKC4SilbnIaMvAvpZ1Wtu3o7im8q', 'Admin User',   TRUE),
    ('analyst', '$2a$10$ugFhDl1IVA3PMroD9F2rKOy874etHmaEsv/Xw9iupS1nUq9rDu.gG', 'Analyst User', TRUE),
    ('viewer',  '$2a$10$6r25w9rMRwFVl45vPqQqf.xjX2DZSM.UDyo/M.bswxFm3RsRYOyLC', 'Viewer User',  TRUE);

INSERT INTO user_roles (username, role) VALUES
    ('admin',   'ADMIN'),
    ('analyst', 'ANALYST'),
    ('viewer',  'VIEWER');
