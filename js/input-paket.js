const SUMBER_PROSES = [
  {
    id: "EPURCHASING_INAPROC",
    judul: "E-Purchasing INAPROC",
    ket: "Pesanan katalog elektronik atau toko daring. Dokumen kontraknya Surat Pesanan.",
    mode: "SP"
  },
  {
    id: "PENCATATAN_NON_TENDER",
    judul: "Pencatatan Non Tender",
    ket: "Pengadaan langsung yang dicatat sebagai non-tender. Dokumen kontraknya SPK.",
    mode: "SPK"
  },
  {
    id: "SPSE",
    judul: "SPSE Konstruksi dan Konsultan",
    ket: "Tender konstruksi atau seleksi konsultan melalui SPSE. Dokumen kontraknya SPK.",
    mode: "SPK"
  }
];

const JENIS_PENGADAAN_LABEL = {
  BARANG: "Barang",
  JASA_LAINNYA: "Jasa lainnya",
  KONSTRUKSI: "Konstruksi",
  JASA_KONSULTANSI: "Jasa konsultansi"
};

function sumberProsesKontrak(kontrak) {
  const k = kontrak || {};
  if (SUMBER_PROSES.some((row) => row.id === k.sumberProses)) return k.sumberProses;
  return k.mode === "SP" ? "EPURCHASING_INAPROC" : "PENCATATAN_NON_TENDER";
}

function labelSumberProses(kontrak) {
  const id = sumberProsesKontrak(kontrak);
  const row = SUMBER_PROSES.find((item) => item.id === id);
  return row ? row.judul : "Pencatatan Non Tender";
}

function labelJenisPengadaan(kode) {
  return JENIS_PENGADAAN_LABEL[kode] || kode || "-";
}

function labelMetodePaket(state) {
  const k = (state && state.kontrak) || {};
  const sumber = sumberProsesKontrak(k);
  if (sumber === "EPURCHASING_INAPROC") {
    const platform = state.kontrakCetak && state.kontrakCetak.epurchasingMeta && state.kontrakCetak.epurchasingMeta.platform;
    return platform === "TOKO_DARING" ? "E-Purchasing Toko Daring" : "E-Purchasing Katalog Elektronik INAPROC";
  }
  if (sumber === "SPSE") {
    return k.jenisPengadaan === "JASA_KONSULTANSI" ? "Seleksi Jasa Konsultansi melalui SPSE" : "Tender Pekerjaan Konstruksi melalui SPSE";
  }
  return "Pencatatan Non Tender (Pengadaan Langsung)";
}

function metodeKodeDariState(state) {
  const sumber = sumberProsesKontrak(state && state.kontrak);
  if (sumber === "EPURCHASING_INAPROC") return "E_PURCHASING";
  if (sumber === "SPSE") return "SPSE";
  return "PENGADAAN_LANGSUNG";
}

function paketProsesNonTender(kontrak) {
  return sumberProsesKontrak(kontrak) === "PENCATATAN_NON_TENDER";
}

function jenisUntukSumber(sumber, jenisSekarang) {
  if (sumber === "SPSE") {
    return jenisSekarang === "JASA_KONSULTANSI" ? "JASA_KONSULTANSI" : "KONSTRUKSI";
  }
  if (sumber === "EPURCHASING_INAPROC") {
    return jenisSekarang === "JASA_LAINNYA" ? "JASA_LAINNYA" : "BARANG";
  }
  if (["BARANG", "JASA_LAINNYA", "KONSTRUKSI", "JASA_KONSULTANSI"].includes(jenisSekarang)) return jenisSekarang;
  return "JASA_LAINNYA";
}

function opsiJenisUntukSumber(sumber) {
  if (sumber === "SPSE") return ["KONSTRUKSI", "JASA_KONSULTANSI"];
  if (sumber === "EPURCHASING_INAPROC") return ["BARANG", "JASA_LAINNYA"];
  return ["BARANG", "JASA_LAINNYA", "KONSTRUKSI", "JASA_KONSULTANSI"];
}

function pastikanSumberKontrak(kontrak) {
  if (!kontrak || typeof kontrak !== "object") return kontrak;
  kontrak.sumberProses = sumberProsesKontrak(kontrak);
  const sumber = SUMBER_PROSES.find((row) => row.id === kontrak.sumberProses);
  kontrak.mode = sumber ? sumber.mode : (kontrak.mode === "SP" ? "SP" : "SPK");
  kontrak.jenisPengadaan = jenisUntukSumber(kontrak.sumberProses, kontrak.jenisPengadaan);
  if (!kontrak.metodePemilihan) {
    kontrak.metodePemilihan = kontrak.sumberProses === "SPSE"
      ? (kontrak.jenisPengadaan === "JASA_KONSULTANSI" ? "Seleksi" : "Tender")
      : kontrak.sumberProses === "EPURCHASING_INAPROC" ? "E-Purchasing" : "Pengadaan Langsung";
  }
  if (kontrak.kodePaketSistem == null) kontrak.kodePaketSistem = "";
  if (kontrak.nomorPencatatan == null) kontrak.nomorPencatatan = "";
  if (kontrak.nomorPesananSistem == null) kontrak.nomorPesananSistem = "";
  return kontrak;
}

function terapkanSumberProses(state, sumber) {
  const row = SUMBER_PROSES.find((item) => item.id === sumber) || SUMBER_PROSES[1];
  const k = state.kontrak;
  k.sumberProses = row.id;
  k.mode = row.mode;
  k.jenisPengadaan = jenisUntukSumber(row.id, k.jenisPengadaan);
  k.metodePemilihan = row.id === "SPSE"
    ? (k.jenisPengadaan === "JASA_KONSULTANSI" ? "Seleksi" : "Tender")
    : row.id === "EPURCHASING_INAPROC" ? "E-Purchasing" : "Pengadaan Langsung";
  if (state.kontrakCetak) state.kontrakCetak.jenisKontrak = row.mode;
  if (state.koreksi) state.koreksi.metodePengadaan = labelMetodePaket(state);
  if (row.id === "EPURCHASING_INAPROC" && state.ui.inputTab === "koreksi") state.ui.inputTab = "umum";
  if (row.id === "EPURCHASING_INAPROC" && state.ui.inputTab === "jadwal") state.ui.inputTab = "umum";
  if (row.id === "SPSE" && (state.ui.inputTab === "koreksi" || state.ui.inputTab === "jadwal")) state.ui.inputTab = "umum";
  if (typeof sinkronkanKontrakAktif === "function") sinkronkanKontrakAktif(state);
}

