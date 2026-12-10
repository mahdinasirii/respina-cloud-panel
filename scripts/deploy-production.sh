#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
exec 9>.deploy.lock
flock -n 9 || { echo "Another deployment is running." >&2; exit 1; }
compose=(docker compose --env-file .env.production -f compose.production.yaml)
"${compose[@]}" config -q
"${compose[@]}" --profile maintenance build
"${compose[@]}" up -d --wait --wait-timeout 120 db
"${compose[@]}" run --rm migrate
"${compose[@]}" up -d --wait --wait-timeout 120
"${compose[@]}" ps
