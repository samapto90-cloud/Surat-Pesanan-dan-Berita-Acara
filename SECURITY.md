# Keamanan SP dan BA

Aplikasi produksi memakai backend di `/server`. Rahasia hanya dibaca dari environment server.

## Rahasia

- `DATABASE_URL` untuk runtime API (`app_user`, hak terbatas)
- `DATABASE_MIGRATE_URL` untuk migrasi Prisma dan backup (`db_owner`)
- `SESSION_SECRET` (`openssl rand -base64 32`)
- `FIELD_ENCRYPTION_KEY` (tepat 32 byte setelah base64-decode)
- `NPWP_HMAC_KEY` (`openssl rand -base64 32`)
- `GOOGLE_SERVICE_ACCOUNT_JSON_BASE64` dan `GOOGLE_DRIVE_ROOT_FOLDER_ID`
- `BACKUP_PASSPHRASE`

Jangan menaruh nilai ini di `VITE_*`, `localStorage`, atau berkas frontend.

## Autentikasi

- Kata sandi di-hash dengan Argon2id.
- Sesi memakai cookie opaque `HttpOnly`, `SameSite=Lax`, dan `Secure` di produksi.
- Idle timeout 20 menit, batas absolut 8 jam.
- Lima kali gagal masuk mengunci akun secara bertahap.
- MFA TOTP wajib untuk Admin. Operator mengikuti sakelar `mfaRequired`. Issuer MFA: `DisdikBatam-PBJ`.

## Data sensitif

NPWP dan nomor rekening dienkripsi AES-256-GCM. Hash grouping NPWP memakai HMAC-SHA256 dengan `NPWP_HMAC_KEY`. Daftar API hanya menampilkan versi tersamar. Membuka data lengkap wajib mengisi alasan dan tercatat di `AuditLog`.

## Unggahan

Hanya PDF, JPG, PNG, dan XLSX. Berkas diperiksa dari ekstensi dan magic bytes, maksimal 10 MB, lalu diunggah ke folder Drive privat dan diunduh melalui proxy backend.

## Audit

`AuditLog` bersifat append-only dan dirantai hash. Admin dapat menjalankan verifikasi integritas dan mengunduh Audit Pack.

Backup terenkripsi memakai `scripts/backup_pg_encrypted.sh` dengan `DATABASE_MIGRATE_URL`, `BACKUP_PASSPHRASE`, `BACKUP_DIR`, dan `BACKUP_RETENTION_DAYS`. Berkas keluaran: `disdik_pbj_<stempel>.dump.enc` plus sidecar `.sha256`.

Restore hanya ke database staging/recovery:

```bash
TARGET_DATABASE_URL=postgresql://... BACKUP_PASSPHRASE=... \
  scripts/restore_pg_encrypted.sh /path/disdik_pbj_<stempel>.dump.enc
```

Setelah migrasi, jalankan pengerasan hak `app_user` sebagai `db_owner`:

```bash
psql "$DATABASE_MIGRATE_URL" -v app_pw="'PASSWORD_ACAK_KUAT'" -f server/prisma/sql/01_security_hardening.sql
```