function sinkronIdentitasSistem(state) {
  const k = state.kontrak || {};
  if (!state.kontrakCetak) return;
  if (!state.kontrakCetak.epurchasingMeta) state.kontrakCetak.epurchasingMeta = defaultKontrakCetakConfig().epurchasingMeta;
  if (k.kodePaketSistem) state.kontrakCetak.epurchasingMeta.idPaketSistem = k.kodePaketSistem;
  if (k.nomorPesananSistem) state.kontrakCetak.epurchasingMeta.nomorPesananSistem = k.nomorPesananSistem;
}

function nilaiItemInput(it, kontrak) {
  const vol = kontrak.mode === "SPK" ? (Number(it.volHps) || 0) : (Number(it.volNego) || Number(it.volHps) || 0);
  const harga = Number(it.hsNegosiasi == null || it.hsNegosiasi === "" ? it.hargaNego : it.hsNegosiasi) || 0;
  return vol * harga + (Number(it.ongkir) || 0);
}

function opsiSelectDpa(nilai, label, terpilih) {
  return `<option value="${escapeHtml(nilai)}" ${String(nilai) === String(terpilih) ? "selected" : ""}>${escapeHtml(label)}</option>`;
}

function kartuPaguDpa(judul, ringkas) {
  const kurang = ringkas.sisa < 0;
  return `<div class="pagu-ringkas-kartu${kurang ? " sisa-kurang" : ""}">
    <strong>${escapeHtml(judul)}</strong>
    <div class="pagu-ringkas">
      <div><span>Pagu</span><strong>${formatRupiah(ringkas.pagu)}</strong></div>
      <div><span>Terpakai</span><strong>${formatRupiah(ringkas.terpakai)}</strong></div>
      <div><span>Sisa</span><strong>${formatRupiah(ringkas.sisa)}</strong></div>
    </div>
    <p class="muted">Paket ini ${formatRupiah(ringkas.paketIni)} · paket lain ${formatRupiah(ringkas.paketLain)}${ringkas.eksternal ? " · kontrak luar " + formatRupiah(ringkas.eksternal) : ""}</p>
  </div>`;
}

function labelSisaPagu(nama, sisa) {
  return nama + " · sisa " + formatRupiah(sisa);
}

function opsiMasihAdaSisa(sisa, terpilih) {
  return terpilih || Number(sisa) > 0;
}

function nilaiIniPaguPaket(state, filter) {
  const lines = typeof daftarGabunganAnggaran === "function" ? daftarGabunganAnggaran(state.anggaran) : [];
  if (lines.length && filter && (filter.kodeRekening || filter.pekerjaan) && typeof nilaiPaketIniUntukFilter === "function") {
    return nilaiPaketIniUntukFilter(state, filter);
  }
  return typeof calcTotals === "function" ? calcTotals(state).totalKontrak : 0;
}

function renderGabunganDpa(state) {
  const lines = typeof daftarGabunganAnggaran === "function" ? daftarGabunganAnggaran(state.anggaran) : [];
  if (!lines.length) {
    return `<p class="muted">Belum ada pekerjaan yang dipilih. Centang lebih dari satu pekerjaan jika paket ini konsolidasi.</p>`;
  }
  return `<div class="gabungan-dpa-list">
    ${lines.map((row) => `<div class="gabungan-dpa-item">
      <div>
        <strong>${escapeHtml(row.pekerjaan || row.uraianBelanja || row.kodeRekening)}</strong>
        <p class="muted">${escapeHtml(row.kodeRekening)}${row.uraianBelanja ? " · " + escapeHtml(row.uraianBelanja) : ""} · pagu ${formatRupiah(row.pagu)}</p>
      </div>
      <button type="button" class="btn btn-small" data-hapus-gabungan="${escapeHtml(row.id)}">Hapus</button>
    </div>`).join("")}
    <p><strong>Pagu gabungan ${formatRupiah(lines.reduce((sum, row) => sum + (Number(row.pagu) || 0), 0))}</strong></p>
  </div>`;
}

