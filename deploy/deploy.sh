#!/usr/bin/env bash
# Build the landing page (with the live example) and publish it to the homelab: rsync the static
# site, (re)start nginx, check it locally and in public.
# Usage: deploy/deploy.sh   (DEPLOY_HOST defaults to the `homelab` ssh alias)
set -euo pipefail

cd "$(dirname "$0")/.."
HOST="${DEPLOY_HOST:-homelab}"
SSH=(ssh ${DEPLOY_SSH_OPTS:-})
REMOTE_DIR="orchina"
URL="https://orchina.davideghiotto.it"

echo "› build"
scripts/build-site.sh

echo "› upload to $HOST:~/$REMOTE_DIR"
"${SSH[@]}" "$HOST" "mkdir -p ~/$REMOTE_DIR/site"
# --inplace: nginx.conf is bind-mounted as a single file, which follows the inode.
rsync -az --inplace -e "${SSH[*]}" deploy/compose.yml deploy/nginx.conf "$HOST:~/$REMOTE_DIR/"
# --delay-updates swaps files in at the end, so visitors never get a half-written page.
rsync -az --delete --delay-updates -e "${SSH[*]}" site-dist/ "$HOST:~/$REMOTE_DIR/site/"

echo "› start / reload nginx"
"${SSH[@]}" "$HOST" "cd ~/$REMOTE_DIR && docker compose up -d --remove-orphans --wait && docker compose exec -T web nginx -s reload"

echo "› verify"
"${SSH[@]}" "$HOST" "curl -fsS -o /dev/null -w 'local  %{http_code}\n' http://127.0.0.1:8806/"
curl -fsS -o /dev/null -w "public %{http_code}\n" "$URL/" || echo "public check failed (tunnel/DNS?)"
echo "✓ $URL"
