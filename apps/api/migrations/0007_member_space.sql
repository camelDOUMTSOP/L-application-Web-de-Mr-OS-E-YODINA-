-- Phase 3 : espace membre, contenus, notifications, communauté, représentants locaux.

-- ——— Compte et connexion (sans mot de passe) ———
ALTER TABLE profiles ADD COLUMN display_name TEXT;            -- nom montré aux autres membres, choisi par le membre
ALTER TABLE profiles ADD COLUMN bio TEXT;
ALTER TABLE profiles ADD COLUMN directory_visible INTEGER NOT NULL DEFAULT 0 CHECK (directory_visible IN (0,1));
ALTER TABLE profiles ADD COLUMN share_whatsapp INTEGER NOT NULL DEFAULT 0 CHECK (share_whatsapp IN (0,1));
ALTER TABLE profiles ADD COLUMN rules_accepted_at TEXT;       -- règles de la communauté
ALTER TABLE profiles ADD COLUMN community_blocked INTEGER NOT NULL DEFAULT 0 CHECK (community_blocked IN (0,1));
ALTER TABLE profiles ADD COLUMN notifications_seen_at TEXT;
ALTER TABLE profiles ADD COLUMN last_login_at TEXT;

-- Lien de connexion à usage unique. Le lien contient une signature HMAC : rien d'utilisable n'est stocké ici.
CREATE TABLE member_login_links (
  id         TEXT PRIMARY KEY,
  member_id  TEXT NOT NULL REFERENCES members (id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  used_at    TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX idx_login_links_member ON member_login_links (member_id, created_at);

CREATE TABLE member_sessions (
  token_hash TEXT PRIMARY KEY, -- SHA-256 du jeton du cookie
  member_id  TEXT NOT NULL REFERENCES members (id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX idx_sessions_member ON member_sessions (member_id);

-- ——— Contenus gérés par l'administration ———
CREATE TABLE contents (
  id           TEXT PRIMARY KEY,
  kind         TEXT NOT NULL CHECK (kind IN ('training','event','resource','news')),
  program      TEXT CHECK (program IS NULL OR program IN ('personal_development','business_entrepreneurship','digital_technology')),
  title_fr     TEXT NOT NULL,
  title_en     TEXT,
  body_fr      TEXT NOT NULL,
  body_en      TEXT,
  url          TEXT,
  location     TEXT,
  starts_at    TEXT,
  ends_at      TEXT,
  lessons      TEXT NOT NULL DEFAULT '[]', -- JSON validé par le schéma partagé
  status       TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
  published_at TEXT,
  created_at   TEXT NOT NULL,
  updated_at   TEXT NOT NULL,
  CHECK (kind <> 'event' OR starts_at IS NOT NULL)
);
CREATE INDEX idx_contents_status ON contents (status, kind, published_at DESC);

CREATE TABLE participations (
  member_id  TEXT NOT NULL REFERENCES members (id) ON DELETE CASCADE,
  content_id TEXT NOT NULL REFERENCES contents (id) ON DELETE CASCADE,
  status     TEXT NOT NULL CHECK (status IN ('registered','attended','completed','cancelled')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (member_id, content_id)
);
CREATE INDEX idx_participations_content ON participations (content_id, status);

CREATE TABLE lesson_progress (
  member_id  TEXT NOT NULL REFERENCES members (id) ON DELETE CASCADE,
  content_id TEXT NOT NULL REFERENCES contents (id) ON DELETE CASCADE,
  lesson_id  TEXT NOT NULL,
  done_at    TEXT NOT NULL,
  PRIMARY KEY (member_id, content_id, lesson_id)
);

-- member_id NULL = pour tous les membres. Le texte est traduit par l'interface à partir du code `kind`.
CREATE TABLE notifications (
  id         TEXT PRIMARY KEY,
  member_id  TEXT REFERENCES members (id) ON DELETE CASCADE,
  kind       TEXT NOT NULL,
  content_id TEXT REFERENCES contents (id) ON DELETE CASCADE,
  created_at TEXT NOT NULL
);
CREATE INDEX idx_notifications ON notifications (member_id, created_at DESC);

-- ——— Communication ———
ALTER TABLE contact_messages ADD COLUMN member_id TEXT REFERENCES members (id) ON DELETE SET NULL;
ALTER TABLE contact_messages ADD COLUMN reply TEXT;
ALTER TABLE contact_messages ADD COLUMN replied_at TEXT;
CREATE INDEX idx_contact_member ON contact_messages (member_id, created_at DESC);

CREATE TABLE community_posts (
  id         TEXT PRIMARY KEY,
  member_id  TEXT NOT NULL REFERENCES members (id) ON DELETE CASCADE,
  parent_id  TEXT REFERENCES community_posts (id) ON DELETE CASCADE,
  body       TEXT NOT NULL,
  status     TEXT NOT NULL DEFAULT 'visible' CHECK (status IN ('visible','hidden','deleted')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX idx_posts_threads ON community_posts (parent_id, created_at DESC);

CREATE TABLE community_reports (
  post_id    TEXT NOT NULL REFERENCES community_posts (id) ON DELETE CASCADE,
  member_id  TEXT NOT NULL REFERENCES members (id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  PRIMARY KEY (post_id, member_id)
);

-- ——— Représentants locaux ———
CREATE TABLE representatives (
  member_id   TEXT PRIMARY KEY REFERENCES members (id) ON DELETE CASCADE,
  country     TEXT NOT NULL CHECK (length(country) = 2),
  city        TEXT,
  status      TEXT NOT NULL CHECK (status IN ('active','suspended','ended')),
  starts_on   TEXT NOT NULL,
  ends_on     TEXT NOT NULL,
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL
);

CREATE TABLE representative_reports (
  id           TEXT PRIMARY KEY,
  member_id    TEXT NOT NULL REFERENCES members (id) ON DELETE CASCADE,
  month        TEXT NOT NULL, -- AAAA-MM
  activities   TEXT NOT NULL,
  participants INTEGER NOT NULL CHECK (participants >= 0),
  needs        TEXT,
  reviewed_at  TEXT,
  created_at   TEXT NOT NULL,
  updated_at   TEXT NOT NULL,
  UNIQUE (member_id, month)
);

-- Nouveaux types d'e-mail : la contrainte CHECK oblige à recréer la table ; toutes les lignes sont conservées.
CREATE TABLE email_outbox_new (
  id              TEXT PRIMARY KEY,
  type            TEXT NOT NULL CHECK (type IN ('registration_confirmation','registration_duplicate','marketing_optin','contact_notification','payment_link','payment_receipt','member_login','message_reply')),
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