function renderPilihPaguPaket(state) {
  const a = state.anggaran || {};
  const katalog = typeof daftarDpaKatalog === "function" ? daftarDpaKatalog(state) : [];
  const tautan = `<p class="muted">${hasDpaFile(state) ? "Rujukan DPA: " + daftarDpa(state).length + " berkas" : "DPA belum diunggah."} <button type="button" class="btn btn-small" data-nav="dpa">Buka DPA</button></p>`;
  if (!katalog.length) {
    return `${tautan}
      <p class="muted">Unggah DPA PDF agar paket baru bisa dipilih dari kegiatan, sub kegiatan, rekening, dan pekerjaan.</p>
      ${field("anggaran.kegiatan", "Kegiatan", a.kegiatan)}
      ${field("anggaran.subKegiatan", "Sub kegiatan", a.subKegiatan)}
      ${field("anggaran.kodeRekening", "Kode rekening", a.kodeRekening)}
      ${field("anggaran.pekerjaan", "Pekerjaan", a.pekerjaan || "")}
      ${field("anggaran.pagu", "Pagu DPA", a.pagu, "number")}`;
  }
  const saring = !state.ui || state.ui.saringSisaPagu !== false;
  const konsolidasi = Boolean(a.konsolidasi);
  const kegiatanTerpilih = a.kegiatan || "";
  const kegiatanSemua = daftarKegiatanDpa(state);
  const kegiatanList = kegiatanSemua.filter((row) => {
    const sisa = daftarSubKegiatanDpa(state, row.nama).reduce((max, doc) => Math.max(max, sisaPaguTersedia(state, { subKegiatan: doc.subKegiatan, pagu: Number(doc.pagu) || 0 })), 0);
    return !saring || opsiMasihAdaSisa(sisa, row.nama === kegiatanTerpilih);
  });
  const subSemua = kegiatanTerpilih ? daftarSubKegiatanDpa(state, kegiatanTerpilih) : [];
  const subList = subSemua.filter((row) => !saring || opsiMasihAdaSisa(sisaPaguTersedia(state, { subKegiatan: row.subKegiatan, pagu: Number(row.pagu) || 0 }), a.dpaId === row.id));
  const doc = (a.dpaId || a.subKegiatan) ? dokumenDpaUntukAnggaran(state) : null;
  const rekeningPilih = konsolidasi ? ((state.ui && state.ui.dpaGabungRekening) || a.kodeRekening || "") : (a.kodeRekening || "");
  const rekeningSemua = (doc && doc.rincian) || [];
  const rekeningList = rekeningSemua.filter((row) => !saring || opsiMasihAdaSisa(sisaPaguTersedia(state, { subKegiatan: doc && doc.subKegiatan, kodeRekening: row.kode, pagu: Number(row.pagu) || 0 }), rekeningPilih === row.kode));
  const rekening = rekeningSemua.find((row) => row.kode === rekeningPilih) || null;
  const pekerjaanSemua = (rekening && rekening.pekerjaan) || [];
  const gabungan = typeof daftarGabunganAnggaran === "function" ? daftarGabunganAnggaran(a) : [];
  const sudahGabung = new Set(gabungan.map((row) => (row.kodeRekening || "") + "|" + (row.pekerjaan || "")));
  const pekerjaanList = pekerjaanSemua.filter((row) => !saring || opsiMasihAdaSisa(sisaPaguTersedia(state, { subKegiatan: doc && doc.subKegiatan, kodeRekening: rekening && rekening.kode, pekerjaan: row.nama, pagu: Number(row.pagu) || 0 }), a.pekerjaan === row.nama || sudahGabung.has((rekening && rekening.kode) + "|" + row.nama)));
  const pekerjaan = pekerjaanSemua.find((row) => row.nama === a.pekerjaan) || null;
  const filterPilih = pekerjaan
    ? { subKegiatan: doc && doc.subKegiatan, kodeRekening: rekening && rekening.kode, pekerjaan: pekerjaan.nama, pagu: Number(pekerjaan.pagu) || 0 }
    : rekening
      ? { subKegiatan: doc && doc.subKegiatan, kodeRekening: rekening.kode, pagu: Number(rekening.pagu) || 0 }
      : null;
  const ringkasPilih = filterPilih
    ? ringkasPaguAnggaran(state, Object.assign({}, filterPilih, { nilaiPaketIni: nilaiIniPaguPaket(state, filterPilih) }))
    : null;
  const kosongSaring = saring && !kegiatanList.length
    ? `<p class="muted">Tidak ada kegiatan dengan sisa pagu. Matikan saringan untuk melihat seluruh DPA.</p>`
    : "";
  const pilihPekerjaan = konsolidasi
    ? `<div class="field gabungan-kerja-field"><label>4. Pekerjaan</label>
        <p class="muted">Paket konsolidasi bisa memilih lebih dari satu pekerjaan. Centang semua pekerjaan yang masuk ke kontrak ini.</p>
        ${!rekening ? `<p class="muted">Pilih kode rekening dulu.</p>` : pekerjaanSemua.length ? `<div class="gabungan-kerja-list">
          ${pekerjaanList.map((row) => {
            const kunci = (rekening.kode || "") + "|" + row.nama;
            const sudah = sudahGabung.has(kunci);
            const sisa = sisaPaguTersedia(state, { subKegiatan: doc && doc.subKegiatan, kodeRekening: rekening.kode, pekerjaan: row.nama, pagu: Number(row.pagu) || 0 });
            return `<label class="check-line"><input type="checkbox" data-dpa-gabung-kerja="${escapeHtml(row.nama)}" ${sudah ? "checked" : ""}/> ${escapeHtml(labelSisaPagu(row.nama, sisa))}</label>`;
          }).join("")}
        </div>`
        : `<label class="check-line"><input type="checkbox" data-dpa-gabung-rekening="${escapeHtml(rekening.kode)}" ${sudahGabung.has((rekening.kode || "") + "|") ? "checked" : ""}/> ${escapeHtml(labelSisaPagu(rekening.uraian || rekening.kode, sisaPaguTersedia(state, { subKegiatan: doc && doc.subKegiatan, kodeRekening: rekening.kode, pagu: Number(rekening.pagu) || 0 })))}</label>`}
      </div>`
    : `<div class="field"><label>4. Pekerjaan</label>
        <select data-dpa-pilih="pekerjaan" ${rekening ? "" : "disabled"}>
          <option value="">${rekening && !pekerjaanSemua.length ? "Tidak ada rincian pekerjaan" : "Pilih pekerjaan"}</option>
          ${pekerjaanList.map((row) => opsiSelectDpa(row.nama, labelSisaPagu(row.nama, sisaPaguTersedia(state, { subKegiatan: doc && doc.subKegiatan, kodeRekening: rekening && rekening.kode, pekerjaan: row.nama, pagu: Number(row.pagu) || 0 })), a.pekerjaan)).join("")}
        </select>
      </div>`;
  return `${tautan}
    <p class="muted">${konsolidasi ? "Paket konsolidasi dimulai dari Identitas paket. Pilih kegiatan, sub kegiatan, dan rekening, lalu centang lebih dari satu pekerjaan. Item kontrak terisi otomatis dari pekerjaan itu." : "Buat paket dengan memilih pagu secara berurutan: kegiatan, sub kegiatan, kode rekening, lalu pekerjaan. Setiap pilihan menampilkan sisa pagu."}</p>
    <label class="check-line"><input type="checkbox" data-ui="saringSisaPagu" ${saring ? "checked" : ""}/> Hanya tampilkan yang masih ada sisa pagu</label>
    <label class="check-line"><input type="checkbox" data-ui="konsolidasiAnggaran" ${konsolidasi ? "checked" : ""}/> Paket konsolidasi / gabungan beberapa pekerjaan</label>
    ${kosongSaring}
    <div class="grid grid-2">
      <div class="field"><label>1. Kegiatan</label>
        <select data-dpa-pilih="kegiatan">
          <option value="">Pilih kegiatan</option>
          ${kegiatanList.map((row) => {
            const sisa = daftarSubKegiatanDpa(state, row.nama).reduce((max, item) => Math.max(max, sisaPaguTersedia(state, { subKegiatan: item.subKegiatan, pagu: Number(item.pagu) || 0 })), 0);
            return opsiSelectDpa(row.nama, labelSisaPagu(row.label, sisa), kegiatanTerpilih);
          }).join("")}
        </select>
      </div>
      <div class="field"><label>2. Sub kegiatan</label>
        <select data-dpa-pilih="subKegiatan" ${kegiatanTerpilih ? "" : "disabled"}>
          <option value="">Pilih sub kegiatan</option>
          ${subList.map((row) => opsiSelectDpa(row.id, labelSisaPagu(labelSubKegiatanDpa(row), sisaPaguTersedia(state, { subKegiatan: row.subKegiatan, pagu: Number(row.pagu) || 0 })), a.dpaId)).join("")}
        </select>
      </div>
      <div class="field"><label>3. Kode rekening</label>
        <select data-dpa-pilih="kodeRekening" ${doc ? "" : "disabled"}>
          <option value="">Pilih kode rekening</option>
          ${rekeningList.map((row) => opsiSelectDpa(row.kode, labelSisaPagu(row.kode + (row.uraian ? " - " + row.uraian : ""), sisaPaguTersedia(state, { subKegiatan: doc && doc.subKegiatan, kodeRekening: row.kode, pagu: Number(row.pagu) || 0 })), rekeningPilih)).join("")}
        </select>
      </div>
      ${pilihPekerjaan}
    </div>
    ${konsolidasi ? renderGabunganDpa(state) : ""}
    ${!konsolidasi && ringkasPilih ? `<div class="pagu-ringkas-blok">${kartuPaguDpa(pekerjaan ? "Sisa pagu pekerjaan" : "Sisa pagu rekening", ringkasPilih)}</div>` : ""}`;
}

