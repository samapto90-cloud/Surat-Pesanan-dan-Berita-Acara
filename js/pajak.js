const PPN_PILIHAN = [
  ["FTZ_0", "FTZ Batam 0%"],
  ["PPN_11", "PPN 11%"],
  ["PPN_12", "PPN 12%"]
];
const PPH_PILIHAN = [
  ["NONE", "Tanpa PPh"],
  ["PPH23", "PPh 23"],
  ["PPH22", "PPh 22"],
  ["PPH21", "PPh 21"],
  ["UMKM_05", "PPh Final UMKM 0,5%"],
  ["PPH4_2", "PPh Pasal 4 Ayat (2)"]
];
const PPH42_KATEGORI = [
  ["KONSULTAN", "Jasa Konsultan Konstruksi (Perencanaan & Pengawasan)"],
  ["FISIK", "Pekerjaan Fisik / Pelaksana Konstruksi"],
  ["TERINTEGRASI", "Konstruksi Terintegrasi (Design & Build)"]
];
const PPH42_SERTIFIKASI = {
  KONSULTAN: [
    ["ADA", "Memiliki SBU (Badan) atau SKK (Perorangan)"],
    ["TIDAK", "Tidak memiliki SBU / SKK"]
  ],
  FISIK: [
    ["KECIL", "Memiliki SBU Kualifikasi Kecil / SKK Perorangan"],
    ["MENENGAH", "Memiliki SBU Kualifikasi Menengah, Besar, atau Spesialis"],
    ["TIDAK", "Tidak memiliki SBU / SKK"]
  ],
  TERINTEGRASI: [
    ["ADA", "Memiliki SBU"],
    ["TIDAK", "Tidak memiliki SBU"]
  ]
};
const PPH42_TARIF = {
  KONSULTAN: { ADA: 0.035, TIDAK: 0.06 },
  FISIK: { KECIL: 0.0175, MENENGAH: 0.0265, TIDAK: 0.04 },
  TERINTEGRASI: { ADA: 0.0265, TIDAK: 0.04 }
};
const DENDA_PILIHAN = [
  ["NONE", "Tanpa denda"],
  ["DENDA_1_1000", "Denda 1/1000 per hari"]
];

function persenPph23DariState(state) {
  const cfg = state && state.kontrakCetak;
  if (cfg && cfg.dikenakanPph23 === false) return 0;
  const persen = cfg && Number.isFinite(Number(cfg.persenPph23)) ? Number(cfg.persenPph23) : 2;
  return persen;
}

function labelPpnMode(mode) {
  if (mode === "PPN_11") return "PPN 11%";
  if (mode === "PPN_12") return "PPN 12%";
  return "PPN 0% (FTZ Batam / tidak dipungut)";
}

function tarifPpnMode(mode) {
  if (mode === "PPN_11") return 0.11;
  if (mode === "PPN_12") return 0.12;
  return 0;
}

function persenPphTeks(tarif) {
  const persen = Math.round((Number(tarif) || 0) * 10000) / 100;
  return String(persen).replace(".", ",");
}

function jenisPengadaanPph42(state, contract) {
  if (contract && contract.internalContractId && state && Array.isArray(state.paketList)) {
    const paket = state.paketList.find((row) => row && row.id === contract.internalContractId);
    if (paket && paket.kontrak && paket.kontrak.jenisPengadaan) return paket.kontrak.jenisPengadaan;
  }
  if (contract && contract.jenisPengadaan) return contract.jenisPengadaan;
  return (state && state.kontrak && state.kontrak.jenisPengadaan) || "";
}

function kategoriPph42Bawaan(state, contract) {
  const jenis = jenisPengadaanPph42(state, contract);
  if (jenis === "JASA_KONSULTANSI") return "KONSULTAN";
  if (jenis === "KONSTRUKSI") return "FISIK";
  return "FISIK";
}

function daftarSertifikasiPph42(kategori) {
  return PPH42_SERTIFIKASI[kategori] || PPH42_SERTIFIKASI.FISIK;
}

function pastikanPph42(row, state, contract) {
  if (!row) return row;
  const kategoriSah = PPH42_KATEGORI.some(([id]) => id === row.pph42Kategori);
  if (!kategoriSah) row.pph42Kategori = kategoriPph42Bawaan(state, contract);
  const opsi = daftarSertifikasiPph42(row.pph42Kategori);
  if (!opsi.some(([id]) => id === row.pph42Sertifikasi)) row.pph42Sertifikasi = opsi[0][0];
  return row;
}

