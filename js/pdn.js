function defaultPdnConfig() {
  return {
    nomorSuratPdn: "046.1/SP-PDN/NT/SEKR-DISDIK/V/2026",
    tampilkanNomorSuratPdn: true,
    tanggalSuratPdn: "2026-05-18",
    penandatanganPdn: "PPK",
    labelJabatanTampilPdn: "Pejabat Pembuat Komitmen (PPK)",
    cakupanPdn: "JASA_DAN_BAHAN_LOKAL",
    justifikasiImporOpsional: "",
    tampilkanTabelStatusTkdnItem: false,
    dataTkdnItems: [],
    ukuranKertas: "A4",
    fontCetak: "Times New Roman"
  };
}

function rapikanNomorPdn(nomor) {
  return String(nomor || "").trim().replace(/\s*\/\s*/g, "/");
}

function penandatanganPdnDariState(state, peran) {
  const opd = state.opd || {};
  const pejabat = state.pejabat || {};
  const peta = {
    PPK: pejabat.ppk,
    PA: pejabat.pa,
    KPA: pejabat.kpa,
    KABID_LAINNYA: pejabat.kabid
  };
  const orang = peta[peran] || pejabat.ppk || {};
  return {
    nama: orang.nama || "",
    nip: orang.nip || "",
    jabatan: orang.jabatanResmi || orang.jabatan || "",
    unitKerja: orang.unitKerja || opd.namaOpd || "",
    alamat: orang.alamatUnit || [opd.alamat, opd.kodePos ? "Kode Pos " + opd.kodePos : ""].filter(Boolean).join(", ")
  };
}

function teksTampilPdn(value) {
  return String(value || "").trim() || "-";
}

function labelJabatanPdn(peran, label) {
  if (label) return label;
  if (peran === "PA") return "Pengguna Anggaran (PA)";
  if (peran === "KPA") return "Kuasa Pengguna Anggaran (KPA)";
  if (peran === "KABID_LAINNYA") return "Kepala Bidang";
  return "Pejabat Pembuat Komitmen (PPK)";
}

function bangunDataSuratPdn(state, hasilKontrak) {
  const kontrak = hitungKontrakState(state);
  const dataKontrak = kontrak.data;
  const hasil = hasilKontrak || kontrak.hasil;
  const cfg = state.pdn || defaultPdnConfig();
  const jenis = dataKontrak.dokumen.jenisKontrak === "SP" ? "SP" : "SPK";
  const peran = ["PA", "KPA", "KABID_LAINNYA"].includes(cfg.penandatanganPdn) ? cfg.penandatanganPdn : "PPK";
  const penandatangan = penandatanganPdnDariState(state, peran);
  const items = (hasil.rows || []).map((row) => {
    const saved = (cfg.dataTkdnItems || []).find((item) => item.itemId === row.kode || item.itemId === row.uraian) || {};
    return {
      itemId: row.kode || row.uraian,
      uraian: row.uraian,
      statusPdn: saved.statusPdn || (jenis === "SP" ? "PDN" : "JASA_LOKAL"),
      nilaiTkdnPersen: saved.nilaiTkdnPersen,
      nomorSertifikatTkdn: saved.nomorSertifikatTkdn || "",
      sumberVerifikasi: saved.sumberVerifikasi || ""
    };
  });
  return {
    instansi: dataKontrak.instansi,
    ppk: dataKontrak.ppk,
    penyedia: dataKontrak.penyedia,
    paket: {
      ...dataKontrak.paket,
      sumberDanaTampil: dataKontrak.dokumen.sumberDanaTampil,
      jenisBelanja: (state.kontrak && state.kontrak.jenisBelanja) || "BARANG_JASA",
      jenisPengadaan: (state.kontrak && state.kontrak.jenisPengadaan) || "JASA_LAINNYA"
    },
    penandatangan,
    dokumen: {
      nomorSuratPdn: rapikanNomorPdn(cfg.nomorSuratPdn),
      tampilkanNomorSuratPdn: cfg.tampilkanNomorSuratPdn !== false,
      tanggalSuratPdn: cfg.tanggalSuratPdn || "2026-05-18",
      penandatanganPdn: peran,
      labelJabatanTampilPdn: labelJabatanPdn(peran, cfg.labelJabatanTampilPdn),
      cakupanPdn: ["BARANG_PDN", "CAMPURAN_DENGAN_JUSTIFIKASI"].includes(cfg.cakupanPdn) ? cfg.cakupanPdn : "JASA_DAN_BAHAN_LOKAL",
      justifikasiImporOpsional: cfg.justifikasiImporOpsional || "",
      tampilkanTabelStatusTkdnItem: Boolean(cfg.tampilkanTabelStatusTkdnItem),
      ukuranKertas: cfg.ukuranKertas === "F4" ? "F4" : "A4",
      fontCetak: cfg.fontCetak || "Times New Roman",
      jenisKontrak: jenis,
      metodePengadaan: typeof metodeKodeDariState === "function" ? metodeKodeDariState(state) : (jenis === "SP" ? "E_PURCHASING" : "PENGADAAN_LANGSUNG"),
      teksMetode: typeof labelMetodePaket === "function" ? labelMetodePaket(state) : (jenis === "SP" ? "E-Purchasing melalui Katalog Elektronik / Toko Daring" : "Pengadaan Langsung (Non-Tender)"),
      labelKontrak: jenis === "SP" ? "Surat Pesanan (SP)" : "Surat Perintah Kerja (SPK)",
      nomorKontrak: jenis === "SP" ? dataKontrak.dokumen.nomorKontrakSp : dataKontrak.dokumen.nomorKontrakSpk,
      tanggalKontrak: dataKontrak.dokumen.tanggalKontrak,
      tahunAnggaran: dataKontrak.paket.tahunAnggaran
    },
    items,
    hasilKontrak: hasil,
    hariLiburNasional: dataKontrak.hariLiburNasional
  };
}

