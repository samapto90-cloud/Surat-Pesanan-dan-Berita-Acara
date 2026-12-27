-- Jalankan sebagai db_owner / superuser:
-- psql "$DATABASE_MIGRATE_URL" -v app_pw="'PASSWORD_ACAK_KUAT'" -f server/prisma/sql/01_security_hardening.sql

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_user') THEN
    CREATE ROLE app_user LOGIN NOINHERIT NOCREATEDB NOCREATEROLE NOSUPERUSER NOREPLICATION;
  END IF;
END
$$;

-- Set password dari variabel psql (jangan hardcode di repo)
ALTER ROLE app_user WITH PASSWORD :app_pw;

DO $$
BEGIN
  EXECUTE format('GRANT CONNECT ON DATABASE %I TO app_user', current_database());
END
$$;

-- Cabut hak default publik
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public FROM app_user;
GRANT USAGE ON SCHEMA public TO app_user;

-- Hak standar untuk tabel operasional (CRUD kecuali DELETE)
GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA public TO app_user;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO app_user;

-- Hak DELETE HANYA diizinkan pada tabel sementara sesi agar logout/cabut sesi berjalan
GRANT DELETE ON TABLE "Session" TO app_user;

-- Pastikan default tabel baru di masa depan tidak otomatis mendapat hak DELETE
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE ON TABLES TO app_user;

-- === KUNCI MUTLAK AUDIT LOG (APPEND-ONLY) ===
REVOKE UPDATE, DELETE, TRUNCATE ON TABLE "AuditLog" FROM app_user;
GRANT SELECT, INSERT ON TABLE "AuditLog" TO app_user;

-- Blokir hard-delete pada entitas inti pengadaan & jejak verifikasi
REVOKE DELETE, TRUNCATE ON TABLE
  "Contract",
  "ContractItem",
  "ContractSnapshot",
  "Disbursement",
  "Attachment",
  "DocumentVerification",
  "UnlockRequest"
FROM app_user;

-- Defense-in-depth: trigger penolak mutasi pada AuditLog
CREATE OR REPLACE FUNCTION prevent_audit_log_mutation()
RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'AuditLog bersifat append-only: operasi % ditolak.', TG_OP;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_audit_log_no_update_delete ON "AuditLog";
CREATE TRIGGER trg_audit_log_no_update_delete
BEFORE UPDATE OR DELETE ON "AuditLog"
FOR EACH ROW EXECUTE FUNCTION prevent_audit_log_mutation();

DROP TRIGGER IF EXISTS trg_audit_log_no_truncate ON "AuditLog";
CREATE TRIGGER trg_audit_log_no_truncate
BEFORE TRUNCATE ON "AuditLog"
FOR EACH STATEMENT EXECUTE FUNCTION prevent_audit_log_mutation();
