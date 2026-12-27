const STORAGE_KEY = "sp_dan_ba_disdik_batam_v1";
let activeYear = "2026";

function yearStorageKey(year) {
  return STORAGE_KEY + "_" + String(year || activeYear);
}

function setActiveYear(year) {
  activeYear = String(year || "2026");
}

function defaultChecklist() {
  return [
    { id: "c1", label: "Dokumen program / penganggaran (DPA)", status: "NOK", ket: "Belum diunggah" },
    { id: "c2", label: "SK PA / KPA / PPK / PPTK", status: "OK", ket: "Terlampir" },
    { id: "c3", label: "Pengumuman RUP pada aplikasi SIRUP", status: "OK", ket: "Terlampir" },
    { id: "c4", label: "Dokumen persiapan pengadaan (HPS, spesifikasi teknis)", status: "OK", ket: "Lengkap" },
    { id: "c5", label: "Dokumen proses pemilihan penyedia", status: "OK", ket: "Lengkap" },
    { id: "c6", label: "Dokumen kontrak dan perubahannya", status: "OK", ket: "SP / SPMK / SPPBJ" },
    { id: "c7", label: "Hasil cetak SPSE / INAPROC", status: "NA", ket: "Tidak dipakai pada contoh ini" },
    { id: "c8", label: "Form realisasi / pencatatan non-tender", status: "OK", ket: "Terlampir" },
    { id: "c9", label: "Berita Acara Pemeriksaan Pekerjaan (PPBJ)", status: "OK", ket: "Terlampir" },
    { id: "c10", label: "Berita Acara Penyelesaian dan Serah Terima", status: "OK", ket: "Terlampir" }
  ];
}

function defaultTermin(n, bruto) {
  const roman = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
  return {
    id: "term-" + n,
    label: n === 1 ? "Termin 1 (100%)" : "Termin " + n,
    bruto: bruto,
    ppnMode: "FTZ_0",
    pphMode: "PPH23",
    noPpbj: `001/PPBJ/DISDIK/${roman[9]}/2026`,
    tglPpbj: "2026-09-24",
    noBapp: `001/BAPP/DISDIK/${roman[9]}/2026`,
    tglBapp: "2026-09-24",
    noBast: `001/BAST/DISDIK/${roman[9]}/2026`,
    tglBast: "2026-09-24",
    noBaPeny: `001/BA.PENY/DISDIK/${roman[9]}/2026`,
    tglBaPeny: "2026-09-24",
    noBaPemAdm: `001/PPAD/DISDIK/${roman[10]}/2026`,
    tglBaPemAdm: "2026-10-12",
    noBaPemb: `001/BAPEMB/DISDIK/${roman[10]}/2026`,
    tglBaPemb: "2026-10-12",
    noBpk: "BPK/2026/X/001",
    tglBpk: "2026-10-14",
    sipdStatus: "BELUM_INPUT",
    checklistAdm: defaultChecklist()
  };
}

