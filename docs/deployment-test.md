# Déploiement de TEST (sans nom de domaine)

But : mettre en ligne une première version à montrer au client, sur des adresses gratuites Cloudflare
(`https://yodina-web.pages.dev` pour le site, `https://yodina-api.<compte>.workers.dev` pour l'API).
Aucun achat nécessaire. Le déploiement complet (domaine, Access, Resend) reste décrit dans `deployment.md`.

## Ce qui fonctionne / ne fonctionne pas dans cette version de test
| Élément | État |
|---|---|
| Site FR/EN, formulaires d'inscription et de contact, base D1 | ✅ fonctionne |
| Anti-robot Turnstile | ✅ avec les clés de test de Cloudflare (par défaut) ou vos propres clés |
| Emails (confirmation, double opt-in) | ⚠️ envoyés seulement si une clé Resend est fournie ; sans domaine vérifié, Resend ne livre qu'à l'adresse du compte Resend. Sans clé : l'inscription fonctionne, les emails restent en file d'attente |
| Administration (`apps/admin`) | ❌ non incluse : elle exige Cloudflare Access (voir `deployment.md` §7) |
| Limitation de débit | ⚠️ partagée entre tous les visiteurs (le relais masque l'IP) : sans importance pour un test |

## À faire une seule fois (≈ 10 minutes)
1. Compte Cloudflare ouvert (gratuit). Noter l'**Account ID** (tableau de bord → colonne de droite d'un domaine, ou *Workers & Pages* → *Overview*).
2. Créer un **jeton d'API** : *My Profile* → *API Tokens* → *Create Token* → modèle *Edit Cloudflare Workers*, puis ajouter les permissions
   *Account › D1 › Edit* et *Account › Cloudflare Pages › Edit*. Copier le jeton (il ne s'affiche qu'une fois).
3. Sur un ordinateur avec Node 22 et ce dépôt (`git clone`, puis `npm ci`).

## Déployer
```bash
export CLOUDFLARE_API_TOKEN=<le jeton>
export CLOUDFLARE_ACCOUNT_ID=<l'identifiant du compte>
# facultatif : export RESEND_API_KEY=<clé Resend>   (emails réels)
# facultatif : export TURNSTILE_SECRET_KEY=<secret> VITE_TURNSTILE_SITE_KEY=<clé de site>   (vraies clés Turnstile ;
#              le widget doit autoriser l'hôte yodina-web.pages.dev)
./scripts/deploy-test.sh
```
Le script : crée la base D1 et applique les migrations, pose les secrets, déploie l'API, construit le site, crée le projet Pages,
relie le site à l'API et publie. Il est **relançable** (mise à jour = relancer). À la fin, il affiche l'adresse du site.
Il modifie `apps/api/wrangler.jsonc` (identifiant de base) : ne pas publier ce changement si le dépôt devient public.

## Vérifier
1. `curl https://yodina-web.pages.dev/api/health` → `{"ok":true}`.
2. Ouvrir le site, faire une inscription test sur `/fr/join`, vérifier l'écran de confirmation avec le code membre.
3. Dérouler `docs/recette.md` (FR/EN, mobile, contact).

## Envoyer au client
L'adresse `https://yodina-web.pages.dev` + la liste de `docs/recette.md`. Préciser : version de test, données de test
(supprimables : *Cloudflare › D1 › yodina › Console* ou en nous le demandant), pas d'emails réels sans clé Resend.
Les inscriptions du test contiennent de vraies données personnelles si le client entre les siennes : ne pas partager l'adresse largement.
