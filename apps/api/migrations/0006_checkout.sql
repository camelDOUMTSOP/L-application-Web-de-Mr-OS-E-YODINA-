-- Paiement du mandat de représentant : page de paiement SasPay, lien envoyé au candidat accepté, reçu.
ALTER TABLE orders ADD COLUMN checkout_url TEXT;
-- Prix total du mandat au moment de la 1re tranche : un changement de prix ne modifie pas un mandat déjà commencé.
ALTER TABLE orders ADD COLUMN total_minor INTEGER;
ALTER TABLE orders ADD COLUMN terms_accepted_at TEXT;
-- Une seule commande en attente par tranche : un double clic ne peut pas créer deux paiements.
CREATE UNIQUE INDEX idx_orders_one_pending ON orders (member_id, offer_code, installment) WHERE status = 'PENDING';

-- Deux nouveaux types d'e-mail. La contrainte CHECK oblige à recréer la table ; toutes les lignes sont conservées.
CREATE TABLE email_outbox_new (
  id              TEXT PRIMARY KEY,
  type            TEXT NOT NULL CHECK (type IN ('registration_confirmation','registration_duplicate','marketing_optin','contact_notification','payment_link','payment_receipt')),
  to_email        TEXT NOT NULL,
  member_id       TEXT REFERENCES members (id) ON DELETE CASCADE,
  ref_id          TEXT,
  locale          TEXT NOT NULL CHECK (locale IN ('fr','en')),
  status          TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','sent','failed')),
  attempts        INTEGER NOT NULL DEFAULT 0,
  next_attempt_at TEXT NOT NULL,
  last_error      TEXT,
  created_at      TEXT NOT NULL,
  sent_at         TEXT
);
INSERT INTO email_outbox_new (id, type, to_email, member_id, ref_id, locale, status, attempts, next_attempt_at, last_error, created_at, sent_at)
  SELECT id, type, to_email, member_id, ref_id, locale, status, attempts, next_attempt_at, last_error, created_at, sent_at FROM email_outbox;
DROP TABLE email_outbox;
ALTER TABLE email_outbox_new RENAME TO email_outbox;
CREATE INDEX idx_outbox_due ON email_outbox (status, next_attempt_at);
CREATE INDEX idx_outbox_recent ON email_outbox (to_email, type, created_at);
