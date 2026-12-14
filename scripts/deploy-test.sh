#!/usr/bin/env bash
# Déploiement de TEST sans nom de domaine. Deux parties :
#   - ce script : base D1 + migrations, secrets, Worker de l'API (yodina-api) ;
#   - le SITE (Worker l-application-web-de-mr-os-e-yodina) n'est PAS publié ici : il est construit et déployé
#     par le build Git de Cloudflare à partir de la branche de production (voir docs/deployment-test.md).
# Prérequis : Node 22, `npm ci`, CLOUDFLARE_API_TOKEN et CLOUDFLARE_ACCOUNT_ID.
# Facultatif : TURNSTILE_SECRET_KEY, RESEND_API_KEY. Le script est relançable.
set -euo pipefail
cd "$(dirname "$0")/.."

: "${CLOUDFLARE_API_TOKEN:?définir CLOUDFLARE_API_TOKEN}"
: "${CLOUDFLARE_ACCOUNT_ID:?définir CLOUDFLARE_ACCOUNT_ID}"
CONF=apps/api/wrangler.jsonc
# Adresse du site de test : l'API doit l'accepter comme origine (CSRF) et l'utiliser dans les emails.
SITE_URL="${SITE_URL:-https://l-application-web-de-mr-os-e-yodina.lecoindevcamel.workers.dev}"

echo "▶ 1/4 Base de données D1"
if grep -q REPLACE_WITH_D1_DATABASE_ID "$CONF"; then
  OUT=$(npx wrangler d1 create yodina 2>&1 || true)
  echo "$OUT"
  ID=$(echo "$OUT" | grep -oE '[0-9a-f]{8}-[0-9a-f-]{27}' | head -1 || true)
  if [ -z "$ID" ]; then
    ID=$(npx wrangler d1 info yodina --json | grep -oE '[0-9a-f]{8}-[0-9a-f-]{27}' | head -1)
  fi
  sed -i "s/REPLACE_WITH_D1_DATABASE_ID/$ID/" "$CONF"
  echo "database_id écrit dans $CONF (modification LOCALE : ne jamais la committer, le dépôt est public)."
fi
npm run db:migrate:remote -w @yodina/api

echo "▶ 2/4 Secrets de l'API"
# Sans clé Turnstile : clé de TEST publique de Cloudflare (la vérification passe toujours). À remplacer en production.
printf %s "${TURNSTILE_SECRET_KEY:-1x0000000000000000000000000000000AA}" | (cd apps/api && npx wrangler secret put TURNSTILE_SECRET_KEY)
if [ -n "${RESEND_API_KEY:-}" ]; then printf %s "$RESEND_API_KEY" | (cd apps/api && npx wrangler secret put RESEND_API_KEY); fi
# APP_SECRET : généré une fois. Le relancer changerait la clé de signature des liens existants.
if [ -n "${REGENERATE_APP_SECRET:-}" ] || ! (cd apps/api && npx wrangler secret list 2>/dev/null | grep -q '"APP_SECRET"'); then
  openssl rand -base64 48 | tr -d '\n' | (cd apps/api && npx wrangler secret put APP_SECRET)
fi

echo "▶ 3/4 API (Worker yodina-api)"
DEPLOY_OUT=$(cd apps/api && npx wrangler deploy \
  --var "PUBLIC_SITE_URL:${SITE_URL}" --var "ADMIN_SITE_URL:${SITE_URL}" 2>&1)
echo "$DEPLOY_OUT"
API_ORIGIN=$(echo "$DEPLOY_OUT" | grep -oE 'https://[a-z0-9.-]+\.workers\.dev' | head -1)
[ -n "$API_ORIGIN" ] || { echo "Adresse workers.dev introuvable dans la sortie ci-dessus."; exit 1; }

echo "▶ 4/4 Contrôle de l'API"
curl -fsS "${API_ORIGIN}/api/health" && echo

echo
echo "✔ API de test : $API_ORIGIN"
echo "  Site de test : $SITE_URL (publié par le build Git de Cloudflare, pas par ce script)."
echo "  Le Worker du site doit avoir API_ORIGIN = $API_ORIGIN (déjà dans wrangler.jsonc racine)."
