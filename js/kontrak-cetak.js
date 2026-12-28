function defaultKlausulSpk() {
  return [
    { id: "spk-1", judul: "Lingkup Pekerjaan", isi: "Penyedia melaksanakan pekerjaan sesuai spesifikasi, gambar, dan daftar kuantitas yang menjadi bagian dari SPK ini." },
    { id: "spk-2", judul: "Nilai dan Cara Pembayaran", isi: "Pembayaran dilakukan setelah pekerjaan selesai, diperiksa, dan dinyatakan sesuai, dengan memperhitungkan pajak yang berlaku." },
    { id: "spk-3", judul: "Jangka Waktu Pelaksanaan", isi: "Penyedia menyelesaikan pekerjaan dalam jangka waktu yang tercantum pada SPK, terhitung sejak tanggal mulai berlaku efektif." },
    { id: "spk-4", judul: "Hak dan Kewajiban Para Pihak", isi: "PPK berhak menerima hasil pekerjaan yang sesuai. Penyedia berkewajiban melaksanakan pekerjaan dengan itikad baik dan menyerahkan hasil tepat waktu." },
    { id: "spk-5", judul: "Denda Keterlambatan", isi: "Keterlambatan penyelesaian dikenakan denda 1/1000 per hari dari dasar pengenaan denda yang ditetapkan pada instruksi SPK." },
    { id: "spk-6", judul: "Pemeriksaan dan Serah Terima", isi: "Hasil pekerjaan diperiksa oleh pejabat yang berwenang. Serah terima dilakukan setelah pekerjaan dinyatakan selesai dan sesuai." },
    { id: "spk-7", judul: "Keadaan Kahar", isi: "Keterlambatan yang disebabkan keadaan kahar tidak dikenakan denda sepanjang diberitahukan secara tertulis dan disetujui PPK." },
    { id: "spk-8", judul: "Perubahan SPK", isi: "Perubahan lingkup, waktu, atau nilai hanya berlaku apabila dituangkan secara tertulis dan disepakati para pihak." },
    { id: "spk-9", judul: "Penyelesaian Perselisihan", isi: "Perselisihan diselesaikan terlebih dahulu secara musyawarah. Apabila tidak tercapai kesepakatan, penyelesaian dilakukan sesuai ketentuan peraturan perundang-undangan." },
    { id: "spk-10", judul: "Penutup", isi: "Syarat umum ini merupakan bagian yang tidak terpisahkan dari SPK dan mengikat para pihak sejak SPK ditandatangani." }
  ];
}

function defaultKlausulSp() {
  return [
    { id: "sp-1", judul: "Serah Terima", isi: "Penyedia menyerahkan barang atau jasa pada tanggal dan lokasi serah terima yang tercantum pada Surat Pesanan." },
    { id: "sp-2", judul: "Produk Dalam Negeri", isi: "Barang atau jasa mengutamakan produk dalam negeri dan memenuhi nilai TKDN yang disepakati." },
    { id: "sp-3", judul: "Pembayaran dan Pajak", isi: "Pembayaran dilakukan setelah serah terima dan pemeriksaan, dengan memperhitungkan pajak sesuai ketentuan yang berlaku." },
    { id: "sp-4", judul: "Denda Keterlambatan", isi: "Keterlambatan penyerahan dikenakan denda 1/1000 per hari dari dasar pengenaan denda yang ditetapkan pada Surat Pesanan." },
    { id: "sp-5", judul: "Cacat Mutu dan SSUK", isi: "Penyedia bertanggung jawab atas cacat mutu. Ketentuan lain mengikuti syarat dan ketentuan umum sistem E-Purchasing." }
  ];
}

function defaultKontrakCetakConfig() {
  return {
    jenisKontrak: "SPK",
    nomorKontrakSpk: "046.1/SPK/NT/SEKR-DISDIK/V/2026",
    nomorKontrakSp: "046.1/SP/EP/SEKR-DISDIK/V/2026",
    tanggalKontrak: "2026-05-18",
    dasarPengenaanDenda: "TOTAL_KONTRAK",
    sumberDanaTampil: "APBD Kota Batam Tahun Anggaran 2026",
    persenPph23: 2,
    dikenakanPph23: true,
    rekeningBankPenyedia: { namaBank: "", nomorRekening: "", atasNama: "" },
    tampilkanSyaratUmum: true,
    klausulSyaratUmumSpk: defaultKlausulSpk(),
    klausulSyaratUmumSp: defaultKlausulSp(),
    ukuranKertas: "A4",
    fontCetak: "Times New Roman",
    epurchasingMeta: {
      platform: "KATALOG_ELEKTRONIK_INAPROC",
      idPaketSistem: "",
      nomorPesananSistem: "",
      lokasiSerahTerima: "Kantor Dinas Pendidikan Kota Batam",
      lokasiSerahTerimaList: [{ id: "lok-1", nama: "Kantor Dinas Pendidikan Kota Batam", alamat: "Jl. Pramuka, Kelurahan Sungai Harapan, Kecamatan Sekupang, Kota Batam" }],
      biayaOngkirTotal: 0,
      gunakanTteSystemNote: true
    }
  };
}