function getDefaultState() {
  return {
    ui: { page: "dashboard", inputTab: "umum", selectedDoc1: "resume", selectedDoc2: "resume_pencairan", selectedTerminIdx: 0, selectedPaketId: "paket-1", kontrakPicked: false },
    opd: {
      pemda: "PEMERINTAH KOTA BATAM",
      namaOpd: "DINAS PENDIDIKAN",
      alamat: "Jl. Pramuka, Kelurahan Sungai Harapan, Kecamatan Sekupang",
      kodePos: "29428",
      telepon: "(0778) 324442",
      website: "https://disdik.batam.go.id",
      email: "disdik@batam.go.id",
      tahunAnggaran: "2026"
    },
    pejabat: {
      pa: { nama: "Nama Pengguna Anggaran", nip: "", jabatan: "Pengguna Anggaran" },
      ppk: { nama: "Nama Pejabat Pembuat Komitmen", nip: "", jabatan: "Pejabat Pembuat Komitmen" },
      pptk: { nama: "Nama PPTK", nip: "", jabatan: "Pejabat Pelaksana Teknis Kegiatan" },
      pp: { nama: "Nama Pejabat Pengadaan", nip: "", jabatan: "Pejabat Pengadaan" },
      bendahara: { nama: "Nama Bendahara", nip: "", jabatan: "Bendahara Pengeluaran Pembantu" },
      pengurusBarang: { nama: "Nama Pengurus Barang", nip: "", jabatan: "Pengurus Barang Pengguna" }
    },
    rekanan: {
      nama: "CV. CONTOH PENYEDIA",
      direktur: "Nama Direktur",
      jabatan: "Direktur",
      alamat: "Kota Batam, Provinsi Kepulauan Riau",
      npwp: "",
      bank: "Bank Contoh",
      noRek: ""
    },
    anggaran: {
      sumberDana: "APBD Kota Batam Tahun Anggaran 2026",
      kegiatan: "PEMELIHARAAN BARANG MILIK DAERAH PENUNJANG URUSAN PEMERINTAHAN DAERAH",
      subKegiatan: "Penyediaan Jasa Pemeliharaan Kendaraan Dinas Operasional atau Lapangan",
      kodeRekening: "5.1.02.03.002.00035",
      uraianBelanja: "Belanja Pemeliharaan Kendaraan Dinas Bermotor",
      pagu: 225100000,
      kodeRup: "00000000",
      noSk: "",
      tglSk: "2025-12-12"
    },
    dpa: {
      fileName: "",
      mimeType: "",
      size: 0,
      uploadedAt: "",
      catatan: ""
    },
    kontrak: {
      mode: "SP",
      jenisPengadaan: "JASA_LAINNYA",
      jenisBelanja: "BARANG_JASA",
      namaPaket: "Belanja Perawatan Kendaraan Dinas Operasional Roda Empat",
      lokasi: "Kota Batam, Provinsi Kepulauan Riau",
      tkdnPersen: 85,
      ftzBatamNote: true,
      syaratKhususSp: "Harga sudah termasuk seluruh biaya material, jasa pemasangan, dan pengiriman ke lokasi Dinas Pendidikan Kota Batam.",
      nomor: {
        undangan: "001/UND-PP/DISDIK/V/2026",
        penawaran: "001/PNW/PENYEDIA/V/2026",
        koreksi: "001/BA-KA/PP/DISDIK/V/2026",
        negosiasi: "001/BA-NEGO/PP/DISDIK/V/2026",
        sppbj: "001/SPPBJ/DISDIK/V/2026",
        spk: "001/SP/DISDIK/V/2026",
        spmk: "001/SPMK/DISDIK/V/2026",
        tkdn: "001/TKDN/DISDIK/V/2026"
      },
      tanggal: {
        undangan: "2026-05-11",
        penawaran: "2026-05-13",
        koreksi: "2026-05-14",
        negosiasi: "2026-05-14",
        sppbj: "2026-05-18",
        spk: "2026-05-18",
        spmk: "2026-05-18",
        mulai: "2026-05-18",
        selesai: "2026-11-30"
      },
      jadwal: [
        { tahap: "Undangan Pengadaan Langsung", mulai: "2026-05-11", selesai: "2026-05-11", jam: "09.00 WIB" },
        { tahap: "Pemasukan Penawaran", mulai: "2026-05-13", selesai: "2026-05-13", jam: "09.00 - 14.00 WIB" },
        { tahap: "Evaluasi dan Negosiasi", mulai: "2026-05-14", selesai: "2026-05-15", jam: "09.00 WIB" },
        { tahap: "Penandatanganan SPPBJ dan SPK", mulai: "2026-05-18", selesai: "2026-05-18", jam: "10.00 WIB" }
      ],
      evaluasi: {
        adm: [
          { label: "Harga penawaran dicantumkan dalam angka dan huruf", ada: "A", status: "MS", ket: "Sesuai" },
          { label: "Ditandatangani pejabat berwenang", ada: "A", status: "MS", ket: "Sesuai" }
        ],
        teknis: [
          { label: "Spesifikasi teknis sesuai HPS", ada: "A", status: "MS", ket: "Sesuai" },
          { label: "Jadwal pelaksanaan", ada: "A", status: "MS", ket: "Sesuai" }
        ],
        kualifikasi: [
          { label: "NIB aktif", ada: "A", status: "MS", ket: "Sesuai" },
          { label: "NPWP dan SPT tahunan", ada: "A", status: "MS", ket: "Sesuai" }
        ]
      },
      items: [
        { id: "it-1", uraian: "Pengecatan dan body repair", spek: "Perbaikan bodi dan pengecatan ulang sesuai spesifikasi.", satuan: "Paket", volHps: 1, hargaHps: 9000000, volPen: 1, hargaPen: 8700000, volNego: 1, hargaNego: 8600000, ongkir: 0, hasil: "Baik/Cukup/Sesuai" },
        { id: "it-2", uraian: "Penggantian stop lamp", spek: "Penggantian rumah lampu belakang kiri dan kanan.", satuan: "Set", volHps: 1, hargaHps: 1900000, volPen: 1, hargaPen: 1800000, volNego: 1, hargaNego: 1700000, ongkir: 0, hasil: "Baik/Cukup/Sesuai" },
        { id: "it-3", uraian: "Penggantian inner fender", spek: "Penggantian spatbor dalam kiri dan kanan.", satuan: "Set", volHps: 1, hargaHps: 950000, volPen: 1, hargaPen: 950000, volNego: 1, hargaNego: 900000, ongkir: 0, hasil: "Baik/Cukup/Sesuai" }
      ]
    },
    pencairan: [defaultTermin(1, 11200000)],
    paketList: []
  };
}

