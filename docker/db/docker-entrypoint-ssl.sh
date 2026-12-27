#!/bin/sh
set -eu

SSL_DIR=/var/lib/postgresql/ssl
mkdir -p "$SSL_DIR"
if [ ! -f "$SSL_DIR/server.crt" ] || [ ! -f "$SSL_DIR/server.key" ]; then
  openssl req -new -x509 -days 3650 -nodes -text \
    -out "$SSL_DIR/server.crt" \
    -keyout "$SSL_DIR/server.key" \
    -subj "/CN=db"
  chmod 600 "$SSL_DIR/server.key"
  chown -R postgres:postgres "$SSL_DIR" || true
fi

exec docker-entrypoint.sh postgres \
  -c ssl=on \
  -c ssl_cert_file="$SSL_DIR/server.crt" \
  -c ssl_key_file="$SSL_DIR/server.key"
