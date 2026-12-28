let sasaranPeringatanTertunda = null;

function nonTenderPeringatan(state) {
  if (typeof paketProsesNonTender === "function") return paketProsesNonTender(state && state.kontrak);
  return Boolean(state && state.kontrak && state.kontrak.mode === "SPK");
}

function idxPenyediaAktif(state) {
  const daftar = typeof daftarPenyedia === "function" ? daftarPenyedia(state) : [];
  const id = (state && (state.penyediaId || (state.kontrak && state.kontrak.penyediaId))) || "";
  const idx = daftar.findIndex((row) => row.id === id);
  return idx < 0 ? 0 : idx;
}

function idxPejabatAktif(state, peran) {
  const daftar = typeof daftarOrangPejabat === "function" ? daftarOrangPejabat(state, peran) : [];
  const id = state && state.pejabatPilihan && state.pejabatPilihan[peran];
  const idx = daftar.findIndex((row) => row.id === id);
  return idx < 0 ? 0 : idx;
}

function idxItemKode(state, kode) {
  const items = (state && state.kontrak && state.kontrak.items) || [];
  const idx = items.findIndex((row) => String(row.kode || "") === String(kode || ""));
  return idx < 0 ? 0 : idx;
}

function pathPejabat(state, peran, field) {
  return '[data-path="daftarPejabat.' + peran + "." + idxPejabatAktif(state, peran) + "." + field + '"]';
}

function pathPenyedia(state, field) {
  return '[data-path="daftarPenyedia.' + idxPenyediaAktif(state) + "." + field + '"]';
}

function sasaran(page, extra) {
  return Object.assign({ page: page || "input" }, extra || {});
}

function sasaranKontrak(doc, selector) {
  return sasaran("kontrak", { doc: doc, selector: selector, kontrakPicked: true });
}

function sasaranInput(tab, selector) {
  return sasaran("input", { tab: tab, selector: selector });
}

function sasaranMaster(selector) {
  return sasaran("master", { selector: selector });
}

function sasaranCair(extra) {
  return sasaran("pencairan", Object.assign({ cairTab: "rincian" }, extra || {}));
}

function peranDariTeksPejabat(teks) {
  const nilai = String(teks || "").toLowerCase();
  if (typeof PERAN_PEJABAT !== "undefined") {
    const cocok = PERAN_PEJABAT.find((row) => nilai.indexOf(String(row.label || "").toLowerCase()) >= 0 || nilai.indexOf(String(row.singkat || "").toLowerCase()) >= 0 || nilai.indexOf(row.id) >= 0);
    if (cocok) return cocok.id;
  }
  if (/pptk/.test(nilai)) return "pptk";
  if (/ppk|komitmen/.test(nilai)) return "ppk";
  if (/\bpa\b|pengguna anggaran/.test(nilai)) return "pa";
  if (/kpa/.test(nilai)) return "kpa";
  if (/pengadaan|\bpp\b/.test(nilai)) return "pp";
  return "ppk";
}

function kodeDariJudul(title, pola) {
  const match = String(title || "").match(pola);
  return match ? match[1] : "";
}

function teksMemuatHargaSatuan(teks, harga) {
  if (typeof teksMemuatAngkaUtuh === "function") return teksMemuatAngkaUtuh(teks, harga, true) || teksMemuatAngkaUtuh(teks, harga, false);
  return Number(harga) > 0 && String(teks || "").includes(formatAngkaId(harga, true));
}

function undanganBocorSasaran(state) {
  const html = typeof renderUndangan === "function" ? renderUndangan(state) : "";
  const sumber = ((state.hps && state.hps.sumberReferensiHps) || []);
  const idxSumber = sumber.findIndex((row) => row.namaSumber && html.includes(row.namaSumber));
  if (idxSumber >= 0) return sasaranKontrak("hps", '[data-path="hps.sumberReferensiHps.' + idxSumber + '.namaSumber"]');
  if (/Kertas Kerja Referensi/.test(html)) return sasaranKontrak("hps", '[data-path="hps.tampilkanLampiranSumberHps"]');
  const hargaBocor = ((state.kontrak && state.kontrak.items) || []).map((it) => Number(it.hargaHps) || 0).find((hs) => teksMemuatHargaSatuan(html, hs));
  const cfg = (state && state.undangan) || {};
  if (hargaBocor && teksMemuatHargaSatuan(cfg.lampiranUndangan, hargaBocor)) return sasaranKontrak("undangan", '[data-path="undangan.lampiranUndangan"]');
  if (hargaBocor && teksMemuatHargaSatuan(cfg.teleponLayananPengadaan, hargaBocor)) return sasaranKontrak("undangan", '[data-path="undangan.teleponLayananPengadaan"]');
  const jadwal = cfg.jadwalPengadaan || [];
  const idxTahap = jadwal.findIndex((row) => hargaBocor && teksMemuatHargaSatuan(row && row.namaTahap, hargaBocor));
  if (idxTahap >= 0) return sasaranKontrak("undangan", '[data-path="undangan.jadwalPengadaan.' + idxTahap + '.namaTahap"]');
  if (hargaBocor) return sasaranInput("items", '[data-item="0"][data-field="hargaHps"]');
  return sasaranKontrak("undangan", '[data-path="undangan.lampiranUndangan"]');
}