function sinkronkanPdn(state) {
  if (!state.pdn || !state.kontrak) return;
  if (!state.kontrak.nomor) state.kontrak.nomor = {};
  if (!state.kontrak.tanggal) state.kontrak.tanggal = {};
  if (state.kontrak.nomor.tkdn) state.pdn.nomorSuratPdn = rapikanNomorPdn(state.kontrak.nomor.tkdn);
  else state.pdn.nomorSuratPdn = rapikanNomorPdn(state.pdn.nomorSuratPdn);
  if (state.pdn.tampilkanNomorSuratPdn !== false && state.pdn.nomorSuratPdn) state.kontrak.nomor.tkdn = state.pdn.nomorSuratPdn;
  if (state.kontrak.tanggal.tkdn) state.pdn.tanggalSuratPdn = state.kontrak.tanggal.tkdn;
  else if (state.pdn.tanggalSuratPdn) state.kontrak.tanggal.tkdn = state.pdn.tanggalSuratPdn;
  const peran = ["PA", "KPA", "KABID_LAINNYA"].includes(state.pdn.penandatanganPdn) ? state.pdn.penandatanganPdn : "PPK";
  const labelBawaan = ["Pejabat Pembuat Komitmen (PPK)", "Pengguna Anggaran (PA)", "Kuasa Pengguna Anggaran (KPA)", "Kepala Bidang"];
  if (!state.pdn.labelJabatanTampilPdn || labelBawaan.includes(state.pdn.labelJabatanTampilPdn)) {
    state.pdn.labelJabatanTampilPdn = labelJabatanPdn(peran, "");
  }
}

function diksiPekerjaanPdn(data) {
  const jasa = data.paket.jenisPengadaan === "JASA_LAINNYA" || data.paket.jenisPengadaan === "JASA_KONSULTANSI" || data.paket.jenisPengadaan === "KONSTRUKSI" || /jasa|pemeliharaan|perawatan|perbaikan/i.test(data.paket.namaPaket || "");
  if (data.dokumen.cakupanPdn === "BARANG_PDN") return { kerja: "pengadaan barang", bahan: "barang produk dalam negeri" };
  if (jasa) return { kerja: "pelaksanaan pekerjaan", bahan: "jasa dan bahan" };
  return { kerja: "pelaksanaan pekerjaan", bahan: "barang dan jasa" };
}

