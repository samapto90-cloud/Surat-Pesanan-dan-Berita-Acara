#!/usr/bin/env bash
set -euo pipefail

: "${DATABASE_URL:?DATABASE_URL wajib diisi}"
: "${BACKUP_PASSPHRASE:?BACKUP_PASSPHRASE wajib diisi}"

ROOT="${BACKUP_DIR:-./backups}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -p "$ROOT"
PLAIN="$ROOT/spba-$STAMP.sql.gz"
ENC="$PLAIN.enc"

pg_dump "$DATABASE_URL" | gzip -9 > "$PLAIN"
openssl enc -aes-256-cbc -pbkdf2 -salt -in "$PLAIN" -out "$ENC" -pass env:BACKUP_PASSPHRASE
rm -f "$PLAIN"
find "$ROOT" -name 'spba-*.sql.gz.enc' -mtime +30 -delete
echo "Backup terenkripsi: $ENC"