function fieldSumberDanaPaket(state) {
  const a = state.anggaran || {};
  const katalog = typeof daftarDpaKatalog === "function" ? daftarDpaKatalog(state) : [];
  const dariDpa = katalog.some((doc) => String(doc.sumberDana || "").trim());
  if (dariDpa) {
    return `<div class="field"><label>Sumber dana</label><input value="${escapeHtml(a.sumberDana || "")}" readonly /></div>
      <p class="muted">Sumber dana mengikuti berkas DPA yang dipilih.</p>`;
  }
  return field("anggaran.sumberDana", "Sumber dana", a.sumberDana);
}

function renderAnggaranPaketDpa(state) {
  const a = state.anggaran || {};
  const katalog = typeof daftarDpaKatalog === "function" ? daftarDpaKatalog(state) : [];
  if (!katalog.length) {
    return `<p class="muted">Pagu paket mengikuti isian di Identitas paket sampai DPA PDF diunggah.</p>
      ${fieldSumberDanaPaket(state)}`;
  }
  const doc = dokumenDpaUntukAnggaran(state);
  const gabungan = typeof daftarGabunganAnggaran === "function" ? daftarGabunganAnggaran(a) : [];
  if (gabungan.length) {
    const nilaiSub = nilaiIniPaguPaket(state, { subKegiatan: doc && doc.subKegiatan });
    const ringkasSub = doc ? ringkasPaguAnggaran(state, { subKegiatan: doc.subKegiatan, pagu: Number(doc.pagu) || 0, nilaiPaketIni: nilaiSub }) : null;
    return `<p class="muted">Paket konsolidasi memakai ${gabungan.length} pekerjaan DPA. Pagu paket adalah jumlah pagu pekerjaan yang dipilih.</p>
      ${fieldSumberDanaPaket(state)}
      <div class="pagu-ringkas-blok">
        ${ringkasSub ? kartuPaguDpa("Sub kegiatan", ringkasSub) : ""}
        ${gabungan.map((row) => {
          const filter = { subKegiatan: row.subKegiatan || (doc && doc.subKegiatan), kodeRekening: row.kodeRekening, pekerjaan: row.pekerjaan, pagu: Number(row.pagu) || 0 };
          return kartuPaguDpa((row.pekerjaan || row.uraianBelanja || row.kodeRekening) + " · " + row.kodeRekening, ringkasPaguAnggaran(state, Object.assign({}, filter, { nilaiPaketIni: nilaiIniPaguPaket(state, filter) })));
        }).join("")}
      </div>`;
  }
  const rekening = rekeningDpaUntukAnggaran(state);
  const pekerjaan = pekerjaanDpaUntukAnggaran(state);
  if (!doc || !rekening) {
    return `<p class="muted">Pilih kegiatan, sub kegiatan, kode rekening, dan pekerjaan di Identitas paket. Sisa pagu akan tampil di sini.</p>
      ${fieldSumberDanaPaket(state)}`;
  }
  const filterRek = { subKegiatan: doc.subKegiatan, kodeRekening: rekening.kode, pagu: Number(rekening.pagu) || 0 };
  const filterKerja = pekerjaan ? { subKegiatan: doc.subKegiatan, kodeRekening: rekening.kode, pekerjaan: pekerjaan.nama, pagu: Number(pekerjaan.pagu) || 0 } : null;
  const ringkasSub = ringkasPaguAnggaran(state, { subKegiatan: doc.subKegiatan, pagu: Number(doc.pagu) || 0, nilaiPaketIni: nilaiIniPaguPaket(state, { subKegiatan: doc.subKegiatan }) });
  const ringkasRek = ringkasPaguAnggaran(state, Object.assign({}, filterRek, { nilaiPaketIni: nilaiIniPaguPaket(state, filterRek) }));
  const ringkasKerja = filterKerja
    ? ringkasPaguAnggaran(state, Object.assign({}, filterKerja, { nilaiPaketIni: nilaiIniPaguPaket(state, filterKerja) }))
    : null;
  return `<p class="muted">${escapeHtml(a.pekerjaan || rekening.uraian || rekening.kode)}</p>
    ${fieldSumberDanaPaket(state)}
    <div class="pagu-ringkas-blok">
      ${kartuPaguDpa("Sub kegiatan", ringkasSub)}
      ${kartuPaguDpa("Kode rekening " + rekening.kode, ringkasRek)}
      ${ringkasKerja ? kartuPaguDpa("Pekerjaan", ringkasKerja) : ""}
    </div>`;
}

