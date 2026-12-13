-- YODINA — schéma initial (phase 1 : inscriptions + administration)
-- D1 / SQLite. Dates en ISO 8601 UTC (TEXT). Les valeurs énumérées sont des CODES stables.
-- Aucune table de paiement ici : elles seront ajoutées par une migration ultérieure (phase 2).

CREATE TABLE members (
  id                          TEXT PRIMARY KEY,
  member_code                 TEXT NOT NULL UNIQUE,
  full_name                   TEXT NOT NULL CHECK (length(full_name) BETWEEN 2 AND 120),
  email                       TEXT NOT NULL,
  email_normalized            TEXT NOT NULL UNIQUE,
  country                     TEXT NOT NULL CHECK (length(country) = 2),
  city                        TEXT NOT NULL,
  whatsapp_e164               TEXT NOT NULL,
  profession                  TEXT NOT NULL CHECK (profession IN ('student','entrepreneur','trader','private_employee','civil_servant','freelance','teacher','job_seeker','other')),
  profession_other            TEXT,
  interests_other             TEXT,
  motivations_other           TEXT,
  main_objective              TEXT NOT NULL CHECK (main_objective IN ('confidence','better_job','start_business','grow_business','digital_work','finances','network','leadership','inspire_others','better_future')),
  objective_details           TEXT,
  experience_level            TEXT NOT NULL CHECK (experience_level IN ('beginner','intermediate','advanced','expert')),
  weekly_availability         TEXT NOT NULL CHECK (weekly_availability IN ('lt2','h2_5','h5_10','gt10','flexible')),
  twelve_month_goal           TEXT NOT NULL,
  engagement_level            TEXT NOT NULL CHECK (engagement_level IN ('discover','regular','contribute','grow_community')),
  representation_interest     TEXT NOT NULL CHECK (representation_interest IN ('yes_country','yes_city','yes_local_leader','maybe','no')),
  representation_country      TEXT,
  representation_city         TEXT,
  representation_motivation   TEXT,
  representation_experience   TEXT,
  representation_contribution TEXT,
  representation_status       TEXT NOT NULL DEFAULT 'none' CHECK (representation_status IN ('none','interested','under_review','approved','declined')),
  status                      TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','archived')),
  terms_accepted_at           TEXT NOT NULL,
  privacy_accepted_at         TEXT NOT NULL,
  age_confirmed_at            TEXT NOT NULL,
  legal_version               TEXT NOT NULL,
  marketing_consent           INTEGER NOT NULL DEFAULT 0 CHECK (marketing_consent IN (0,1)),
  marketing_consent_at        TEXT,
  marketing_confirmed_at      TEXT,
  marketing_unsubscribed_at   TEXT,
  locale                      TEXT NOT NULL DEFAULT 'fr' CHECK (locale IN ('fr','en')),
  admin_note                  TEXT,
  deleted_at                  TEXT,
  created_at                  TEXT NOT NULL,
  updated_at                  TEXT NOT NULL
);
CREATE INDEX idx_members_created_at ON members (created_at DESC);
CREATE INDEX idx_members_country ON members (country);
CREATE INDEX idx_members_profession ON members (profession);
CREATE INDEX idx_members_status ON members (status);
CREATE INDEX idx_members_representation ON members (representation_status);
CREATE INDEX idx_members_whatsapp ON members (whatsapp_e164);

-- Choix multiples (intérêts, motivations, types de participation) — filtrables et agrégeables.
CREATE TABLE member_choices (
  member_id TEXT NOT NULL REFERENCES members (id) ON DELETE CASCADE,
  category  TEXT NOT NULL CHECK (category IN ('interest','motivation','participation')),
  value     TEXT NOT NULL,
  PRIMARY KEY (member_id, category, value)
);
CREATE INDEX idx_member_choices_value ON member_choices (category, value);

CREATE TABLE services (
  id          TEXT PRIMARY KEY,
  code        TEXT NOT NULL UNIQUE,
  kind        TEXT NOT NULL DEFAULT 'program' CHECK (kind IN ('program','training','event')),
  is_free     INTEGER NOT NULL DEFAULT 1 CHECK (is_free IN (0,1)),
  -- Réservés à la phase 2 (paiements) ; inutilisés en phase 1.
  price_minor INTEGER CHECK (price_minor IS NULL OR price_minor >= 0),
  currency    TEXT,
  status      TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive')),
  sort_order  INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL
);

