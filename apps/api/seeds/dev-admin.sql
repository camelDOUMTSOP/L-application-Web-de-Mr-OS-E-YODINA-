-- DÉVELOPPEMENT LOCAL UNIQUEMENT : crée l'administrateur utilisé avec DEV_ADMIN_EMAIL.
INSERT OR IGNORE INTO admin_users (id, email, display_name, role, is_active, created_at, updated_at)
VALUES ('adm_dev', 'dev-admin@yodina.local', 'Admin local', 'owner', 1, strftime('%Y-%m-%dT%H:%M:%fZ','now'), strftime('%Y-%m-%dT%H:%M:%fZ','now'));
