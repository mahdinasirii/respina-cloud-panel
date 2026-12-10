#!/bin/sh
set -eu
python manage.py migrate --noinput
python manage.py configure_health
exec gunicorn --bind 0.0.0.0:8000 --workers 2 --timeout 30 config.wsgi:application
