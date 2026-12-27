#!/usr/bin/env bash
set -euo pipefail

DUMP_URL="${DATABASE_MIGRATE_URL:-${DATABASE_URL:-}}"
: "${DUMP_URL:?DATABASE_MIGRATE_URL atau DATABASE_URL wajib diisi}"
: "${BACKUP_PASSPHRASE:?BACKUP_PASSPHRASE wajib diisi}"

if [ "${#BACKUP_PASSPHRASE}" -lt 32 ]; then
  echo "BACKUP_PASSPHRASE minimal 32 karakter" >&2
  exit 1
fi

ROOT="${BACKUP_DIR:-./backups}"
RETENTION="${BACKUP_RETENTION_DAYS:-30}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -p "$ROOT"
PLAIN="$ROOT/spba-$STAMP.sql.gz"
ENC="$PLAIN.enc"

pg_dump "$DUMP_URL" | gzip -9 > "$PLAIN"
openssl enc -aes-256-cbc -pbkdf2 -salt -in "$PLAIN" -out "$ENC" -pass env:BACKUP_PASSPHRASE
rm -f "$PLAIN"
find "$ROOT" -name 'spba-*.sql.gz.enc' -mtime +"$RETENTION" -delete
echo "Backup terenkripsi: $ENC"