function tarifPph42(row, state, contract) {
  pastikanPph42(row, state, contract);
  const tabel = PPH42_TARIF[row.pph42Kategori] || PPH42_TARIF.FISIK;
  return tabel[row.pph42Sertifikasi] || 0;
}

function labelPphMode(mode, state, acuan, contract) {
  if (mode === "PPH21") return "PPh Pasal 21 (5%)";
  if (mode === "PPH22") return "PPh Pasal 22 (1,5%)";
  if (mode === "PPH23") {
    const persen = persenPph23DariState(state);
    if (!persen) return "Tanpa potongan PPh 23";
    return "PPh Pasal 23 (" + String(persen).replace(".", ",") + "%)";
  }
  if (mode === "UMKM_05") return "PPh Final UMKM 0,5%";
  if (mode === "PPH4_2") return "PPh Pasal 4 Ayat (2) (" + persenPphTeks(tarifPph42(acuan || {}, state, contract)) + "%)";
  return "Tanpa potongan PPh";
}

function tarifPphMode(mode, state, acuan, contract) {
  if (mode === "PPH21") return 0.05;
  if (mode === "PPH22") return 0.015;
  if (mode === "PPH23") return persenPph23DariState(state) / 100;
  if (mode === "UMKM_05") return 0.005;
  if (mode === "PPH4_2") return tarifPph42(acuan || {}, state, contract);
  return 0;
}

function kunciPphMode(mode) {
  if (mode === "PPH21") return "pph21";
  if (mode === "PPH22") return "pph22";
  if (mode === "PPH23") return "pph23";
  if (mode === "UMKM_05" || mode === "PPH4_2") return "pphFinal";
  return "";
}

function hariTerlambatSerah(tanggalSelesai, tanggalSerah) {
  const selesai = parseDateSafe(tanggalSelesai);
  const serah = parseDateSafe(tanggalSerah);
  if (!selesai || !serah || serah <= selesai) return 0;
  return Math.round((serah - selesai) / 86400000);
}

function dasarPengenaanDendaNilai(state, contract, bruto) {
  const cfg = state && state.kontrakCetak;
  if (cfg && cfg.dasarPengenaanDenda === "BAGIAN_KONTRAK") return Number(bruto) || 0;
  const nilaiKontrak = Number(contract && contract.nilaiKontrak) || 0;
  if (nilaiKontrak) return nilaiKontrak;
  if (state && typeof calcTotals === "function") return Number(calcTotals(state).totalKontrak) || 0;
  return Number(bruto) || 0;
}

function hitungDendaKeterlambatan(opsi) {
  const mode = opsi && opsi.dendaMode;
  if (mode !== "DENDA_1_1000") {
    return { denda: 0, hariTerlambat: 0, dendaPerHari: 0, dasarDenda: 0, keteranganDenda: "" };
  }
  const selesai = opsi.tanggalSelesai || "";
  const serah = opsi.tanggalSerah || "";
  const dasar = dasarPengenaanDendaNilai(opsi.state, opsi.contract, opsi.bruto);
  const dendaPerHari = Math.floor(dasar / 1000);
  const hari = hariTerlambatSerah(selesai, serah);
  const denda = hari * dendaPerHari;
  let keterangan = "Denda 1/1000 per hari dari " + formatRupiah(dasar) + " = " + formatRupiah(dendaPerHari) + " per hari.";
  if (!selesai || !serah) keterangan += " Isi tanggal selesai kontrak dan tanggal BAST agar hari terlambat terhitung.";
  else if (!hari) keterangan += " Serah terima " + formatTanggalIndo(serah) + " tidak melewati selesai kontrak " + formatTanggalIndo(selesai) + ", jadi denda Rp 0.";
  else keterangan += " Terlambat " + hari + " hari (" + formatTanggalIndo(selesai) + " s.d. " + formatTanggalIndo(serah) + ").";
  return { denda, hariTerlambat: hari, dendaPerHari, dasarDenda: dasar, keteranganDenda: keterangan };
}

