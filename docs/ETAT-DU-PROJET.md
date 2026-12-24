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
- **API** : Worker `yodina-api`. Secrets `APP_SECRET` et `TURNSTILE_SECRET_KEY` (vraie clé, enregistrée par le workflow depuis le secret GitHub).
- **Administration** : Worker `yodina-admin`, `https://yodina-admin.lecoindevcamel.workers.dev`, protégé par Cloudflare Access (équipe `autumn-cake-6508`, politique « Administrateurs YODINA », AUD dans `apps/api/wrangler.jsonc`).
- **Base D1** `yodina` : migrations 0001 et 0002 appliquées. Ne jamais committer son identifiant (`REPLACE_WITH_D1_DATABASE_ID` reste).
- Projet Pages `yodina-web` : supprimé.

### Limites de l'environnement des sessions Claude (à connaître)
- La session ne peut pas joindre `*.workers.dev` (proxy 403) : le site se vérifie par l'étape du workflow, ou dans le navigateur de l'utilisateur.
- L'envoi des fichiers d'un Worker depuis la session échoue (401, proxy) : ne pas déployer depuis la session, pousser sur la branche.
- Le jeton API Cloudflare de la session permet des lectures (Workers, D1) ; pas les journaux (Observability : Forbidden).
- Les écritures en production depuis la session (secrets, déploiement) demandent une autorisation explicite de l'utilisateur.

### Points ouverts
1. À confirmer par l'utilisateur dans son navigateur : inscription test sur `/fr/join` (page de confirmation attendue).
2. Photos : 13 images fournies par l'utilisateur (Google, ~700 px). Droits non vérifiés ; 2 écartées pour filigrane, 1 détourage.
   À remplacer par des photos libres de droits ou des photos réelles des activités (cahier §16).
3. Domaine (yodina.org/.com/.net) et e-mails professionnels : non faits (décision du client, appel à venir).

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

## Reste à faire
Phase 1 (côté technique, faits) : site FR/EN, inscription, doublons, contact, administration protégée (Access), anti-robot réel,
tableau de bord, en-têtes de sécurité, recette (`docs/recette.md`).

En attente du client (appel prévu) : nom et slogan, numéro WhatsApp à retirer (+242 ou +243), témoignages (retrait ou emplacements
réservés), sauvegarde intermédiaire de l'inscription, vidéo d'accueil, extension du domaine, achat du domaine et configuration des e-mails.

Phase 2 (paiement) : construite, FERMÉE. Mandat de représentant (150 USD, deux tranches), lien personnel après acceptation, reçus, Finances.
Reste : compte SasPay au nom du client, secrets `SASPAY_API_KEY` et `SASPAY_WEBHOOK_SECRET`, webhook `<site>/api/webhooks/saspay`, un vrai paiement de contrôle.

Phase 3 (espace membre) : construite. Site : `/{langue}/member` (`apps/web/src/features/member`, chargé à part). API : `routes/member.ts`, `routes/adminCommunity.ts`.
- Connexion sans mot de passe : lien à usage unique (30 min par e-mail, 3 jours s'il vient de l'administration), session de 30 jours en cookie HttpOnly, jeton haché en base.
- Formations par leçons, événements (inscription, présence, agenda .ics), bibliothèque, actualités, notifications internes, messages avec réponse, paiements et reçus, profil.
- Discussions et réseau : membres approuvés ayant accepté les règles. Seuls le nom choisi et le pays sont montrés ; annuaire et numéro WhatsApp sur choix du membre ; signalement et modération.
- Représentants : territoire, dates de mandat, rapport mensuel ; ils voient un nombre de membres, jamais leurs données.
- Les documents et vidéos sont des liens https (Drive, YouTube…) : aucun fichier n'est stocké par YODINA.
Reste : contenus réels fournis par YODINA, domaine et Resend pour l'envoi des liens par e-mail (en attendant : lien par WhatsApp depuis la fiche du membre).
