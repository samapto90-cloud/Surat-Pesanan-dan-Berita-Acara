# SP dan BA

Aplikasi penyusunan **Surat Pesanan** dan **Berita Acara pencairan** untuk Dinas Pendidikan Kota Batam.

Target host frontend produksi: `https://pengadaan.sakubijak.com`. Host statis sebelumnya: `https://sampan.sakubijak.com`.

## Isi aplikasi

- Master data OPD, pejabat (PA dan PPK terpisah), penyedia, dan anggaran
- Unggah DPA (PDF atau gambar) sebagai rujukan pagu, kegiatan, dan kode rekening
- Input paket berdasarkan sumber kontraknya: e-purchasing INAPROC (Surat Pesanan), pencatatan non-tender (SPK pengadaan langsung), atau SPSE untuk konstruksi dan konsultan. Paket bisa ditambah atau dihapus, dengan minimal satu paket tersisa
- Lokasi pekerjaan dan lokasi serah terima dapat lebih dari satu, masing-masing dibuka di Google Maps. Daftar lokasi tercetak pada SPK, Surat Pesanan, PPBJ, dan BAST
- Pratinjau dan cetak dokumen kontrak, termasuk undangan pengadaan langsung, HPS atau daftar kuantitas kosong, Berita Acara Koreksi Aritmatik, Berita Acara Evaluasi Penawaran, Berita Acara Klarifikasi dan Negosiasi Teknis dan Harga, Surat Penawaran Penyedia, Surat Penunjukan Penyedia Barang/Jasa, SPK atau Surat Pesanan beserta syarat umumnya, Surat Perintah Mulai Kerja, dan Surat Pernyataan Penggunaan Produk Dalam Negeri
- Register Pencairan & Pembayaran untuk kontrak aplikasi maupun kontrak eksternal INAPROC, SPSE, atau sistem lain, dengan 15 dokumen cetak yang sama pada setiap transaksi. Surat Pernyataan Penggunaan PDN dan SPMK tetap di menu Dokumen Kontrak.
- Tujuh dokumen Klaster 2 siap cetak: PPBJ, lampiran PPBJ, BAPP, BAST, lampiran BAST, BA Penyerahan, dan lampiran BA Penyerahan, dibaca dari kontrak dan pencairan yang sama
- Tujuh dokumen penyelesaian siap cetak: Resume Kontrak, BA Pemeriksaan Administratif beserta lampirannya, BA Pembayaran, Lembar Penyerahan, Kartu Kendali landscape, dan Bukti Pengeluaran Kas, plus Cetak Bundel 15 dokumen
- Cek konsistensi sebelum cetak
- Tampilan kaca buram yang tembus, tepi berkilau, mode terang dan gelap, empat tema elemen (Water, Flame, Thunder, Sakura), menu yang memantul saat kursor diarahkan, teks menu yang lebih tebal dan proporsional, serta dashboard ringkas
- Login dua peran: Admin dan Operator, dengan MFA untuk Admin
- Alur hard copy: draf, menunggu tanda tangan, scan terunggah, input SIPD-RI, sudah dibayar, diarsipkan
- Panel Admin & Keamanan untuk akun, sesi, master pejabat, pagu, dan audit

Data contoh memakai nama jabatan dan placeholder. Tidak ada NIP, NPWP, atau rekening pejabat sungguhan.

## Menjalankan secara lokal

Frontend yang ada tetap HTML/CSS/JavaScript. Backend produksi ada di `server/` (Fastify, Prisma, PostgreSQL).

1. Salin `.env.example` menjadi environment server. Produksi memakai user `app_user` untuk `DATABASE_URL` dan `db_owner` untuk `DATABASE_MIGRATE_URL`. Lokal boleh memakai penyimpanan unggah lokal.
2. Jalankan migrasi dan API:

```bash
cd server
npm install
npx prisma migrate deploy
npm run seed
npm run dev
```

Buka `http://127.0.0.1:8787`.

Akun awal:

- Admin: `admin` / `Admin#2026` (wajib MFA)
- Operator: `operator` / `Susun#2026`

Hanya Admin dan Operator yang masuk ke aplikasi. PPTK, PPK, PA, BPP, dan Pengurus Barang meninjau serta menandatangani hard copy.

Data paket tersimpan di PostgreSQL melalui API. Tema tampilan tetap di penyimpanan peramban.

## Produksi dengan Docker Compose

Isi `.env` dari `.env.example`, ganti semua placeholder, lalu:

```bash
docker compose up -d --build
```

Postgres hanya terbuka di `127.0.0.1:5432`. API hanya terbuka di `127.0.0.1:3001`. HTTPS diarahkan melalui Nginx, Caddy, atau Cloudflare. Health check API: `GET /api/health`.

## Host produksi

Frontend produksi memakai `https://pengadaan.sakubijak.com`. Host statis `sampan.sakubijak.com` memakai PHP dan MySQL Hostinger. `GET /api/health` di host itu mengembalikan `backend: hostinger`, sehingga login tetap memakai akun lokal, sementara data paket disimpan di MySQL dan disalin ke folder OneDrive `Database Aplikasi SP dan BA`. Salin `api/config.example.php` menjadi `api/config.php` di server; berkas itu tidak masuk repositori. Jika `GET /api/health` tidak tersedia, aplikasi memakai login lokal dan data paket di peramban, termasuk akun lama `penyusun`, `pemeriksa`, serta `bendahara`. Setelah API Fastify aktif di host yang sama, login, audit, dan penyimpanan paket beralih ke server. Produksi penuh memakai Docker Compose atau proses Node yang setara, dengan HTTPS di depan API.
