# État du projet — point de reprise (à lire en premier dans une nouvelle session)

Branche de travail : `claude/eager-planck-hf895n` (rien n'est fusionné dans `main`). Règles permanentes : `CLAUDE.md`.
Utilisateur : francophone, communiquer en français, comptes rendus clairs, agir seul autant que possible.

## Fait (phase 1)
Site public FR/EN pré-rendu, inscription (API + D1), contact, admin (Cloudflare Access), emails Resend (outbox), audit,
export CSV, logo n°3 intégré (`design/logos`, `python3 design/logos/process.py <1-4>`), fondateur sur « À propos »
(texte complet fourni par le client), âge minimum 18 ans, section « Membres de la communauté » (`apps/web/src/config/members.ts`).
Vérifié : typecheck, lint, 26 tests API, 6 tests partagés, 51 tests Playwright (avant les derniers ajouts : logo/fondateur/membres,
suite e2e non relancée depuis).

## Décisions et refus à maintenir
- **Aucun témoignage inventé** (règle du cahier et de CLAUDE.md), même sur demande du client. Les témoignages ne sont publiés
  qu'avec le texte réel de la personne + accord de publication (admin › Témoignages). Message à envoyer aux membres : voir la
  conversation d'origine ; en résumé « qu'est-ce que YODINA t'apporte ? 2-3 phrases + accord de publication nom/ville/photo/phrase ».
- Membres affichés : Erick Alimasi (Kisangani), Catherine Mwenge (Bunia), Cédric Mukadi (Lubumbashi), Rachel (Bunia), Monique (Likasi).
  **Non affichés, en attente** : Rebecca (Bunia — paraît mineure, âge + accord parental à vérifier), Angelina « Jolie » (Kolwezi — vrai nom et
  existence de la personne à confirmer, photo d'allure générée par IA). Noms de famille manquants : Rachel, Rebecca, Monique.
- Les textes légaux sont des brouillons : relecture juridique par le client avant la mise en ligne.
- Logos : fichiers JPEG ; faire vectoriser (SVG) par un graphiste. Logo n°4 (client) techniquement plus propre : régénérable en une commande.

## Reste à faire
1. **Déploiement de test sans domaine** (prêt, jamais exécuté) : `scripts/deploy-test.sh`, guide `docs/deployment-test.md`.
   Besoin : jeton API Cloudflare (Workers + D1 Edit + Pages Edit) et Account ID. Le jeton saisi via le formulaire sécurisé de la
   session précédente a été refusé (« Invalid format for Authorization header ») : en créer un nouveau et le ressaisir avec
   `request_credential` (host `api.cloudflare.com`, jeton seul, sans « Bearer »). L'environnement « Par défaut » autorise déjà
   `api.cloudflare.com` et `yodina-web.pages.dev` ; vérifier avec `curl https://api.cloudflare.com/client/v4/user/tokens/verify`.
2. Envoyer l'adresse `https://yodina-web.pages.dev` au client avec `docs/recette.md`.
3. Plus tard : domaine, Resend vérifié, Cloudflare Access + admin (`docs/deployment.md`), témoignages réels, relecture légale.
4. Optionnel : découpage du bundle JS (~718 Ko), relancer la suite e2e (`PW_CHROMIUM_PATH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome npx playwright test --trace off`).