function sasaranHps28(state) {
  return sasaranKontrak("hps", '[data-path="hps.tanggalHps"]');
}

function sasaranBatasPemasukan(state) {
  if (nonTenderPeringatan(state)) return sasaranInput("nomor", '[data-path="kontrak.tanggal.penawaran"]');
  return sasaranKontrak("hps", '[data-path="hps.batasAkhirPemasukanPenawaran"]');
}

function sasaranTanggalProses(state, kunci, doc, selectorDoc) {
  if (nonTenderPeringatan(state) || ["undangan", "penawaran", "koreksi", "evaluasi", "negosiasi", "sppbj", "spk", "spmk", "tkdn"].includes(kunci)) {
    return sasaranInput("nomor", '[data-path="kontrak.tanggal.' + kunci + '"]');
  }
  return sasaranKontrak(doc, selectorDoc);
}

function sasaranPeringatan(issue, state) {
  const title = String((issue && issue.title) || "");
  const detail = String((issue && issue.detail) || "");
  const st = state || {};
  const itemsTab = sasaranInput("items", '[data-item="0"][data-field="hargaHps"]');

  if (title === "Penetapan HPS melewati batas 28 hari kerja") return sasaranHps28(st);
  if (title === "Undangan membocorkan rincian HPS") return undanganBocorSasaran(st);
  if (title === "Tanggal HPS jatuh pada akhir pekan" || title === "Tanggal HPS jatuh pada hari libur nasional") {
    return sasaranKontrak("hps", '[data-path="hps.tanggalHps"]');
  }
  if (title === "Total HPS melebihi pagu anggaran" || title === "Total HPS melebihi pagu") {
    return sasaranInput("items", '[data-item="0"][data-field="hargaHps"]');
  }
  if (title === "Volume HPS kosong") {
    const kode = detail.split(" ")[0];
    return sasaranInput("items", '[data-item="' + idxItemKode(st, kode) + '"][data-field="volHps"]');
  }
  if (title === "Harga satuan HPS kosong") {
    const kode = detail.split(" ")[0];
    return sasaranInput("items", '[data-item="' + idxItemKode(st, kode) + '"][data-field="hargaHps"]');
  }
  if (title === "Kertas kerja sumber HPS belum diisi") return sasaranKontrak("hps", "#btn-hps-sumber");
  if (title === "Mode BQ membocorkan harga HPS") return sasaranKontrak("hps", '[data-hps-mode="BQ"]');
  if (title === "Ejaan lokasi perlu diseragamkan") return sasaranInput("umum", '[data-path="kontrak.lokasi"]');
  if (title === "Terbilang belum sesuai EYD") return sasaranInput("items", '[data-item="0"][data-field="hargaHps"]');
  if (title === "NIP PPK belum diisi" || title === "NIP PPK tidak konsisten" || title === "NIP PPK tidak seragam") {
    return sasaranMaster(pathPejabat(st, "ppk", "nip"));
  }

  if (title === "Tanggal undangan melewati tahap pertama" || title === "Tanggal undangan jatuh pada hari libur atau akhir pekan") {
    return sasaranInput("nomor", '[data-path="kontrak.tanggal.undangan"]');
  }
  if (title === "Tanggal jadwal beda tahun anggaran" || title === "Tanggal selesai mendahului tanggal mulai" || title === "Urutan jadwal mundur" || title === "Jadwal jatuh pada hari libur atau akhir pekan") {
    if (nonTenderPeringatan(st)) return sasaranInput("nomor", '[data-path="kontrak.tanggal.undangan"]');
    return sasaranKontrak("undangan", '[data-path="undangan.jadwalPengadaan.0.tanggalMulai"]');
  }
  if (title === "Jam tahap bertabrakan") return sasaranKontrak("undangan", '[data-path="undangan.jadwalPengadaan.0.jamMulai"]');
  if (title === "Identitas paket jadwal tidak sesuai") return sasaranInput("umum", '[data-path="kontrak.namaPaket"]');

  if (title === "Tanggal BA jatuh pada akhir pekan" || title === "Tanggal BA jatuh pada hari libur nasional" || title === "Tahun tanggal BA tidak cocok") {
    return sasaranInput("nomor", '[data-path="kontrak.tanggal.koreksi"]');
  }
  if (title === "Urutan tanggal terbalik") {
    if (/Undangan/.test(detail)) return sasaranInput("nomor", '[data-path="kontrak.tanggal.undangan"]');
    if (/Penawaran/.test(detail)) return sasaranInput("nomor", '[data-path="kontrak.tanggal.penawaran"]');
    if (/Berita Acara/.test(detail)) return sasaranInput("nomor", '[data-path="kontrak.tanggal.koreksi"]');
    if (/Negosiasi/.test(detail)) return sasaranInput("nomor", '[data-path="kontrak.tanggal.negosiasi"]');
    return sasaranInput("nomor", '[data-path="kontrak.tanggal.spk"]');
  }
  if (title === "Total koreksi melebihi pagu") return sasaranInput("items", '[data-item="0"][data-field="hargaPen"]');
  if (/^Volume item .+ berbeda dari HPS$/.test(title)) {
    const kode = kodeDariJudul(title, /^Volume item (.+) berbeda dari HPS$/);
    return sasaranInput("items", '[data-item="' + idxItemKode(st, kode) + '"][data-field="volPen"]');
  }
  if (/^Item .+ tanpa harga$/.test(title) || /^Item .+ harga satuan timpang$/.test(title)) {
    const kode = kodeDariJudul(title, /^Item (.+) (?:tanpa harga|harga satuan timpang)$/);
    return sasaranInput("items", '[data-item="' + idxItemKode(st, kode) + '"][data-field="hargaPen"]');
  }
  if (title === "Jumlah rincian penawaran berbeda dari harga tercantum" || title === "Ada selisih aritmatik terhadap penawaran") {
    return sasaranKontrak("koreksi", '[data-path="koreksi.totalPenawaranTertulis"]');
  }
  if (title === "Penawaran terkoreksi melebihi HPS") return sasaranInput("items", '[data-item="0"][data-field="hargaPen"]');
  if (title === "Nomor BA masih kosong atau contoh") return sasaranInput("nomor", '[data-path="kontrak.nomor.koreksi"]');
  if (title === "Status PKP penyedia belum dipilih") return sasaranMaster(pathPenyedia(st, "statusPkp"));
  if (title === "Masih ada teks contoh lama") return sasaranInput("umum", '[data-path="kontrak.namaPaket"]');

  if (title === "Tanggal BA evaluasi jatuh pada akhir pekan" || title === "Tanggal BA evaluasi jatuh pada hari libur nasional") {
    return sasaranInput("nomor", '[data-path="kontrak.tanggal.evaluasi"]');
  }
  if (title === "Tanggal evaluasi mendahului koreksi aritmatik") return sasaranInput("nomor", '[data-path="kontrak.tanggal.evaluasi"]');
  if (title === "Tanggal negosiasi mendahului evaluasi") return sasaranInput("nomor", '[data-path="kontrak.tanggal.negosiasi"]');
  if (title === "Jam evaluasi mendahului selesai koreksi") return sasaranKontrak("eva", '[data-path="evaluasiBa.jamMulaiEvaluasi"]');
  if (title === "Jam evaluasi melewati mulai negosiasi") return sasaranKontrak("eva", '[data-path="evaluasiBa.jamSelesaiEvaluasi"]');
  if (title === "Kualifikasi masih memakai istilah arsip lama") return sasaranKontrak("eva", '[data-eva="evaluasiKualifikasi"][data-idx="0"][data-field="dokumenBukti"]');
  if (title === "Ejaan pembuktian perlu diseragamkan") return sasaranKontrak("eva", '[data-eva="evaluasiKualifikasi"][data-idx="0"][data-field="pembuktian"]');
  if (title === "Unsur tidak ada tetapi ditandai memenuhi syarat") return sasaranKontrak("eva", '[data-eva="evaluasiAdm"][data-idx="0"][data-field="hasil"]');
  if (title === "Unsur kualifikasi tidak ada tetapi ditandai memenuhi syarat") return sasaranKontrak("eva", '[data-eva="evaluasiKualifikasi"][data-idx="0"][data-field="evaluasi"]');
  if (title === "Evaluasi penawaran dinyatakan GUGUR") return sasaranKontrak("eva", '[data-eva="evaluasiAdm"][data-idx="0"][data-field="hasil"]');

  if (title === "Tanggal BA negosiasi jatuh pada akhir pekan" || title === "Tanggal BA negosiasi jatuh pada hari libur nasional" || title === "Tanggal negosiasi mendahului koreksi aritmatik") {
    return sasaranInput("nomor", '[data-path="kontrak.tanggal.negosiasi"]');
  }
  if (title === "Tanggal SPK mendahului negosiasi") return sasaranInput("nomor", '[data-path="kontrak.tanggal.spk"]');
  if (title === "Jam negosiasi mendahului selesai koreksi") return sasaranKontrak("negosiasi", '[data-path="negosiasi.jamMulaiNegosiasi"]');
  if (title === "Harga satuan negosiasi lebih tinggi dari harga penawaran" || title === "Total negosiasi melebihi HPS" || title === "Total negosiasi melebihi pagu" || title === "Total negosiasi naik dari penawaran terkoreksi" || title === "Nilai negosiasi melebihi HPS") {
    return sasaranKontrak("negosiasi", '[data-item="0"][data-field="hsNegosiasi"]');
  }
  if (/^Harga satuan negosiasi item .+ melebihi HPS$/.test(title) || /^Harga negosiasi item .+ masih kosong$/.test(title)) {
    const kode = kodeDariJudul(title, /^Harga (?:satuan )?negosiasi item (.+) (?:melebihi HPS|masih kosong)$/);
    return sasaranKontrak("negosiasi", '[data-item="' + idxItemKode(st, kode) + '"][data-field="hsNegosiasi"]');
  }
  if (title === "Aspek klarifikasi teknis belum sesuai") return sasaranKontrak("negosiasi", '[data-aspek="0"][data-field="status"]');
  if (title === "Masa pelaksanaan tidak sesuai kalender") return sasaranInput("nomor", '[data-path="kontrak.tanggal.mulai"]');

  if (title === "Tanggal penawaran jatuh pada akhir pekan" || title === "Tanggal penawaran jatuh pada hari libur nasional" || title === "Tanggal penawaran mendahului undangan") {
    return sasaranInput("nomor", '[data-path="kontrak.tanggal.penawaran"]');
  }
  if (title === "Tanggal koreksi mendahului penawaran") return sasaranInput("nomor", '[data-path="kontrak.tanggal.koreksi"]');
  if (title === "Total penawaran melebihi HPS" || title === "Ada harga satuan penawaran kosong") {
    return sasaranInput("items", '[data-item="0"][data-field="hargaPen"]');
  }
  if (title === "Ruang kop terlalu sempit" || title === "Ruang kop sangat tinggi") {
    return sasaranKontrak("penawaran", '[data-path="penawaran.kopPenyediaConfig.tinggiRuangKopMm"]');
  }
  if (title === "Nomor penawaran masih kosong" || title === "Nomor penawaran masih nomor contoh") {
    return sasaranInput("nomor", '[data-path="kontrak.nomor.penawaran"]');
  }
  if (title === "Kop instansi bocor di surat penawaran") return sasaranKontrak("penawaran", '[data-path="penawaran.kopPenyediaConfig.modeCetakKop"]');
  if (title === "Status pajak perlu diselaraskan") {
    if (/belum PKP|belum dipilih/.test(detail) || /status penyedia belum PKP/.test(detail)) return sasaranMaster(pathPenyedia(st, "statusPkp"));
    return sasaranKontrak("hps", '[data-path="koreksi.opsiPajak"]');
  }

  if (title === "SPPBJ belum boleh diterbitkan") {
    if (/evaluasi/i.test(detail)) return sasaranKontrak("eva", '[data-eva="evaluasiAdm"][data-idx="0"][data-field="hasil"]');
    return sasaranKontrak("negosiasi", '[data-item="0"][data-field="hsNegosiasi"]');
  }
  if (title === "Tanggal BAHP jatuh pada akhir pekan" || title === "Tanggal BAHP jatuh pada hari libur nasional" || title === "Tanggal BAHP mendahului negosiasi") {
    if (nonTenderPeringatan(st)) return sasaranInput("nomor", '[data-path="sppbj.tanggalBahp"]');
    return sasaranKontrak("sppbj", '[data-path="sppbj.tanggalBahp"]');
  }
  if (title === "Tanggal SPPBJ jatuh pada akhir pekan" || title === "Tanggal SPPBJ jatuh pada hari libur nasional" || title === "Tanggal SPPBJ mendahului BAHP" || title === "SPPBJ dan SPK bertanggal sama") {
    return sasaranInput("nomor", '[data-path="kontrak.tanggal.sppbj"]');
  }
  if (title === "Batas tanda tangan SPK mendahului SPPBJ") return sasaranKontrak("sppbj", '[data-path="sppbj.batasTtdSpk"]');
  if (title === "Nomor BAHP masih kosong") return sasaranKontrak("sppbj", '[data-path="sppbj.nomorBahp"]');
  if (title === "Label Harga Publish tidak dipakai" || title === "Ejaan Negosiasi perlu diperbaiki" || title === "Ejaan Pekerjaan perlu diperbaiki" || title === "Istilah kontrak perlu diseragamkan") {
    return sasaranKontrak("sppbj", '[data-path="sppbj.dasarHukumSppbj"]');
  }
  if (title === "Nilai penunjukan melebihi HPS" || title === "Nilai penunjukan melebihi pagu") {
    return sasaranInput("items", '[data-item="0"][data-field="hsNegosiasi"]');
  }
  if (title === "Tembusan Pengguna Anggaran tidak diperlukan") return sasaranKontrak("sppbj", '[data-path="sppbj.jabatanPenandatanganSppbj"]');

  if (title === "Masih ada teks dalam kurung siku" || title === "Typo berkewajiaban") {
    return sasaranKontrak("sp", '[data-path^="kontrakCetak.klausulSyaratUmum"]');
  }
  if (title === "Typo Enambelas") return sasaranInput("items", '[data-item="0"][data-field="hsNegosiasi"]');
  if (title === "Teks paket lama") return sasaranInput("umum", '[data-path="kontrak.namaPaket"]');
  if (title === "Sumber dana bentrok") return sasaranInput("umum", '[data-path="kontrak.namaPaket"]');
  if (title === "Surat Pesanan untuk pengadaan langsung" || title === "SPK untuk E-Purchasing") {
    return sasaranKontrak("sp", "[data-jenis-kontrak]");
  }
  if (title === "Nilai kontrak paling banyak Rp50 juta") return sasaranInput("items", '[data-item="0"][data-field="hsNegosiasi"]');
  if (title === "Identitas E-Purchasing belum lengkap") return sasaranKontrak("sp", '[data-path="kontrakCetak.epurchasingMeta.idPaketSistem"]');
  if (title === "Nilai kontrak melebihi HPS" || title === "Nilai kontrak melebihi pagu" || title === "Nilai kontrak melebihi pagu DPA") {
    return sasaranInput("items", '[data-item="0"][data-field="hsNegosiasi"]');
  }
  if (title === "Tanggal kontrak mendahului SPPBJ" || title === "Tanggal kontrak jatuh pada hari libur atau akhir pekan") {
    return sasaranInput("nomor", '[data-path="kontrak.tanggal.spk"]');
  }
  if (title === "Lampiran syarat umum tidak dicetak") return sasaranKontrak("sp", '[data-path="kontrakCetak.tampilkanSyaratUmum"]');

  if (title === "Sisa teks template lama") {
    if (/PDN|surat PDN/i.test(detail)) return sasaranKontrak("tkdn", '[data-path="pdn.labelJabatanTampilPdn"]');
    return sasaranKontrak("spmk", '[data-path="spmk.modeRedaksiIsiSpmk"]');
  }
  if (title === "Tahun anggaran tanda tangan tidak sesuai") return sasaranMaster('[data-path="opd.tahunAnggaran"]');
  if (title === "Nomor SPMK memakai angka Romawi") return sasaranInput("nomor", '[data-path="kontrak.nomor.spmk"]');
  if (title === "Dasar kontrak tidak seragam") return sasaranInput("nomor", '[data-path="kontrak.nomor.spk"]');
  if (title === "Redaksi menunggu tanda tangan kontrak") return sasaranKontrak("spmk", '[data-path="spmk.modeRedaksiIsiSpmk"]');
  if (title === "Nama direktur penyedia tidak sah" || title === "Nama direktur tertulis 0") return sasaranMaster(pathPenyedia(st, "direktur"));
  if (title === "Nomor SK PPK sama dengan SK PPTK") return sasaranMaster(pathPejabat(st, "ppk", "skNomor"));
  if (title === "SPMK mendahului kontrak") return sasaranInput("nomor", '[data-path="kontrak.tanggal.spk"]');
  if (title === "SPMK setelah tanggal mulai kerja" || title === "Tanggal SPMK jatuh pada hari libur atau akhir pekan") {
    return sasaranInput("nomor", '[data-path="kontrak.tanggal.spmk"]');
  }

  if (title === "Identitas dan tanda tangan tidak sama") return sasaranMaster(pathPejabat(st, "ppk", "nama"));
  if (title === "Tahun anggaran tidak sesuai") return sasaranKontrak("tkdn", '[data-path="pdn.labelJabatanTampilPdn"]');
  if (title === "Redaksi metode tidak sesuai" || title === "Diksi belanja tidak sesuai") return sasaranKontrak("tkdn", '[data-path="pdn.cakupanPdn"]');
  if (title === "Unit kerja tidak sesuai kode surat") return sasaranKontrak("tkdn", '[data-path="pdn.labelJabatanTampilPdn"]');
  if (title === "Sertifikat TKDN belum dicantumkan") return sasaranKontrak("tkdn", '[data-path="pdn.tampilkanTabelStatusTkdnItem"]');
  if (title === "Surat PDN mendahului kontrak" || title === "Tanggal surat PDN jatuh pada hari libur atau akhir pekan") {
    return sasaranInput("nomor", '[data-path="kontrak.tanggal.tkdn"]');
  }

  if (title === "Pekerjaan DPA tidak sesuai paket") return sasaranInput("umum", ".pilih-pagu-paket");
  if (/^Kontrak melebihi pagu /.test(title)) return sasaran("dpa", { selector: 'label[for="dpa-file"], #dpa-drop' });
  if (title === "DPA rujukan belum diunggah") return sasaran("dpa", { selector: 'label[for="dpa-file"], #dpa-drop' });
  if (title === "Lokasi serah terima belum diisi") return sasaranKontrak("sp", "[data-lokasi-field='nama']");
  if (title === "Melebihi batas nilai SPK") return sasaranInput("items", '[data-item="0"][data-field="hsNegosiasi"]');
  if (title === "Kronologi tanggal kontrak terbalik") {
    if (/Undangan/.test(detail)) return sasaranInput("nomor", '[data-path="kontrak.tanggal.undangan"]');
    if (/Penawaran/.test(detail)) return sasaranInput("nomor", '[data-path="kontrak.tanggal.penawaran"]');
    if (/Negosiasi/.test(detail)) return sasaranInput("nomor", '[data-path="kontrak.tanggal.negosiasi"]');
    if (/SPPBJ/.test(detail)) return sasaranInput("nomor", '[data-path="kontrak.tanggal.sppbj"]');
    if (/SPMK/.test(detail)) return sasaranInput("nomor", '[data-path="kontrak.tanggal.spmk"]');
    return sasaranInput("nomor", '[data-path="kontrak.tanggal.spk"]');
  }
  if (/^Termin \d+: PPBJ sebelum SPMK$/.test(title) || /^Termin \d+: BAST sebelum PPBJ$/.test(title) || /^Termin \d+: BA pembayaran sebelum BAST$/.test(title)) {
    return sasaranCair({ cairBagian: "dokumen", selector: '[data-cair-meta="tanggalPpbj"]' });
  }
  if (title === "Akumulasi pencairan melebihi kontrak") return sasaranCair({ selector: '[data-cair-nilai="nilaiBruto"]' });
  if (/ perlu dicek$/.test(title) && /^NIP /.test(title)) {
    return sasaranMaster(pathPejabat(st, peranDariTeksPejabat(title), "nip"));
  }
  if (/ belum diisi$/.test(title) && title !== "NPWP penyedia belum diisi" && title !== "Lokasi serah terima belum diisi" && title !== "NIP PPK belum diisi") {
    return sasaranMaster(pathPejabat(st, peranDariTeksPejabat(title), "nama"));
  }
  if (/^Nomor SK .+ belum diisi$/.test(title)) {
    return sasaranMaster(pathPejabat(st, peranDariTeksPejabat(title), "skNomor"));
  }
  if (title === "NPWP penyedia belum diisi") return sasaranMaster(pathPenyedia(st, "npwp"));
  if (title === "Nomor surat duplikat") return sasaranInput("nomor", '[data-path="kontrak.nomor.spk"]');

  if (title === "Nilai bruto melebihi sisa kontrak" || title === "Akumulasi pencairan melebihi nilai kontrak") {
    return sasaranCair({ cairBagian: "pembayaran", selector: '[data-cair-nilai="nilaiBruto"], [data-cair-disb="nilaiBruto"]' });
  }
  if (title === "Tanggal bayar wajib diisi" || title === "Pembayaran tanpa tanggal bayar") {
    return sasaranCair({ cairBagian: "pembayaran", selector: '[data-cair-edit="tanggalBayar"], [data-cair-disb="tanggalBayar"]' });
  }
  if (title === "Nomor SP2D atau referensi CMS wajib diisi") {
    return sasaranCair({ cairBagian: "pembayaran", selector: '[data-cair-edit="nomorSp2dAtauRefCms"], [data-cair-disb="nomorSp2dAtauRefCms"]' });
  }
  if (title === "Nilai kontrak pada rekening melebihi pagu" || /^Kontrak rekening .+ melebihi pagu$/.test(title) || /^Pencairan melebihi kontrak /.test(title)) {
    return sasaranInput("umum", ".pilih-pagu-paket");
  }
  if (title === "Nomor BA kembar") return sasaranCair({ cairBagian: "dokumen", selector: '[data-cair-meta="nomorBaPemAdm"]' });
  if (title === "Tanggal BA Penyerahan berbeda dengan lampiran") return sasaranCair({ cairBagian: "dokumen", selector: '[data-cair-meta="tanggalBaPeny"]' });
  if (title === "Nomor kontrak tertukar" || title === "Nomor kontrak tertukar dengan nomor BAST" || title === "Nomor kontrak pada BA Penyerahan tidak sesuai") {
    return sasaranCair({ cairBagian: "dokumen", selector: '[data-cair-meta="nomorBaPeny"]' });
  }
  if (title === "Tanggal berita acara belum diisi" || title === "Tanggal belum lengkap" || title === "Tanggal PPBJ, BAPP, BAST, atau BA Pembayaran masih kosong") {
    return sasaranCair({ cairBagian: "dokumen", selector: '[data-cair-meta="tanggalPpbj"]' });
  }
  if (title === "Terbilang tidak baku") return sasaranCair({ cairBagian: "pembayaran", selector: '[data-cair-nilai="nilaiBruto"]' });
  if (title === "Tanggal paket masih kosong") return sasaranInput("nomor", '[data-path="kontrak.tanggal.spk"]');
  if (/^Identitas .+ tidak tunggal$/.test(title)) {
    const peran = title.replace(/^Identitas /, "").replace(/ tidak tunggal$/, "");
    if (peran === "direktur") return sasaranMaster(pathPenyedia(st, "direktur"));
    const peta = { ppk: "ppk", pptk: "pptk", bpp: "bendahara", barang: "pengurusBarang", pa: "pa" };
    return sasaranMaster(pathPejabat(st, peta[peran] || "ppk", "nama"));
  }
  if (title === "Teks rusak pada dokumen Klaster 2" || title === "Sisa template katering" || title === "Kata konsumsi tidak sesuai paket") {
    return sasaranInput("items", '[data-item="0"][data-field="uraian"]');
  }
  if (title === "Kalimat penerimaan BA Penyerahan keliru" || title === "Pihak Kedua BA Penyerahan tidak tunggal") {
    return sasaranCair({ cairBagian: "kontrak", cairKontrak: "penyedia", selector: '[data-cair-penyedia-edit="nama"]' });
  }
  if (title === "PA merangkap PPK pada paket ini") return sasaranMaster(pathPejabat(st, "ppk", "nama"));
  if (title === "Bulan Romawi BA Penyerahan tidak sesuai tanggal") return sasaranCair({ cairBagian: "dokumen", selector: '[data-cair-meta="nomorBaPeny"]' });
  if (title === "Item Mode B belum diisi") return sasaranCair({ cairBagian: "item", selector: '[data-cair-item-add], [data-cair-item="0"][data-cair-item-field="uraian"]' });
  if (title === "Kronologi Klaster 2 tidak urut") return sasaranCair({ cairBagian: "dokumen", selector: '[data-cair-meta="tanggalPpbj"]' });
  if (title === "Kalimat BA Pembayaran tidak sesuai progres") return sasaranCair({ cairBagian: "pembayaran", selector: '[data-cair-meta="persentaseSelesai"]' });
  if (title === "Tanggal bukti kas kosong") return sasaranCair({ cairBagian: "dokumen", selector: '[data-cair-meta="tanggalBuktiKas"]' });
  if (title === "Label PA/KPA tidak seragam" || title === "Label PA/KPA berbeda dengan tanda tangan") {
    return sasaranCair({ cairBagian: "pajak", selector: "[data-cair-rincian-bagian]" });
  }
  if (title === "Teks rusak atau tidak baku") return sasaranCair({ cairBagian: "pembayaran", selector: '[data-cair-nilai="nilaiBruto"]' });
  if (title === "Nama pengurus barang tidak tunggal") return sasaranMaster(pathPejabat(st, "pengurusBarang", "nama"));
  if (title === "Nilai bruto atau bersih tidak rekonsiliasi") return sasaranCair({ cairBagian: "pembayaran", selector: '[data-cair-nilai="nilaiBruto"]' });
  if (/^Sisa tahun lama pada /.test(title)) return sasaranInput("umum", '[data-path="kontrak.namaPaket"]');

  if (st.ui && st.ui.page === "kontrak") return sasaranKontrak(st.ui.selectedDoc1 || "hps", ".ka-tools input:not([readonly]), .ka-tools select, .ka-tools textarea");
  if (st.ui && st.ui.page === "pencairan") return sasaranCair({ selector: ".card input:not([readonly]), .card select, .card textarea" });
  return itemsTab;
}