function inferPpnModeDisb(disb) {
  if (disb && ["FTZ_0", "PPN_11", "PPN_12"].includes(disb.ppnMode)) return disb.ppnMode;
  const ppn = Number(disb && disb.pajak && disb.pajak.ppn) || 0;
  const bruto = Number(disb && disb.nilaiBruto) || 0;
  if (!ppn || !bruto) return "FTZ_0";
  if (Math.abs(ppn - Math.round(bruto * 0.12)) <= 1) return "PPN_12";
  return "PPN_11";
}

function inferPphModeDisb(disb) {
  if (disb && ["NONE", "PPH23", "PPH22", "PPH21", "UMKM_05", "PPH4_2"].includes(disb.pphMode)) return disb.pphMode;
  const p = (disb && disb.pajak) || {};
  if (Number(p.pph21)) return "PPH21";
  if (Number(p.pph22)) return "PPH22";
  if (Number(p.pphFinal)) return "UMKM_05";
  if (Number(p.pph23)) return "PPH23";
  return "NONE";
}

function inferDendaModeDisb(disb) {
  if (disb && (disb.dendaMode === "NONE" || disb.dendaMode === "DENDA_1_1000")) return disb.dendaMode;
  return (Number(disb && disb.denda) || 0) > 0 ? "DENDA_1_1000" : "NONE";
}

function pastikanModePajakDisb(disb) {
  if (!disb) return disb;
  if (!disb.pajak) disb.pajak = { ppn: 0, pph21: 0, pph22: 0, pph23: 0, pphFinal: 0 };
  disb.ppnMode = inferPpnModeDisb(disb);
  disb.pphMode = inferPphModeDisb(disb);
  disb.dendaMode = inferDendaModeDisb(disb);
  return disb;
}

function pakaiPpnDisb(disb) {
  if (!disb) return false;
  if (disb.pakaiPpn == null) return disb.ppnMode === "PPN_11" || disb.ppnMode === "PPN_12";
  return Boolean(disb.pakaiPpn);
}

function pakaiPphDisb(disb) {
  if (!disb) return false;
  if (disb.pakaiPph == null) return Boolean(disb.pphMode && disb.pphMode !== "NONE");
  return Boolean(disb.pakaiPph);
}

function pakaiDendaDisb(disb) {
  if (!disb) return false;
  if (disb.pakaiDenda == null) return disb.dendaMode === "DENDA_1_1000";
  return Boolean(disb.pakaiDenda);
}

function modePajakEfektifDisb(disb) {
  const row = pastikanModePajakDisb(disb || {});
  const ppnMode = pakaiPpnDisb(row) ? (row.ppnMode === "PPN_12" ? "PPN_12" : "PPN_11") : "FTZ_0";
  const pphMode = pakaiPphDisb(row) ? (row.pphMode && row.pphMode !== "NONE" ? row.pphMode : "PPH23") : "NONE";
  const dendaMode = pakaiDendaDisb(row) ? "DENDA_1_1000" : "NONE";
  return { ppnMode, pphMode, dendaMode };
}

function tanggalSerahDisb(disb) {
  const meta = (disb && disb.dokumenMeta) || {};
  return meta.tanggalBast || meta.tanggalBaPeny || meta.tanggalBapp || "";
}

function hitungPajakInti(bruto, ppnMode, pphMode, dendaMode, state, contract, tanggalSelesai, tanggalSerah, ppnMengurangi, acuan) {
  const nilai = Number(bruto) || 0;
  const ppn = Math.round(nilai * tarifPpnMode(ppnMode));
  const pph = Math.round(nilai * tarifPphMode(pphMode, state, acuan, contract));
  const dendaHitung = hitungDendaKeterlambatan({
    dendaMode,
    state,
    contract,
    bruto: nilai,
    tanggalSelesai,
    tanggalSerah
  });
  const ppnPotong = ppnMengurangi ? ppn : 0;
  const bersih = nilai - pph - dendaHitung.denda - ppnPotong;
  const barisTampil = [];
  if (ppnMode === "PPN_11" || ppnMode === "PPN_12") barisTampil.push({ jenis: "ppn", label: labelPpnMode(ppnMode), amount: ppn });
  if (pphMode && pphMode !== "NONE") barisTampil.push({ jenis: "pph", label: labelPphMode(pphMode, state, acuan, contract), amount: pph });
  if (dendaMode === "DENDA_1_1000") {
    barisTampil.push({
      jenis: "denda",
      label: "Denda keterlambatan" + (dendaHitung.hariTerlambat ? " (" + dendaHitung.hariTerlambat + " hari)" : ""),
      amount: dendaHitung.denda
    });
  }
  return {
    bruto: nilai,
    ppn,
    ppnLabel: labelPpnMode(ppnMode),
    pph,
    pphLabel: labelPphMode(pphMode, state, acuan, contract),
    pphKey: kunciPphMode(pphMode),
    denda: dendaHitung.denda,
    hariTerlambat: dendaHitung.hariTerlambat,
    dendaPerHari: dendaHitung.dendaPerHari,
    dasarDenda: dendaHitung.dasarDenda,
    keteranganDenda: dendaHitung.keteranganDenda,
    bersih,
    totalPungut: ppn + pph,
    ppnMengurangi: Boolean(ppnMengurangi),
    barisTampil
  };
}