function paketLabel(paket) {
  const nomor = paket && paket.kontrak && paket.kontrak.nomor ? paket.kontrak.nomor.spk : "";
  return nomor || "Nomor kontrak belum diisi";
}

function syncActivePaket(state) {
  if (!state.paketList || !state.paketList.length) return;
  const row = state.paketList.find((p) => p.id === state.ui.selectedPaketId) || state.paketList[0];
  row.kontrak = state.kontrak;
  row.pencairan = state.pencairan;
  state.ui.selectedPaketId = row.id;
}

function loadPaket(state, id) {
  syncActivePaket(state);
  const row = state.paketList.find((p) => p.id === id) || state.paketList[0];
  if (!row) return;
  state.ui.selectedPaketId = row.id;
  state.kontrak = row.kontrak;
  state.pencairan = row.pencairan;
  state.ui.selectedTerminIdx = 0;
}

function createPaket(state) {
  syncActivePaket(state);
  const n = state.paketList.length + 1;
  const fresh = getDefaultState();
  const year = state.opd.tahunAnggaran || "2026";
  fresh.kontrak.namaPaket = "Paket baru " + n;
  fresh.kontrak.nomor.spk = String(n).padStart(3, "0") + "/SP/DISDIK/I/" + year;
  fresh.kontrak.nomor.sppbj = String(n).padStart(3, "0") + "/SPPBJ/DISDIK/I/" + year;
  fresh.kontrak.nomor.spmk = String(n).padStart(3, "0") + "/SPMK/DISDIK/I/" + year;
  fresh.kontrak.nomor.tkdn = String(n).padStart(3, "0") + "/TKDN/DISDIK/I/" + year;
  const paket = {
    id: "paket-" + Date.now(),
    kontrak: fresh.kontrak,
    pencairan: [defaultTermin(1, 0)]
  };
  state.paketList.push(paket);
  loadPaket(state, paket.id);
  return paket;
}

function emptyDpa() {
  return { fileName: "", mimeType: "", size: 0, uploadedAt: "", catatan: "" };
}

function ensureStateShape(state) {
  if (!state.dpa || typeof state.dpa !== "object") state.dpa = emptyDpa();
  state.dpa.fileName = state.dpa.fileName || "";
  state.dpa.mimeType = state.dpa.mimeType || "";
  state.dpa.size = Number(state.dpa.size) || 0;
  state.dpa.uploadedAt = state.dpa.uploadedAt || "";
  state.dpa.catatan = state.dpa.catatan || "";
  if (!state.ui) state.ui = getDefaultState().ui;
  if (state.ui.kontrakPicked === undefined) state.ui.kontrakPicked = false;
  if (!Array.isArray(state.paketList) || !state.paketList.length) {
    state.paketList = [{
      id: state.ui.selectedPaketId || "paket-1",
      kontrak: state.kontrak,
      pencairan: state.pencairan
    }];
  }
  if (!state.ui.selectedPaketId || !state.paketList.find((p) => p.id === state.ui.selectedPaketId)) {
    state.ui.selectedPaketId = state.paketList[0].id;
  }
  const active = state.paketList.find((p) => p.id === state.ui.selectedPaketId);
  state.kontrak = active.kontrak;
  state.pencairan = active.pencairan;
  return state;
}

function hasDpaFile(state) {
  return Boolean(state && state.dpa && state.dpa.fileName);
}

function syncDpaChecklist(state) {
  const uploaded = hasDpaFile(state);
  (state.pencairan || []).forEach((term) => {
    const row = (term.checklistAdm || []).find((c) => c.id === "c1");
    if (!row) return;
    row.status = uploaded ? "OK" : "NOK";
    row.ket = uploaded ? "Rujukan: " + state.dpa.fileName : "Belum diunggah";
  });
}

