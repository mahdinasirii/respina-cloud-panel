#!/bin/sh
set -eu
python manage.py migrate --noinput
python manage.py configure_health
if [ "${SEED_DEMO:-0}" = 1 ]; then
    python manage.py seed_demo
fi
exec gunicorn --bind 0.0.0.0:8000 --workers 2 --timeout 30 config.wsgi:application
