# Architecture

```
Visiteur ──► Cloudflare Pages  apps/web (HTML pré-rendu FR/EN + SPA)
                 │  /api/*  (même domaine : route Cloudflare → Worker)
                 ▼
            Worker `yodina-api` (Hono)  ──►  D1 (SQLite)
              │   ├─ Turnstile (siteverify, côté serveur)
              │   ├─ Rate Limiting binding (par IP et par route)
              │   └─ Resend (HTTPS) via boîte d'envoi `email_outbox` + Cron de reprise

Admin ──► Cloudflare Access ──► Pages apps/admin (admin.<domaine>)
                                   └► /api/admin/*  (même Worker : JWT Access revalidé + rôle en base)
```

## Principes
- **Même origine** : le site et l'API partagent le domaine (route `/api/*`) → pas de CORS, CSRF simplifié.
- **Une seule source de règles** : `packages/shared` (Zod) est utilisé par les formulaires et par le Worker.
- **Couches API** : `routes → services → repositories` ; SQL uniquement par requêtes préparées.
- **Codes stables** en base (`student`, `personal_development`…) ; libellés traduits côté interface → ajouter une langue ne touche pas aux données.
- **Email robuste** : l'inscription est enregistrée d'abord (transaction `batch`), l'email part ensuite ; en cas d'échec il reste en `email_outbox` et le Cron (`*/10 * * * *`) le relance (6 tentatives, délais croissants).
- **Évolutivité** : `services` porte déjà `is_free/price_minor/currency` (inutilisés en phase 1) ; `profiles` prépare l'espace membre ; les tables de paiement viendront par migrations additives.

## Choix notables
- SPA Vite **pré-rendue au build** (HTML complet par page/langue, hreflang, sitemap, JSON-LD) pour le SEO et les connexions lentes — sans SSR à l'exécution.
- Administration = application **distincte** : son code n'est jamais servi au public.
- Identifiant public de membre aléatoire (`YOD-XXXXXXXX`) : non devinable, pas de numérotation séquentielle.
- Doublons : email normalisé unique ; réponse **neutre** (pas de fuite sur l'existence d'une adresse) + email au propriétaire de l'adresse (max 1/24 h).
- Marketing : double opt-in (jeton HMAC sans stockage), désinscription en un clic.