function teksEditablePdn(state) {
  const cfg = (state && state.pdn) || {};
  const items = Array.isArray(cfg.dataTkdnItems) ? cfg.dataTkdnItems : [];
  return [
    cfg.nomorSuratPdn,
    cfg.labelJabatanTampilPdn,
    cfg.justifikasiImporOpsional,
    ...items.map((row) => [row.nomorSertifikatTkdn, row.sumberVerifikasi, row.statusPdn].join(" "))
  ].join("\n");
}

function guardSuratPdn(state) {
  const data = bangunDataSuratPdn(state);
  const html = renderSuratPdn(state);
  const issues = [];
  const atasNama = (html.match(/data-pdn-identitas="nama">([^<]*)</) || [])[1] || "";
  const bawahNama = (html.match(/data-pdn-ttd="nama">([^<]*)</) || [])[1] || "";
  const atasNip = (html.match(/data-pdn-identitas="nip">([^<]*)</) || [])[1] || "";
  const bawahNip = (html.match(/data-pdn-ttd="nip">([^<]*)</) || [])[1] || "";
  const namaTampil = escapeHtml(teksTampilPdn(data.penandatangan.nama));
  const nipTampil = escapeHtml(teksTampilPdn(data.penandatangan.nip));
  if (atasNama !== bawahNama || atasNip !== bawahNip || atasNama !== namaTampil || atasNip !== nipTampil) {
    issues.push({ level: "error", title: "Identitas dan tanda tangan tidak sama", detail: "Nama dan NIP pada bagian atas harus sama dengan blok tanda tangan." });
  }
  const gabungan = html + "\n" + teksEditablePdn(state);
  const terlarang = ["Nota Dinas", "1.   Nomor", "mengunakan", "Pengadan", "Harpan", "dibawah", "sebenar - benarnya", "S.Pd,M M.M", "DI  DINAS", "Yusal"];
  terlarang.forEach((teks) => {
    if (gabungan.includes(teks)) issues.push({ level: "error", title: "Sisa teks template lama", detail: "Ditemukan \"" + teks + "\" pada surat PDN." });
  });
  if (/data-pdn-identitas="tanggal"|>Tanggal<\/div>\s*<div>:/.test(html) || /(^|\n)Tanggal(\n|$)/.test(teksEditablePdn(state))) {
    issues.push({ level: "error", title: "Sisa teks template lama", detail: "Ditemukan label \"Tanggal\" terpisah di kiri." });
  }
  const tahun = String(data.dokumen.tahunAnggaran || "");
  const tahunSalah = (html.match(/Tahun Anggaran\s+(\d{4})/gi) || []).some((item) => tahun && !item.includes(tahun));
  const tahunEditable = (teksEditablePdn(state).match(/\b(20\d{2})\b/g) || []).some((item) => tahun && item !== tahun);
  if (tahunSalah || tahunEditable || (tahun && /Tahun Anggaran 2024|Tahun Anggaran 2025/.test(html) && tahun !== "2024" && tahun !== "2025")) {
    issues.push({ level: "error", title: "Tahun anggaran tidak sesuai", detail: "Teks surat memuat tahun yang berbeda dari " + tahun + "." });
  }
  if (data.dokumen.metodePengadaan === "PENGADAAN_LANGSUNG" && /e-Purchasing|Catalog Lokal|Katalog Elektronik/i.test(gabungan)) {
    issues.push({ level: "error", title: "Redaksi metode tidak sesuai", detail: "Paket pengadaan langsung tidak boleh memakai redaksi e-Purchasing atau katalog." });
  }
  if (data.dokumen.metodePengadaan === "E_PURCHASING" && /Pengadaan Langsung/.test(html)) {
    issues.push({ level: "error", title: "Redaksi metode tidak sesuai", detail: "Paket E-Purchasing masih memakai redaksi Pengadaan Langsung." });
  }
  const sewa = /sewa/i.test((data.paket.namaPaket || "") + " " + (data.paket.objekPekerjaan || ""));
  if (!sewa && /pembelian\/Sewa|pembelian\/sewa/i.test(html)) {
    issues.push({ level: "error", title: "Diksi belanja tidak sesuai", detail: "Paket jasa atau pemeliharaan memakai pelaksanaan pekerjaan, bukan pembelian/Sewa." });
  }
  const nomorSurat = data.dokumen.nomorSuratPdn || "";
  if (/SEKR-DISDIK/.test(nomorSurat) && /Bidang Pembinaan SD/.test(html + " " + data.dokumen.labelJabatanTampilPdn)) {
    issues.push({ level: "warn", title: "Unit kerja tidak sesuai kode surat", detail: "Jabatan atau tanda tangan menyebut Bidang Pembinaan SD, sedangkan kode surat memakai SEKR-DISDIK." });
  }
  const nip = String(data.ppk.nip || "").trim();
  const nipDocs = [];
  if (typeof renderHps === "function") nipDocs.push(renderHps(state));
  if (typeof renderSppbj === "function") nipDocs.push(renderSppbj(state));
  if (typeof renderKontrakCetak === "function") nipDocs.push(renderKontrakCetak(state));
  if (typeof renderSpmk === "function") nipDocs.push(renderSpmk(state));
  if (data.dokumen.penandatanganPdn === "PPK") nipDocs.push(html);
  if (/19760820\s*200212\s*1\s*008/.test(nipDocs.join(" ")) || (nip && nipDocs.some((doc) => !String(doc).includes(nip)))) {
    issues.push({ level: "error", title: "NIP PPK tidak seragam", detail: "NIP PPK pada HPS, SPPBJ, SPK/SP, SPMK, dan surat PDN harus " + nip });
  }
  if (data.dokumen.tampilkanTabelStatusTkdnItem) {
    data.items.forEach((row) => {
      if (row.nilaiTkdnPersen !== undefined && row.nilaiTkdnPersen !== null && row.nilaiTkdnPersen !== "" && !String(row.nomorSertifikatTkdn || "").trim()) {
        issues.push({ level: "info", title: "Sertifikat TKDN belum dicantumkan", detail: "Cantumkan nomor sertifikat TKDN terverifikasi (tkdn.kemenperin.go.id) atau kosongkan persentase agar tidak menjadi temuan." });
      }
    });
  }
  const suratD = parseDateSafe(data.dokumen.tanggalSuratPdn);
  const kontrakD = parseDateSafe(data.dokumen.tanggalKontrak);
  if (suratD && kontrakD && suratD < kontrakD) {
    issues.push({ level: "error", title: "Surat PDN mendahului kontrak", detail: formatTanggalIndo(data.dokumen.tanggalSuratPdn) + " sebelum " + formatTanggalIndo(data.dokumen.tanggalKontrak) });
  }
  if (typeof hariLiburAtauAkhirPekan === "function" && hariLiburAtauAkhirPekan(data.dokumen.tanggalSuratPdn, data.hariLiburNasional)) {
    issues.push({ level: "warn", title: "Tanggal surat PDN jatuh pada hari libur atau akhir pekan", detail: hariIndo(data.dokumen.tanggalSuratPdn) + ", " + formatTanggalIndo(data.dokumen.tanggalSuratPdn) });
  }
  return issues;
}

