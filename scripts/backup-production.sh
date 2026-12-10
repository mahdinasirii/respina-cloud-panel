#!/usr/bin/env bash
set -euo pipefail
umask 077
if [[ $# != 1 || $1 != /* || -e $1 ]]; then
  echo "Usage: bash scripts/backup-production.sh /absolute/path/new-backup.dump" >&2
  exit 2
fi
output=$1
cd "$(dirname "$0")/.."
temporary=$(mktemp "${output}.XXXXXX")
trap 'rm -f -- "$temporary"' EXIT
docker compose --env-file .env.production -f compose.production.yaml exec -T db \
  pg_dump --username respina_admin --dbname respina --format custom > "$temporary"
test -s "$temporary"
ln -- "$temporary" "$output"
printf 'Backup written to %s\n' "$output"
