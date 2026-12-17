# Déploiement de TEST (sans nom de domaine)

Adresses gratuites Cloudflare :
- site : `https://l-application-web-de-mr-os-e-yodina.lecoindevcamel.workers.dev` (Worker `l-application-web-de-mr-os-e-yodina`)
- API : Worker `yodina-api`, joint par le site en interne (liaison de service) sur `/api/*`.

Administration : `https://yodina-admin.lecoindevcamel.workers.dev`, protégée par Cloudflare Access (équipe `autumn-cake-6508`,
connexion par code envoyé par e-mail). Le déploiement complet (domaine, Resend) reste décrit dans `deployment.md`.

## Comment le site se met à jour (automatique)
**Chaque push sur la branche `claude/eager-planck-hf895n` met le site et l'API en ligne**, via GitHub Actions
(`.github/workflows/deploy.yml`, workflow « Deploy test ») :
1. `npm ci` puis `npm run build` (site pré-rendu FR/EN + admin) ;
2. `npx wrangler deploy` : Worker du site (racine du dépôt, `wrangler.jsonc`) ;
3. migrations D1 distantes, puis déploiement de l'API avec `PUBLIC_SITE_URL` / `ADMIN_SITE_URL` = adresse du site ;
3 bis. Administration : Worker `yodina-admin` (`apps/admin/worker`, `apps/admin/wrangler.jsonc`), déployé après l'API.
   Le fichier `apps/admin/wrangler.bootstrap.jsonc` est appliqué d'abord, sans fichiers statiques (Cloudflare refuse la création
   directe d'un Worker avec fichiers statiques).
4. **vérification du site en ligne** : `/api/health` via le site (200), envoi vide sur `/api/contact` refusé par la
   validation (400, prouve le relais et le contrôle d'origine sans rien écrire), page `/fr/` (200).
   Si un contrôle échoue, le workflow passe au rouge.

Relance manuelle : GitHub → *Actions* → *Deploy test* → *Run workflow*.

Secrets GitHub requis (*Settings › Secrets and variables › Actions*), déjà en place :
- `CLOUDFLARE_ACCOUNT_ID` ;
- `CLOUDFLARE_API_TOKEN` : jeton Cloudflare avec *Workers : Modifier* et *D1 : Modifier* ;
- `TURNSTILE_SECRET_KEY` : clé secrète Turnstile, enregistrée côté serveur à chaque déploiement (jamais écrite dans le dépôt).
  La clé de site (publique) est dans le workflow, variable `VITE_TURNSTILE_SITE_KEY`.

Ajouter un administrateur : *Actions* → *Ajouter un administrateur* → *Run workflow* (adresse e-mail et rôle). L'adresse n'est
jamais écrite dans le dépôt. Il faut aussi l'ajouter à la politique « Administrateurs YODINA » dans Zero Trust.

L'identifiant de la base D1 est lu dans le compte à chaque exécution : il n'est jamais écrit dans le dépôt
(`apps/api/wrangler.jsonc` garde `REPLACE_WITH_D1_DATABASE_ID`).

Pourquoi pas le build Git de Cloudflare ni l'envoi depuis une session Claude : le build Git ne se déclenchait pas
sur les pushes, et l'envoi des fichiers depuis l'environnement de la session est refusé par son proxy (401).

## Architecture
- **Site** : `wrangler.jsonc` à la racine. Sert `apps/web/dist` et relaie `/api/*` vers l'API (`apps/web/worker/index.ts`).
- **Relais par liaison de service** (`services: [{ binding: "API", service: "yodina-api" }]`). Cloudflare refuse
  qu'un Worker appelle un autre Worker du même compte par son adresse `workers.dev` (erreur 1042) : c'est ce qui faisait
  échouer l'inscription et le contact avec le message « Un problème est survenu ». La liaison passe en interne et
  conserve les en-têtes (`Origin`, `CF-Connecting-IP`). `API_ORIGIN` n'est qu'un repli hors Cloudflare.
- **Contrôle d'origine** : l'API refuse toute écriture dont l'`Origin` n'est pas `PUBLIC_SITE_URL` ou `ADMIN_SITE_URL`
  (`apps/api/src/middleware/security.ts`) ; le workflow fixe ces deux valeurs à l'adresse du site.

## Ce qui fonctionne / ne fonctionne pas dans cette version de test
| Élément | État |
|---|---|
| Site FR/EN, inscription, contact, base D1 | ✅ (vérifié à chaque déploiement) |
| Anti-robot Turnstile | ✅ clé réelle (widget `YODINA Inscription`, hôte du site de test) |
| Emails (confirmation, double opt-in) | ⚠️ pas de clé Resend : les inscriptions sont enregistrées, les emails restent en file d'attente |
| Administration (`apps/admin`) | ✅ en ligne, protégée par Cloudflare Access (code par e-mail, administrateurs listés dans la politique) |
| Limitation de débit | ✅ par IP (en-tête `CF-Connecting-IP` transmis par la liaison) |

## Vérifier à la main
1. `https://<site>/api/health` → `{"ok":true}`.
2. Inscription test sur `/fr/join` → page de confirmation avec un code `YOD-XXXXXXXX`.
3. Dérouler `docs/recette.md` (FR/EN, mobile, contact).

## Tester localement le site et l'API ensemble
```bash
cp apps/api/.dev.vars.example apps/api/.dev.vars   # puis PUBLIC_SITE_URL=http://localhost:8799
npm run db:migrate:local
npm run build -w @yodina/web
npx wrangler dev -c wrangler.jsonc -c apps/api/wrangler.jsonc --port 8799 --persist-to apps/api/.wrangler/state
```

## Envoyer au client
L'adresse du site + `docs/recette.md`. Préciser : version de test, données de test (supprimables dans
*Cloudflare › D1 › yodina › Console*), pas d'emails réels sans clé Resend. Ne pas partager l'adresse largement :
les inscriptions de test peuvent contenir de vraies données personnelles.
