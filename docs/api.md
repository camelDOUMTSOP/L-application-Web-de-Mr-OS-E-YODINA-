# API REST

Base : `/api`. JSON uniquement. Erreurs : `{ "error": { "code", "message", "fields?" } }` ; `fields` = codes par champ
(`required`, `too_short`, `too_long`, `invalid_email`, `invalid_phone`, `invalid_country`, `invalid_choice`, `must_accept`, `invalid_value`).
Les écritures exigent un en-tête `Origin` autorisé et `Content-Type: application/json` (≤ 64 Ko).

## Public
| Méthode | Route | Description |
|---|---|---|
| GET | `/api/health` | Sonde |
| GET | `/api/testimonials?locale=fr\|en` | Témoignages **publiés avec consentement** |
| POST | `/api/registrations` | Inscription (Turnstile). `201 {outcome:"created", memberCode, programs}` · `200 {outcome:"duplicate"}` · `400 validation_error` · `403 turnstile_failed` · `429 rate_limited` |
| POST | `/api/contact` | Message de contact (Turnstile) → `201 {ok:true}` |
| POST | `/api/marketing/confirm` · `/unsubscribe` | `{token}` — double opt-in / désinscription |

## Administration (`/api/admin/*`)
Authentification : Cloudflare Access (JWT `Cf-Access-Jwt-Assertion` validé : signature RS256, émetteur, audience, expiration)
puis autorisation par la table `admin_users`. Toute requête non-GET exige `X-Requested-With: yodina-admin`.

| Méthode | Route | Rôle minimal |
|---|---|---|
| GET | `/me`, `/stats`, `/members`, `/members/:id`, `/messages`, `/testimonials` | viewer |
| GET | `/members/export.csv` | manager (journalisé) |
| PATCH | `/members/:id`, `/messages/:id` · POST/PATCH `/testimonials` | manager |
| GET | `/audit` | owner |

Filtres `/members` : `q, country, profession, program, status, representation, from, to, page, pageSize`.
La consultation d'une fiche (`member.view`), les modifications et les exports sont écrits dans `audit_logs`.