function barisPdn(label, value, mark) {
  const attr = mark ? ` data-pdn-identitas="${mark}"` : "";
  return `<div class="pdn-row"><div>${label}</div><div>:</div><div${attr}>${value}</div></div>`;
}

function teksCakupanPdn(data) {
  const diksi = diksiPekerjaanPdn(data);
  if (data.dokumen.cakupanPdn === "BARANG_PDN") {
    return "Barang yang digunakan dalam " + diksi.kerja + " ini adalah produk dalam negeri.";
  }
  if (data.dokumen.cakupanPdn === "CAMPURAN_DENGAN_JUSTIFIKASI") {
    return "Pelaksanaan pekerjaan menggunakan produk dalam negeri. Bagian yang tidak dapat dipenuhi dari dalam negeri disertai justifikasi: " + (data.dokumen.justifikasiImporOpsional || "justifikasi belum diisi") + ".";
  }
  return "Pelaksanaan pekerjaan ini menggunakan jasa dan bahan lokal dalam negeri.";
}

function renderSuratPdn(state) {
  const data = bangunDataSuratPdn(state);
  const hasil = data.hasilKontrak;
  const kota = kotaDariPemda(data.instansi.pemda);
  const diksi = diksiPekerjaanPdn(data);
  const nomor = data.dokumen.tampilkanNomorSuratPdn && data.dokumen.nomorSuratPdn
    ? `<p class="ka-nomor">Nomor: ${escapeHtml(data.dokumen.nomorSuratPdn)}</p>`
    : "";
  const justifikasi = data.dokumen.cakupanPdn === "CAMPURAN_DENGAN_JUSTIFIKASI"
    ? `<p class="pdn-p">Justifikasi penggunaan komponen impor: ${escapeHtml(data.dokumen.justifikasiImporOpsional || "-")}</p>`
    : "";
  const tabelTkdn = data.dokumen.tampilkanTabelStatusTkdnItem
    ? `<table class="ka-table"><thead><tr><th>No</th><th>Uraian</th><th>Status</th><th>TKDN (%)</th><th>Nomor Sertifikat</th></tr></thead><tbody>${data.items.map((row, idx) => `<tr><td class="c">${idx + 1}</td><td>${escapeHtml(row.uraian)}</td><td class="c">${escapeHtml(row.statusPdn)}</td><td class="c">${row.nilaiTkdnPersen == null || row.nilaiTkdnPersen === "" ? "-" : escapeHtml(String(row.nilaiTkdnPersen))}</td><td>${escapeHtml(row.nomorSertifikatTkdn || "-")}</td></tr>`).join("")}</tbody></table>`
    : "";
  const paket = [
    ["Kode RUP", data.paket.kodeRup || "-"],
    ["Kegiatan", data.paket.kegiatan],
    ["Sub Kegiatan", data.paket.subKegiatan],
    ["Kode Rekening", data.paket.kodeRekening],
    ["Nama Paket", data.paket.namaPaket],
    ["Objek Pekerjaan", data.paket.objekPekerjaan],
    ["Metode Pengadaan", data.dokumen.teksMetode],
    ["Dasar Kontrak", data.dokumen.labelKontrak + " Nomor " + data.dokumen.nomorKontrak + " tanggal " + formatTanggalIndo(data.dokumen.tanggalKontrak)],
    ["Penyedia", data.penyedia.nama + " · NPWP " + (data.penyedia.npwp || "-")],
    ["Sumber Dana / Tahun Anggaran", data.paket.sumberDanaTampil],
    ["Nilai Kontrak", "Rp" + formatAngkaId(hasil.nilaiKontrakBruto, true) + " (" + terbilangRupiah(hasil.nilaiKontrakBruto) + ")"]
  ].map((row) => `<tr><td>${escapeHtml(row[0])}</td><td>${escapeHtml(row[1])}</td></tr>`).join("");
  return `<div class="pdn-doc" id="print-area-pdn" style="font-family:'${escapeHtml(data.dokumen.fontCetak)}', 'Times New Roman', serif">
    ${kopKoreksi(data)}
    <h3 class="ka-title">SURAT PERNYATAAN</h3>
    <h3 class="ka-title">PENGGUNAAN PRODUK DALAM NEGERI (PDN)</h3>
    ${nomor}
    <p class="pdn-p">Saya yang bertanda tangan di bawah ini:</p>
    <div class="pdn-id">
      ${barisPdn("Nama", escapeHtml(teksTampilPdn(data.penandatangan.nama)), "nama")}
      ${barisPdn("NIP", escapeHtml(teksTampilPdn(data.penandatangan.nip)), "nip")}
      ${barisPdn("Jabatan", escapeHtml(data.dokumen.labelJabatanTampilPdn))}
      ${barisPdn("Unit Kerja", escapeHtml(teksTampilPdn(data.penandatangan.unitKerja)))}
      ${barisPdn("Alamat", escapeHtml(teksTampilPdn(data.penandatangan.alamat)))}
    </div>
    <p class="pdn-p">Dengan ini menyatakan dengan sebenarnya bahwa ${escapeHtml(diksi.kerja)} paket berikut mengutamakan penggunaan produk dalam negeri.</p>
    <table class="ka-table pdn-paket"><tbody>${paket}</tbody></table>
    <p class="pdn-p">${escapeHtml(teksCakupanPdn(data))}</p>
    ${justifikasi}
    ${tabelTkdn}
    <p class="pdn-p">Demikian surat pernyataan ini dibuat dengan sebenarnya untuk dipergunakan sebagaimana mestinya.</p>
    <div class="pdn-ttd">
      <div>${escapeHtml(kota)}, ${escapeHtml(formatTanggalIndo(data.dokumen.tanggalSuratPdn))}</div>
      <div>${escapeHtml(data.dokumen.labelJabatanTampilPdn)}</div>
      <div>${escapeHtml(data.penandatangan.unitKerja)}</div>
      <div>TAHUN ANGGARAN ${escapeHtml(data.dokumen.tahunAnggaran)}</div>
      <div class="pdn-space"></div>
      <div class="pdn-nama" data-pdn-ttd="nama">${escapeHtml(teksTampilPdn(data.penandatangan.nama))}</div>
      <div>NIP. <span data-pdn-ttd="nip">${escapeHtml(teksTampilPdn(data.penandatangan.nip))}</span></div>
    </div>
  </div>`;
}

