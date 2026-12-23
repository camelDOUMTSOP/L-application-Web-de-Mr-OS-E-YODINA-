-- La seule offre payante est le mandat de représentant officiel (décision du client) : elle remplace « distributor ».
-- La table est recréée car la contrainte CHECK sur `kind` ne peut pas être modifiée. Aucune commande n'existe à ce stade.
PRAGMA defer_foreign_keys = ON;

CREATE TABLE offers_new (
  code          TEXT PRIMARY KEY,                       -- 'membership' | 'representative'
  kind          TEXT NOT NULL CHECK (kind IN ('membership', 'representative')),
  amount_minor  INTEGER CHECK (amount_minor IS NULL OR amount_minor >= 0), -- prix TOTAL, payé en deux tranches
  currency      TEXT CHECK (currency IS NULL OR currency IN ('USD', 'CDF', 'XOF', 'XAF', 'EUR')),
  enabled       INTEGER NOT NULL DEFAULT 0 CHECK (enabled IN (0, 1)),
  updated_at    TEXT NOT NULL
);
INSERT INTO offers_new (code, kind, amount_minor, currency, enabled, updated_at) VALUES
  ('membership',     'membership',     NULL,  NULL,  0, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('representative', 'representative', 15000, 'USD', 0, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));
DROP TABLE offers;
ALTER TABLE offers_new RENAME TO offers;

-- Tranche payée par la commande : 1re ou 2e.
ALTER TABLE orders ADD COLUMN installment INTEGER NOT NULL DEFAULT 1 CHECK (installment IN (1, 2));