function renderPilihPenyediaPaket(state) {
  if (typeof ensureDaftarPenyedia === "function") ensureDaftarPenyedia(state);
  const canEdit = canEditPage(auth, session, "input");
  const daftar = daftarPenyedia(state);
  const dipilih = state.penyediaId || "";
  const orang = penyediaById(state, dipilih);
  const pkp = orang.statusPkp === "PKP" ? "PKP" : (orang.statusPkp === "NON_PKP" ? "Non-PKP" : "Belum dipilih");
  return `<div class="card">
    <h3>Penyedia</h3>
    <p class="muted">Pilih penyedia paket ini. Nama, direktur, NPWP, status PKP, bank, dan rekening mengikuti Master Data, jadi tidak perlu diketik ulang. Data ini ikut tercetak pada SP, SPK, dan berita acara.</p>
    <div class="row-actions" style="margin-bottom:12px"><button type="button" class="btn" data-nav="master">Buka daftar penyedia di Master Data</button></div>
    <div class="grid grid-2">
      <div class="field"><label>Penyedia paket</label>
        <select data-pilih-penyedia="1" ${canEdit ? "" : "disabled"}>
          ${daftar.map((row, idx) => `<option value="${escapeHtml(row.id)}" ${row.id === dipilih ? "selected" : ""}>${escapeHtml(labelPenyedia(row, idx))}</option>`).join("")}
        </select>
      </div>
      <div class="field"><label>Direktur atau penanggung jawab</label><input value="${escapeHtml(orang.direktur || "Belum diisi")}" readonly /></div>
      <div class="field"><label>Jabatan</label><input value="${escapeHtml(orang.jabatan || "Direktur")}" readonly /></div>
      <div class="field"><label>NPWP</label><input value="${escapeHtml(orang.npwp || "Belum diisi")}" readonly /></div>
      <div class="field"><label>Alamat</label><input value="${escapeHtml(orang.alamat || "Belum diisi")}" readonly /></div>
      <div class="field"><label>Status PKP</label><input value="${escapeHtml(pkp)}" readonly /></div>
      <div class="field"><label>Bank</label><input value="${escapeHtml(orang.bank || "Belum diisi")}" readonly /></div>
      <div class="field"><label>Nomor rekening</label><input value="${escapeHtml(orang.noRek || "Belum diisi")}" readonly /></div>
    </div>
  </div>`;
}

function renderPilihPejabatPaket(state) {
  if (typeof ensureDaftarPejabat === "function") ensureDaftarPejabat(state);
  const canEdit = canEditPage(auth, session, "input");
  const peranPilih = ["pa", "kpa", "ppk", "pptk", "pp", "bendahara", "pengurusBarang"];
  return `<div class="card">
    <h3>Pejabat paket</h3>
    <p class="muted">Pilih pejabat yang bertugas pada paket ini. Nama, NIP, dan nomor SK mengikuti Master Data, jadi tidak perlu diketik ulang.</p>
    <div class="row-actions" style="margin-bottom:12px"><button type="button" class="btn" data-nav="master">Buka daftar pejabat di Master Data</button></div>
    <div class="grid grid-2">
      ${peranPilih.map((peran) => {
        const meta = metaPejabat(peran);
        const daftar = daftarOrangPejabat(state, peran);
        const dipilih = (state.pejabatPilihan && state.pejabatPilihan[peran]) || "";
        const orang = orangPejabatById(state, peran, dipilih);
        return `<div class="field"><label>${escapeHtml(meta.label)}</label>
          <select data-pilih-pejabat="${escapeHtml(peran)}" ${canEdit ? "" : "disabled"}>
            ${daftar.map((row, idx) => `<option value="${escapeHtml(row.id)}" ${row.id === dipilih ? "selected" : ""}>${escapeHtml(labelOrangPejabat(row, idx))}</option>`).join("")}
          </select>
        </div>
        <div class="field"><label>NIP dan SK ${escapeHtml(meta.singkat)}</label>
          <input value="${escapeHtml((orang.nip || "NIP belum diisi") + " · SK " + (orang.skNomor || "belum diisi"))}" readonly />
        </div>`;
      }).join("")}
    </div>
  </div>`;
}

