#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
domain=${1:-}
email=${2:-}
if [[ ! $domain =~ ^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]([a-z0-9-]*[a-z0-9])?$ || ! $email =~ ^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$ ]]; then
  echo "Usage: bash scripts/init-production.sh panel.example.com ops@example.com" >&2
  exit 2
fi
command -v openssl >/dev/null
if [[ -e .env.production || -e .secrets ]]; then
  echo "Existing production configuration found. Preserve it when upgrading." >&2
  exit 1
fi
mkdir -- .secrets
for name in db_admin db_owner db_app db_health django_key; do
  openssl rand -hex 48 > ".secrets/$name"
  chmod 0444 ".secrets/$name"
done
(set -o noclobber; printf 'RESPINA_DOMAIN=%s\nACME_EMAIL=%s\n' "$domain" "$email" > .env.production)
echo "Deployment configuration created."