function rapikanNomorKontrak(nomor) {
  return String(nomor || "").trim().replace(/\s*\/\s*/g, "/");
}

function metodeKontrakKode(teks) {
  const value = String(teks || "").toUpperCase();
  if (value.includes("E_PURCHASING") || value.includes("E-PURCHASING") || value.includes("KATALOG") || value.includes("TOKO DARING")) return "E_PURCHASING";
  return "PENGADAAN_LANGSUNG";
}

function labelPlatformSp(platform) {
  return platform === "TOKO_DARING" ? "Toko Daring" : "Katalog Elektronik INAPROC";
}

function labelDasarDenda(dasar, jenis) {
  const nama = jenis === "SP" ? "Surat Pesanan" : "SPK";
  return dasar === "BAGIAN_KONTRAK" ? "bagian " + nama + " yang terlambat" : "total nilai " + nama;
}

function bangunDataKontrak(state) {
  const koreksi = buildKoreksiData(state);
  const cfg = state.kontrakCetak || defaultKontrakCetakConfig();
  const k = state.kontrak || {};
  const r = state.rekanan || {};
  const jenisKontrak = cfg.jenisKontrak === "SP" ? "SP" : "SPK";
  const nomorKontrakAktif = rapikanNomorKontrak(jenisKontrak === "SP" ? cfg.nomorKontrakSp : cfg.nomorKontrakSpk);
  return {
    instansi: koreksi.instansi,
    ppk: koreksi.ppk,
    penyedia: {
      nama: r.nama || "",
      direktur: r.direktur || "",
      jabatan: (state.spmk && state.spmk.jabatanDirekturPenyedia) || r.jabatan || "Direktur",
      alamat: r.alamat || "",
      npwp: r.npwp || ""
    },
    paket: {
      kodeRup: String((state.anggaran && state.anggaran.kodeRup) || "").replace(/[\s\t]+/g, ""),
      kegiatan: koreksi.paket.kegiatan,
      subKegiatan: koreksi.paket.subKegiatan,
      kodeRekening: koreksi.paket.kodeRekening,
      namaPaket: koreksi.paket.namaPaket,
      objekPekerjaan: koreksi.paket.objekPekerjaan,
      tahunAnggaran: koreksi.paket.tahunAnggaran,
      nilaiPagu: koreksi.paket.nilaiPagu,
      lokasi: koreksi.paket.lokasi,
      tanggalMulaiKontrak: (k.tanggal && k.tanggal.mulai) || "",
      tanggalSelesaiKontrak: (k.tanggal && k.tanggal.selesai) || "",
      tkdnPersen: Number(k.tkdnPersen) || 0
    },
    dokumen: {
      jenisKontrak,
      nomorKontrakAktif,
      nomorKontrakSpk: rapikanNomorKontrak(cfg.nomorKontrakSpk),
      nomorKontrakSp: rapikanNomorKontrak(cfg.nomorKontrakSp),
      tanggalKontrak: cfg.tanggalKontrak || (k.tanggal && k.tanggal.spk) || "2026-05-18",
      dasarPengenaanDenda: cfg.dasarPengenaanDenda === "BAGIAN_KONTRAK" ? "BAGIAN_KONTRAK" : "TOTAL_KONTRAK",
      sumberDanaTampil: cfg.sumberDanaTampil || koreksi.paket.sumberDana,
      persenPph23: Number(cfg.persenPph23) || 0,
      dikenakanPph23: cfg.dikenakanPph23 !== false,
      rekeningBankPenyedia: cfg.rekeningBankPenyedia || {},
      tampilkanSyaratUmum: cfg.tampilkanSyaratUmum !== false,
      klausul: jenisKontrak === "SP" ? (cfg.klausulSyaratUmumSp || defaultKlausulSp()) : (cfg.klausulSyaratUmumSpk || defaultKlausulSpk()),
      ukuranKertas: cfg.ukuranKertas === "F4" ? "F4" : "A4",
      fontCetak: cfg.fontCetak || "Times New Roman",
      metodePengadaan: typeof labelMetodePaket === "function" ? labelMetodePaket(state) : koreksi.dokumen.metodePengadaan,
      metodeKode: typeof metodeKodeDariState === "function" ? metodeKodeDariState(state) : metodeKontrakKode(koreksi.dokumen.metodePengadaan),
      opsiPajak: koreksi.dokumen.opsiPajak,
      tarifPpnPersen: koreksi.dokumen.tarifPpnPersen,
      nomorPenawaran: (k.nomor && k.nomor.penawaran) || "",
      tanggalPenawaran: (k.tanggal && k.tanggal.penawaran) || "",
      nomorSppbj: (k.nomor && k.nomor.sppbj) || "",
      tanggalSppbj: (k.tanggal && k.tanggal.sppbj) || "",
      epurchasingMeta: cfg.epurchasingMeta || defaultKontrakCetakConfig().epurchasingMeta
    },
    hariLiburNasional: koreksi.hariLiburNasional
  };
}

