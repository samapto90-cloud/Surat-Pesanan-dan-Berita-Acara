# SP dan BA

Aplikasi penyusunan **Surat Pesanan** dan **Berita Acara pencairan** untuk Dinas Pendidikan Kota Batam.

Target host: `https://sampan.sakubijak.com`

## Isi aplikasi

- Master data OPD, pejabat (PA dan PPK terpisah), penyedia, dan anggaran
- Unggah DPA (PDF atau gambar) sebagai rujukan pagu, kegiatan, dan kode rekening
- Input paket berdasarkan sumber kontraknya: e-purchasing INAPROC (Surat Pesanan), pencatatan non-tender (SPK pengadaan langsung), atau SPSE untuk konstruksi dan konsultan. Paket bisa ditambah atau dihapus, dengan minimal satu paket tersisa
- Pratinjau dan cetak dokumen kontrak, termasuk undangan pengadaan langsung, HPS atau daftar kuantitas kosong, Berita Acara Koreksi Aritmatik, Berita Acara Evaluasi Penawaran, Berita Acara Klarifikasi dan Negosiasi Teknis dan Harga, Surat Penawaran Penyedia, Surat Penunjukan Penyedia Barang/Jasa, SPK atau Surat Pesanan beserta syarat umumnya, Surat Perintah Mulai Kerja, dan Surat Pernyataan Penggunaan Produk Dalam Negeri
- Register Pencairan & Pembayaran untuk kontrak aplikasi maupun kontrak eksternal INAPROC, SPSE, atau sistem lain, dengan 15 dokumen cetak yang sama pada setiap transaksi. Surat Pernyataan Penggunaan PDN dan SPMK tetap di menu Dokumen Kontrak.
- Tujuh dokumen Klaster 2 siap cetak: PPBJ, lampiran PPBJ, BAPP, BAST, lampiran BAST, BA Penyerahan, dan lampiran BA Penyerahan, dibaca dari kontrak dan pencairan yang sama
- Tujuh dokumen penyelesaian siap cetak: Resume Kontrak, BA Pemeriksaan Administratif beserta lampirannya, BA Pembayaran, Lembar Penyerahan, Kartu Kendali landscape, dan Bukti Pengeluaran Kas, plus Cetak Bundel 15 dokumen
- Cek konsistensi sebelum cetak
- Tampilan kaca buram yang tembus, tepi berkilau, mode terang dan gelap, empat tema elemen (Water, Flame, Thunder, Sakura), menu yang memantul saat kursor diarahkan, teks menu yang lebih tebal dan proporsional, serta dashboard ringkas
- Login dengan nama pengguna, kata sandi, dan tahun anggaran
- Peran yang mudah dibaca: Admin, Penyusun dokumen, Pemeriksa, Bendahara, plus peran tambahan yang bisa dihapus
- Jejak aktivitas per tahun anggaran

Data contoh memakai nama jabatan dan placeholder. Tidak ada NIP, NPWP, atau rekening pejabat sungguhan.

## Menjalankan secara lokal

Tidak perlu proses build. Dari folder repo:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Buka `http://127.0.0.1:8000`.

Akun awal:

- Admin: `admin` / `Admin#2026`
- Penyusun dokumen: `penyusun` / `Susun#2026`
- Pemeriksa: `pemeriksa` / `Cek#2026`
- Bendahara: `bendahara` / `Bayar#2026`

Data isian tersimpan per tahun anggaran di `localStorage` peramban. Berkas DPA tersimpan di IndexedDB peramban yang sama, maksimal 20 MB. Login ini mengatur akses di peramban yang sama.

## Unggah ke Hostinger

Unggah seluruh berkas repo (kecuali `.git`) ke document root subdomain `sampan.sakubijak.com`. `index.html` harus berada di akar subdomain.