function loadState(year) {
  const y = String(year || activeYear);
  setActiveYear(y);
  try {
    let raw = localStorage.getItem(yearStorageKey(y));
    if (!raw && y === "2026") raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = ensureStateShape(getDefaultState());
      fresh.opd.tahunAnggaran = y;
      return fresh;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.opd || (!parsed.kontrak && !parsed.paketList)) {
      const fresh = ensureStateShape(getDefaultState());
      fresh.opd.tahunAnggaran = y;
      return fresh;
    }
    const state = ensureStateShape(parsed);
    state.opd.tahunAnggaran = y;
    return state;
  } catch (e) {
    const fresh = ensureStateShape(getDefaultState());
    fresh.opd.tahunAnggaran = y;
    return fresh;
  }
}

function saveState(state) {
  const y = String((state && state.opd && state.opd.tahunAnggaran) || activeYear);
  setActiveYear(y);
  syncActivePaket(state);
  localStorage.setItem(yearStorageKey(y), JSON.stringify(state));
}

function clearYearState(year) {
  localStorage.removeItem(yearStorageKey(year));
  if (String(year) === "2026") localStorage.removeItem(STORAGE_KEY);
}

function lineTotal(it, volKey, hargaKey) {
  return (Number(it[volKey]) || 0) * (Number(it[hargaKey]) || 0) + (Number(it.ongkir) || 0);
}

function calcTotals(state) {
  const items = state.kontrak.items || [];
  let hps = 0, penawaran = 0, nego = 0, ongkir = 0;
  items.forEach((it) => {
    hps += (Number(it.volHps) || 0) * (Number(it.hargaHps) || 0);
    penawaran += (Number(it.volPen) || 0) * (Number(it.hargaPen) || 0);
    nego += (Number(it.volNego) || 0) * (Number(it.hargaNego) || 0);
    ongkir += Number(it.ongkir) || 0;
  });
  const totalKontrak = nego + ongkir;
  const totalPencairan = (state.pencairan || []).reduce((acc, t) => acc + (Number(t.bruto) || 0), 0);
  return {
    hps: hps + ongkir,
    penawaran: penawaran + ongkir,
    nego,
    ongkir,
    totalKontrak,
    totalPencairan,
    sisaKontrak: totalKontrak - totalPencairan,
    efisiensiRp: hps - nego,
    efisiensiPct: hps > 0 ? ((hps - nego) / hps) * 100 : 0
  };
}

function calcTax(termin) {
  const bruto = Number(termin.bruto) || 0;
  let ppnRate = 0;
  let ppnLabel = "PPN 0% (FTZ Batam / tidak dipungut)";
  if (termin.ppnMode === "PPN_11") { ppnRate = 0.11; ppnLabel = "PPN 11%"; }
  if (termin.ppnMode === "PPN_12") { ppnRate = 0.12; ppnLabel = "PPN 12%"; }
  const ppn = Math.round(bruto * ppnRate);
  let pphRate = 0;
  let pphLabel = "Tanpa potongan PPh";
  if (termin.pphMode === "PPH21") { pphRate = 0.05; pphLabel = "PPh Pasal 21 (5%)"; }
  if (termin.pphMode === "PPH22") { pphRate = 0.015; pphLabel = "PPh Pasal 22 (1,5%)"; }
  if (termin.pphMode === "PPH23") { pphRate = 0.02; pphLabel = "PPh Pasal 23 (2%)"; }
  if (termin.pphMode === "UMKM_05") { pphRate = 0.005; pphLabel = "PPh Final UMKM 0,5%"; }
  const pph = Math.round(bruto * pphRate);
  return { ppn, ppnLabel, pph, pphLabel, bersih: bruto - pph, totalPungut: ppn + pph };
}

