#!/usr/bin/env bash
set -euo pipefail

: "${DATABASE_MIGRATE_URL:?DATABASE_MIGRATE_URL wajib diisi}"
: "${APP_USER_PASSWORD:?APP_USER_PASSWORD wajib diisi}"

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
psql "$DATABASE_MIGRATE_URL" -v ON_ERROR_STOP=1 -v app_pw="'${APP_USER_PASSWORD}'" -f "$ROOT/prisma/sql/01_security_hardening.sql"
