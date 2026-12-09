#!/bin/sh
set -eu
psql --set ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<'SQL'
\getenv app_password POSTGRES_PASSWORD_APP
\getenv health_password HEALTH_DB_PASSWORD
CREATE ROLE respina_app LOGIN PASSWORD :'app_password';
CREATE ROLE health_reader LOGIN PASSWORD :'health_password';
REVOKE CONNECT, TEMPORARY ON DATABASE respina FROM PUBLIC;
GRANT CONNECT ON DATABASE respina TO respina_app, health_reader;
GRANT USAGE, CREATE ON SCHEMA public TO respina_app;
GRANT USAGE ON SCHEMA public TO health_reader;
SQL
