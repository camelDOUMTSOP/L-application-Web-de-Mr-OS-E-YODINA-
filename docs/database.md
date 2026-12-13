# Base de données (Cloudflare D1 / SQLite)

Migrations versionnées : `apps/api/migrations/` (`wrangler d1 migrations apply`). Dates en ISO 8601 UTC.
Clés étrangères actives. Les énumérations sont des **codes** protégés par `CHECK`.

| Table | Rôle |
|---|---|
| `members` | Inscription complète (identité, profil, motivations, objectifs, représentation, consentements horodatés + version légale) |
| `member_choices` | Choix multiples : intérêts, motivations, types de participation (filtrables/agrégeables) |
| `services`, `service_translations` | Programmes d'accompagnement (3 gratuits semés par migration), traductions FR/EN |
| `member_programs` | Accompagnements choisis par membre |
| `profiles` | Compte membre (inactif en phase 1 — prépare la phase 3) |
| `testimonials` | Témoignages ; **publication impossible sans consentement** (contrainte `CHECK`) |
| `admin_users` | Administrateurs autorisés + rôle (`owner`/`manager`/`viewer`) |
| `audit_logs` | Journal d'audit **en ajout seul** (triggers interdisant UPDATE/DELETE) |
| `contact_messages` | Messages du formulaire de contact |
| `email_outbox` | Emails à envoyer / envoyés (sans contenu personnel : rendu à l'envoi) |

Index : `members(created_at, country, profession, status, representation_status, whatsapp_e164)`, `email_normalized` unique,
`member_choices(category, value)`, `member_programs(service_id)`, `audit_logs(created_at, entity)`, `email_outbox(status, next_attempt_at)`.

## Statuts
- `members.status` : `pending` → `approved` / `rejected` / `archived`.
- `members.representation_status` : `none`, `interested` (réponse positive à l'inscription), `under_review`, `approved`, `declined`.
  **Jamais automatique** : la désignation d'un représentant est une décision de l'administration.

## Ajouter une migration
Créer `apps/api/migrations/000N_description.sql` (jamais modifier une migration déjà appliquée), puis
`npm run db:migrate:local` / `db:migrate:remote -w @yodina/api`. Les tables de paiement (phase 2) seront ajoutées ainsi.
