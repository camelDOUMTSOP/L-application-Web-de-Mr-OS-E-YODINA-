# YODINA — Règles permanentes du projet

Site officiel de YODINA (« Your Dream In Action »), communauté internationale de développement.
**Phases** (cahier §17, développement progressif) :
- Phase 1 = site, inscriptions, administration (périmètre actuel).
- Phase 2 = paiement international (cahier §7). Prérequis côté client : structure juridique, compte marchand, compte bancaire. Pas de mode test : le paiement reste fermé (bouton absent) jusqu'à l'activation par le responsable de YODINA, une fois les prérequis réunis. Prestataire : SasPay (API REST, liens de paiement, checkout hébergé, webhooks signés).
- Phase 3 = plateforme communautaire / espace membre (après la phase 2).
Les inscriptions et accompagnements gratuits restent séparés des services payants : aucun paiement imposé pour un service gratuit.
Ne pas développer une phase avant la validation de la précédente, sauf demande explicite. Ne rien faire qui empêche les phases suivantes.
Source fonctionnelle : `docs/cahier-des-charges.txt`. Stack imposée (ne pas en changer sans accord) :
React + Vite + TypeScript + Tailwind + React Router + React Hook Form + Zod ; Cloudflare Workers (API, Hono) ;
Cloudflare D1 ; Turnstile ; Resend ; Playwright. Pages (web, admin) + Worker (api).

## Structure
- `apps/web` site public (pré-rendu FR/EN) · `apps/admin` administration (Pages + Cloudflare Access)
- `apps/api` Worker (routes → services → repositories) + `migrations/` D1 · `packages/shared` schémas Zod, codes, types
- `e2e` Playwright · `docs` documentation

## Règles
- TypeScript strict, pas de `any`. Schémas Zod UNIQUEMENT dans `packages/shared` (client + serveur).
- La validation serveur est obligatoire pour toute écriture. SQL : requêtes préparées (`.bind`) exclusivement.
- La base stocke des CODES stables (`student`, `personal_development`…), jamais des libellés traduits.
- Toute chaîne visible est dans `src/i18n/locales/{fr,en}` — jamais en dur dans les composants. FR = langue par défaut.
- Jamais de secret dans Git (`.dev.vars`, `.env` ignorés ; seuls les `*.example` sont commités).
- Jamais de fausses données présentées comme réelles (pas de faux témoignages, chiffres, logos, partenaires).
  Pas de promesse de revenus ni de réussite garantie.
- Logo : proposition n°3 intégrée (`design/logos/`, `python3 design/logos/process.py <1-4>` régénère `public/brand/`). Fichiers raster : à remplacer par un SVG officiel ; ne pas redessiner de symbole.
- Données personnelles : ne jamais les journaliser, ne jamais les exposer par un endpoint public.
- Admin : accès via Cloudflare Access ; le Worker revalide le JWT et lit le rôle dans `admin_users`.
  Toute action admin sensible est écrite dans `audit_logs`.
- Palette (bleu marine dominant) : marine #12345A, or #F4C542, ciel #38BDF8, rouge foncé #8B1E2D,
  blanc, gris clair #F1F5F9, vert #16A36A. Or/rouge/vert = accents. Contraste WCAG 2.2 AA obligatoire
  (utiliser `sky-700` / `emerald-700` pour du texte sur fond clair).
- Accessibilité : clavier, focus visible, labels, `aria-live` pour erreurs, cibles ≥ 44px, `prefers-reduced-motion`.

## Commandes
`npm run dev:api` · `npm run dev:web` · `npm run dev:admin` · `npm run db:migrate:local`
`npm run typecheck` · `npm run lint` · `npm test` · `npm run e2e` · `npm run build`