function hitungKontrak(data, hasilNegosiasi) {
  const rows = ((hasilNegosiasi && hasilNegosiasi.rows) || []).filter((row) => !row.header).map((row, idx) => {
    const volNegosiasi = Number(row.volKoreksi != null ? row.volKoreksi : row.volHps) || 0;
    const hsNegosiasi = Number(row.hsNegosiasi) || 0;
    return {
      kode: row.kode || String(idx + 1),
      uraian: row.uraian || "",
      satuan: row.satuan || "",
      volNegosiasi,
      hsNegosiasi,
      jumlah: Math.round(volNegosiasi * hsNegosiasi)
    };
  });
  const subtotalBarangJasa = rows.reduce((sum, row) => sum + row.jumlah, 0);
  const ongkir = data.dokumen.jenisKontrak === "SP" ? Math.round(Number(data.dokumen.epurchasingMeta.biayaOngkirTotal) || 0) : 0;
  const ppn = data.dokumen.opsiPajak === "PPN_TERPISAH" ? Math.round(subtotalBarangJasa * ((Number(data.dokumen.tarifPpnPersen) || 0) / 100)) : 0;
  const nilaiKontrakBruto = subtotalBarangJasa + ongkir + ppn;
  const dppDenda = subtotalBarangJasa;
  const dendaPerHari = Math.floor(dppDenda / 1000);
  const potonganPph23 = data.dokumen.dikenakanPph23 ? Math.round(subtotalBarangJasa * ((Number(data.dokumen.persenPph23) || 0) / 100)) : 0;
  const estimasiNilaiBersih = nilaiKontrakBruto - potonganPph23;
  const durasiInklusifHari = hitungHariKalender(data.paket.tanggalMulaiKontrak, data.paket.tanggalSelesaiKontrak);
  return {
    rows,
    subtotalBarangJasa,
    ongkir,
    ppn,
    nilaiKontrakBruto,
    dppDenda,
    dendaPerHari,
    potonganPph23,
    estimasiNilaiBersih,
    durasiInklusifHari,
    nomorKontrakAktif: data.dokumen.nomorKontrakAktif,
    tanggalKontrak: data.dokumen.tanggalKontrak,
    totalHps: hasilNegosiasi ? Number(hasilNegosiasi.totalHps) || 0 : 0
  };
}

function hitungKontrakState(state) {
  const data = bangunDataKontrak(state);
  const koreksi = hitungKoreksiAritmatik(buildKoreksiData(state));
  const hasilNegosiasi = hitungNegosiasi(buildNegosiasiData(state), koreksi);
  return { data, hasil: hitungKontrak(data, hasilNegosiasi), hasilNegosiasi };
}

function sinkronkanKontrakAktif(state) {
  if (!state.kontrakCetak || !state.kontrak) return;
  const jenis = state.kontrakCetak.jenisKontrak === "SP" ? "SP" : "SPK";
  state.kontrakCetak.jenisKontrak = jenis;
  state.kontrak.mode = jenis;
  if (!state.kontrak.nomor) state.kontrak.nomor = {};
  if (!state.kontrak.tanggal) state.kontrak.tanggal = {};
  const nomorPaket = rapikanNomorKontrak(state.kontrak.nomor.spk);
  if (nomorPaket) {
    if (jenis === "SP") state.kontrakCetak.nomorKontrakSp = nomorPaket;
    else state.kontrakCetak.nomorKontrakSpk = nomorPaket;
  } else {
    state.kontrakCetak.nomorKontrakSpk = rapikanNomorKontrak(state.kontrakCetak.nomorKontrakSpk);
    state.kontrakCetak.nomorKontrakSp = rapikanNomorKontrak(state.kontrakCetak.nomorKontrakSp);
    state.kontrak.nomor.spk = jenis === "SP" ? state.kontrakCetak.nomorKontrakSp : state.kontrakCetak.nomorKontrakSpk;
  }
  if (state.kontrak.tanggal.spk) state.kontrakCetak.tanggalKontrak = state.kontrak.tanggal.spk;
  else if (state.kontrakCetak.tanggalKontrak) state.kontrak.tanggal.spk = state.kontrakCetak.tanggalKontrak;
  if (state.anggaran && state.anggaran.sumberDana) state.kontrakCetak.sumberDanaTampil = state.anggaran.sumberDana;
}

function teksKontrakGabungan(data, hasil) {
  const klausul = (data.dokumen.klausul || []).map((row) => (row.judul || "") + " " + (row.isi || "")).join(" ");
  return [klausul, data.dokumen.sumberDanaTampil, data.paket.namaPaket, data.paket.kegiatan, hasil && hasil.nomorKontrakAktif].join(" ");
}

