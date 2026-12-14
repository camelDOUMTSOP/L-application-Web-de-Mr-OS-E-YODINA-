# État du projet — point de reprise (à lire en premier dans une nouvelle session)

Branche de travail : `claude/blissful-cori-s0x2d5`, poussée aussi sur `claude/eager-planck-hf895n` (branche par défaut du dépôt,
c'est elle que suit le déploiement Git de Cloudflare). Rien n'est fusionné dans `main` (la branche n'existe pas).
Règles permanentes : `CLAUDE.md`. Utilisateur : francophone, communiquer en français, comptes rendus clairs, agir seul autant que possible.
Dépôt **public** : ne jamais committer d'identifiant de base D1, de jeton ni de secret.

## Fait (phase 1)
Site public FR/EN pré-rendu, inscription (API + D1), contact, admin (Cloudflare Access), emails Resend (outbox), audit,
export CSV, logo n°3 intégré (`design/logos`, `python3 design/logos/process.py <1-4>`), fondateur sur « À propos »
(texte complet fourni par le client), âge minimum 18 ans, section « Membres de la communauté » (`apps/web/src/config/members.ts`).
Vérifié en local : typecheck, lint, 26 tests API, 6 tests partagés, 51 tests Playwright (avant les derniers ajouts : logo/fondateur/membres,
suite e2e non relancée depuis).

## Déploiement de TEST — état au 14/12/2026
Ce qui est en ligne (compte Cloudflare de l'utilisateur) :
- **Base D1** `yodina` créée, migrations 0001 et 0002 appliquées (identifiant : voir le tableau de bord Cloudflare, *Stockage et bases de données › D1*).
  Ne pas committer son identifiant : `apps/api/wrangler.jsonc` garde `REPLACE_WITH_D1_DATABASE_ID` dans le dépôt.
- **Worker API** `yodina-api` déployé, secrets `APP_SECRET` et `TURNSTILE_SECRET_KEY` (clé de test Cloudflare) posés.
  Adresse : `https://yodina-api.<compte>.workers.dev` (le sous-domaine du compte est dans `wrangler.jsonc`, racine du dépôt).
- **Site** : Worker `l-application-web-de-mr-os-e-yodina` (assets pré-rendus de `apps/web/dist` + relais `/api/*` vers l'API,
  code dans `apps/web/worker/index.ts`). Déployé par le build Git de Cloudflare à partir de la branche `claude/eager-planck-hf895n`.
  Dernière version déployée : commit `27b1f6b`, version Worker `11d7f59b`. Adresse : `https://l-application-web-de-mr-os-e-yodina.<compte>.workers.dev`.
- Projet Pages `yodina-web` : **supprimé** (il était vide ; Cloudflare ne permet pas de passer un projet « envoi direct » en mode Git).

Non vérifié : le site et l'API n'ont pas encore été testés par l'utilisateur ni par la session (voir « Limites de l'environnement »).

### Configuration du build Git (réglages du Worker, côté tableau de bord)
- Branche de production : `claude/eager-planck-hf895n`.
- Commande de build : `npm run build` (racine). Commande de déploiement : `npx wrangler deploy` (racine).
- `wrangler.jsonc` est à la **racine du dépôt** : il est trouvé automatiquement par ces deux commandes. Ne pas remettre
  `-c apps/web/wrangler.jsonc` (le fichier a été déplacé) et ne pas changer le champ `name` sans changer le Worker dans Cloudflare.
- Le secret/variable `API_ORIGIN` est dans `wrangler.jsonc` (`vars`), donc rien à saisir dans le tableau de bord.

### Limites de l'environnement de la session (à connaître)
- La session ne peut pas joindre `*.workers.dev` ni `*.pages.dev` (refus 403 du proxy) : impossible d'y tester le site.
- Le téléversement direct des fichiers (Pages ou assets Workers, depuis la session) échoue en 401/403 : le proxy remplace le jeton
  d'envoi. Ne pas essayer de contourner ce proxy. Pour déployer, passer par le build Git de Cloudflare (poussée sur la branche).
- Le jeton API Cloudflare est enregistré dans l'environnement de la session (formulaire sécurisé). À révoquer quand les tests sont finis.

### Points ouverts sur le test
1. **Bloquant pour l'inscription** : l'API refuse les écritures dont l'origine n'est pas `PUBLIC_SITE_URL` (`403 bad_origin`).
   Le Worker `yodina-api` a été déployé avec une adresse `*.pages.dev` ou `yodina.example` (valeur exacte à vérifier) : il faut mettre
   `PUBLIC_SITE_URL` et `ADMIN_SITE_URL` à `https://l-application-web-de-mr-os-e-yodina.lecoindevcamel.workers.dev`.
   Le session ne peut pas redéployer l'API (téléversement refusé) : action dans le tableau de bord (*Workers & Pages* → `yodina-api`
   → *Settings* → *Variables*), ou `scripts/deploy-test.sh` depuis un ordinateur. Détails : `docs/deployment-test.md`.
2. ~~`VITE_SITE_URL` non défini~~ — **traité** : `package.json` (script `build`) fixe la valeur du site de test par défaut ; une variable
   `VITE_SITE_URL` définie dans Cloudflare la remplace. Vérifié : canoniques et sitemap pointent vers le site de test.
3. ~~Doc de déploiement Pages~~ — **traitée** : `docs/deployment-test.md` et `scripts/deploy-test.sh` décrivent le Worker du site
   (build Git) et l'API (script). Le script ne publie plus le site.
4. Pas encore vérifié en ligne : `GET /api/health` via le Worker du site, inscription test sur `/fr/join`, `docs/recette.md`.
   Le site et l'API ne sont pas joignables depuis la session (proxy 403) : vérification faite par l'utilisateur dans son navigateur.

## Décisions et refus à maintenir
- **Aucun témoignage inventé** (règle du cahier et de CLAUDE.md), même sur demande du client. Les témoignages ne sont publiés
  qu'avec le texte réel de la personne + accord de publication (admin › Témoignages). Message à envoyer aux membres : en résumé
  « qu'est-ce que YODINA t'apporte ? 2-3 phrases + accord de publication nom/ville/photo/phrase ».
- Membres affichés : Erick Alimasi (Kisangani), Catherine Mwenge (Bunia), Cédric Mukadi (Lubumbashi), Rachel (Bunia), Monique (Likasi).
  **Non affichés, en attente** : Rebecca (Bunia — paraît mineure, âge + accord parental à vérifier), Angelina « Jolie » (Kolwezi — vrai nom et
  existence de la personne à confirmer, photo d'allure générée par IA). Noms de famille manquants : Rachel, Rebecca, Monique.
- Les textes légaux sont des brouillons : relecture juridique par le client avant la mise en ligne.
- Logos : fichiers JPEG ; faire vectoriser (SVG) par un graphiste. Logo n°4 (client) techniquement plus propre : régénérable en une commande.
- Git : pousser seulement sur `claude/blissful-cori-s0x2d5` et `claude/eager-planck-hf895n` (autorisé par l'utilisateur pour le build).
  Pas de force-push. Ne pas créer de PR sans demande explicite.

## Reste à faire (ordre conseillé)
1. Vérifier le test en ligne (voir « Points ouverts » 3) et corriger ce qui casse.
2. ~~`VITE_SITE_URL`~~ et ~~doc de déploiement~~ : faits (points ouverts 2 et 3). Reste : `PUBLIC_SITE_URL` de l'API (point ouvert 1).
3. Envoyer l'adresse du site au client avec `docs/recette.md` (données de test, pas d'emails réels sans clé Resend).
4. Plus tard : domaine, Resend vérifié, Cloudflare Access + admin (`docs/deployment.md`), témoignages réels, relecture légale.
5. Optionnel : découpage du bundle JS (~727 Ko), relancer la suite e2e (`PW_CHROMIUM_PATH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome npx playwright test --trace off`).