function htmlIsuPeringatan(it, state) {
  if (!it) return "";
  const level = it.level || "warn";
  const judul = typeof escapeHtml === "function" ? escapeHtml(it.title || "") : String(it.title || "");
  const rinci = it.detail ? `<div>${typeof escapeHtml === "function" ? escapeHtml(it.detail) : String(it.detail)}</div>` : "";
  if (level === "ok") return `<div class="issue ok"><strong>${judul}</strong>${rinci}</div>`;
  const tujuan = it.sasaran || sasaranPeringatan(it, state);
  const data = [
    'data-isu-klik="1"',
    'data-isu-page="' + (tujuan.page || "") + '"',
    tujuan.doc ? 'data-isu-doc="' + tujuan.doc + '"' : "",
    tujuan.tab ? 'data-isu-tab="' + tujuan.tab + '"' : "",
    tujuan.selector ? 'data-isu-selector="' + encodeURIComponent(tujuan.selector) + '"' : "",
    tujuan.cairTab ? 'data-isu-cair-tab="' + tujuan.cairTab + '"' : "",
    tujuan.cairBagian ? 'data-isu-cair-bagian="' + tujuan.cairBagian + '"' : "",
    tujuan.cairKontrak ? 'data-isu-cair-kontrak="' + tujuan.cairKontrak + '"' : "",
    tujuan.kontrakPicked ? 'data-isu-kontrak="1"' : ""
  ].filter(Boolean).join(" ");
  return `<button type="button" class="issue ${level} issue-klik" ${data}><strong>${judul}</strong>${rinci}<span class="issue-aksi">Klik untuk membuka isian</span></button>`;
}