function guardKontrakCetak(state) {
  const built = hitungKontrakState(state);
  const data = built.data;
  const hasil = built.hasil;
  const issues = [];
  const nip = String(data.ppk.nip || "").replace(/\s+/g, " ").trim();
  const nipDocs = [];
  if (typeof renderHps === "function") nipDocs.push(renderHps(state));
  if (typeof renderSppbj === "function") nipDocs.push(renderSppbj(state));
  nipDocs.push(renderKontrakCetak(state));
  if (typeof renderKontrakDoc === "function") nipDocs.push(renderKontrakDoc(state, "spmk"));
  const nipSalah = nipDocs.some((html) => /19760820\s*200212\s*1\s*008/.test(html));
  const nipHilang = nip && nipDocs.some((html) => !String(html).includes(nip));
  if (nipSalah || nipHilang) {
    issues.push({ level: "error", title: "NIP PPK tidak seragam", detail: "NIP PPK pada HPS, SPPBJ, SPK/SP, atau SPMK harus sama dengan " + nip });
  }
  const blob = teksKontrakGabungan(data, hasil) + renderKontrakCetak(state);
  if (/[\[\]]/.test(blob)) issues.push({ level: "error", title: "Masih ada teks dalam kurung siku", detail: "Hapus placeholder seperti [tentukan...] dari instruksi atau klausul." });
  if (/berkewajiaban/i.test(blob)) issues.push({ level: "error", title: "Typo berkewajiaban", detail: "Ganti dengan berkewajiban." });
  if (/Enambelas/.test(blob)) issues.push({ level: "error", title: "Typo Enambelas", detail: "Gunakan terbilang Enam Belas." });
  if (/Belanja Jasa Tenaga Kebersihan/i.test(blob)) issues.push({ level: "error", title: "Teks paket lama", detail: "Masih ada Belanja Jasa Tenaga Kebersihan." });
  if (/\bPAD\b/.test(blob) && /APBD/.test(blob)) issues.push({ level: "error", title: "Sumber dana bentrok", detail: "Satu dokumen memuat PAD dan APBD sekaligus." });
  if (data.dokumen.metodeKode === "PENGADAAN_LANGSUNG" && data.dokumen.jenisKontrak === "SP") {
    issues.push({ level: "warn", title: "Surat Pesanan untuk pengadaan langsung", detail: "Surat Pesanan khusus digunakan untuk E-Purchasing Katalog/Toko Daring" });
  }
  if (data.dokumen.metodeKode === "E_PURCHASING" && data.dokumen.jenisKontrak === "SPK") {
    issues.push({ level: "warn", title: "SPK untuk E-Purchasing", detail: "Metode E-Purchasing lazim memakai Surat Pesanan." });
  }
  if (data.dokumen.jenisKontrak === "SPK" && hasil.nilaiKontrakBruto <= 50000000) {
    issues.push({ level: "info", title: "Nilai kontrak paling banyak Rp50 juta", detail: "Catatan: nilai ≤ Rp50 juta diperbolehkan memakai kuitansi/bukti pembelian, namun SPK sah digunakan untuk penguatan kontrak" });
  }
  if (data.dokumen.jenisKontrak === "SP" && (!String(data.dokumen.epurchasingMeta.idPaketSistem || "").trim() || !String(data.dokumen.epurchasingMeta.nomorPesananSistem || "").trim())) {
    issues.push({ level: "warn", title: "Identitas E-Purchasing belum lengkap", detail: "Isi ID paket sistem dan nomor pesanan sistem." });
  }
  if (data.dokumen.jenisKontrak === "SPK" && hasil.totalHps && hasil.nilaiKontrakBruto > hasil.totalHps) {
    issues.push({ level: "error", title: "Nilai kontrak melebihi HPS", detail: formatRupiah(hasil.nilaiKontrakBruto) + " > " + formatRupiah(hasil.totalHps) });
  }
  if (hasil.nilaiKontrakBruto > Number(data.paket.nilaiPagu || 0)) {
    issues.push({ level: "error", title: "Nilai kontrak melebihi pagu", detail: formatRupiah(hasil.nilaiKontrakBruto) + " > " + formatRupiah(data.paket.nilaiPagu) });
  }
  const sppbjD = parseDateSafe(data.dokumen.tanggalSppbj);
  const kontrakD = parseDateSafe(data.dokumen.tanggalKontrak);
  if (data.dokumen.jenisKontrak === "SPK" && sppbjD && kontrakD && sppbjD > kontrakD) {
    issues.push({ level: "error", title: "Tanggal kontrak mendahului SPPBJ", detail: formatTanggalIndo(data.dokumen.tanggalSppbj) + " setelah " + formatTanggalIndo(data.dokumen.tanggalKontrak) });
  }
  if (typeof hariLiburAtauAkhirPekan === "function" && hariLiburAtauAkhirPekan(data.dokumen.tanggalKontrak, data.hariLiburNasional)) {
    issues.push({ level: "warn", title: "Tanggal kontrak jatuh pada hari libur atau akhir pekan", detail: hariIndo(data.dokumen.tanggalKontrak) + ", " + formatTanggalIndo(data.dokumen.tanggalKontrak) });
  }
  if (!data.dokumen.tampilkanSyaratUmum) {
    issues.push({ level: "warn", title: "Lampiran syarat umum tidak dicetak", detail: "Teks Instruksi SPK merujuk Syarat Umum terlampir — pastikan lampiran dicetak terpisah" });
  }
  return issues;
}

