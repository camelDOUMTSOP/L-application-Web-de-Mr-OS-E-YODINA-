# Sécurité

| Menace | Mesure |
|---|---|
| Robots / abus | Cloudflare Turnstile vérifié **côté serveur** ; Rate Limiting binding par IP+route ; corps limité à 64 Ko |
| Injection SQL | Requêtes préparées (`.bind`) exclusivement ; recherche avec échappement `LIKE` ; testé |
| XSS | React échappe par défaut ; aucun `dangerouslySetInnerHTML` ; CSP stricte (`_headers`) ; emails : tout contenu utilisateur échappé |
| CSRF | API publique sans cookie + contrôle strict de `Origin` ; admin : en-tête `X-Requested-With` + `Origin` |
| Accès admin | Cloudflare Access (SSO/OTP) **et** revalidation du JWT dans le Worker **et** rôle en base ; viewer/manager/owner |
| Traçabilité | `audit_logs` en ajout seul (consultation de fiche, modification, export) ; contenu des notes non recopié |
| Fuite de données | Aucun endpoint public ne liste des membres ; export CSV sans textes libres, neutralisation des formules (`=+-@`) ; pas de PII dans les logs |
| Énumération d'emails | Réponse identique aux doublons ; notification limitée à 1/24 h par adresse |
| Secrets | Secrets Worker (`wrangler secret put`) ; `.dev.vars`/`.env` ignorés par Git ; aucune clé dans le code |
| Contournements dev | `TURNSTILE_BYPASS` et `DEV_ADMIN_EMAIL` **ignorés si `ENVIRONMENT=production`** (testé) |
| Transport | HTTPS obligatoire (Cloudflare), HSTS, en-têtes de sécurité (CSP, nosniff, Referrer-Policy, frame-ancestors none) |
| Consentements | Horodatés + version des textes légaux ; marketing facultatif, séparé, double opt-in, désinscription en 1 clic |
| Données bancaires | Aucune en phase 1 (les paiements passeront par un prestataire conforme PCI DSS en phase 2) |

## Points d'attention avant la mise en production
1. Vérifier que le binding `RATE_LIMITER` est actif (le Worker journalise `rate_limiter_missing` sinon).
2. Vérifier que `ENVIRONMENT=production` dans `wrangler.jsonc` et que `DEV_ADMIN_EMAIL`/`TURNSTILE_BYPASS` ne sont définis nulle part.
3. Application Access couvrant **tout** `admin.<domaine>` (pages **et** `/api`).
4. Relecture juridique des pages Confidentialité / Conditions (versions « projet » aujourd'hui).
5. Politique de conservation : voir `docs/operations.md`.
