#!/usr/bin/env bash
# Déploiement de TEST sur Cloudflare, sans nom de domaine (adresses *.pages.dev / *.workers.dev).
# Prérequis : Node 22, `npm ci`, et les variables CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID
# (voir docs/deployment-test.md). Facultatif : TURNSTILE_SECRET_KEY, VITE_TURNSTILE_SITE_KEY, RESEND_API_KEY.
# Le script est relançable : il réutilise ce qui existe déjà.
set -euo pipefail
cd "$(dirname "$0")/.."

: "${CLOUDFLARE_API_TOKEN:?définir CLOUDFLARE_API_TOKEN}"
: "${CLOUDFLARE_ACCOUNT_ID:?définir CLOUDFLARE_ACCOUNT_ID}"
PAGES_NAME="${PAGES_NAME:-yodina-web}"
SITE_URL="https://${PAGES_NAME}.pages.dev"
CONF=apps/api/wrangler.jsonc

echo "▶ 1/6 Base de données D1"
if grep -q REPLACE_WITH_D1_DATABASE_ID "$CONF"; then
  OUT=$(npx wrangler d1 create yodina 2>&1 || true)
  echo "$OUT"
  ID=$(echo "$OUT" | grep -oE '[0-9a-f]{8}-[0-9a-f-]{27}' | head -1 || true)
  if [ -z "$ID" ]; then
    ID=$(npx wrangler d1 info yodina --json | grep -oE '[0-9a-f]{8}-[0-9a-f-]{27}' | head -1)
  fi
  sed -i "s/REPLACE_WITH_D1_DATABASE_ID/$ID/" "$CONF"
  echo "database_id = $ID (fichier $CONF modifié localement : ne pas le publier si le dépôt est public)"
fi
npm run db:migrate:remote -w @yodina/api

echo "▶ 2/6 Secrets de l'API"
# Sans clés Turnstile : clés de TEST publiques de Cloudflare (la vérification passe toujours). À remplacer en production.
printf %s "${TURNSTILE_SECRET_KEY:-1x0000000000000000000000000000000AA}" | (cd apps/api && npx wrangler secret put TURNSTILE_SECRET_KEY)
if [ -n "${RESEND_API_KEY:-}" ]; then printf %s "$RESEND_API_KEY" | (cd apps/api && npx wrangler secret put RESEND_API_KEY); fi
openssl rand -base64 48 | tr -d '\n' | (cd apps/api && npx wrangler secret put APP_SECRET)

echo "▶ 3/6 API (Worker)"
DEPLOY_OUT=$(cd apps/api && npx wrangler deploy \
  --var "PUBLIC_SITE_URL:${SITE_URL}" --var "ADMIN_SITE_URL:${SITE_URL}" 2>&1)
echo "$DEPLOY_OUT"
API_ORIGIN=$(echo "$DEPLOY_OUT" | grep -oE 'https://[a-z0-9.-]+\.workers\.dev' | head -1)
[ -n "$API_ORIGIN" ] || { echo "Adresse workers.dev introuvable dans la sortie ci-dessus."; exit 1; }

echo "▶ 4/6 Construction du site"
if [ -n "${VITE_TURNSTILE_SITE_KEY:-}" ]; then export VITE_TURNSTILE_SITE_KEY; fi
VITE_SITE_URL="$SITE_URL" npm run build -w @yodina/web

echo "▶ 5/6 Projet Pages"
npx wrangler pages project create "$PAGES_NAME" --production-branch main 2>&1 || true
printf %s "$API_ORIGIN" | npx wrangler pages secret put API_ORIGIN --project-name "$PAGES_NAME"

echo "▶ 6/6 Publication"
npx wrangler pages deploy apps/web/dist --project-name "$PAGES_NAME" --branch main

echo
echo "✔ Site de test : $SITE_URL   (API : $API_ORIGIN)"
echo "  Contrôle : curl $SITE_URL/api/health"