function renderInputPaket(state) {
  if (typeof selaraskanSemuaAnggaranDpa === "function" && selaraskanSemuaAnggaranDpa(state) && typeof persist === "function") persist();
  const anggaranLama = state.anggaran && state.anggaran.kodeRekening && !state.anggaran.dpaId && !state.anggaran.konsolidasi;
  if (anggaranLama && typeof daftarDpaKatalog === "function" && daftarDpaKatalog(state).length && typeof terapkanPilihanAnggaranDpa === "function") {
    terapkanPilihanAnggaranDpa(state, {
      kodeRekening: state.anggaran.kodeRekening,
      pekerjaan: state.anggaran.pekerjaan || ""
    });
    if (typeof persist === "function") persist();
  }
  pastikanSumberKontrak(state.kontrak);
  const k = state.kontrak;
  const sumber = sumberProsesKontrak(k);
  const tab = state.ui.inputTab || "umum";
  const tabs = [
    ["umum", "Identitas paket"],
    ["nomor", "Nomor dan tanggal"],
    ["items", "Item pekerjaan"]
  ];
  if (paketProsesNonTender(k)) tabs.push(["koreksi", "Koreksi aritmatik"], ["jadwal", "Jadwal dan evaluasi"]);
  const tabAktif = tabs.some((row) => row[0] === tab) ? tab : "umum";
  const tot = typeof calcTotals === "function" ? calcTotals(state) : { totalKontrak: 0, totalHps: 0 };
  const canEdit = canEditPage(auth, session, "input");
  const meta = (state.kontrakCetak && state.kontrakCetak.epurchasingMeta) || {};

  const daftar = `<div class="card input-paket-head">
    <div class="input-paket-head-row">
      <div class="field">
        <label>Paket yang sedang diisi</label>
        <select id="input-paket">${state.paketList.map((p) => `<option value="${escapeHtml(p.id)}" ${p.id === state.ui.selectedPaketId ? "selected" : ""}>${escapeHtml(paketLabel(p))} · ${escapeHtml(p.kontrak.namaPaket || "Paket belum diisi")}</option>`).join("")}</select>
      </div>
      ${canEdit ? `<div class="row-actions">
        <button type="button" class="btn btn-primary" id="btn-add-paket">Tambah paket</button>
        ${state.paketList.length > 1 ? `<button type="button" class="btn btn-danger" id="btn-del-paket">Hapus paket</button>` : ""}
      </div>` : ""}
    </div>
    <div class="input-paket-kpi">
      <div><span>Sumber</span><strong>${escapeHtml(labelSumberProses(k))}</strong></div>
      <div><span>Dokumen</span><strong>${k.mode === "SP" ? "Surat Pesanan" : "SPK"}</strong></div>
      <div><span>Jenis</span><strong>${escapeHtml(labelJenisPengadaan(k.jenisPengadaan))}</strong></div>
      <div><span>Nilai kontrak</span><strong>${formatRupiah(tot.totalKontrak)}</strong></div>
    </div>
  </div>`;

  const sumberKartu = `<div class="card">
    <h3>Sumber kontrak</h3>
    <p class="muted">Pilih asal paket. Isian, nomor surat, dan daftar dokumen mengikuti sumber ini.</p>
    <div class="sumber-grid">
      ${SUMBER_PROSES.map((row) => `<button type="button" class="sumber-card ${sumber === row.id ? "active" : ""}" data-sumber-proses="${row.id}">
        <strong>${escapeHtml(row.judul)}</strong>
        <span>${escapeHtml(row.ket)}</span>
      </button>`).join("")}
    </div>
  </div>`;

  let body = "";
  if (tabAktif === "umum") {
    const jenisOpsi = opsiJenisUntukSumber(sumber).map((kode) => `<option value="${kode}" ${k.jenisPengadaan === kode ? "selected" : ""}>${labelJenisPengadaan(kode)}</option>`).join("");
    body = `${sumberKartu}
    <div class="card">
      <h3>Identitas paket</h3>
      <div class="pilih-pagu-paket">
        <h4>Pagu anggaran yang dipakai</h4>
        ${renderPilihPaguPaket(state)}
      </div>
      <div class="grid grid-2">
        <div class="field"><label>Jenis pengadaan</label><select data-path="kontrak.jenisPengadaan">${jenisOpsi}</select></div>
        <div class="field"><label>Jenis belanja</label>
          <select data-path="kontrak.jenisBelanja">
            <option value="BARANG_JASA" ${k.jenisBelanja === "BARANG_JASA" ? "selected" : ""}>Barang / Jasa</option>
            <option value="MODAL" ${k.jenisBelanja === "MODAL" ? "selected" : ""}>Modal</option>
          </select>
        </div>
        ${field("kontrak.namaPaket", "Nama paket", k.namaPaket)}
        ${field("kontrak.objekPekerjaan", "Objek pekerjaan", k.objekPekerjaan || k.namaPaket)}
        ${field("kontrak.lokasi", "Lokasi pekerjaan", k.lokasi)}
        <div class="field"><label>Peta lokasi pekerjaan</label>${typeof tautanGoogleMaps === "function" ? tautanGoogleMaps(k.lokasi, "Buka lokasi pekerjaan di Google Maps") : ""}</div>
        ${field("kontrak.tkdnPersen", "TKDN (%)", k.tkdnPersen, "number")}
        ${field("anggaran.kodeRup", "Kode RUP", state.anggaran.kodeRup)}
      </div>
      ${sumber === "EPURCHASING_INAPROC" ? `<div class="field"><label>Syarat khusus Surat Pesanan</label><textarea data-path="kontrak.syaratKhususSp">${escapeHtml(k.syaratKhususSp || "")}</textarea></div>` : ""}
      <label class="check-line"><input type="checkbox" data-path="kontrak.ftzBatamNote" ${k.ftzBatamNote ? "checked" : ""}/> Sertakan klausul FTZ Batam</label>
      ${typeof renderEditorLokasiKontrak === "function" ? renderEditorLokasiKontrak(state, { dalamKartu: true }) : ""}
    </div>
    ${renderPilihPejabatPaket(state)}
    <div class="card">
      <h3>${sumber === "EPURCHASING_INAPROC" ? "Identitas INAPROC" : sumber === "SPSE" ? "Identitas paket SPSE" : "Identitas pencatatan non-tender"}</h3>
      <div class="grid grid-2">
        ${sumber === "EPURCHASING_INAPROC" ? `
          <div class="field"><label>Platform</label>
            <select data-path="kontrakCetak.epurchasingMeta.platform">
              <option value="KATALOG_ELEKTRONIK_INAPROC" ${meta.platform !== "TOKO_DARING" ? "selected" : ""}>Katalog Elektronik INAPROC</option>
              <option value="TOKO_DARING" ${meta.platform === "TOKO_DARING" ? "selected" : ""}>Toko Daring</option>
            </select>
          </div>
          ${field("kontrak.kodePaketSistem", "ID paket INAPROC", k.kodePaketSistem || meta.idPaketSistem || "")}
          ${field("kontrak.nomorPesananSistem", "Nomor pesanan sistem", k.nomorPesananSistem || meta.nomorPesananSistem || "")}
        ` : ""}
        ${sumber === "PENCATATAN_NON_TENDER" ? `
          ${field("kontrak.nomorPencatatan", "Nomor pencatatan non-tender", k.nomorPencatatan || "")}
          ${field("kontrak.metodePemilihan", "Metode", k.metodePemilihan || "Pengadaan Langsung")}
          ${field("kontrak.kodePaketSistem", "Kode paket SPSE, jika ada", k.kodePaketSistem || "")}
        ` : ""}
        ${sumber === "SPSE" ? `
          <div class="field"><label>Metode pemilihan</label>
            <select data-path="kontrak.metodePemilihan">
              <option value="Tender" ${k.metodePemilihan !== "Seleksi" && k.metodePemilihan !== "Tender Cepat" ? "selected" : ""}>Tender</option>
              <option value="Tender Cepat" ${k.metodePemilihan === "Tender Cepat" ? "selected" : ""}>Tender Cepat</option>
              <option value="Seleksi" ${k.metodePemilihan === "Seleksi" ? "selected" : ""}>Seleksi</option>
            </select>
          </div>
          ${field("kontrak.kodePaketSistem", "Kode paket SPSE", k.kodePaketSistem || "")}
          ${field("kontrak.nomorPencatatan", "Nomor atau kode tender", k.nomorPencatatan || "")}
        ` : ""}
      </div>
    </div>
    ${renderPilihPenyediaPaket(state)}
    <div class="grid grid-2">
      <div class="card">
        <h3>Anggaran paket</h3>
        ${typeof peringatanAnggaranPaket === "function" && peringatanAnggaranPaket(state) ? `<p class="muted">${escapeHtml(peringatanAnggaranPaket(state))}</p>` : ""}
        ${renderAnggaranPaketDpa(state)}
      </div>
    </div>`;
  }

  if (tabAktif === "nomor") {
    const proses = paketProsesNonTender(k)
      ? [["undangan", "Undangan"], ["penawaran", "Penawaran"], ["koreksi", "Koreksi aritmatik"], ["evaluasi", "Evaluasi"], ["negosiasi", "Negosiasi"]]
      : [];
    const kontrakLabel = k.mode === "SP" ? "Surat Pesanan" : "SPK";
    const blok = (judul, pairs) => `<div class="card"><h3>${judul}</h3>${pairs.map(([key, label]) => `<div class="grid grid-2">${field("kontrak.nomor." + key, "Nomor " + label, (k.nomor && k.nomor[key]) || "")}${field("kontrak.tanggal." + key, "Tanggal " + label, (k.tanggal && k.tanggal[key]) || "", "date")}</div>`).join("")}</div>`;
    body = `${proses.length ? blok("Proses pemilihan", proses) : ""}
      ${blok("Penetapan dan kontrak", [["sppbj", "SPPBJ"], ["spk", kontrakLabel]])}
      ${paketProsesNonTender(k) ? `<div class="card"><h3>Berita acara hasil pengadaan</h3><div class="grid grid-2">${field("sppbj.tanggalBahp", "Tanggal BAHP", (state.sppbj && state.sppbj.tanggalBahp) || "", "date")}</div><p class="muted">Tanggal BAHP dipakai pada jadwal pengadaan dan surat SPPBJ.</p></div>` : ""}
      <div class="card">
        <h3>Pelaksanaan</h3>
        <div class="grid grid-2">
          ${field("kontrak.nomor.spmk", "Nomor SPMK", k.nomor.spmk)}
          ${field("kontrak.tanggal.spmk", "Tanggal SPMK", k.tanggal.spmk, "date")}
          ${field("kontrak.tanggal.mulai", "Mulai pelaksanaan", k.tanggal.mulai, "date")}
          ${field("kontrak.tanggal.selesai", "Selesai pelaksanaan", k.tanggal.selesai, "date")}
          <div class="field"><label>Masa pelaksanaan (hari)</label><input type="number" value="${escapeHtml(String(typeof sinkronMasaPelaksanaan === "function" ? sinkronMasaPelaksanaan(state) : (k.masaPelaksanaanHari || 0)))}" readonly /></div>
        </div>
        <p class="muted">Masa pelaksanaan dihitung otomatis dari mulai pelaksanaan sampai selesai pelaksanaan, termasuk kedua tanggal itu.</p>
      </div>
      ${blok("Produk dalam negeri", [["tkdn", "Surat Pernyataan PDN"]])}`;
  }

  if (tabAktif === "items") {
    const inaproc = sumber === "EPURCHASING_INAPROC";
    const nonTender = paketProsesNonTender(k);
    body = `<div class="card">
      <div class="input-paket-head-row">
        <div>
          <h3>Item pekerjaan</h3>
          <p class="muted">${state.anggaran && state.anggaran.konsolidasi ? "Item ditarik dari pekerjaan DPA yang dipilih di Identitas paket. Isi volume dan harga; pagu tidak disalin ke harga." : inaproc ? "Isi volume dan harga pesanan. Ongkir dipakai pada Surat Pesanan." : "Isi volume, HPS, dan harga hasil proses."}</p>
        </div>
        <div class="row-actions">
          ${state.anggaran && state.anggaran.konsolidasi ? `<button type="button" class="btn" id="btn-tarik-dpa">Tarik ulang pekerjaan DPA</button>` : ""}
          <button class="btn btn-primary" id="add-item">Tambah item</button>
          ${nonTender ? `<button type="button" class="btn" id="btn-salin-koreksi">Salin dari harga koreksi</button>` : ""}
        </div>
      </div>
      ${k.items.map((it, idx) => `<div class="item-card">
        <div class="row-actions" style="justify-content:space-between"><strong>Item ${idx + 1}</strong><span class="muted">${it.sumberDpa ? escapeHtml((it.kodeRekening || "") + (it.pekerjaan ? " · " + it.pekerjaan : "")) + " · " : ""}${formatRupiah(nilaiItemInput(it, k))}</span><button class="btn btn-small" data-del-item="${idx}">Hapus</button></div>
        <div class="grid grid-4">
          <div class="field"><label>Kode</label><input data-item="${idx}" data-field="kode" value="${escapeHtml(it.kode || "")}" /></div>
          <div class="field"><label>Jenis baris</label><select data-item="${idx}" data-field="jenisBaris"><option value="item" ${it.jenisBaris !== "header" ? "selected" : ""}>Item</option><option value="header" ${it.jenisBaris === "header" ? "selected" : ""}>Judul kelompok</option></select></div>
          <div class="field"><label>Jenis item</label><select data-item="${idx}" data-field="jenisItem"><option value="HS" ${it.jenisItem !== "LS" ? "selected" : ""}>Harga satuan</option><option value="LS" ${it.jenisItem === "LS" ? "selected" : ""}>Lumsum</option></select></div>
          <div class="field"><label>Satuan</label><input data-item="${idx}" data-field="satuan" value="${escapeHtml(it.satuan)}" /></div>
        </div>
        <div class="field"><label>Uraian</label><input data-item="${idx}" data-field="uraian" value="${escapeHtml(it.uraian)}" /></div>
        <div class="field"><label>Spesifikasi</label><textarea data-item="${idx}" data-field="spek">${escapeHtml(it.spek)}</textarea></div>
        <div class="grid grid-4">
          <div class="field"><label>${inaproc ? "Volume" : "Volume HPS"}</label><input type="number" data-item="${idx}" data-field="volHps" value="${it.volHps}" /></div>
          ${inaproc ? "" : `<div class="field"><label>Harga HPS</label><input type="number" data-item="${idx}" data-field="hargaHps" value="${it.hargaHps}" /></div>`}
          ${nonTender ? `<div class="field"><label>Volume penawaran</label><input type="number" data-item="${idx}" data-field="volPen" value="${it.volPen}" /></div>
          <div class="field"><label>Harga penawaran</label><input type="number" data-item="${idx}" data-field="hargaPen" value="${it.hargaPen == null ? "" : it.hargaPen}" /></div>` : ""}
          <div class="field"><label>${inaproc ? "Harga pesanan" : "Harga hasil proses"}</label><input type="number" data-item="${idx}" data-field="hsNegosiasi" value="${it.hsNegosiasi == null ? it.hargaNego : it.hsNegosiasi}" /></div>
          ${inaproc ? `<div class="field"><label>Ongkir</label><input type="number" data-item="${idx}" data-field="ongkir" value="${it.ongkir}" /></div>` : ""}
          <div class="field"><label>Hasil pemeriksaan</label>
            <select data-item="${idx}" data-field="hasil">
              ${["Baik/Cukup/Sesuai", "Perlu Perbaikan", "Tidak Sesuai"].map((v) => `<option ${it.hasil === v ? "selected" : ""}>${v}</option>`).join("")}
            </select>
          </div>
        </div>
      </div>`).join("")}
      <p><strong>Jumlah item ${formatRupiah(tot.totalKontrak)}</strong>${inaproc ? "" : ` · HPS ${formatRupiah(tot.totalHps)}`}</p>
    </div>`;
  }

  if (tabAktif === "koreksi") {
    const cfg = state.koreksi;
    body = `<div class="card">
      <h3>Koreksi aritmatik</h3>
      <div class="grid grid-2">
        ${field("koreksi.jamMulai", "Jam mulai", cfg.jamMulai)}
        ${field("koreksi.jamSelesai", "Jam selesai", cfg.jamSelesai)}
        ${field("koreksi.tempatPelaksanaan", "Tempat pelaksanaan", cfg.tempatPelaksanaan)}
        <div class="field"><label>Peta tempat pelaksanaan</label>${typeof tautanGoogleMaps === "function" ? tautanGoogleMaps(cfg.tempatPelaksanaan, "Buka tempat pelaksanaan di Google Maps") : ""}</div>
        ${field("koreksi.metodePengadaan", "Metode pengadaan", cfg.metodePengadaan)}
        ${field("koreksi.totalPenawaranTertulis", "Total penawaran tertulis", cfg.totalPenawaranTertulis == null ? "" : cfg.totalPenawaranTertulis, "number")}
        ${field("koreksi.tarifPpnPersen", "Tarif PPN (%)", cfg.tarifPpnPersen, "number")}
      </div>
      <div class="field"><label>Dasar hukum (satu baris satu peraturan)</label><textarea data-koreksi-dasar rows="4">${escapeHtml((cfg.dasarHukum || []).join("\n"))}</textarea></div>
      <div class="field"><label>Hari libur nasional (tanggal|nama, satu baris satu hari)</label><textarea data-koreksi-libur rows="3">${escapeHtml((state.hariLiburNasional || []).map((row) => row.tanggal + "|" + (row.nama || "")).join("\n"))}</textarea></div>
    </div>`;
  }

  if (tabAktif === "jadwal") {
    body = `<div class="card"><h3>Jadwal pengadaan langsung</h3><p class="muted">Tanggal mengikuti Nomor dan tanggal. Di tab ini cukup isi jam tiap tahap, lalu hasil evaluasi di bawah.</p>${k.jadwal.map((j, idx) => `<div class="grid grid-4 item-card">
      <div>${escapeHtml(j.tahap)}</div>
      <input type="date" value="${escapeHtml(j.mulai || "")}" readonly />
      <input type="date" value="${escapeHtml(j.selesai || "")}" readonly />
      <input data-jadwal="${idx}" data-field="jam" value="${escapeHtml(j.jam)}" />
    </div>`).join("")}</div>` + ["adm", "teknis", "kualifikasi"].map((key) => `<div class="card"><h3>Evaluasi ${key}</h3>${k.evaluasi[key].map((row, idx) => `<div class="grid grid-3">
      <div>${escapeHtml(row.label)}</div>
      <select data-eval="${key}" data-idx="${idx}" data-field="status"><option ${row.status === "MS" ? "selected" : ""}>MS</option><option ${row.status === "TMS" ? "selected" : ""}>TMS</option></select>
      <input data-eval="${key}" data-idx="${idx}" data-field="ket" value="${escapeHtml(row.ket)}" />
    </div>`).join("")}</div>`).join("");
  }

  return `<div class="input-paket">${daftar}<div class="tabs">${tabs.map(([id, label]) => `<button class="btn ${tabAktif === id ? "active" : ""}" data-tab="${id}">${label}</button>`).join("")}</div>${body}</div>`;
}