function runGuardrails(state) {
  const issues = [];
  const tot = calcTotals(state);
  const k = state.kontrak;
  const t = k.tanggal;
  const totalSemua = (state.paketList || []).reduce((acc, paket) => {
    const items = (paket.kontrak && paket.kontrak.items) || [];
    return acc + items.reduce((sum, it) => sum + lineTotal(it, "volNego", "hargaNego"), 0);
  }, 0) || tot.totalKontrak;
  if (totalSemua > state.anggaran.pagu) {
    issues.push({ level: "error", title: "Nilai kontrak melebihi pagu DPA", detail: `${formatRupiah(totalSemua)} > ${formatRupiah(state.anggaran.pagu)}` });
  }
  if (!hasDpaFile(state)) {
    issues.push({ level: "warn", title: "DPA rujukan belum diunggah", detail: "Unggah berkas DPA agar pagu, kegiatan, dan kode rekening dapat dicek terhadap dokumen anggaran." });
  }
  if (tot.nego > (tot.hps - tot.ongkir) && k.mode === "SPK") {
    issues.push({ level: "error", title: "Nilai negosiasi melebihi HPS", detail: `${formatRupiah(tot.nego)} > ${formatRupiah(tot.hps - tot.ongkir)}` });
  }
  if (k.mode === "SPK") {
    const limitMap = { BARANG: 200000000, JASA_LAINNYA: 200000000, KONSTRUKSI: 400000000, JASA_KONSULTANSI: 100000000 };
    const lim = limitMap[k.jenisPengadaan] || 200000000;
    if (tot.totalKontrak > lim) {
      issues.push({ level: "error", title: "Melebihi batas nilai SPK", detail: `Batas untuk jenis ini ${formatRupiah(lim)}.` });
    }
  }
  const seq = [];
  if (k.mode === "SPK") seq.push(["Undangan", t.undangan], ["Penawaran", t.penawaran], ["Negosiasi", t.negosiasi]);
  seq.push(["SPPBJ", t.sppbj], [k.mode, t.spk], ["SPMK", t.spmk]);
  for (let i = 0; i < seq.length - 1; i++) {
    const a = parseDateSafe(seq[i][1]);
    const b = parseDateSafe(seq[i + 1][1]);
    if (a && b && a > b) issues.push({ level: "error", title: "Kronologi tanggal kontrak terbalik", detail: `${seq[i][0]} setelah ${seq[i + 1][0]}` });
  }
  (state.pencairan || []).forEach((term, idx) => {
    const spmkD = parseDateSafe(t.spmk);
    const ppbjD = parseDateSafe(term.tglPpbj);
    const bastD = parseDateSafe(term.tglBast);
    const pembD = parseDateSafe(term.tglBaPemb);
    if (spmkD && ppbjD && ppbjD < spmkD) issues.push({ level: "error", title: `Termin ${idx + 1}: PPBJ sebelum SPMK`, detail: formatTanggalIndo(term.tglPpbj) });
    if (ppbjD && bastD && bastD < ppbjD) issues.push({ level: "error", title: `Termin ${idx + 1}: BAST sebelum PPBJ`, detail: "Tanggal serah terima mendahului pemeriksaan." });
    if (bastD && pembD && pembD < bastD) issues.push({ level: "error", title: `Termin ${idx + 1}: BA pembayaran sebelum BAST`, detail: "Tanggal pembayaran mendahului serah terima." });
  });
  if (tot.totalPencairan > tot.totalKontrak) {
    issues.push({ level: "error", title: "Akumulasi pencairan melebihi kontrak", detail: `${formatRupiah(tot.totalPencairan)} > ${formatRupiah(tot.totalKontrak)}` });
  }
  Object.values(state.pejabat).forEach((p) => {
    const digits = String(p.nip || "").replace(/\s+/g, "");
    if (digits && !/^\d{18}$/.test(digits)) {
      issues.push({ level: "warn", title: `NIP ${p.jabatan} perlu dicek`, detail: "Standar NIP PNS 18 digit." });
    }
    if (!p.nama) issues.push({ level: "warn", title: `${p.jabatan} belum diisi`, detail: "Lengkapi master data pejabat." });
  });
  if (!state.rekanan.npwp) issues.push({ level: "warn", title: "NPWP penyedia belum diisi", detail: "Lengkapi master data penyedia." });
  const nomorMap = {};
  const addNo = (label, no) => {
    const clean = String(no || "").trim();
    if (!clean) return;
    if (nomorMap[clean]) issues.push({ level: "error", title: "Nomor surat duplikat", detail: `${clean} dipakai pada ${nomorMap[clean]} dan ${label}` });
    else nomorMap[clean] = label;
  };
  addNo("SPPBJ", k.nomor.sppbj);
  addNo(k.mode, k.nomor.spk);
  addNo("SPMK", k.nomor.spmk);
  addNo("TKDN", k.nomor.tkdn);
  state.pencairan.forEach((tr, i) => {
    addNo(`PPBJ T${i + 1}`, tr.noPpbj);
    addNo(`BAPP T${i + 1}`, tr.noBapp);
    addNo(`BAST T${i + 1}`, tr.noBast);
    addNo(`BA PENY T${i + 1}`, tr.noBaPeny);
    addNo(`BA ADM T${i + 1}`, tr.noBaPemAdm);
    addNo(`BA PEMB T${i + 1}`, tr.noBaPemb);
  });
  return issues;
}

function setByPath(obj, path, val) {
  const parts = path.split(".");
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) cur = cur[parts[i]];
  cur[parts[parts.length - 1]] = val;
}