CREATE TABLE service_translations (
  service_id  TEXT NOT NULL REFERENCES services (id) ON DELETE CASCADE,
  locale      TEXT NOT NULL CHECK (locale IN ('fr','en')),
  name        TEXT NOT NULL,
  description TEXT NOT NULL,
  PRIMARY KEY (service_id, locale)
);

CREATE TABLE member_programs (
  member_id  TEXT NOT NULL REFERENCES members (id) ON DELETE CASCADE,
  service_id TEXT NOT NULL REFERENCES services (id),
  created_at TEXT NOT NULL,
  PRIMARY KEY (member_id, service_id)
);
CREATE INDEX idx_member_programs_service ON member_programs (service_id);

-- Profil de compte d'un membre (inactif en phase 1 ; prépare l'espace membre de la phase 3).
CREATE TABLE profiles (
  id             TEXT PRIMARY KEY,
  member_id      TEXT NOT NULL UNIQUE REFERENCES members (id) ON DELETE CASCADE,
  account_role   TEXT NOT NULL DEFAULT 'member' CHECK (account_role IN ('member','local_representative')),
  account_status TEXT NOT NULL DEFAULT 'inactive' CHECK (account_status IN ('inactive','active','suspended')),
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL
);

CREATE TABLE testimonials (
  id                  TEXT PRIMARY KEY,
  member_id           TEXT REFERENCES members (id) ON DELETE SET NULL,
  display_name        TEXT NOT NULL,
  country             TEXT,
  content             TEXT NOT NULL,
  locale              TEXT NOT NULL CHECK (locale IN ('fr','en')),
  publication_consent INTEGER NOT NULL DEFAULT 0 CHECK (publication_consent IN (0,1)),
  photo_consent       INTEGER NOT NULL DEFAULT 0 CHECK (photo_consent IN (0,1)),
  status              TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','pending','published','rejected')),
  created_at          TEXT NOT NULL,
  updated_at          TEXT NOT NULL,
  -- Une publication exige le consentement explicite de la personne.
  CHECK (status <> 'published' OR publication_consent = 1)
);
CREATE INDEX idx_testimonials_status ON testimonials (status, created_at DESC);

-- Administrateurs autorisés. L'authentification est faite par Cloudflare Access ;
-- l'autorisation (rôle) vient de cette table.
CREATE TABLE admin_users (
  id            TEXT PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE,
  display_name  TEXT,
  role          TEXT NOT NULL CHECK (role IN ('owner','manager','viewer')),
  is_active     INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
  last_login_at TEXT,
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL
);

-- Journal d'audit : en ajout seul (modification et suppression interdites par triggers).
CREATE TABLE audit_logs (
  id            TEXT PRIMARY KEY,
  admin_user_id TEXT REFERENCES admin_users (id),
  actor_email   TEXT NOT NULL,
  action        TEXT NOT NULL,
  entity_type   TEXT NOT NULL,
  entity_id     TEXT,
  metadata      TEXT,
  created_at    TEXT NOT NULL
);
CREATE INDEX idx_audit_created_at ON audit_logs (created_at DESC);
CREATE INDEX idx_audit_entity ON audit_logs (entity_type, entity_id);
CREATE TRIGGER audit_logs_no_update BEFORE UPDATE ON audit_logs BEGIN SELECT RAISE(ABORT, 'audit_logs is append-only'); END;
CREATE TRIGGER audit_logs_no_delete BEFORE DELETE ON audit_logs BEGIN SELECT RAISE(ABORT, 'audit_logs is append-only'); END;

CREATE TABLE contact_messages (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  email      TEXT NOT NULL,
  subject    TEXT NOT NULL,
  message    TEXT NOT NULL,
  locale     TEXT NOT NULL CHECK (locale IN ('fr','en')),
  status     TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','read','replied','archived')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX idx_contact_status ON contact_messages (status, created_at DESC);

-- Boîte d'envoi : l'inscription est enregistrée d'abord, l'email part ensuite (avec reprises).
-- Aucun contenu personnel n'est stocké ici : le message est rendu à l'envoi.
CREATE TABLE email_outbox (
  id              TEXT PRIMARY KEY,
  type            TEXT NOT NULL CHECK (type IN ('registration_confirmation','registration_duplicate','marketing_optin','contact_notification')),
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
CREATE INDEX idx_outbox_due ON email_outbox (status, next_attempt_at);
CREATE INDEX idx_outbox_recent ON email_outbox (to_email, type, created_at);