function htmlDaftarPeringatan(issues, kosong, state) {
  if (!issues || !issues.length) return `<div class="issue ok"><strong>${typeof escapeHtml === "function" ? escapeHtml(kosong) : kosong}</strong></div>`;
  return issues.map((it) => htmlIsuPeringatan(it, state)).join("");
}

function htmlPanelPeringatan(judul, issues, kosong, state) {
  return `<div class="card no-print ka-guard">
    <h3>${judul}</h3>
    ${htmlDaftarPeringatan(issues, kosong, state)}
  </div>`;
}

function bacaSasaranDariEl(el) {
  if (!el) return null;
  let selector = el.getAttribute("data-isu-selector") || "";
  try { selector = decodeURIComponent(selector); } catch (err) {}
  return {
    page: el.getAttribute("data-isu-page") || "",
    doc: el.getAttribute("data-isu-doc") || "",
    tab: el.getAttribute("data-isu-tab") || "",
    selector: selector,
    cairTab: el.getAttribute("data-isu-cair-tab") || "",
    cairBagian: el.getAttribute("data-isu-cair-bagian") || "",
    cairKontrak: el.getAttribute("data-isu-cair-kontrak") || "",
    kontrakPicked: el.getAttribute("data-isu-kontrak") === "1"
  };
}