function hitungPajakTermin(termin, state) {
  const row = termin || {};
  const selesai = (state && state.kontrak && state.kontrak.tanggal && state.kontrak.tanggal.selesai) || "";
  return hitungPajakInti(
    row.bruto,
    row.ppnMode || "FTZ_0",
    row.pphMode || "NONE",
    row.dendaMode || "NONE",
    state,
    null,
    selesai,
    row.tglBast || "",
    false,
    row
  );
}

function hitungPajakDisb(disb, contract, state) {
  const row = disb || {};
  pastikanModePajakDisb(row);
  const efektif = modePajakEfektifDisb(row);
  if (efektif.pphMode === "PPH4_2") pastikanPph42(row, state, contract);
  const selesai = (contract && contract.tanggalSelesai) || "";
  return hitungPajakInti(
    row.nilaiBruto,
    efektif.ppnMode,
    efektif.pphMode,
    efektif.dendaMode,
    state,
    contract,
    selesai,
    tanggalSerahDisb(row),
    Boolean(row.opsiPpnPengurangTransfer),
    row
  );
}

function terapkanHitungPajakDisb(disb, contract, state) {
  if (!disb) return null;
  const hasil = hitungPajakDisb(disb, contract, state);
  const pajak = { ppn: hasil.ppn, pph21: 0, pph22: 0, pph23: 0, pphFinal: 0 };
  if (hasil.pphKey) pajak[hasil.pphKey] = hasil.pph;
  disb.pajak = pajak;
  disb.denda = hasil.denda;
  disb.hariTerlambat = hasil.hariTerlambat;
  disb.dendaPerHari = hasil.dendaPerHari;
  return hasil;
}

function barisPotonganDisb(disb, contract, state) {
  return hitungPajakDisb(disb, contract, state).barisTampil;
}

function opsiDropdownPajak(daftar, terpilih) {
  return daftar.map(([value, label]) => `<option value="${value}" ${terpilih === value ? "selected" : ""}>${escapeHtml(label)}</option>`).join("");
}

function htmlRingkasPajak(hasil) {
  const baris = (hasil.barisTampil || []).map((row) => `<div class="pajak-baris"><span>${escapeHtml(row.label)}</span><strong>${formatRupiah(row.amount)}</strong></div>`).join("");
  const catatanPpn = hasil.ppn && !hasil.ppnMengurangi ? `<div class="muted">PPN dihitung otomatis dan tidak mengurangi nilai bersih transfer.</div>` : "";
  return `<div class="pajak-ringkas">
    ${baris || `<div class="muted">Tidak ada pajak atau denda yang dipilih.</div>`}
    <div class="pajak-baris pajak-bersih"><span>Nilai bersih</span><strong>${formatRupiah(hasil.bersih)}</strong></div>
    ${catatanPpn}
  </div>`;
}

function htmlPilihanPph42(row, attr, state, contract) {
  if (!row || row.pphMode !== "PPH4_2") return "";
  pastikanPph42(row, state, contract);
  const sertifikasi = daftarSertifikasiPph42(row.pph42Kategori);
  return `<div class="pajak-pilih grid grid-2 pajak-pph42">
      <div class="field"><label>Kategori pekerjaan</label><select ${attr}="pph42Kategori">${opsiDropdownPajak(PPH42_KATEGORI, row.pph42Kategori)}</select></div>
      <div class="field"><label>Status sertifikasi (SBU / SKK)</label><select ${attr}="pph42Sertifikasi">${opsiDropdownPajak(sertifikasi, row.pph42Sertifikasi)}</select></div>
    </div>
    <p class="muted">Tarif PPh Final mengikuti kategori pekerjaan dan status sertifikasi penyedia.</p>`;
}

