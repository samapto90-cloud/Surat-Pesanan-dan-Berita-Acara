#!/bin/sh
set -eu

: "${APP_USER_PASSWORD:?APP_USER_PASSWORD wajib diisi}"

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
  -v app_pw="$APP_USER_PASSWORD" \
  -v db_name="$POSTGRES_DB" \
  -v owner="$POSTGRES_USER" <<'SQL'
SELECT set_config('app.user_pw', :'app_pw', false);
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_user') THEN
    EXECUTE format('CREATE ROLE app_user LOGIN PASSWORD %L', current_setting('app.user_pw'));
  ELSE
    EXECUTE format('ALTER ROLE app_user LOGIN PASSWORD %L', current_setting('app.user_pw'));
  END IF;
END
$$;
GRANT CONNECT ON DATABASE :"db_name" TO app_user;
GRANT USAGE ON SCHEMA public TO app_user;
ALTER DEFAULT PRIVILEGES FOR ROLE :"owner" IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO app_user;
ALTER DEFAULT PRIVILEGES FOR ROLE :"owner" IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO app_user;
SQL