function uangKontrak(n) {
  return formatAngkaId(n, true);
}

function renderSyaratUmumKontrak(data, hasil) {
  const judul = data.dokumen.jenisKontrak === "SP" ? "LAMPIRAN — SYARAT DAN KETENTUAN SURAT PESANAN" : "LAMPIRAN — SYARAT UMUM SURAT PERINTAH KERJA (SPK)";
  const pasal = (data.dokumen.klausul || []).map((row, idx) => `<div class="spk-pasal"><strong>Pasal ${idx + 1}. ${escapeHtml(row.judul || "")}</strong><div>${escapeHtml(row.isi || "")}</div></div>`).join("");
  return `<section class="spk-lampiran">
    ${kopKoreksi(data)}
    <h3 class="ka-title">${judul}</h3>
    <p class="ka-nomor">Nomor ${escapeHtml(data.dokumen.nomorKontrakAktif)} tanggal ${escapeHtml(formatTanggalIndo(data.dokumen.tanggalKontrak))}</p>
    ${pasal}
    <div class="spk-paraf"><div>Paraf Pihak Kedua</div><div>Paraf Pihak Pertama</div></div>
  </section>`;
}

function renderTtdKontrak(data) {
  return `<div class="spk-ttd">
    <div>
      <div>Pihak Kedua</div>
      <div>${escapeHtml(data.penyedia.nama)}</div>
      <div class="spk-meterai"></div>
      <div class="spk-nama">${escapeHtml(data.penyedia.direktur)}</div>
      <div>${escapeHtml(data.penyedia.jabatan || "Direktur")}</div>
    </div>
    <div>
      <div>Pihak Pertama</div>
      <div>PPK</div>
      <div>${escapeHtml(data.instansi.namaOpd)}</div>
      <div>TAHUN ANGGARAN ${escapeHtml(data.paket.tahunAnggaran)}</div>
      <div class="spk-meterai"></div>
      <div class="spk-nama">${escapeHtml(data.ppk.nama)}</div>
      <div>NIP. ${escapeHtml(data.ppk.nip || "-")}</div>
    </div>
  </div>`;
}

