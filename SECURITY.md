# Keamanan SP dan BA

Aplikasi produksi memakai backend di `/server`. Rahasia hanya dibaca dari environment server.

## Rahasia

- `DATABASE_URL`
- `SESSION_SECRET`
- `FIELD_ENCRYPTION_KEY` (64 karakter hex)
- `GOOGLE_DRIVE_CREDENTIALS`

Jangan menaruh nilai ini di `VITE_*`, `localStorage`, atau berkas frontend.

## Autentikasi

- Kata sandi di-hash dengan Argon2id.
- Sesi memakai cookie opaque `HttpOnly`, `SameSite=Lax`, dan `Secure` di produksi.
- Idle timeout 20 menit, batas absolut 8 jam.
- Lima kali gagal masuk mengunci akun secara bertahap.
- MFA TOTP wajib untuk Admin. Operator mengikuti sakelar `mfaRequired`.

## Data sensitif

NPWP dan nomor rekening dienkripsi AES-256-GCM. Daftar API hanya menampilkan versi tersamar. Membuka data lengkap wajib mengisi alasan dan tercatat di `AuditLog`.

## Unggahan

Hanya PDF, JPG, PNG, dan XLSX. Berkas diperiksa dari ekstensi dan magic bytes, maksimal 10 MB, lalu diunduh melalui proxy backend.

## Audit

`AuditLog` bersifat append-only dan dirantai hash. Admin dapat menjalankan verifikasi integritas dan mengunduh Audit Pack.
