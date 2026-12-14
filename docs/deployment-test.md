# Déploiement de TEST (sans nom de domaine)

But : une version à montrer au client, sur les adresses gratuites Cloudflare :
- site : `https://l-application-web-de-mr-os-e-yodina.<compte>.workers.dev` (Worker `l-application-web-de-mr-os-e-yodina`)
- API : `https://yodina-api.<compte>.workers.dev` (Worker `yodina-api`), relayée par le site sur `/api/*`.

Le `<compte>` est le sous-domaine workers.dev du compte (il figure dans `wrangler.jsonc`, racine du dépôt).
Aucun achat nécessaire. Le déploiement complet (domaine, Access, Resend) reste décrit dans `deployment.md`.

## Architecture de test
- **Site** : Worker `l-application-web-de-mr-os-e-yodina` défini par `wrangler.jsonc` **à la racine**. Il sert `apps/web/dist`
  (pages pré-rendues) et relaie `/api/*` vers l'API (`apps/web/worker/index.ts`). Le navigateur ne voit qu'un seul hôte.
- **Build Git** : Cloudflare construit et déploie le site à chaque poussée sur la branche de production.
  Réglages du Worker : branche `claude/eager-planck-hf895n`, commande de build `npm run build`, commande de déploiement `npx wrangler deploy`.
  Ne pas changer le champ `name` sans changer le Worker dans Cloudflare.
- **API** : Worker `yodina-api` déployé par `scripts/deploy-test.sh` (ou à la main, voir plus bas).

## Ce qui fonctionne / ne fonctionne pas dans cette version de test
| Élément | État |
|---|---|
| Site FR/EN, formulaires d'inscription et de contact, base D1 | ✅ fonctionne (à recetter, voir `recette.md`) |
| Anti-robot Turnstile | ✅ clés de test de Cloudflare par défaut, ou vos propres clés |
| Emails (confirmation, double opt-in) | ⚠️ envoyés seulement si une clé Resend est fournie ; sans domaine vérifié, Resend ne livre qu'à l'adresse du compte Resend. Sans clé : l'inscription fonctionne, les emails restent en file d'attente |
| Administration (`apps/admin`) | ❌ non incluse : elle exige Cloudflare Access (voir `deployment.md` §7) |
| Limitation de débit | ⚠️ partagée entre tous les visiteurs (le relais masque l'IP) : sans importance pour un test |

## Variables de build (site)
- `VITE_SITE_URL` : par défaut, `package.json` (script `build`) fixe l'adresse du site de test. Pour un autre domaine, définir
  la variable `VITE_SITE_URL` dans les réglages de build du Worker : elle remplace la valeur par défaut.
- `VITE_TURNSTILE_SITE_KEY` (facultatif) : clé de site Turnstile ; sans elle, la clé de test Cloudflare est utilisée.

## Une seule fois : préparer l'API
1. Compte Cloudflare ouvert (gratuit). Noter l'**Account ID** (*Workers & Pages* → *Overview*).
2. Jeton d'API : *My Profile* → *API Tokens* → *Create Token* → modèle *Edit Cloudflare Workers*, plus les permissions
   *Account › D1 › Edit*. Copier le jeton (il ne s'affiche qu'une fois). Le révoquer quand les tests sont finis.
3. Ordinateur avec Node 22 et le dépôt (`git clone`, puis `npm ci`).

## Déployer l'API
```bash
export CLOUDFLARE_API_TOKEN=<le jeton>
export CLOUDFLARE_ACCOUNT_ID=<l'identifiant du compte>
# facultatif : export RESEND_API_KEY=<clé Resend>
# facultatif : export TURNSTILE_SECRET_KEY=<secret>
./scripts/deploy-test.sh
```
Le script : crée la base D1 et applique les migrations, pose les secrets (`APP_SECRET` généré une seule fois),
déploie l'API avec `PUBLIC_SITE_URL` et `ADMIN_SITE_URL` = adresse du site de test, puis appelle `/api/health`.
Il modifie `apps/api/wrangler.jsonc` pour l'identifiant de base : **ne jamais committer ce changement** (dépôt public).

Pour l'API sans script : éditer les variables du Worker `yodina-api` dans le tableau de bord (*Workers & Pages* →
`yodina-api` → *Settings* → *Variables*), en mettant `PUBLIC_SITE_URL` et `ADMIN_SITE_URL` à l'adresse du site.
Un déploiement ultérieur par `wrangler deploy` réécrit ces variables : garder le script à jour.

## Pourquoi `PUBLIC_SITE_URL` doit être l'adresse du site
L'API refuse toute écriture (inscription, contact) dont l'en-tête `Origin` n'est pas `PUBLIC_SITE_URL` ou `ADMIN_SITE_URL`
(`apps/api/src/middleware/security.ts`) : avec une autre valeur, le formulaire renvoie `403 bad_origin`.
Cette valeur sert aussi à construire les liens des emails de confirmation.

## Vérifier
1. `curl https://<site>/api/health` → `{"ok":true}` (le site relaie vers l'API).
2. Ouvrir le site, faire une inscription test sur `/fr/join`, vérifier l'écran de confirmation avec le code membre.
3. Dérouler `docs/recette.md` (FR/EN, mobile, contact).

## Envoyer au client
L'adresse du site de test + la liste de `docs/recette.md`. Préciser : version de test, données de test
(supprimables : *Cloudflare › D1 › yodina › Console*, ou en nous le demandant), pas d'emails réels sans clé Resend.
Les inscriptions de test contiennent de vraies données personnelles si le client entre les siennes : ne pas partager l'adresse largement.
