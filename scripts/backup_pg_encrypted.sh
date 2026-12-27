#!/usr/bin/env bash
set -euo pipefail
umask 077

: "${DATABASE_MIGRATE_URL:?Set DATABASE_MIGRATE_URL}"
: "${BACKUP_PASSPHRASE:?Set BACKUP_PASSPHRASE}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/disdik_pbj}"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-30}"

mkdir -p "$BACKUP_DIR"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUT_FILE="${BACKUP_DIR}/disdik_pbj_${STAMP}.dump.enc"

# Dump format custom terkompresi -> enkripsi AES-256-CBC PBKDF2
pg_dump --format=custom --no-owner --no-acl "$DATABASE_MIGRATE_URL" \
  | openssl enc -aes-256-cbc -pbkdf2 -iter 200000 -salt \
      -pass env:BACKUP_PASSPHRASE \
      -out "$OUT_FILE"

test -s "$OUT_FILE" || { echo "ERROR: file backup kosong"; rm -f "$OUT_FILE"; exit 1; }

# Simpan checksum integritas sidecar
sha256sum "$OUT_FILE" > "${OUT_FILE}.sha256"

# Rotasi backup lebih lama dari retensi (default 30 hari)
find "$BACKUP_DIR" -type f \( -name "disdik_pbj_*.dump.enc" -o -name "disdik_pbj_*.sha256" \) \
  -mtime +"$RETENTION_DAYS" -delete

echo "Backup terenkripsi selesai: $OUT_FILE"