function renderPdnToolbar(state) {
  const cfg = state.pdn || defaultPdnConfig();
  const data = bangunDataSuratPdn(state);
  const tkdnRows = cfg.tampilkanTabelStatusTkdnItem
    ? data.items.map((row) => {
        const idx = (cfg.dataTkdnItems || []).findIndex((item) => item.itemId === row.itemId);
        if (idx < 0) return "";
        return `<div class="item-card">
        <div>${escapeHtml(row.uraian)}</div>
        <div class="grid grid-4">
          <div class="field"><label>Status</label><select data-path="pdn.dataTkdnItems.${idx}.statusPdn"><option value="JASA_LOKAL" ${row.statusPdn === "JASA_LOKAL" ? "selected" : ""}>Jasa lokal</option><option value="PDN" ${row.statusPdn === "PDN" ? "selected" : ""}>PDN</option><option value="IMPOR" ${row.statusPdn === "IMPOR" ? "selected" : ""}>Impor</option></select></div>
          <div class="field"><label>TKDN (%)</label><input data-path="pdn.dataTkdnItems.${idx}.nilaiTkdnPersen" type="number" value="${row.nilaiTkdnPersen == null ? "" : escapeHtml(row.nilaiTkdnPersen)}" /></div>
          <div class="field"><label>Nomor sertifikat</label><input data-path="pdn.dataTkdnItems.${idx}.nomorSertifikatTkdn" value="${escapeHtml(row.nomorSertifikatTkdn || "")}" /></div>
          <div class="field"><label>Sumber verifikasi</label><input data-path="pdn.dataTkdnItems.${idx}.sumberVerifikasi" value="${escapeHtml(row.sumberVerifikasi || "")}" /></div>
        </div>
      </div>`;
      }).join("")
    : "";
  return `<div class="card no-print ka-tools">
    <p class="muted">Nomor dan tanggal surat PDN mengikuti Input Paket.</p>
    <div class="grid grid-4">
      <div class="field"><label>Nomor surat PDN</label><input value="${escapeHtml(cfg.nomorSuratPdn || "")}" readonly /></div>
      <div class="field"><label>Tanggal surat</label><input type="date" value="${escapeHtml(cfg.tanggalSuratPdn || "")}" readonly /></div>
      <div class="field"><label>Penandatangan</label><select data-path="pdn.penandatanganPdn"><option value="PPK" ${cfg.penandatanganPdn !== "PA" && cfg.penandatanganPdn !== "KPA" && cfg.penandatanganPdn !== "KABID_LAINNYA" ? "selected" : ""}>PPK</option><option value="PA" ${cfg.penandatanganPdn === "PA" ? "selected" : ""}>PA</option><option value="KPA" ${cfg.penandatanganPdn === "KPA" ? "selected" : ""}>KPA</option><option value="KABID_LAINNYA" ${cfg.penandatanganPdn === "KABID_LAINNYA" ? "selected" : ""}>Kepala bidang lainnya</option></select></div>
      <div class="field"><label>Label jabatan</label><input data-path="pdn.labelJabatanTampilPdn" value="${escapeHtml(cfg.labelJabatanTampilPdn || "")}" /></div>
      <div class="field"><label>Cakupan PDN</label><select data-path="pdn.cakupanPdn"><option value="JASA_DAN_BAHAN_LOKAL" ${cfg.cakupanPdn !== "BARANG_PDN" && cfg.cakupanPdn !== "CAMPURAN_DENGAN_JUSTIFIKASI" ? "selected" : ""}>Jasa dan bahan lokal</option><option value="BARANG_PDN" ${cfg.cakupanPdn === "BARANG_PDN" ? "selected" : ""}>Barang PDN</option><option value="CAMPURAN_DENGAN_JUSTIFIKASI" ${cfg.cakupanPdn === "CAMPURAN_DENGAN_JUSTIFIKASI" ? "selected" : ""}>Campuran dengan justifikasi</option></select></div>
      <div class="field"><label>Ukuran kertas</label><select data-path="pdn.ukuranKertas"><option value="A4" ${cfg.ukuranKertas !== "F4" ? "selected" : ""}>A4</option><option value="F4" ${cfg.ukuranKertas === "F4" ? "selected" : ""}>F4 / Folio</option></select></div>
    </div>
    <label class="check-line"><input type="checkbox" data-path="pdn.tampilkanNomorSuratPdn" ${cfg.tampilkanNomorSuratPdn !== false ? "checked" : ""}/> Tampilkan nomor surat</label>
    <label class="check-line"><input type="checkbox" data-path="pdn.tampilkanTabelStatusTkdnItem" ${cfg.tampilkanTabelStatusTkdnItem ? "checked" : ""}/> Tampilkan tabel status TKDN item</label>
    ${cfg.cakupanPdn === "CAMPURAN_DENGAN_JUSTIFIKASI" ? `<div class="field"><label>Justifikasi impor</label><textarea data-path="pdn.justifikasiImporOpsional" rows="2">${escapeHtml(cfg.justifikasiImporOpsional || "")}</textarea></div>` : ""}
    ${tkdnRows}
  </div>`;
}

function renderPdnGuardPanel(state) {
  const issues = guardSuratPdn(state);
  return `<div class="card no-print ka-guard">
    <h3>Peringatan surat PDN</h3>
    ${issues.length ? issues.map((it) => `<div class="issue ${it.level}"><strong>${escapeHtml(it.title)}</strong><div>${escapeHtml(it.detail)}</div></div>`).join("") : `<div class="issue ok"><strong>Tidak ada peringatan surat PDN</strong></div>`}
  </div>`;
}

function applyPdnPrintPage(state) {
  const cfg = (state && state.pdn) || {};
  let tag = document.getElementById("print-page-style");
  if (!tag) {
    tag = document.createElement("style");
    tag.id = "print-page-style";
    document.head.appendChild(tag);
  }
  const pageSize = cfg.ukuranKertas === "F4" ? "215mm 330mm" : "A4 portrait";
  tag.textContent = `@media print { @page { size: ${pageSize}; margin: 1.1cm 1.2cm 1.2cm 1.4cm; } }`;
}

function pdnPaperClass(state) {
  const cfg = state.pdn || {};
  return ("paper-ka " + (cfg.ukuranKertas === "F4" ? "paper-f4" : "paper-a4-doc")).trim();
}