function renderSpkUtama(data, hasil) {
  const dasar = labelDasarDenda(data.dokumen.dasarPengenaanDenda, "SPK");
  const rows = hasil.rows.map((row, idx) => `<tr>
    <td class="c">${idx + 1}</td>
    <td>${escapeHtml(row.uraian)}</td>
    <td class="c">${escapeHtml(String(row.volNegosiasi))}</td>
    <td class="c">${escapeHtml(row.satuan)}</td>
    <td class="r">${uangKontrak(row.hsNegosiasi)}</td>
    <td class="r">${uangKontrak(row.jumlah)}</td>
  </tr>`).join("");
  const ppnRow = hasil.ppn ? `<tr><td colspan="5" class="r">PPN</td><td class="r">${uangKontrak(hasil.ppn)}</td></tr>` : "";
  const hariTeks = hasil.durasiInklusifHari + " (" + terbilangCore(hasil.durasiInklusifHari).toLowerCase() + ") hari kalender";
  return `<section class="spk-utama">
    ${kopKoreksi(data)}
    <div class="spk-grid">
      <div><strong>SURAT PERINTAH KERJA (SPK)</strong><br/>Paket Pekerjaan: ${escapeHtml(data.paket.namaPaket)}<br/>Kode RUP: ${escapeHtml(data.paket.kodeRup || "-")}</div>
      <div><strong>SATUAN KERJA</strong><br/>${escapeHtml(data.instansi.pemda)}<br/>${escapeHtml(data.instansi.namaOpd)}<br/>Nomor: ${escapeHtml(data.dokumen.nomorKontrakAktif)}<br/>Tanggal: ${escapeHtml(formatTanggalIndo(data.dokumen.tanggalKontrak))}</div>
      <div>Dasar Penawaran: ${escapeHtml(data.dokumen.nomorPenawaran)} tanggal ${escapeHtml(formatTanggalIndo(data.dokumen.tanggalPenawaran))}<br/>SPPBJ: ${escapeHtml(data.dokumen.nomorSppbj)} tanggal ${escapeHtml(formatTanggalIndo(data.dokumen.tanggalSppbj))}</div>
      <div>Tanggal Mulai Berlaku Efektif<br/>${escapeHtml(formatTanggalIndo(data.paket.tanggalMulaiKontrak))}</div>
      <div>Sumber Dana<br/>${escapeHtml(data.dokumen.sumberDanaTampil)}</div>
      <div>Kegiatan<br/>${escapeHtml(data.paket.kegiatan)}</div>
      <div>Sub Kegiatan<br/>${escapeHtml(data.paket.subKegiatan)}</div>
      <div>Waktu Pelaksanaan<br/>${escapeHtml(hariTeks)}<br/>${escapeHtml(formatTanggalIndo(data.paket.tanggalMulaiKontrak))} s.d. ${escapeHtml(formatTanggalIndo(data.paket.tanggalSelesaiKontrak))}</div>
      <div>Pihak Pertama<br/>${escapeHtml(data.ppk.nama)}<br/>NIP. ${escapeHtml(data.ppk.nip)}<br/>${escapeHtml(data.ppk.jabatan)}</div>
      <div>Pihak Kedua<br/>${escapeHtml(data.penyedia.nama)}<br/>NPWP ${escapeHtml(data.penyedia.npwp || "-")}<br/>${escapeHtml(data.penyedia.alamat)}</div>
    </div>
    <table class="ka-table ka-table-rapat">
      <colgroup>
        <col style="width:6%" /><col style="width:46%" /><col style="width:10%" /><col style="width:10%" /><col style="width:14%" /><col style="width:14%" />
      </colgroup>
      <thead><tr><th>No</th><th>Uraian Pekerjaan</th><th>Kuantitas</th><th>Satuan</th><th>Harga Satuan (Rp)</th><th>Jumlah Harga (Rp)</th></tr></thead>
      <tbody>${rows}
        <tr><td colspan="5" class="r">Subtotal</td><td class="r">${uangKontrak(hasil.subtotalBarangJasa)}</td></tr>
        ${ppnRow}
        <tr><td colspan="5" class="r"><strong>Jumlah Total</strong></td><td class="r"><strong>${uangKontrak(hasil.nilaiKontrakBruto)}</strong></td></tr>
        <tr><td colspan="6"><strong>Terbilang:</strong> ${escapeHtml(terbilangRupiah(hasil.nilaiKontrakBruto))}</td></tr>
      </tbody>
    </table>
    <div class="spk-instruksi">
      <strong>Instruksi kepada Penyedia</strong>
      <p>Penyedia wajib melaksanakan pekerjaan sesuai SPK ini di ${escapeHtml(data.paket.lokasi || "Kota Batam")}. Lokasi serah terima: ${typeof kalimatLokasiSerahTerima === "function" ? escapeHtml(kalimatLokasiSerahTerima(data.dokumen.epurchasingMeta && data.dokumen.epurchasingMeta.lokasiSerahTerimaList)) : escapeHtml((data.dokumen.epurchasingMeta && data.dokumen.epurchasingMeta.lokasiSerahTerima) || data.paket.lokasi)}. Keterlambatan dikenakan denda 1/1000 = Rp${uangKontrak(hasil.dendaPerHari)} per hari dari ${escapeHtml(dasar)}. Syarat Umum SPK terlampir merupakan bagian yang tidak terpisahkan dari SPK ini.</p>
    </div>
    ${renderTtdKontrak(data)}
  </section>`;
}

