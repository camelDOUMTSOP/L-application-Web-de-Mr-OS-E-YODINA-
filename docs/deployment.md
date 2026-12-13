# Déploiement Cloudflare — pas à pas

Tous les comptes (Cloudflare, Resend, GitHub, registrar) doivent être **au nom de YODINA** ou de son responsable désigné.

## 0. Prérequis
1. **Nom de domaine** (ex. `yodina.org`, à vérifier/acheter — Cloudflare Registrar ou autre) **ajouté à Cloudflare** (DNS géré par Cloudflare).
   Le domaine est indispensable : routes `/api`, Cloudflare Access sur `admin.<domaine>` et emails Resend en dépendent.
2. Compte **Cloudflare** (gratuit suffisant pour démarrer ; Zero Trust gratuit jusqu'à 50 utilisateurs).
3. Compte **Resend** + **domaine d'envoi vérifié** (enregistrements DNS SPF/DKIM fournis par Resend).
4. Poste avec Node 22 : `npm ci` puis `npx wrangler login`.

## 1. Base de données D1
```bash
cd apps/api
npx wrangler d1 create yodina          # option : --location weur (Europe) / wnam / apac …
```
Copier le `database_id` affiché dans `apps/api/wrangler.jsonc` (`d1_databases[0].database_id`), puis :
```bash
npm run db:migrate:remote -w @yodina/api     # applique 0001 (schéma) et 0002 (3 programmes)
```

## 2. Turnstile
Cloudflare → *Turnstile* → *Add widget* : hostnames = domaine du site (+ `localhost` pour les tests), mode *Managed*.
Noter la **clé de site** (publique) et la **clé secrète**.

## 3. Resend
Créer une **clé API** (permission *Sending*). Adresse d'expédition conseillée : `noreply@<domaine>`.

## 4. Variables et secrets du Worker
Éditer `apps/api/wrangler.jsonc` → `vars` : `PUBLIC_SITE_URL` (https://<domaine>), `ADMIN_SITE_URL` (https://admin.<domaine>),
`EMAIL_FROM`, `EMAIL_REPLY_TO`, `CONTACT_NOTIFY_EMAIL`, et les routes (voir §6). Puis les **secrets** (jamais dans Git) :
```bash
cd apps/api
npx wrangler secret put TURNSTILE_SECRET_KEY
npx wrangler secret put RESEND_API_KEY
openssl rand -base64 48 | npx wrangler secret put APP_SECRET
```

## 5. Déployer l'API
```bash
npm run deploy -w @yodina/api
```
Contrôler dans le tableau de bord Workers : binding **RATE_LIMITER** et **Cron** visibles.

## 6. Sites (Pages) et routes
```bash
VITE_TURNSTILE_SITE_KEY=<clé de site> VITE_SITE_URL=https://<domaine> npm run build
npx wrangler pages project create yodina-web   --production-branch main
npx wrangler pages project create yodina-admin --production-branch main
npx wrangler pages deploy apps/web/dist   --project-name yodina-web
npx wrangler pages deploy apps/admin/dist --project-name yodina-admin
```
Dans Cloudflare → *Pages* → chaque projet → *Custom domains* : `<domaine>` (+ `www`) pour **yodina-web**, `admin.<domaine>` pour **yodina-admin**.
Puis dans `wrangler.jsonc`, décommenter les **routes** (même domaine, l'API passe devant Pages) et redéployer l'API :
```jsonc
"routes": [
  { "pattern": "<domaine>/api/*",       "zone_name": "<domaine>" },
  { "pattern": "admin.<domaine>/api/*", "zone_name": "<domaine>" }
]
```

## 7. Cloudflare Access (protection de l'administration)
*Zero Trust* → *Access* → *Applications* → *Add* → **Self-hosted** :
- Domaine d'application : `admin.<domaine>` (**tout l'hôte**, pas seulement `/`) ;
- Politique *Allow* : les adresses email des administrateurs (méthode d'identité : code à usage unique par email suffit) ;
- Copier l'**Application Audience (AUD) tag** → `CF_ACCESS_AUD` ; le **domaine d'équipe** (`xxx.cloudflareaccess.com`) → `CF_ACCESS_TEAM_DOMAIN` (dans `vars`), puis redéployer l'API.

## 8. Premier administrateur (owner)
```bash
npx wrangler d1 execute yodina --remote --command "INSERT INTO admin_users (id,email,display_name,role,is_active,created_at,updated_at) VALUES (lower(hex(randomblob(16))),'responsable@exemple.org','Responsable','owner',1,strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now'));" --config apps/api/wrangler.jsonc
```
L'adresse doit aussi figurer dans la politique Access (§7).

## 9. Vérifications de mise en ligne
1. `https://<domaine>/api/health` → `{"ok":true}`.
2. Inscription de test sur `/fr/join` → email reçu, ligne dans `members`.
3. `https://admin.<domaine>` → demande de connexion Access ; avec une adresse **non** autorisée : refus.
4. `https://<domaine>/api/admin/me` sans Access → `401`.
5. En-têtes (`curl -I`) : CSP, HSTS, `X-Content-Type-Options`.
6. Soumettre `https://<domaine>/sitemap.xml` à Google Search Console.
7. Dérouler `docs/recette.md`.

## Déploiement automatisé (GitHub Actions)
`.github/workflows/deploy.yml` (manuel) : définir les secrets `CLOUDFLARE_API_TOKEN` (permissions Workers, Pages, D1 : Edit),
`CLOUDFLARE_ACCOUNT_ID`, `VITE_TURNSTILE_SITE_KEY`, et la variable `VITE_SITE_URL`.

## Mise à jour ultérieure
Nouvelle migration → `npm run db:migrate:remote -w @yodina/api` **avant** `deploy`. Retour arrière du Worker : `npx wrangler rollback`.