function cariElemenSasaran(selector) {
  if (!selector) return null;
  const akar = [document.getElementById("cair-modal"), document.getElementById("view"), document].filter(Boolean);
  for (let i = 0; i < akar.length; i++) {
    const kandidat = [...akar[i].querySelectorAll(selector)];
    const bisaUbah = kandidat.find((el) => !el.disabled && !el.readOnly && el.getAttribute("readonly") == null);
    if (bisaUbah) return bisaUbah;
    if (kandidat[0]) return kandidat[0];
  }
  return null;
}

function sorotSasaran(el) {
  if (!el) return;
  el.classList.add("sasaran-sorot");
  const bungkus = el.closest(".field, .item-card, .card, label") || el;
  bungkus.classList.add("sasaran-sorot");
  window.setTimeout(() => {
    el.classList.remove("sasaran-sorot");
    bungkus.classList.remove("sasaran-sorot");
  }, 1800);
}

function fokusSasaranPeringatan() {
  const tujuan = sasaranPeringatanTertunda;
  if (!tujuan) return;
  sasaranPeringatanTertunda = null;
  const jalankan = () => {
    const el = cariElemenSasaran(tujuan.selector);
    if (!el) return;
    if (typeof el.scrollIntoView === "function") el.scrollIntoView({ block: "center", inline: "nearest" });
    if (typeof el.focus === "function") {
      if (!/^(INPUT|SELECT|TEXTAREA|BUTTON|A)$/.test(el.tagName) && !el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
      try { el.focus({ preventScroll: true }); } catch (err) { el.focus(); }
    }
    sorotSasaran(el);
  };
  window.requestAnimationFrame(() => window.requestAnimationFrame(jalankan));
}

function bukaSasaranPeringatan(tujuan, appState) {
  if (!tujuan || !tujuan.page || !appState || !appState.ui) return;
  const laci = document.getElementById("guard");
  if (laci) laci.hidden = true;
  const modal = document.getElementById("cair-modal");
  if (modal && tujuan.page === "pencairan") {
    sasaranPeringatanTertunda = tujuan;
    fokusSasaranPeringatan();
    return;
  }
  if (tujuan.page === "kontrak") {
    appState.ui.kontrakPicked = true;
    if (tujuan.doc) appState.ui.selectedDoc1 = tujuan.doc;
  }
  if (tujuan.page === "input" && tujuan.tab) appState.ui.inputTab = tujuan.tab;
  if (tujuan.page === "pencairan") {
    if (tujuan.cairTab) appState.ui.cairDetailTab = tujuan.cairTab;
    if (tujuan.cairBagian) appState.ui.cairRincianBagian = tujuan.cairBagian;
    if (tujuan.cairKontrak) appState.ui.cairKontrakBagian = tujuan.cairKontrak;
  }
  sasaranPeringatanTertunda = tujuan;
  if (typeof navigate === "function") navigate(tujuan.page);
  fokusSasaranPeringatan();
}

function tanganiKlikPeringatan(e, appState) {
  const isu = e.target.closest("[data-isu-klik]");
  if (!isu) return false;
  e.preventDefault();
  bukaSasaranPeringatan(bacaSasaranDariEl(isu), appState);
  return true;
}