function renderSpUtama(data, hasil) {
  const meta = data.dokumen.epurchasingMeta;
  const dasar = labelDasarDenda(data.dokumen.dasarPengenaanDenda, "SP");
  const rows = hasil.rows.map((row, idx) => `<tr>
    <td class="c">${idx + 1}</td>
    <td>${escapeHtml(row.uraian)}</td>
    <td class="c">${escapeHtml(String(row.volNegosiasi))}</td>
    <td class="c">${escapeHtml(row.satuan)}</td>
    <td class="r">${uangKontrak(row.hsNegosiasi)}</td>
    <td class="r">${idx === 0 ? uangKontrak(hasil.ongkir) : uangKontrak(0)}</td>
    <td class="r">${uangKontrak(row.jumlah + (idx === 0 ? hasil.ongkir : 0))}</td>
  </tr>`).join("");
  const syarat = (data.dokumen.klausul || []).slice(0, 5).map((row, idx) => `<li><strong>${escapeHtml(row.judul)}.</strong> ${escapeHtml(row.isi)}</li>`).join("");
  const tte = meta.gunakanTteSystemNote ? `<p class="spk-tte">Persetujuan Surat Pesanan ini dapat dilakukan melalui tanda tangan elektronik atau persetujuan pada sistem E-Purchasing.</p>` : "";
  return `<section class="spk-utama">
    ${kopKoreksi(data)}
    <h3 class="ka-title">SURAT PESANAN (SP)</h3>
    <p class="ka-nomor">(Transaksi E-Purchasing — ${escapeHtml(labelPlatformSp(meta.platform))})</p>
    <p class="ka-nomor">Nomor ${escapeHtml(data.dokumen.nomorKontrakAktif)} · ${escapeHtml(formatTanggalIndo(data.dokumen.tanggalKontrak))}</p>
    <table class="ka-table">
      <tbody>
        <tr><td>Platform</td><td>${escapeHtml(labelPlatformSp(meta.platform))}</td></tr>
        <tr><td>ID Paket / Nomor Pesanan Sistem</td><td>${escapeHtml(meta.idPaketSistem || "-")} / ${escapeHtml(meta.nomorPesananSistem || "-")}</td></tr>
        <tr><td>Kode RUP</td><td>${escapeHtml(data.paket.kodeRup || "-")}</td></tr>
        <tr><td>Satuan Kerja</td><td>${escapeHtml(data.instansi.namaOpd)}</td></tr>
        <tr><td>Kegiatan</td><td>${escapeHtml(data.paket.kegiatan)}</td></tr>
        <tr><td>Sub Kegiatan</td><td>${escapeHtml(data.paket.subKegiatan)}</td></tr>
        <tr><td>Kode Rekening</td><td>${escapeHtml(data.paket.kodeRekening)}</td></tr>
        <tr><td>Sumber Dana / T.A.</td><td>${escapeHtml(data.dokumen.sumberDanaTampil)}</td></tr>
        <tr><td>Penyedia</td><td>${escapeHtml(data.penyedia.nama)} · NPWP ${escapeHtml(data.penyedia.npwp || "-")}<br/>${escapeHtml(data.penyedia.alamat)}</td></tr>
        <tr><td>PPK</td><td>${escapeHtml(data.ppk.nama)} · NIP. ${escapeHtml(data.ppk.nip)}</td></tr>
      </tbody>
    </table>
    <table class="ka-table ka-table-rapat">
      <colgroup>
        <col style="width:5%" /><col style="width:37%" /><col style="width:9%" /><col style="width:9%" /><col style="width:13%" /><col style="width:13%" /><col style="width:14%" />
      </colgroup>
      <thead><tr><th>No</th><th>Uraian Produk/Jasa</th><th>Kuantitas</th><th>Satuan</th><th>Harga Satuan (Rp)</th><th>Biaya Kirim/Lain (Rp)</th><th>Jumlah Harga (Rp)</th></tr></thead>
      <tbody>${rows}
        <tr><td colspan="6" class="r"><strong>Total Nilai Pesanan</strong></td><td class="r"><strong>${uangKontrak(hasil.nilaiKontrakBruto)}</strong></td></tr>
        <tr><td colspan="7"><strong>Terbilang:</strong> ${escapeHtml(terbilangRupiah(hasil.nilaiKontrakBruto))}</td></tr>
      </tbody>
    </table>
    <div class="spk-instruksi"><strong>Syarat dan Ketentuan Surat Pesanan</strong><ol>${syarat}</ol>
      <p>Lokasi serah terima: ${typeof htmlLokasiSerahTerimaCetak === "function" ? htmlLokasiSerahTerimaCetak(meta.lokasiSerahTerimaList) : escapeHtml(meta.lokasiSerahTerima || data.paket.lokasi)}. Denda keterlambatan 1/1000 = Rp${uangKontrak(hasil.dendaPerHari)} per hari dari ${escapeHtml(dasar)}.</p>
    </div>
    ${renderTtdKontrak(data)}
    ${tte}
  </section>`;
}

function renderKontrakCetak(state) {
  const built = hitungKontrakState(state);
  const utama = built.data.dokumen.jenisKontrak === "SP" ? renderSpUtama(built.data, built.hasil) : renderSpkUtama(built.data, built.hasil);
  const lampiran = built.data.dokumen.tampilkanSyaratUmum ? renderSyaratUmumKontrak(built.data, built.hasil) : "";
  return `<div class="spk-doc" id="print-area-kontrak" style="font-family:'${escapeHtml(built.data.dokumen.fontCetak)}', 'Times New Roman', serif">${utama}${lampiran}</div>`;
}

