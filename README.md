# YODINA — Site officiel (phase 1)

**Your Dream In Action.** Site officiel de la communauté internationale YODINA : présentation, inscription
multi-étapes (FR/EN), confirmation par email et tableau de bord administrateur sécurisé.

> Périmètre : **phase 1** (site + inscriptions + administration). Paiements (phase 2) et espace membre (phase 3)
> ne sont pas développés ; l'architecture les accueillera sans réécriture.

## Architecture

| Dossier | Rôle |
|---|---|
| `apps/web` | Site public — React + Vite + Tailwind, **pré-rendu statique FR/EN** (Cloudflare Pages) |
| `apps/admin` | Interface d'administration séparée (Cloudflare Pages, derrière **Cloudflare Access**) |
| `apps/api` | API REST — Cloudflare Worker (Hono) + **D1** + Turnstile + Resend |
| `packages/shared` | Schémas Zod (validation client **et** serveur), codes, types d'API |
| `e2e` | Tests Playwright de bout en bout |
| `docs` | Documentation (architecture, sécurité, base de données, déploiement, administration, exploitation, recette) |

## Démarrage local

Prérequis : Node 22+, npm 10+.

```bash
npm ci
cp apps/api/.dev.vars.example apps/api/.dev.vars     # valeurs de développement
npm run db:migrate:local                              # crée la base D1 locale
npx wrangler d1 execute yodina --local --file apps/api/seeds/dev-admin.sql --config apps/api/wrangler.jsonc
npm run dev:api      # http://localhost:8787
npm run dev:web      # http://localhost:5173   (proxy /api → 8787)
npm run dev:admin    # http://localhost:5174   (identité simulée DEV_ADMIN_EMAIL)
```

Hors connexion, `TURNSTILE_BYPASS=true` (dev/tests uniquement, **refusé en production**) évite l'appel à Cloudflare.
Sans clé Resend, les emails restent dans la boîte d'envoi (`email_outbox`).

## Vérifications

```bash
npm run typecheck && npm run lint && npm test   # types, qualité, tests unitaires/intégration
npm run build                                   # build web + admin
npm run e2e                                     # Playwright (bout en bout) : API réelle + D1 locale, 51 tests
# Si Chromium est déjà installé ailleurs : PW_CHROMIUM_PATH=/chemin/vers/chrome npm run e2e
```

## Documentation

- [Architecture](docs/architecture.md) · [Base de données](docs/database.md) · [API](docs/api.md)
- [Sécurité](docs/security.md) · [Déploiement Cloudflare (pas à pas)](docs/deployment.md)
- [Guide d'administration](docs/admin-guide.md) · [Exploitation, sauvegardes, RGPD](docs/operations.md)
- [Procédure de recette](docs/recette.md) · Cahier des charges : [docs/cahier-des-charges.txt](docs/cahier-des-charges.txt)

Règles de développement permanentes : voir [CLAUDE.md](CLAUDE.md).
