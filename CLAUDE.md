# YODINA — Règles permanentes du projet

Site officiel de YODINA (« Your Dream In Action »), communauté internationale de développement.
**Phase 1 uniquement** : site, inscriptions, administration. Phases 2 (paiements) et 3 (espace membre)
sont HORS PÉRIMÈTRE — ne pas les développer, mais ne rien faire qui les empêche.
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
