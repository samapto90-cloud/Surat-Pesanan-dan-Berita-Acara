#!/usr/bin/env bash
set -euo pipefail
umask 077

ENC_FILE="${1:?Pemakaian: ./restore_pg_encrypted.sh <path_file.dump.enc>}"
: "${TARGET_DATABASE_URL:?Set TARGET_DATABASE_URL (gunakan DB staging/recovery)}"
: "${BACKUP_PASSPHRASE:?Set BACKUP_PASSPHRASE}"

# 1. Verifikasi integritas checksum sebelum dekripsi
sha256sum -c "${ENC_FILE}.sha256"

TMPDIR_RESTORE="$(mktemp -d)"
trap 'rm -rf "$TMPDIR_RESTORE"' EXIT

DECRYPTED="${TMPDIR_RESTORE}/restore.dump"

openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 \
  -pass env:BACKUP_PASSPHRASE \
  -in "$ENC_FILE" \
  -out "$DECRYPTED"

pg_restore --clean --if-exists --no-owner --no-acl \
  --dbname="$TARGET_DATABASE_URL" "$DECRYPTED"

echo "Restore selesai. Cek jumlah data & integritas AuditLog:"
psql "$TARGET_DATABASE_URL" -c 'SELECT table_name, (xpath('\''/row/cnt/text()'\'', query_to_xml(format('\''SELECT count(*) AS cnt FROM %I.%I'\'', table_schema, table_name), false, true, '\'''\'')))[1]::text::int AS row_count FROM information_schema.tables WHERE table_schema = '\''public'\'' ORDER BY table_name;'
