-- Phase 2 : paiement (prestataire SasPay). Codes stables uniquement, aucun libellé traduit.
-- Paiement désactivé par défaut : `offers.enabled = 0` tant que le responsable de YODINA n'a pas activé.

CREATE TABLE offers (
  code          TEXT PRIMARY KEY,                       -- 'membership' | 'distributor'
  kind          TEXT NOT NULL CHECK (kind IN ('membership', 'distributor')),
  amount_minor  INTEGER CHECK (amount_minor IS NULL OR amount_minor >= 0), -- NULL tant que le prix n'est pas fixé
  currency      TEXT CHECK (currency IS NULL OR currency IN ('USD', 'CDF', 'XOF', 'XAF', 'EUR')),
  enabled       INTEGER NOT NULL DEFAULT 0 CHECK (enabled IN (0, 1)),
  updated_at    TEXT NOT NULL
);

INSERT INTO offers (code, kind, amount_minor, currency, enabled, updated_at) VALUES
  ('membership',  'membership',  NULL, NULL, 0, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('distributor', 'distributor', NULL, NULL, 0, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));

CREATE TABLE orders (
  id                TEXT PRIMARY KEY,
  member_id         TEXT REFERENCES members (id),
  offer_code        TEXT NOT NULL REFERENCES offers (code),
  amount_minor      INTEGER NOT NULL CHECK (amount_minor >= 0),
  currency          TEXT NOT NULL CHECK (currency IN ('USD', 'CDF', 'XOF', 'XAF', 'EUR')),
  status            TEXT NOT NULL CHECK (status IN ('PENDING', 'PAID', 'FAILED', 'CANCELLED')),
  provider_ref      TEXT UNIQUE,                        -- référence de la session/du lien chez SasPay
  created_at        TEXT NOT NULL,
  updated_at        TEXT NOT NULL
);
CREATE INDEX idx_orders_member ON orders (member_id);
CREATE INDEX idx_orders_status ON orders (status, created_at DESC);

CREATE TABLE payments (
  id                 TEXT PRIMARY KEY,
  order_id           TEXT NOT NULL REFERENCES orders (id),
  provider_txn_id    TEXT NOT NULL UNIQUE,              -- identifiant de transaction SasPay
  status             TEXT NOT NULL CHECK (status IN ('PENDING', 'SUCCESS', 'FAILED', 'CANCELLED')),
  charged_minor      INTEGER NOT NULL CHECK (charged_minor >= 0),  -- ce que le client débourse (frais inclus)
  net_minor          INTEGER NOT NULL CHECK (net_minor >= 0),      -- ce que YODINA reçoit
  fee_minor          INTEGER NOT NULL CHECK (fee_minor >= 0),
  currency           TEXT NOT NULL,
  country            TEXT CHECK (country IS NULL OR length(country) = 2),
  network            TEXT,
  receipt_number     TEXT UNIQUE,                       -- numéro de reçu, attribué une seule fois au succès
  verified_at        TEXT,                              -- date de la revérification auprès de SasPay
  created_at         TEXT NOT NULL,
  updated_at         TEXT NOT NULL
);
CREATE INDEX idx_payments_order ON payments (order_id);

-- Journal des notifications reçues. Clé d'unicité = empêche le traitement en double.
CREATE TABLE webhook_events (
  id             TEXT PRIMARY KEY,
  dedupe_key     TEXT NOT NULL UNIQUE,                  -- événement + identifiant de transaction + statut
  event_type     TEXT NOT NULL,
  provider_txn_id TEXT,
  outcome        TEXT NOT NULL CHECK (outcome IN ('received', 'verified', 'ignored', 'verification_pending', 'rejected')),
  received_at    TEXT NOT NULL
);
CREATE INDEX idx_webhook_events_txn ON webhook_events (provider_txn_id);
