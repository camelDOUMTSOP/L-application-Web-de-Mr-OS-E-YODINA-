# État du projet — point de reprise (à lire en premier dans une nouvelle session)

Branche de travail : `claude/blissful-cori-s0x2d5`, poussée aussi sur `claude/eager-planck-hf895n` (branche par défaut du dépôt :
**tout push sur elle déclenche la mise en ligne automatique par GitHub Actions**). Rien n'est fusionné dans `main` (la branche n'existe pas).
Règles permanentes : `CLAUDE.md`. Utilisateur : francophone, communiquer en français, comptes rendus clairs, agir seul autant que possible.
Dépôt **public** : ne jamais committer d'identifiant de base D1, de jeton ni de secret.

## Fait (phase 1)
Site public FR/EN pré-rendu, inscription (API + D1), contact, admin (Cloudflare Access), emails Resend (outbox), audit,
export CSV, logo n°3 intégré (`design/logos`, `python3 design/logos/process.py <1-4>`), fondateur sur « À propos »
(texte complet fourni par le client), âge minimum 18 ans, section « Membres de la communauté » (`apps/web/src/config/members.ts`).
Vérifié en local : typecheck, lint, 26 tests API, 6 tests partagés, 51 tests Playwright (avant les derniers ajouts : logo/fondateur/membres,
suite e2e non relancée depuis).

## Déploiement de TEST — état au 14/12/2026 (détails : `docs/deployment-test.md`)
- **Mise en ligne automatique** : workflow GitHub « Deploy test » (`.github/workflows/deploy.yml`) à chaque push sur
  `claude/eager-planck-hf895n` : build, Worker du site, migrations D1, API (`PUBLIC_SITE_URL`/`ADMIN_SITE_URL` = site de test),
  puis **vérification du site en ligne** (santé, chemin d'écriture, page d'accueil) : le workflow passe au rouge si ça casse.
  Secrets GitHub `CLOUDFLARE_API_TOKEN` (Workers + D1 : Modifier) et `CLOUDFLARE_ACCOUNT_ID` posés par l'utilisateur.
  Le build Git de Cloudflare ne se déclenchait pas sur les pushes : ne plus compter dessus.
- **Site** : Worker `l-application-web-de-mr-os-e-yodina`, `https://l-application-web-de-mr-os-e-yodina.lecoindevcamel.workers.dev`.
  Relais `/api/*` par **liaison de service** vers `yodina-api` (un appel workers.dev → workers.dev entre Workers du même compte est
  refusé par Cloudflare, erreur 1042 : c'était la cause de l'échec de l'inscription et du contact).
- **API** : Worker `yodina-api`. Secrets `APP_SECRET` et `TURNSTILE_SECRET_KEY` (= clé de TEST `1x0000000000000000000000000000000AA`).
- **Base D1** `yodina` : migrations 0001 et 0002 appliquées. Ne jamais committer son identifiant (`REPLACE_WITH_D1_DATABASE_ID` reste).
- Projet Pages `yodina-web` : supprimé.

### Limites de l'environnement des sessions Claude (à connaître)
- La session ne peut pas joindre `*.workers.dev` (proxy 403) : le site se vérifie par l'étape du workflow, ou dans le navigateur de l'utilisateur.
- L'envoi des fichiers d'un Worker depuis la session échoue (401, proxy) : ne pas déployer depuis la session, pousser sur la branche.
- Le jeton API Cloudflare de la session permet des lectures (Workers, D1) ; pas les journaux (Observability : Forbidden).
- Les écritures en production depuis la session (secrets, déploiement) demandent une autorisation explicite de l'utilisateur.

### Points ouverts
1. À confirmer par l'utilisateur dans son navigateur : inscription test sur `/fr/join` (code `YOD-…` attendu).
2. Turnstile : clés de test (le widget affiche « À des fins de test uniquement »). Créer un widget Turnstile réel avant la mise en ligne
   publique, puis secret `VITE_TURNSTILE_SITE_KEY` (build) et `TURNSTILE_SECRET_KEY` (API).
3. Photos : 13 images fournies par l'utilisateur (Google, ~700 px). Droits non vérifiés ; 2 écartées pour filigrane, 1 détourage.
   À remplacer par des photos libres de droits ou des photos réelles des activités (cahier §16).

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

## Reste à faire (ordre conseillé) — voir le bilan par rapport au cahier des charges dans la conversation du 14/12
1. Recette du site de test avec le client (`docs/recette.md`), contrôle mobile visuel.
2. Administration en ligne : déployer `apps/admin` et la protéger par Cloudflare Access (possible sur workers.dev avant le domaine),
   puis créer le premier administrateur (`docs/deployment.md` §7-8).
3. Domaine (yodina.org/.com/.net) : achat par le client, puis routes, Resend vérifié (emails de confirmation réels),
   adresses contact@/support@/administration@, vraies clés Turnstile.
4. Contenus : témoignages réels avec accord, photos réelles, relecture juridique des pages légales, logo SVG.
5. Optionnel : découpage du bundle JS (~727 Ko), audit Lighthouse.
