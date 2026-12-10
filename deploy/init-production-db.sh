#!/bin/sh
set -eu
export OWNER_PASSWORD="$(cat /run/secrets/db_owner)"
export APP_PASSWORD="$(cat /run/secrets/db_app)"
export GO_PASSWORD="$(cat /run/secrets/db_health)"
psql --set ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<'SQL'
\getenv owner_pw OWNER_PASSWORD
\getenv app_pw APP_PASSWORD
\getenv go_pw GO_PASSWORD
CREATE ROLE respina_owner LOGIN PASSWORD :'owner_pw';
CREATE ROLE respina_app LOGIN PASSWORD :'app_pw';
CREATE ROLE health_reader LOGIN PASSWORD :'go_pw';
REVOKE CONNECT, TEMPORARY ON DATABASE respina FROM PUBLIC;
GRANT CONNECT ON DATABASE respina TO respina_owner, respina_app, health_reader;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT CREATE, USAGE ON SCHEMA public TO respina_owner;
GRANT USAGE ON SCHEMA public TO respina_app, health_reader;
ALTER DEFAULT PRIVILEGES FOR ROLE respina_owner IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO respina_app;
ALTER DEFAULT PRIVILEGES FOR ROLE respina_owner IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO respina_app;
SQL
