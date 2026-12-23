-- Remboursements : un remboursement au plus par paiement. L'argent est rendu depuis le compte SasPay ;
-- cette table en garde la trace (qui, quand, combien, pourquoi).
CREATE TABLE refunds (
  id             TEXT PRIMARY KEY,
  payment_id     TEXT NOT NULL UNIQUE REFERENCES payments (id),
  amount_minor   INTEGER NOT NULL CHECK (amount_minor > 0),
  reason         TEXT NOT NULL,
  admin_user_id  TEXT NOT NULL,
  created_at     TEXT NOT NULL
);
CREATE INDEX idx_webhook_events_outcome ON webhook_events (outcome);