function htmlPilihanPajakDisb(disb, contract, state, untukEdit) {
  pastikanModePajakDisb(disb);
  const pakaiPpn = pakaiPpnDisb(disb);
  const pakaiPph = pakaiPphDisb(disb);
  const pakaiDenda = pakaiDendaDisb(disb);
  if (pakaiPph && (disb.pphMode === "PPH4_2" || (!disb.pphMode || disb.pphMode === "NONE"))) pastikanPph42(disb, state, contract);
  const hasil = terapkanHitungPajakDisb(disb, contract, state);
  const attr = untukEdit ? "data-cair-mode-pajak-edit" : "data-cair-mode-pajak";
  const pakaiAttr = untukEdit ? "data-cair-pakai-pajak-edit" : "data-cair-pakai-pajak";
  const dendaKet = pakaiDenda ? `<p class="muted pajak-denda-ket">${escapeHtml(hasil.keteranganDenda)}</p>` : "";
  return `<div class="pajak-pakai">
      <label class="check-line"><input type="checkbox" ${pakaiAttr}="pakaiPpn" ${pakaiPpn ? "checked" : ""}/> Pakai PPN di hitungan dan resume</label>
      <label class="check-line"><input type="checkbox" ${pakaiAttr}="pakaiPph" ${pakaiPph ? "checked" : ""}/> Pakai PPh di hitungan dan resume</label>
      <label class="check-line"><input type="checkbox" ${pakaiAttr}="pakaiDenda" ${pakaiDenda ? "checked" : ""}/> Pakai denda di hitungan dan resume</label>
    </div>
    <div class="pajak-pilih grid grid-3">
      <div class="field"><label>PPN</label><select ${attr}="ppnMode" ${pakaiPpn ? "" : "disabled"}>${opsiDropdownPajak(PPN_PILIHAN, pakaiPpn ? (disb.ppnMode === "PPN_12" ? "PPN_12" : "PPN_11") : disb.ppnMode)}</select></div>
      <div class="field"><label>PPh</label><select ${attr}="pphMode" ${pakaiPph ? "" : "disabled"}>${opsiDropdownPajak(PPH_PILIHAN, pakaiPph ? (disb.pphMode && disb.pphMode !== "NONE" ? disb.pphMode : "PPH23") : disb.pphMode)}</select></div>
      <div class="field"><label>Potongan denda</label><select ${attr}="dendaMode" ${pakaiDenda ? "" : "disabled"}>${opsiDropdownPajak(DENDA_PILIHAN, pakaiDenda ? "DENDA_1_1000" : disb.dendaMode)}</select></div>
    </div>
    ${pakaiPph && disb.pphMode === "PPH4_2" ? htmlPilihanPph42(disb, attr, state, contract) : ""}
    ${dendaKet}
    ${htmlRingkasPajak(hasil)}`;
}

function htmlPilihanPajakTermin(term, state) {
  if (!term.dendaMode) term.dendaMode = "NONE";
  if (term.pphMode === "PPH4_2") pastikanPph42(term, state, null);
  const hasil = hitungPajakTermin(term, state);
  const dendaKet = term.dendaMode === "DENDA_1_1000" ? `<p class="muted pajak-denda-ket">${escapeHtml(hasil.keteranganDenda)}</p>` : "";
  return `<div class="field"><label>PPN</label><select data-term="ppnMode">${opsiDropdownPajak(PPN_PILIHAN, term.ppnMode || "FTZ_0")}</select></div>
    <div class="field"><label>PPh</label><select data-term="pphMode">${opsiDropdownPajak(PPH_PILIHAN, term.pphMode || "NONE")}</select></div>
    <div class="field"><label>Potongan denda</label><select data-term="dendaMode">${opsiDropdownPajak(DENDA_PILIHAN, term.dendaMode)}</select></div>
    ${htmlPilihanPph42(term, "data-term", state, null)}
    <div class="pajak-termin-ringkas">${dendaKet}${htmlRingkasPajak(hasil)}</div>`;
}