function renderKontrakCetakToolbar(state) {
  const cfg = state.kontrakCetak || defaultKontrakCetakConfig();
  const jenis = cfg.jenisKontrak === "SP" ? "SP" : "SPK";
  const klausul = (jenis === "SP" ? cfg.klausulSyaratUmumSp : cfg.klausulSyaratUmumSpk) || [];
  const pathKlausul = jenis === "SP" ? "kontrakCetak.klausulSyaratUmumSp" : "kontrakCetak.klausulSyaratUmumSpk";
  const meta = cfg.epurchasingMeta || {};
  const spFields = jenis === "SP" ? `<div class="grid grid-4">
      <div class="field"><label>Platform</label><select data-path="kontrakCetak.epurchasingMeta.platform"><option value="KATALOG_ELEKTRONIK_INAPROC" ${meta.platform !== "TOKO_DARING" ? "selected" : ""}>Katalog Elektronik INAPROC</option><option value="TOKO_DARING" ${meta.platform === "TOKO_DARING" ? "selected" : ""}>Toko Daring</option></select></div>
      <div class="field"><label>ID Paket sistem</label><input data-path="kontrakCetak.epurchasingMeta.idPaketSistem" value="${escapeHtml(meta.idPaketSistem || "")}" /></div>
      <div class="field"><label>Nomor pesanan sistem</label><input data-path="kontrakCetak.epurchasingMeta.nomorPesananSistem" value="${escapeHtml(meta.nomorPesananSistem || "")}" /></div>
      <div class="field"><label>Biaya ongkir</label><input data-path="kontrakCetak.epurchasingMeta.biayaOngkirTotal" type="number" value="${escapeHtml(meta.biayaOngkirTotal || 0)}" /></div>
    </div>
    <label class="check-line"><input type="checkbox" data-path="kontrakCetak.epurchasingMeta.gunakanTteSystemNote" ${meta.gunakanTteSystemNote ? "checked" : ""}/> Tampilkan catatan TTE / persetujuan sistem</label>` : "";
  return `<div class="card no-print ka-tools">
    <div class="row-actions">
      <button type="button" class="btn ${jenis === "SPK" ? "btn-primary" : ""}" data-jenis-kontrak="SPK">SPK — Pengadaan Langsung</button>
      <button type="button" class="btn ${jenis === "SP" ? "btn-primary" : ""}" data-jenis-kontrak="SP">SP — E-Purchasing</button>
    </div>
    <p class="muted">Nomor, tanggal, dan sumber dana mengikuti Input Paket dan DPA. Ubah di sana agar tidak diisi dua kali.</p>
    <div class="grid grid-4">
      <div class="field"><label>Nomor SPK</label><input value="${escapeHtml(cfg.nomorKontrakSpk || "")}" readonly /></div>
      <div class="field"><label>Nomor SP</label><input value="${escapeHtml(cfg.nomorKontrakSp || "")}" readonly /></div>
      <div class="field"><label>Tanggal kontrak</label><input type="date" value="${escapeHtml(cfg.tanggalKontrak || "")}" readonly /></div>
      <div class="field"><label>Dasar denda</label><select data-path="kontrakCetak.dasarPengenaanDenda"><option value="TOTAL_KONTRAK" ${cfg.dasarPengenaanDenda !== "BAGIAN_KONTRAK" ? "selected" : ""}>Total nilai kontrak</option><option value="BAGIAN_KONTRAK" ${cfg.dasarPengenaanDenda === "BAGIAN_KONTRAK" ? "selected" : ""}>Bagian kontrak yang terlambat</option></select></div>
      <div class="field"><label>Sumber dana</label><input value="${escapeHtml(cfg.sumberDanaTampil || "")}" readonly /></div>
      <div class="field"><label>PPh 23 (%)</label><input data-path="kontrakCetak.persenPph23" type="number" value="${escapeHtml(cfg.persenPph23)}" /></div>
      <div class="field"><label>Ukuran kertas</label><select data-path="kontrakCetak.ukuranKertas"><option value="A4" ${cfg.ukuranKertas !== "F4" ? "selected" : ""}>A4</option><option value="F4" ${cfg.ukuranKertas === "F4" ? "selected" : ""}>F4 / Folio</option></select></div>
    </div>
    <label class="check-line"><input type="checkbox" data-path="kontrakCetak.dikenakanPph23" ${cfg.dikenakanPph23 !== false ? "checked" : ""}/> Dikenakan PPh 23</label>
    <label class="check-line"><input type="checkbox" data-path="kontrakCetak.tampilkanSyaratUmum" ${cfg.tampilkanSyaratUmum !== false ? "checked" : ""}/> Cetak lampiran syarat umum</label>
    ${spFields}
  </div>
  ${typeof renderEditorLokasiKontrak === "function" ? renderEditorLokasiKontrak(state) : ""}
  <div class="card no-print ka-tools">
    <h3>Klausul syarat umum</h3>
    ${klausul.map((row, idx) => `<div class="item-card"><div class="field"><label>Pasal ${idx + 1}</label><input data-path="${pathKlausul}.${idx}.judul" value="${escapeHtml(row.judul || "")}" /></div><div class="field"><label>Isi</label><textarea data-path="${pathKlausul}.${idx}.isi" rows="2">${escapeHtml(row.isi || "")}</textarea></div></div>`).join("")}
  </div>`;
}

function renderKontrakCetakGuardPanel(state) {
  const issues = guardKontrakCetak(state);
  return `<div class="card no-print ka-guard">
    <h3>Peringatan kontrak</h3>
    ${issues.length ? issues.map((it) => `<div class="issue ${it.level}"><strong>${escapeHtml(it.title)}</strong><div>${escapeHtml(it.detail)}</div></div>`).join("") : `<div class="issue ok"><strong>Tidak ada peringatan kontrak</strong></div>`}
  </div>`;
}

function applyKontrakCetakPrintPage(state) {
  const cfg = (state && state.kontrakCetak) || {};
  let tag = document.getElementById("print-page-style");
  if (!tag) {
    tag = document.createElement("style");
    tag.id = "print-page-style";
    document.head.appendChild(tag);
  }
  const pageSize = cfg.ukuranKertas === "F4" ? "215mm 330mm" : "A4 portrait";
  tag.textContent = `@media print { @page { size: ${pageSize}; margin: 1cm 1.1cm 1.2cm 1.3cm; } }`;
}

function kontrakCetakPaperClass(state) {
  const cfg = state.kontrakCetak || {};
  return ("paper-ka " + (cfg.ukuranKertas === "F4" ? "paper-f4" : "paper-a4-doc")).trim();
}
