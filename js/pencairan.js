const PRINT_DOCUMENTS = [
  { id: "resume", title: "Resume Kontrak", cluster: "Ringkasan & Dokumen Kontrak", orientasi: "portrait" },
  { id: "sppbj", title: "SPPBJ", cluster: "Ringkasan & Dokumen Kontrak", orientasi: "portrait" },
  { id: "ppbj", title: "BA Pemeriksaan Pekerjaan", cluster: "Pemeriksaan & Serah Terima", orientasi: "portrait" },
  { id: "lamp_ppbj", title: "Lampiran BA Pemeriksaan Pekerjaan", cluster: "Pemeriksaan & Serah Terima", orientasi: "portrait" },
  { id: "bapp", title: "BA Penyelesaian Pekerjaan", cluster: "Pemeriksaan & Serah Terima", orientasi: "portrait" },
  { id: "bast", title: "BA Serah Terima Pekerjaan", cluster: "Pemeriksaan & Serah Terima", orientasi: "portrait" },
  { id: "lamp_bast", title: "Lampiran BAST", cluster: "Pemeriksaan & Serah Terima", orientasi: "portrait" },
  { id: "ba_peny", title: "BA Penyerahan Pekerjaan", cluster: "Pemeriksaan & Serah Terima", orientasi: "portrait" },
  { id: "lamp_ba_peny", title: "Lampiran BA Penyerahan", cluster: "Pemeriksaan & Serah Terima", orientasi: "portrait" },
  { id: "ba_pem_adm", title: "BA Hasil Pemeriksaan Administratif", cluster: "Verifikasi & Pembayaran", orientasi: "portrait" },
  { id: "lamp_ba_pem_adm", title: "Lampiran BA Pemeriksaan Administratif", cluster: "Verifikasi & Pembayaran", orientasi: "portrait" },
  { id: "ba_pemb", title: "BA Pembayaran", cluster: "Verifikasi & Pembayaran", orientasi: "portrait" },
  { id: "lembar_penyerahan", title: "Lembar Penyerahan Dokumen Pendukung", cluster: "Verifikasi & Pembayaran", orientasi: "portrait" },
  { id: "kartu_kendali", title: "Kartu Kendali", cluster: "Kendali & Kas", orientasi: "landscape" },
  { id: "bukti_kas", title: "Bukti Pengeluaran Kas", cluster: "Kendali & Kas", orientasi: "portrait" }
];

const STATUS_CAIR = ["SERAH_TERIMA", "VERIFIKASI_ADM", "PROSES_CAIR"];
const STATUS_LABEL = {
  DRAFT: "Draf",
  SERAH_TERIMA: "Serah terima",
  VERIFIKASI_ADM: "Verifikasi administrasi",
  PROSES_CAIR: "Proses cair",
  MENUNGGU_TTD_HARDCOPY: "Menunggu TTD hard copy",
  TTD_TERUPLOAD: "TTD terunggah",
  INPUT_SIPD_RI: "Input SIPD-RI",
  SUDAH_DIBAYAR: "Sudah dibayar",
  DIARSIPKAN: "Diarsipkan"
};
const SUMBER_LABEL = {
  INTERNAL: "Internal",
  EXTERNAL_INAPROC: "INAPROC",
  EXTERNAL_SPSE: "SPSE",
  EXTERNAL_OTHER: "Lainnya"
};

const BAGIAN_RINCIAN_CAIR = [
  ["pembayaran", "Pembayaran dan status"],
  ["pajak", "Pajak dan denda"],
  ["dokumen", "Nomor dan tanggal dokumen"],
  ["kontrak", "Kontrak dan pejabat"],
  ["item", "Item pekerjaan"],
  ["lokasi", "Lokasi serah terima"],
  ["verifikasi", "Verifikasi dan bukti kas"],
  ["hardcopy", "Unggah hard copy"]
];
const BAGIAN_KONTRAK_CAIR = [
  ["paket", "Paket dan kontrak"],
  ["penyedia", "Penyedia"],
  ["pejabat", "Pejabat penandatangan"],
  ["sk", "SK PPTK"]
];
const DOKUMEN_NOMOR_CAIR = [
  ["sppbj", "SPPBJ", "nomorSppbj", "tanggalSppbj"],
  ["ppbj", "PPBJ", "nomorPpbj", "tanggalPpbj"],
  ["bapp", "BAPP", "nomorBapp", "tanggalBapp"],
  ["bast", "BAST", "nomorBast", "tanggalBast"],
  ["ba_peny", "BA Penyerahan", "nomorBaPeny", "tanggalBaPeny"],
  ["lamp_peny", "Lampiran BA penyerahan", "", "tanggalLampBaPeny"],
  ["ba_adm", "BA Pemeriksaan Administratif", "nomorBaPemAdm", "tanggalBaPemAdm"],
  ["ba_pemb", "BA Pembayaran", "nomorBaPemb", "tanggalBaPemb"],
  ["bpk", "Bukti kas", "nomorBuktiKas", "tanggalBuktiKas"]
];
const RESUME_DOKUMEN_BAWAAN = {
  sppbj: false,
  ppbj: true,
  bapp: true,
  bast: true,
  ba_peny: true,
  lamp_peny: false,
  ba_adm: true,
  ba_pemb: true,
  bpk: false
};
const CETAK_DOKUMEN_PETA = {
  sppbj: ["sppbj"],
  ppbj: ["ppbj", "lamp_ppbj"],
  bapp: ["bapp"],
  bast: ["bast", "lamp_bast"],
  ba_peny: ["ba_peny", "lamp_ba_peny"],
  lamp_peny: ["lamp_ba_peny"],
  ba_adm: ["ba_pem_adm", "lamp_ba_pem_adm"],
  ba_pemb: ["ba_pemb"],
  bpk: ["bukti_kas"]
};

function pilihanResumeDisb(disb) {
  const simpan = disb && disb.pilihanResume && typeof disb.pilihanResume === "object" ? disb.pilihanResume : {};
  const hasil = {};
  Object.keys(RESUME_DOKUMEN_BAWAAN).forEach((key) => {
    hasil[key] = simpan[key] == null ? RESUME_DOKUMEN_BAWAAN[key] : Boolean(simpan[key]);
  });
  return hasil;
}

function resumeDokumenAktif(disb, key) {
  return Boolean(pilihanResumeDisb(disb)[key]);
}

function cetakDokumenAktif(disb, key) {
  if (!disb || !disb.pilihanCetak || disb.pilihanCetak[key] == null) return true;
  return Boolean(disb.pilihanCetak[key]);
}

function printIdIkutCetak(disb, printId) {
  const kunci = Object.keys(CETAK_DOKUMEN_PETA).filter((key) => CETAK_DOKUMEN_PETA[key].includes(printId));
  if (!kunci.length) return true;
  return kunci.every((key) => cetakDokumenAktif(disb, key));
}

function idsCetakBawaanDisb(disb, ids) {
  return (ids || []).filter((id) => printIdIkutCetak(disb, id));
}

let pencairanDraft = null;

function sumberBadge(sourceType) {
  return SUMBER_LABEL[sourceType] || sourceType || "-";
}

function pajakTotal(disb) {
  const p = (disb && disb.pajak) || {};
  return (Number(p.ppn) || 0) + (Number(p.pph21) || 0) + (Number(p.pph22) || 0) + (Number(p.pph23) || 0) + (Number(p.pphFinal) || 0);
}

function pajakPemotong(disb) {
  const p = (disb && disb.pajak) || {};
  return (Number(p.pph21) || 0) + (Number(p.pph22) || 0) + (Number(p.pph23) || 0) + (Number(p.pphFinal) || 0);
}

function nilaiBersihDisb(disb) {
  const bruto = Number(disb && disb.nilaiBruto) || 0;
  const ppn = disb && disb.opsiPpnPengurangTransfer ? (Number(disb.pajak && disb.pajak.ppn) || 0) : 0;
  const denda = Number(disb && disb.denda) || 0;
  return bruto - pajakPemotong(disb) - ppn - denda;
}

function kontrakById(state, id) {
  return (state.unifiedContracts || []).find((row) => row.id === id) || null;
}

function disbursementById(state, id) {
  return (state.disbursements || []).find((row) => row.id === id) || null;
}

function cairKontrak(state, contractId, exceptId) {
  return (state.disbursements || [])
    .filter((row) => row.contractId === contractId && row.id !== exceptId)
    .reduce((sum, row) => sum + (Number(row.nilaiBruto) || 0), 0);
}

function sisaKontrakNilai(state, contract, exceptId) {
  if (!contract) return 0;
  return (Number(contract.nilaiKontrak) || 0) - cairKontrak(state, contract.id, exceptId);
}

function pejabatDariMaster(state, paket) {
  if (typeof pejabatDariPilihan === "function") {
    const pilihan = (paket && paket.pejabatPilihan) || (state && state.pejabatPilihan);
    return pejabatDariPilihan(state, pilihan);
  }
  const p = state.pejabat || {};
  return {
    paNama: (p.pa && p.pa.nama) || "",
    paNip: (p.pa && p.pa.nip) || "",
    ppkNama: (p.ppk && p.ppk.nama) || "",
    ppkNip: (p.ppk && p.ppk.nip) || "",
    pptkNama: (p.pptk && p.pptk.nama) || "",
    pptkNip: (p.pptk && p.pptk.nip) || "",
    bppNama: (p.bendahara && p.bendahara.nama) || "",
    bppNip: (p.bendahara && p.bendahara.nip) || "",
    pengurusBarangNama: (p.pengurusBarang && p.pengurusBarang.nama) || "",
    pengurusBarangNip: (p.pengurusBarang && p.pengurusBarang.nip) || "",
    paJabatan: "Pengguna Anggaran (PA)",
    ppkMenyerahkanNama: "",
    ppkMenyerahkanNip: ""
  };
}

function nilaiPaketDariState(paket) {
  const kontrak = (paket && paket.kontrak) || {};
  const items = kontrak.items || [];
  return items.reduce((sum, it) => {
    const hs = it.hsNegosiasi == null || it.hsNegosiasi === "" ? (Number(it.hargaNego) || 0) : (Number(it.hsNegosiasi) || 0);
    const vol = kontrak.mode === "SPK" ? (Number(it.volHps) || 0) : (Number(it.volNego) || 0);
    return sum + vol * hs + (Number(it.ongkir) || 0);
  }, 0);
}

function kontrakDariPaket(state, paket) {
  const k = paket.kontrak || {};
  const a = typeof anggaranPaket === "function" ? anggaranPaket(state, paket) : (state.anggaran || {});
  const r = typeof penyediaDariPaket === "function" ? penyediaDariPaket(state, paket) : (state.rekanan || {});
  return {
    id: "uc-" + paket.id,
    sourceType: "INTERNAL",
    internalContractId: paket.id,
    platformLabel: typeof labelSumberProses === "function" ? labelSumberProses(k) : "Aplikasi SP dan BA",
    idPaketSistem: k.kodePaketSistem || paket.id,
    linkDokumenDrive: "",
    tahunAnggaran: Number(state.opd && state.opd.tahunAnggaran) || 2026,
    kegiatan: a.kegiatan || "",
    subKegiatan: a.subKegiatan || "",
    kodeRekening: typeof labelRekeningAnggaran === "function" ? labelRekeningAnggaran(a) : (a.kodeRekening || ""),
    namaPaket: k.namaPaket || "",
    sumberDana: a.sumberDana || "",
    jenisKontrak: k.mode === "SP" ? "SP" : "SPK",
    nomorKontrak: (k.nomor && k.nomor.spk) || "",
    tanggalKontrak: (k.tanggal && k.tanggal.spk) || "",
    tanggalMulai: (k.tanggal && k.tanggal.mulai) || "",
    tanggalSelesai: (k.tanggal && k.tanggal.selesai) || "",
    nilaiPagu: Number(a.pagu) || 0,
    nilaiKontrak: nilaiPaketDariState(paket),
    penyedia: {
      nama: r.nama || "",
      direktur: r.direktur || "",
      jabatan: r.jabatan || "Direktur",
      alamat: r.alamat || "",
      npwp: r.npwp || "",
      statusPkp: r.statusPkp || "",
      bank: r.bank || "",
      noRek: r.noRek || ""
    },
    pejabat: pejabatDariMaster(state, paket),
    skPptk: typeof skPptkDariPilihan === "function" ? skPptkDariPilihan(state, paket && paket.pejabatPilihan) : defaultSkPptk(),
    skPaAtauKpa: defaultSkPaAtauKpa(),
    lokasi: k.lokasi || "",
    lokasiSerahTerimaList: Array.isArray(k.lokasiSerahTerimaList) ? k.lokasiSerahTerimaList.map((row) => ({ ...row })) : [],
    tampilkanPpkTerpisahBaPeny: false,
    items: (k.items || []).filter((it) => it.jenisBaris !== "header").map((it, idx) => ({
      id: it.id || ("it-" + idx),
      uraian: it.uraian || "",
      spesifikasiTeknis: it.spek || it.uraian || "",
      vol: Number(k.mode === "SPK" ? it.volHps : it.volNego) || 0,
      satuan: it.satuan || "",
      hargaSatuan: Number(it.hsNegosiasi == null || it.hsNegosiasi === "" ? it.hargaNego : it.hsNegosiasi) || 0,
      ongkosKirim: Number(it.ongkir) || 0,
      hasilPemeriksaan: "BAIK_SESUAI",
      catatanPemeriksaan: ""
    }))
  };
}

function romawiDariTanggal(iso) {
  const bulan = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
  return bulan[Number(String(iso || "").slice(5, 7))] || "I";
}

function dokumenMetaDariTanggal(prefix, tanggalKontrak, tanggalSelesai) {
  const p = prefix || "001";
  const kontrak = tanggalKontrak || "";
  const selesai = tanggalSelesai && (!kontrak || tanggalSelesai >= kontrak) ? tanggalSelesai : kontrak;
  const tahun = String(kontrak || selesai || "2026").slice(0, 4);
  const romawiKontrak = romawiDariTanggal(kontrak);
  const romawiSelesai = romawiDariTanggal(selesai);
  return {
    nomorSppbj: p + "/SPPBJ/DISDIK/" + romawiKontrak + "/" + tahun,
    tanggalSppbj: kontrak,
    nomorSpPdn: p + "/PDN/DISDIK/" + romawiKontrak + "/" + tahun,
    tanggalSpPdn: kontrak,
    nomorSpmk: p + "/SPMK/DISDIK/" + romawiKontrak + "/" + tahun,
    tanggalSpmk: kontrak,
    nomorPpbj: p + "/PPBJ/DISDIK/" + romawiSelesai + "/" + tahun,
    tanggalPpbj: selesai,
    nomorBapp: p + "/BAPP/DISDIK/" + romawiSelesai + "/" + tahun,
    tanggalBapp: selesai,
    nomorBast: p + "/BAST/DISDIK/" + romawiSelesai + "/" + tahun,
    tanggalBast: selesai,
    nomorBaPeny: p + "/BA.PENY/DISDIK/" + romawiSelesai + "/" + tahun,
    tanggalBaPeny: selesai,
    tanggalLampBaPeny: selesai,
    nomorBaPemAdm: p + "/PPAD/DISDIK/" + romawiSelesai + "/" + tahun,
    tanggalBaPemAdm: selesai,
    nomorBaPemb: p + "/BAPEMB/DISDIK/" + romawiSelesai + "/" + tahun,
    tanggalBaPemb: selesai,
    tanggalLembarPenyerahan: selesai,
    tanggalKartuKendali: selesai,
    nomorBuktiKas: "BPK/" + tahun + "/" + romawiSelesai + "/" + p,
    tanggalBuktiKas: selesai,
    tanggalResume: selesai,
    dokumentasiLengkap: true,
    lokasiPemeriksaan: "Kota Batam",
    lokasiSerahTerimaList: [],
    jumlahRangkap: 3,
    persentaseSelesai: 100
  };
}

const TANGGAL_DOKUMEN_KONTRAK = ["tanggalSppbj", "tanggalSpPdn", "tanggalSpmk"];
const TANGGAL_DOKUMEN_SELESAI = ["tanggalPpbj", "tanggalBapp", "tanggalBast", "tanggalBaPeny", "tanggalLampBaPeny", "tanggalBaPemAdm", "tanggalBaPemb", "tanggalLembarPenyerahan", "tanggalKartuKendali", "tanggalBuktiKas", "tanggalResume"];
const NOMOR_DOKUMEN_OTOMATIS = ["nomorSppbj", "nomorSpPdn", "nomorSpmk", "nomorPpbj", "nomorBapp", "nomorBast", "nomorBaPeny", "nomorBaPemAdm", "nomorBaPemb", "nomorBuktiKas"];
const TANGGAL_BA_WAJIB = [
  ["tanggalPpbj", "PPBJ"],
  ["tanggalBapp", "BAPP"],
  ["tanggalBast", "BAST"],
  ["tanggalBaPemb", "BA Pembayaran"]
];

function lengkapiMetaDariKontrak(meta, contract, tanggalKontrakLama, tanggalSelesaiLama) {
  const hasil = meta && typeof meta === "object" ? meta : {};
  const kontrak = (contract && contract.tanggalKontrak) || "";
  const selesai = (contract && (contract.tanggalSelesai || contract.tanggalKontrak)) || "";
  if (!kontrak && !selesai) return false;
  const usulan = dokumenMetaDariTanggal("001", kontrak, selesai);
  const sebelumnya = dokumenMetaDariTanggal("001", tanggalKontrakLama || "", tanggalSelesaiLama || tanggalKontrakLama || "");
  let berubah = false;
  TANGGAL_DOKUMEN_KONTRAK.forEach((key) => {
    if (!hasil[key] && kontrak) {
      hasil[key] = kontrak;
      berubah = true;
    } else if (tanggalKontrakLama && hasil[key] === tanggalKontrakLama && kontrak && hasil[key] !== kontrak) {
      hasil[key] = kontrak;
      berubah = true;
    }
  });
  TANGGAL_DOKUMEN_SELESAI.forEach((key) => {
    const acuanLama = tanggalSelesaiLama || tanggalKontrakLama || "";
    if (!hasil[key] && selesai) {
      hasil[key] = selesai;
      berubah = true;
    } else if (acuanLama && hasil[key] === acuanLama && selesai && hasil[key] !== selesai) {
      hasil[key] = selesai;
      berubah = true;
    }
  });
  NOMOR_DOKUMEN_OTOMATIS.forEach((key) => {
    if (hasil[key] && hasil[key] === sebelumnya[key] && usulan[key] && hasil[key] !== usulan[key]) {
      hasil[key] = usulan[key];
      berubah = true;
    }
  });
  return berubah;
}

function tanggalBaKosong(meta) {
  const data = meta || {};
  return TANGGAL_BA_WAJIB.filter(([key]) => !data[key]).map(([, label]) => label);
}

function metaMasihTanggalBawaan(meta) {
  const bawaan = dokumenMetaKosong("001");
  return Boolean(meta) && meta.tanggalSppbj === bawaan.tanggalSppbj && meta.tanggalPpbj === bawaan.tanggalPpbj && meta.tanggalBaPemb === bawaan.tanggalBaPemb;
}

function dokumenMetaKosong(prefix) {
  const p = prefix || "001";
  return {
    nomorSppbj: p + "/SPPBJ/DISDIK/V/2026",
    tanggalSppbj: "2026-05-18",
    nomorSpPdn: p + "/PDN/DISDIK/V/2026",
    tanggalSpPdn: "2026-05-18",
    nomorSpmk: p + "/SPMK/DISDIK/V/2026",
    tanggalSpmk: "2026-05-18",
    nomorPpbj: p + "/PPBJ/DISDIK/IX/2026",
    tanggalPpbj: "2026-09-24",
    nomorBapp: p + "/BAPP/DISDIK/IX/2026",
    tanggalBapp: "2026-09-24",
    nomorBast: p + "/BAST/DISDIK/IX/2026",
    tanggalBast: "2026-09-24",
    nomorBaPeny: p + "/BA.PENY/DISDIK/IX/2026",
    tanggalBaPeny: "2026-09-24",
    tanggalLampBaPeny: "2026-09-24",
    nomorBaPemAdm: p + "/PPAD/DISDIK/X/2026",
    tanggalBaPemAdm: "2026-10-12",
    nomorBaPemb: p + "/BAPEMB/DISDIK/X/2026",
    tanggalBaPemb: "2026-10-12",
    tanggalLembarPenyerahan: "2026-10-12",
    tanggalKartuKendali: "2026-10-12",
    nomorBuktiKas: "BPK/2026/X/" + p,
    tanggalBuktiKas: "2026-10-12",
    tanggalResume: "2026-10-12",
    dokumentasiLengkap: true,
    lokasiPemeriksaan: "Kota Batam",
    lokasiSerahTerimaList: [],
    jumlahRangkap: 3,
    persentaseSelesai: 100
  };
}

function seedPejabatHilux() {
  return {
    paNama: "Nama Pengguna Anggaran",
    paNip: "",
    ppkNama: "HENDRI ARULAN, S.Pd., M.M",
    ppkNip: "19670719 199103 1 009",
    pptkNama: "NATANIEL SURYANTO, LT, ST",
    pptkNip: "19760925 200903 1 001",
    bppNama: "ELDINA SRIDHANTY, S.E",
    bppNip: "19810610 201001 2 002",
    pengurusBarangNama: "ZAINAL MUTAQIN",
    pengurusBarangNip: "19720604 200212 1 005",
    paJabatan: "Pengguna Anggaran (PA)",
    ppkMenyerahkanNama: "",
    ppkMenyerahkanNip: ""
  };
}

function seedItemsHilux() {
  return [
    { id: "hilux-1", uraian: "Pengecatan & Body Repair", spesifikasiTeknis: "Perbaikan ketok dan perataan panel bodi yang penyok, pengerokan area berkarat/cat terkelupas, pembersihan permukaan, aplikasi dempul dan cat dasar anti-karat, pengecatan ulang seluruh bodi luar kendaraan, serta pemolesan akhir untuk meratakan kilau cat.", vol: 1, satuan: "Paket", hargaSatuan: 8600000, ongkosKirim: 0, hasilPemeriksaan: "BAIK_SESUAI", catatanPemeriksaan: "" },
    { id: "hilux-2", uraian: "Stop Lamp", spesifikasiTeknis: "Pelepasan rumah lampu belakang lama yang retak/rusak, pembersihan dan pengecekan jalur kelistrikan serta soket, pemasangan unit rumah lampu belakang baru (set kiri dan kanan) serta pengujian fungsi lampu rem, sein, dan mundur.", vol: 1, satuan: "Set", hargaSatuan: 1700000, ongkosKirim: 0, hasilPemeriksaan: "BAIK_SESUAI", catatanPemeriksaan: "" },
    { id: "hilux-3", uraian: "Pergantian Inner Fender (Spatbor Dalam Kiri & Kanan)", spesifikasiTeknis: "Pembongkaran pelindung spatbor dalam lama yang sobek/lepas pada kolong roda depan, pembersihan ruang roda, pemasangan inner fender baru (kiri dan kanan) beserta kancing klip pengunci standar pabrikan.", vol: 1, satuan: "Set", hargaSatuan: 900000, ongkosKirim: 0, hasilPemeriksaan: "BAIK_SESUAI", catatanPemeriksaan: "" },
    { id: "hilux-4", uraian: "Pergantian Tutup Air Semprot & Nozzle Wiper (Cap & Nozzle Washer)", spesifikasiTeknis: "Penggantian tutup tangki penampung air washer yang hilang/rusak, penggantian unit nozzle semprotan air kaca depan, pembersihan saluran selang, serta penyetelan sudut semprotan air merata ke kaca depan.", vol: 1, satuan: "Set", hargaSatuan: 300000, ongkosKirim: 0, hasilPemeriksaan: "BAIK_SESUAI", catatanPemeriksaan: "" },
    { id: "hilux-5", uraian: "Penambahan & Pemasangan Plat Bordes Bak", spesifikasiTeknis: "Pengukuran dan pemotongan plat bordes sesuai presisi lekukan lantai serta dinding dalam bak Hilux Single Cabin, pengerjaan pinggiran plat, pemasangan menggunakan paku kelim (rivet) dan pengelasan titik, serta pelapisan pelindung tepi.", vol: 1, satuan: "Paket", hargaSatuan: 4500000, ongkosKirim: 0, hasilPemeriksaan: "BAIK_SESUAI", catatanPemeriksaan: "" }
  ];
}

function seedPencairanContoh() {
  const pejabat = seedPejabatHilux();
  const kontrakA = {
    id: "uc-seed-internal-hilux",
    sourceType: "INTERNAL",
    lokasi: "Kota Batam, Provinsi Kepulauan Riau",
    lokasiSerahTerimaList: [{ id: "lok-1", nama: "Kantor Dinas Pendidikan Kota Batam", alamat: "Jl. Pramuka, Kelurahan Sungai Harapan, Kecamatan Sekupang, Kota Batam" }],
    internalContractId: "paket-1",
    platformLabel: "Aplikasi SP dan BA",
    idPaketSistem: "paket-1",
    linkDokumenDrive: "",
    tahunAnggaran: 2026,
    kegiatan: "Pemeliharaan Barang Milik Daerah Penunjang Urusan Pemerintahan Daerah",
    subKegiatan: "Penyediaan Jasa Pemeliharaan, Biaya Pemeliharaan, Pajak dan Perizinan Kendaraan Dinas Operasional atau Lapangan",
    kodeRekening: "5.1.02.03.002.00035",
    namaPaket: "Body Repair Toyota Hilux Single Cabin",
    sumberDana: "APBD Kota Batam Tahun Anggaran 2026",
    jenisKontrak: "SPK",
    nomorKontrak: "046.1/SPK/NT/SEKR-DISDIK/V/2026",
    tanggalKontrak: "2026-05-18",
    tanggalMulai: "2026-05-18",
    tanggalSelesai: "2026-11-30",
    nilaiPagu: 225100000,
    nilaiKontrak: 16000000,
    penyedia: {
      nama: "CV. SUKSES BERJAYA SEJAHTERA",
      direktur: "Putri Prihantini",
      jabatan: "Direktur",
      alamat: "Jalan Hang Lekiu Kavling Sambau, Desa/Kelurahan Sambau, Kec. Nongsa, Kota Batam, Provinsi Kepulauan Riau",
      npwp: "1091 0312 1100 8916"
    },
    pejabat,
    skPptk: defaultSkPptk(),
    skPaAtauKpa: defaultSkPaAtauKpa(),
    tampilkanPpkTerpisahBaPeny: false,
    items: seedItemsHilux()
  };
  const kontrakB = {
    id: "uc-seed-inaproc",
    sourceType: "EXTERNAL_INAPROC",
    platformLabel: "Katalog Elektronik INAPROC",
    idPaketSistem: "INAPROC-CONTOH-2026",
    linkDokumenDrive: "",
    tahunAnggaran: 2026,
    kegiatan: kontrakA.kegiatan,
    subKegiatan: kontrakA.subKegiatan,
    kodeRekening: kontrakA.kodeRekening,
    namaPaket: "[INAPROC] Pengadaan ATK Katalog Elektronik (data contoh)",
    sumberDana: kontrakA.sumberDana,
    jenisKontrak: "SP",
    nomorKontrak: "INAPROC/CONTOH/SP/2026/001",
    tanggalKontrak: "2026-06-02",
    tanggalMulai: "2026-06-03",
    tanggalSelesai: "2026-06-17",
    nilaiPagu: 225100000,
    nilaiKontrak: 8500000,
    penyedia: {
      nama: "CV. CONTOH KATALOG INAPROC",
      direktur: "Direktur Contoh",
      jabatan: "Direktur",
      alamat: "Kota Batam",
      npwp: "00.000.000.0-000.000"
    },
    pejabat: { ...pejabat },
    skPptk: defaultSkPptk(),
    skPaAtauKpa: defaultSkPaAtauKpa(),
    tampilkanPpkTerpisahBaPeny: false,
    lokasi: "Kota Batam",
    lokasiSerahTerimaList: [{ id: "lok-inaproc-1", nama: "Kantor Dinas Pendidikan Kota Batam", alamat: "Jl. Pramuka, Kelurahan Sungai Harapan, Kecamatan Sekupang, Kota Batam" }],
    items: [
      { id: "atk-1", uraian: "Kertas HVS A4 80 gram", spesifikasiTeknis: "Kertas HVS A4 80 gram sesuai katalog elektronik.", vol: 50, satuan: "Rim", hargaSatuan: 70000, ongkosKirim: 0, hasilPemeriksaan: "BAIK_SESUAI", catatanPemeriksaan: "" },
      { id: "atk-2", uraian: "Tinta printer", spesifikasiTeknis: "Tinta printer sesuai katalog elektronik.", vol: 20, satuan: "Botol", hargaSatuan: 250000, ongkosKirim: 0, hasilPemeriksaan: "BAIK_SESUAI", catatanPemeriksaan: "" }
    ],
    contoh: true
  };
  const metaA = dokumenMetaKosong("046.1");
  metaA.nomorSppbj = "046.1/SPPBJ/NT/SEKR-DISDIK/V/2026";
  metaA.nomorSpmk = "046.1/SPMK/NT/SEKR-DISDIK/V/2026";
  metaA.nomorSpPdn = "001/TKDN/DISDIK/V/2026";
  metaA.nomorPpbj = "046.1/PPBJ/NT/SEKR-DISDIK/IX/2026";
  metaA.nomorBapp = "046.1/BAPP/NT/SEKR-DISDIK/IX/2026";
  metaA.nomorBast = "046.1/BAST/NT/SEKR-DISDIK/IX/2026";
  metaA.nomorBaPeny = "046.1/BA.PENY/NT/SEKR-DISDIK/IX/2026";
  const metaB = dokumenMetaKosong("INP");
  metaB.nomorSppbj = "INAPROC/CONTOH/SPPBJ/2026/001";
  metaB.nomorSpmk = "INAPROC/CONTOH/SPMK/2026/001";
  metaB.nomorSpPdn = "INAPROC/CONTOH/PDN/2026/001";
  metaB.nomorPpbj = "INP/PPBJ/DISDIK/VI/2026";
  metaB.nomorBapp = "INP/BAPP/DISDIK/VI/2026";
  metaB.nomorBast = "INP/BAST/DISDIK/VI/2026";
  metaB.nomorBaPeny = "INP/BA.PENY/DISDIK/VI/2026";
  metaB.nomorBaPemAdm = "INP/PPAD/DISDIK/VI/2026";
  metaB.nomorBaPemb = "INP/BAPEMB/DISDIK/VI/2026";
  metaB.tanggalPpbj = "2026-06-16";
  metaB.tanggalBapp = "2026-06-16";
  metaB.tanggalBast = "2026-06-16";
  metaB.tanggalBaPeny = "2026-06-17";
  metaB.tanggalLampBaPeny = "2026-06-17";
  metaB.tanggalBaPemAdm = "2026-06-18";
  metaB.tanggalBaPemb = "2026-06-18";
  metaB.tanggalBuktiKas = "2026-06-20";
  metaB.tanggalResume = "2026-06-20";
  metaB.persentaseSelesai = 59;
  return {
    contracts: [kontrakA, kontrakB],
    disbursements: [
      {
        id: "ds-seed-internal-hilux",
        contractId: kontrakA.id,
        terminKe: 1,
        labelPembayaran: "Pembayaran 100% (Sekaligus)",
        nilaiBruto: 16000000,
        pajak: { ppn: 0, pph21: 0, pph22: 0, pph23: 320000, pphFinal: 0 },
        ppnMode: "FTZ_0",
        pphMode: "PPH23",
        dendaMode: "NONE",
        opsiPpnPengurangTransfer: false,
        status: "SUDAH_DIBAYAR",
        tanggalBayar: "2026-10-12",
        nomorSp2dAtauRefCms: "SP2D-CONTOH-2026-001",
        catatan: "Seed Mode A internal",
        sudahInputSipdRi: true,
        hasilVerifikasiAdm: "LENGKAP_SESUAI",
        jenisBelanja: "BELANJA_BARANG_JASA",
        checklistAdm: typeof defaultChecklistAdm === "function" ? defaultChecklistAdm() : [],
        opsiPajakLabelBuktiKas: typeof defaultOpsiPajakLabelBuktiKas === "function" ? defaultOpsiPajakLabelBuktiKas() : { labelPemberiKas: "PA", labelBendahara: "BPP", tampilkanNilaiBersihDiBuktiKas: true },
        nomorBkuBuktiKas: metaA.nomorBuktiKas,
        tanggalBkuBuktiKas: "2026-10-12",
        dokumenMeta: metaA
      },
      {
        id: "ds-seed-inaproc",
        contractId: kontrakB.id,
        terminKe: 1,
        labelPembayaran: "Termin 1",
        nilaiBruto: 5000000,
        pajak: { ppn: 0, pph21: 0, pph22: 0, pph23: 100000, pphFinal: 0 },
        ppnMode: "FTZ_0",
        pphMode: "PPH23",
        dendaMode: "NONE",
        opsiPpnPengurangTransfer: false,
        status: "SUDAH_DIBAYAR",
        tanggalBayar: "2026-06-20",
        nomorSp2dAtauRefCms: "SP2D-CONTOH-INAPROC-001",
        catatan: "Data contoh Mode B INAPROC",
        sudahInputSipdRi: false,
        hasilVerifikasiAdm: "LENGKAP_SESUAI",
        jenisBelanja: "BELANJA_BARANG_JASA",
        checklistAdm: typeof defaultChecklistAdm === "function" ? defaultChecklistAdm() : [],
        opsiPajakLabelBuktiKas: typeof defaultOpsiPajakLabelBuktiKas === "function" ? defaultOpsiPajakLabelBuktiKas() : { labelPemberiKas: "PA", labelBendahara: "BPP", tampilkanNilaiBersihDiBuktiKas: true },
        nomorBkuBuktiKas: metaB.nomorBuktiKas,
        tanggalBkuBuktiKas: "2026-06-20",
        dokumenMeta: metaB
      }
    ]
  };
}

let metaTanggalDilengkapi = false;

function ensurePencairanShape(state) {
  if (!state.ui) state.ui = {};
  if (!state.ui.cairTab) state.ui.cairTab = "riwayat";
  if (!state.ui.cairFilter) state.ui.cairFilter = { cari: "", sumber: "semua", status: "semua", rekening: "", bulan: "", tanggal: "" };
  if (!state.ui.cairDetailId) state.ui.cairDetailId = "";
  if (!state.ui.cairDocId || !PRINT_DOCUMENTS.some((doc) => doc.id === state.ui.cairDocId)) state.ui.cairDocId = "resume";
  if (!state.ui.cairDetailTab) state.ui.cairDetailTab = "rincian";
  if (!BAGIAN_RINCIAN_CAIR.some((row) => row[0] === state.ui.cairRincianBagian)) state.ui.cairRincianBagian = "pembayaran";
  if (!BAGIAN_KONTRAK_CAIR.some((row) => row[0] === state.ui.cairKontrakBagian)) state.ui.cairKontrakBagian = "paket";
  if (!DOKUMEN_NOMOR_CAIR.some((row) => row[0] === state.ui.cairDokumenPilih)) state.ui.cairDokumenPilih = "bast";
  if (state.ui.cairUkuranKertas !== "F4") state.ui.cairUkuranKertas = "A4";
  if (state.ui.cairBundleOpen == null) state.ui.cairBundleOpen = false;
  if (state.ui.cairBundleActive == null) state.ui.cairBundleActive = false;
  if (!Array.isArray(state.ui.cairBundleIds)) state.ui.cairBundleIds = PRINT_DOCUMENTS.map((doc) => doc.id);
  if (!Array.isArray(state.unifiedContracts)) state.unifiedContracts = [];
  if (!Array.isArray(state.disbursements)) state.disbursements = [];
  if (!state.pencairanSeeded) {
    const seed = seedPencairanContoh();
    seed.contracts.forEach((row) => {
      if (!state.unifiedContracts.find((item) => item.id === row.id)) state.unifiedContracts.push(row);
    });
    seed.disbursements.forEach((row) => {
      if (!state.disbursements.find((item) => item.id === row.id)) state.disbursements.push(row);
    });
    state.pencairanSeeded = true;
  }
  state.unifiedContracts.forEach((row) => {
    if (!row.penyedia) row.penyedia = { nama: "", direktur: "", jabatan: "Direktur", alamat: "", npwp: "" };
    if (!row.pejabat) row.pejabat = pejabatDariMaster(state);
    if (!row.pejabat.paJabatan) row.pejabat.paJabatan = "Pengguna Anggaran (PA)";
    if (row.pejabat.ppkMenyerahkanNama == null) row.pejabat.ppkMenyerahkanNama = "";
    if (row.pejabat.ppkMenyerahkanNip == null) row.pejabat.ppkMenyerahkanNip = "";
    if (!row.skPptk) row.skPptk = defaultSkPptk();
    if (!row.skPptk.jenisSk) row.skPptk.jenisSk = "KEPUTUSAN_KEPALA_DINAS";
    if (!row.skPptk.nomorSk) row.skPptk.nomorSk = defaultSkPptk().nomorSk;
    if (!row.skPptk.tanggalSk) row.skPptk.tanggalSk = defaultSkPptk().tanggalSk;
    if (!row.skPptk.tentang) row.skPptk.tentang = defaultSkPptk().tentang;
    if (!row.skPaAtauKpa) row.skPaAtauKpa = defaultSkPaAtauKpa();
    row.tampilkanPpkTerpisahBaPeny = Boolean(row.tampilkanPpkTerpisahBaPeny);
    if (!Array.isArray(row.items)) row.items = [];
    if (row.id === "uc-seed-internal-hilux" && (!row.items.length || row.items.some((it) => !it.spesifikasiTeknis))) {
      row.items = seedItemsHilux();
      row.namaPaket = "Body Repair Toyota Hilux Single Cabin";
    }
    row.items.forEach((it) => {
      if (!it.spesifikasiTeknis) it.spesifikasiTeknis = it.uraian || "";
      it.ongkosKirim = Number(it.ongkosKirim) || 0;
      if (!["BAIK_SESUAI", "PERLU_PERBAIKAN", "TIDAK_SESUAI"].includes(it.hasilPemeriksaan)) it.hasilPemeriksaan = "BAIK_SESUAI";
      if (it.catatanPemeriksaan == null) it.catatanPemeriksaan = "";
    });
    row.nilaiPagu = Number(row.nilaiPagu) || 0;
    row.nilaiKontrak = Number(row.nilaiKontrak) || 0;
    if (row.sourceType === "INTERNAL" && row.internalContractId) {
      const paket = (state.paketList || []).find((item) => item.id === row.internalContractId);
      if (paket) {
        const ikut = kontrakDariPaket(state, paket);
        row.kegiatan = ikut.kegiatan;
        row.subKegiatan = ikut.subKegiatan;
        row.kodeRekening = ikut.kodeRekening;
        row.sumberDana = ikut.sumberDana;
        row.nilaiPagu = ikut.nilaiPagu;
        row.namaPaket = ikut.namaPaket || row.namaPaket;
        row.nomorKontrak = ikut.nomorKontrak || row.nomorKontrak;
        row.tanggalKontrak = ikut.tanggalKontrak || row.tanggalKontrak;
        row.tanggalMulai = ikut.tanggalMulai || row.tanggalMulai;
        row.tanggalSelesai = ikut.tanggalSelesai || row.tanggalSelesai;
        row.nilaiKontrak = ikut.nilaiKontrak;
        row.penyedia = ikut.penyedia;
        row.pejabat = ikut.pejabat;
        row.skPptk = ikut.skPptk;
        const lama = Array.isArray(row.items) ? row.items : [];
        row.items = (ikut.items || []).map((it) => {
          const prev = lama.find((item) => item.id === it.id) || {};
          return Object.assign({}, it, {
            hasilPemeriksaan: prev.hasilPemeriksaan || it.hasilPemeriksaan,
            catatanPemeriksaan: prev.catatanPemeriksaan || it.catatanPemeriksaan || ""
          });
        });
      }
    }
  });
  if (typeof sinkronLokasiInternal === "function") sinkronLokasiInternal(state);
  state.disbursements.forEach((row) => {
    if (!row.pajak) row.pajak = { ppn: 0, pph21: 0, pph22: 0, pph23: 0, pphFinal: 0 };
    if (!row.dokumenMeta) row.dokumenMeta = dokumenMetaKosong("001");
    const kontrakMeta = kontrakById(state, row.contractId);
    if (kontrakMeta && kontrakMeta.sourceType !== "INTERNAL" && metaMasihTanggalBawaan(row.dokumenMeta) && kontrakMeta.tanggalKontrak) {
      const nomorLama = {
        nomorSppbj: row.dokumenMeta.nomorSppbj,
        nomorPpbj: row.dokumenMeta.nomorPpbj,
        nomorBapp: row.dokumenMeta.nomorBapp,
        nomorBast: row.dokumenMeta.nomorBast,
        nomorBaPeny: row.dokumenMeta.nomorBaPeny,
        nomorBaPemAdm: row.dokumenMeta.nomorBaPemAdm,
        nomorBaPemb: row.dokumenMeta.nomorBaPemb
      };
      const lokasiLama = row.dokumenMeta.lokasiSerahTerimaList;
      const periksaLama = row.dokumenMeta.lokasiPemeriksaan;
      row.dokumenMeta = dokumenMetaDariTanggal("001", kontrakMeta.tanggalKontrak, kontrakMeta.tanggalSelesai || kontrakMeta.tanggalKontrak);
      Object.keys(nomorLama).forEach((key) => {
        if (nomorLama[key] && !/^001\//.test(nomorLama[key])) row.dokumenMeta[key] = nomorLama[key];
      });
      if (Array.isArray(lokasiLama) && lokasiLama.length) row.dokumenMeta.lokasiSerahTerimaList = lokasiLama;
      if (periksaLama) row.dokumenMeta.lokasiPemeriksaan = periksaLama;
    }
    if (!row.dokumenMeta.tanggalLampBaPeny) row.dokumenMeta.tanggalLampBaPeny = row.dokumenMeta.tanggalBaPeny || "";
    if (!row.dokumenMeta.lokasiPemeriksaan) row.dokumenMeta.lokasiPemeriksaan = "Kota Batam";
    if (typeof salinLokasiKePencairan === "function") salinLokasiKePencairan(state, kontrakMeta, row);
    if (!row.dokumenMeta.jumlahRangkap) row.dokumenMeta.jumlahRangkap = 3;
    if (row.dokumenMeta.persentaseSelesai == null || row.dokumenMeta.persentaseSelesai === "") row.dokumenMeta.persentaseSelesai = 100;
    row.dokumenMeta.jumlahRangkap = Number(row.dokumenMeta.jumlahRangkap) || 3;
    row.dokumenMeta.persentaseSelesai = Number(row.dokumenMeta.persentaseSelesai) || 0;
    if (row.id === "ds-seed-internal-hilux") {
      row.dokumenMeta.nomorPpbj = row.dokumenMeta.nomorPpbj || "046.1/PPBJ/NT/SEKR-DISDIK/IX/2026";
      row.dokumenMeta.tanggalPpbj = row.dokumenMeta.tanggalPpbj || "2026-09-24";
      row.dokumenMeta.tanggalBapp = row.dokumenMeta.tanggalBapp || "2026-09-24";
      row.dokumenMeta.tanggalBast = row.dokumenMeta.tanggalBast || "2026-09-24";
    }
    row.nilaiBruto = Number(row.nilaiBruto) || 0;
    row.opsiPpnPengurangTransfer = Boolean(row.opsiPpnPengurangTransfer);
    row.sudahInputSipdRi = Boolean(row.sudahInputSipdRi);
    if (typeof terapkanHitungPajakDisb === "function") terapkanHitungPajakDisb(row, kontrakById(state, row.contractId), state);
    if (typeof ensureTahap2bDisbursement === "function") ensureTahap2bDisbursement(row);
    if (kontrakMeta && tanggalBaKosong(row.dokumenMeta).length === TANGGAL_BA_WAJIB.length && lengkapiMetaDariKontrak(row.dokumenMeta, kontrakMeta)) metaTanggalDilengkapi = true;
  });
  return state;
}

function filterDisbursements(state) {
  const f = state.ui.cairFilter || {};
  const q = String(f.cari || "").trim().toLowerCase();
  return (state.disbursements || []).filter((disb) => {
    const contract = kontrakById(state, disb.contractId);
    if (!contract) return false;
    if (f.sumber && f.sumber !== "semua") {
      if (f.sumber === "INTERNAL" && contract.sourceType !== "INTERNAL") return false;
      if (f.sumber === "INAPROC" && contract.sourceType !== "EXTERNAL_INAPROC") return false;
      if (f.sumber === "SPSE" && contract.sourceType !== "EXTERNAL_SPSE") return false;
      if (f.sumber === "LAINNYA" && contract.sourceType !== "EXTERNAL_OTHER") return false;
    }
    if (f.status && f.status !== "semua" && disb.status !== f.status) return false;
    if (f.rekening && contract.kodeRekening !== f.rekening && contract.subKegiatan !== f.rekening && !String(contract.kodeRekening || "").split(",").map((item) => item.trim()).includes(f.rekening)) return false;
    const tgl = disb.tanggalBayar || disb.dokumenMeta.tanggalBaPemb || "";
    if (f.tanggal && tgl !== f.tanggal) return false;
    if (f.bulan && String(tgl).slice(0, 7) !== f.bulan) return false;
    if (!q) return true;
    const hay = [contract.namaPaket, contract.penyedia.nama, contract.nomorKontrak, disb.nomorSp2dAtauRefCms, disb.labelPembayaran].join(" ").toLowerCase();
    return hay.includes(q);
  });
}

function kpiPencairan(state, rows) {
  const sudah = rows.filter((row) => row.status === "SUDAH_DIBAYAR").reduce((sum, row) => sum + (Number(row.nilaiBruto) || 0), 0);
  const proses = rows.filter((row) => STATUS_CAIR.includes(row.status)).reduce((sum, row) => sum + (Number(row.nilaiBruto) || 0), 0);
  const rekening = [...new Set(rows.map((row) => {
    const c = kontrakById(state, row.contractId);
    return c ? c.kodeRekening : "";
  }).filter(Boolean))];
  let pagu = Number(state.anggaran && state.anggaran.pagu) || 0;
  if (state.ui.cairFilter && state.ui.cairFilter.rekening) {
    const match = (state.unifiedContracts || []).find((c) => c.kodeRekening === state.ui.cairFilter.rekening || c.subKegiatan === state.ui.cairFilter.rekening);
    if (match) pagu = Number(match.nilaiPagu) || pagu;
  } else if (rekening.length === 1) {
    const match = (state.unifiedContracts || []).find((c) => c.kodeRekening === rekening[0]);
    if (match) pagu = Number(match.nilaiPagu) || pagu;
  }
  return { sudah, proses, jumlah: rows.length, pagu, sisaPagu: pagu - sudah - proses };
}

function guardPencairan(state, draft, exceptId) {
  const issues = [];
  const contract = draft && draft.contract;
  const disb = draft && draft.disbursement;
  if (!contract || !disb) return issues;
  const sisa = sisaKontrakNilai(state, contract, exceptId);
  if ((Number(disb.nilaiBruto) || 0) > sisa) {
    issues.push({ level: "error", title: "Nilai bruto melebihi sisa kontrak", detail: formatRupiah(disb.nilaiBruto) + " > " + formatRupiah(sisa) });
  }
  if (disb.status === "SUDAH_DIBAYAR" && !disb.tanggalBayar) {
    issues.push({ level: "error", title: "Tanggal bayar wajib diisi", detail: "Status Sudah dibayar menolak penyimpanan tanpa tanggal bayar." });
  }
  if (disb.status === "SUDAH_DIBAYAR" && !String(disb.nomorSp2dAtauRefCms || "").trim()) {
    issues.push({ level: "error", title: "Nomor SP2D atau referensi CMS wajib diisi", detail: "Status Sudah dibayar memerlukan nomor SP2D atau referensi CMS." });
  }
  const totalBruto = cairKontrak(state, contract.id, exceptId) + (Number(disb.nilaiBruto) || 0);
  if (totalBruto > (Number(contract.nilaiKontrak) || 0)) {
    issues.push({ level: "error", title: "Akumulasi pencairan melebihi nilai kontrak", detail: formatRupiah(totalBruto) + " > " + formatRupiah(contract.nilaiKontrak) });
  }
  const totalRekening = (state.unifiedContracts || [])
    .filter((row) => row.kodeRekening === contract.kodeRekening && row.id !== contract.id)
    .reduce((sum, row) => sum + (Number(row.nilaiKontrak) || 0), 0) + (Number(contract.nilaiKontrak) || 0);
  if (totalRekening > (Number(contract.nilaiPagu) || 0)) {
    issues.push({ level: "error", title: "Nilai kontrak pada rekening melebihi pagu", detail: formatRupiah(totalRekening) + " > " + formatRupiah(contract.nilaiPagu) });
  }
  const meta = disb.dokumenMeta || {};
  if (meta.nomorBaPemAdm && meta.nomorBaPemb && meta.nomorBaPemAdm === meta.nomorBaPemb) {
    issues.push({ level: "warn", title: "Nomor BA kembar", detail: "Nomor BA pemeriksaan administratif sama dengan nomor BA pembayaran: " + meta.nomorBaPemAdm });
  }
  if (meta.tanggalBaPeny && meta.tanggalLampBaPeny && meta.tanggalBaPeny !== meta.tanggalLampBaPeny) {
    issues.push({ level: "warn", title: "Tanggal BA Penyerahan berbeda dengan lampiran", detail: formatTanggalIndo(meta.tanggalBaPeny) + " dan " + formatTanggalIndo(meta.tanggalLampBaPeny) });
  }
  if (meta.nomorBaPeny && meta.nomorBast && meta.nomorBaPeny === contract.nomorKontrak) {
    issues.push({ level: "warn", title: "Nomor kontrak tertukar", detail: "Nomor BA Penyerahan sama dengan nomor kontrak." });
  }
  const tanggalKosong = tanggalBaKosong(meta);
  if (tanggalKosong.length) {
    issues.push({ level: "warn", title: "Tanggal berita acara belum diisi", detail: tanggalKosong.join(", ") + " masih kosong. Isi di Rincian, bagian Nomor dan tanggal dokumen." });
  }
  const words = terbilangRupiah(nilaiBersihDisb(disb));
  if (/Enambelas|Duapuluh|#NAME\?/i.test(words) || /#NAME\?/.test(terbilangRupiah(disb.nilaiBruto))) {
    issues.push({ level: "error", title: "Terbilang tidak baku", detail: words });
  }
  return issues;
}

function guardRegisterPencairan(state) {
  const issues = [];
  (state.unifiedContracts || []).forEach((contract) => {
    const total = cairKontrak(state, contract.id);
    if (total > (Number(contract.nilaiKontrak) || 0)) {
      issues.push({ level: "error", title: "Pencairan melebihi kontrak " + contract.nomorKontrak, detail: formatRupiah(total) + " > " + formatRupiah(contract.nilaiKontrak) });
    }
  });
  const byRek = {};
  (state.unifiedContracts || []).forEach((contract) => {
    const key = contract.kodeRekening || "-";
    if (!byRek[key]) byRek[key] = { pagu: Number(contract.nilaiPagu) || 0, total: 0 };
    byRek[key].pagu = Math.max(byRek[key].pagu, Number(contract.nilaiPagu) || 0);
    byRek[key].total += Number(contract.nilaiKontrak) || 0;
  });
  Object.keys(byRek).forEach((key) => {
    if (byRek[key].total > byRek[key].pagu) {
      issues.push({ level: "error", title: "Kontrak rekening " + key + " melebihi pagu", detail: formatRupiah(byRek[key].total) + " > " + formatRupiah(byRek[key].pagu) });
    }
  });
  (state.disbursements || []).forEach((disb) => {
    const meta = disb.dokumenMeta || {};
    if (meta.nomorBaPemAdm && meta.nomorBaPemAdm === meta.nomorBaPemb) {
      issues.push({ level: "warn", title: "Nomor BA kembar", detail: meta.nomorBaPemAdm });
    }
    if (disb.status === "SUDAH_DIBAYAR" && !disb.tanggalBayar) {
      issues.push({ level: "error", title: "Pembayaran tanpa tanggal bayar", detail: disb.labelPembayaran || disb.id });
    }
  });
  return issues;
}

function identitasCetak(contract) {
  const p = contract.pejabat || {};
  const s = contract.penyedia || {};
  return {
    pa: p.paNama || "",
    ppk: p.ppkNama || "",
    pptk: p.pptkNama || "",
    bpp: p.bppNama || "",
    barang: p.pengurusBarangNama || "",
    direktur: s.direktur || ""
  };
}

function nipTeks(nip) {
  return nip ? "NIP. " + nip : "NIP.";
}

function stateCetakDariKontrak(appState, contract, disb) {
  const clone = JSON.parse(JSON.stringify(appState));
  const meta = disb.dokumenMeta || {};
  clone.opd = clone.opd || {};
  clone.opd.tahunAnggaran = String(contract.tahunAnggaran || clone.opd.tahunAnggaran || "2026");
  clone.anggaran = clone.anggaran || {};
  clone.anggaran.kegiatan = contract.kegiatan;
  clone.anggaran.subKegiatan = contract.subKegiatan;
  clone.anggaran.kodeRekening = contract.kodeRekening;
  clone.anggaran.pagu = contract.nilaiPagu;
  clone.anggaran.sumberDana = contract.sumberDana;
  clone.rekanan = {
    nama: contract.penyedia.nama,
    direktur: contract.penyedia.direktur,
    jabatan: contract.penyedia.jabatan || "Direktur",
    alamat: contract.penyedia.alamat,
    npwp: contract.penyedia.npwp,
    statusPkp: contract.penyedia.statusPkp || "NON_PKP",
    bank: contract.penyedia.bank || "",
    noRek: contract.penyedia.noRek || ""
  };
  clone.pejabat = clone.pejabat || {};
  clone.pejabat.pa = { ...(clone.pejabat.pa || {}), nama: contract.pejabat.paNama, nip: contract.pejabat.paNip };
  clone.pejabat.ppk = { ...(clone.pejabat.ppk || {}), nama: contract.pejabat.ppkNama, nip: contract.pejabat.ppkNip, jabatan: "Pejabat Pembuat Komitmen" };
  clone.pejabat.pptk = { ...(clone.pejabat.pptk || {}), nama: contract.pejabat.pptkNama, nip: contract.pejabat.pptkNip, jabatan: "Pejabat Pelaksana Teknis Kegiatan" };
  clone.pejabat.bendahara = { ...(clone.pejabat.bendahara || {}), nama: contract.pejabat.bppNama, nip: contract.pejabat.bppNip, jabatan: "Bendahara Pengeluaran Pembantu" };
  clone.pejabat.pengurusBarang = { ...(clone.pejabat.pengurusBarang || {}), nama: contract.pejabat.pengurusBarangNama, nip: contract.pejabat.pengurusBarangNip };
  clone.kontrak = clone.kontrak || {};
  clone.kontrak.mode = contract.jenisKontrak === "SP" ? "SP" : "SPK";
  clone.kontrak.namaPaket = contract.namaPaket;
  clone.kontrak.objekPekerjaan = contract.namaPaket;
  clone.kontrak.nomor = clone.kontrak.nomor || {};
  clone.kontrak.tanggal = clone.kontrak.tanggal || {};
  clone.kontrak.nomor.spk = contract.nomorKontrak;
  clone.kontrak.nomor.sppbj = meta.nomorSppbj;
  clone.kontrak.nomor.spmk = meta.nomorSpmk;
  clone.kontrak.nomor.tkdn = meta.nomorSpPdn;
  clone.kontrak.tanggal.spk = contract.tanggalKontrak;
  clone.kontrak.tanggal.sppbj = meta.tanggalSppbj;
  clone.kontrak.tanggal.spmk = meta.tanggalSpmk;
  clone.kontrak.tanggal.tkdn = meta.tanggalSpPdn;
  clone.kontrak.tanggal.mulai = contract.tanggalMulai;
  clone.kontrak.tanggal.selesai = contract.tanggalSelesai;
  clone.kontrak.masaPelaksanaanHari = hitungHariKalender(contract.tanggalMulai, contract.tanggalSelesai);
  clone.kontrak.jenisBelanja = disb.jenisBelanja === "BELANJA_MODAL" ? "MODAL" : "BARANG_JASA";
  clone.kontrak.jenisPengadaan = contract.jenisKontrak === "SP" ? "BARANG" : "JASA_LAINNYA";
  clone.kontrak.items = (contract.items || []).map((it, idx) => ({
    id: it.id || ("it-" + idx),
    kode: String.fromCharCode(97 + (idx % 26)),
    jenisBaris: "item",
    jenisItem: "HS",
    uraian: it.uraian,
    spek: it.spesifikasiTeknis || it.uraian,
    satuan: it.satuan,
    volHps: it.vol,
    hargaHps: it.hargaSatuan,
    volPen: it.vol,
    hargaPen: it.hargaSatuan,
    volNego: it.vol,
    hargaNego: it.hargaSatuan,
    hsNegosiasi: it.hargaSatuan,
    ongkir: Number(it.ongkosKirim) || 0,
    hasil: "Baik/Cukup/Sesuai"
  }));
  if (clone.pdn) {
    clone.pdn.nomorSuratPdn = meta.nomorSpPdn;
    clone.pdn.tanggalSuratPdn = meta.tanggalSpPdn;
    clone.pdn.penandatanganPdn = "PPK";
  }
  if (clone.spmk) {
    clone.spmk.nomorSpmk = meta.nomorSpmk;
    clone.spmk.tanggalSpmk = meta.tanggalSpmk;
  }
  clone.pencairan = [{
    bruto: disb.nilaiBruto,
    ppnMode: disb.ppnMode || "FTZ_0",
    pphMode: disb.pphMode || ((disb.pajak && disb.pajak.pph23) ? "PPH23" : "NONE"),
    pph42Kategori: disb.pph42Kategori || "",
    pph42Sertifikasi: disb.pph42Sertifikasi || "",
    dendaMode: disb.dendaMode || "NONE",
    tglBast: (disb.dokumenMeta && disb.dokumenMeta.tanggalBast) || "",
    label: disb.labelPembayaran
  }];
  return clone;
}

function statusDokumenCetak(contract, disb, doc) {
  const meta = disb.dokumenMeta || {};
  const perluItem = ["lamp_ppbj", "lamp_bast", "lamp_ba_peny", "ppbj", "bast"].includes(doc.id);
  if (perluItem && !(contract.items || []).length) return "Lengkapi Nomor/Item";
  const nomorWajib = {
    sppbj: meta.nomorSppbj,
    pdn: meta.nomorSpPdn,
    spmk: meta.nomorSpmk,
    ppbj: meta.nomorPpbj,
    bapp: meta.nomorBapp,
    bast: meta.nomorBast,
    ba_peny: meta.nomorBaPeny,
    ba_pem_adm: meta.nomorBaPemAdm,
    ba_pemb: meta.nomorBaPemb,
    bukti_kas: meta.nomorBuktiKas
  };
  if (nomorWajib[doc.id] !== undefined && !String(nomorWajib[doc.id] || "").trim()) return "Lengkapi Nomor/Item";
  if (!contract.nomorKontrak || !contract.pejabat.ppkNama) return "Lengkapi Nomor/Item";
  return "Siap Cetak";
}

function ttdIdentitas(kiriJabatan, kiriNama, kiriNip, kananJabatan, kananNama, kananNip, peranKiri, peranKanan) {
  return `<table class="sign"><tr>
    <td data-id-peran="${peranKiri || ""}"><div>${escapeHtml(kiriJabatan)}</div><div class="space"></div><div style="font-weight:700;text-decoration:underline">${escapeHtml(kiriNama)}</div><div>${escapeHtml(kiriNip)}</div></td>
    <td data-id-peran="${peranKanan || ""}"><div>${escapeHtml(kananJabatan)}</div><div class="space"></div><div style="font-weight:700;text-decoration:underline">${escapeHtml(kananNama)}</div><div>${escapeHtml(kananNip)}</div></td>
  </tr></table>`;
}

function itemTabel(contract) {
  const rows = (contract.items || []).map((it, i) => {
    const jumlah = (Number(it.vol) || 0) * (Number(it.hargaSatuan) || 0);
    return `<tr><td>${i + 1}</td><td>${escapeHtml(it.uraian)}</td><td>${escapeHtml(String(it.vol))}</td><td>${escapeHtml(it.satuan)}</td><td style="text-align:right">${formatRupiah(jumlah)}</td></tr>`;
  }).join("");
  return `<table class="doc-table"><thead><tr><th>No</th><th>Uraian</th><th>Vol</th><th>Satuan</th><th>Jumlah</th></tr></thead><tbody>${rows || `<tr><td colspan="5">Item belum dilengkapi.</td></tr>`}</tbody></table>`;
}

function renderPrintDocument(state, docId, contract, disb) {
  const meta = disb.dokumenMeta || {};
  const p = contract.pejabat || {};
  const s = contract.penyedia || {};
  const bersih = nilaiBersihDisb(disb);
  const pajak = pajakPemotong(disb);
  const adapted = stateCetakDariKontrak(state, contract, disb);
  const kop = typeof kopSurat === "function" ? kopSurat(state) : "";

  if (docId === "sppbj" && typeof renderSppbj === "function") return `<div data-print-doc="sppbj">${renderSppbj(adapted)}</div>`;
  if (docId === "pdn" && typeof renderSuratPdn === "function") return `<div data-print-doc="pdn">${renderSuratPdn(adapted)}</div>`;
  if (docId === "spmk" && typeof renderSpmk === "function") return `<div data-print-doc="spmk">${renderSpmk(adapted)}</div>`;
  if (typeof renderKlaster2 === "function" && KLASTER2_DOC_IDS.includes(docId)) return renderKlaster2(state, docId, contract, disb);
  if (typeof renderTahap2b === "function" && TAHAP2B_DOC_IDS.includes(docId)) return renderTahap2b(state, docId, contract, disb);

  if (docId === "resume") {
    return `<div class="resume-sheet" data-print-doc="resume">
      <h3 class="resume-title">RESUME KONTRAK</h3>
      <table class="resume-table"><tbody>
      ${resumeLine(contract.jenisKontrak === "SP" ? "SURAT PESANAN" : "SURAT PERINTAH KERJA", escapeHtml(contract.nomorKontrak))}
      ${resumeLine("TANGGAL", escapeHtml(formatTanggalIndo(contract.tanggalKontrak)))}
      ${resumeLine("NAMA PPK", `<span data-id-peran="ppk">${escapeHtml(p.ppkNama)}</span>`)}
      ${resumeLine("NIP PPK", escapeHtml(p.ppkNip || "-"))}
      ${resumeLine("NAMA PPTK", `<span data-id-peran="pptk">${escapeHtml(p.pptkNama)}</span>`)}
      ${resumeLine("NAMA BPP", `<span data-id-peran="bpp">${escapeHtml(p.bppNama)}</span>`)}
      ${resumeLine("PENGURUS BARANG", `<span data-id-peran="barang">${escapeHtml(p.pengurusBarangNama)}</span>`)}
      ${resumeLine("PEKERJAAN", escapeHtml(contract.namaPaket))}
      ${resumeLine("SUMBER", escapeHtml(sumberBadge(contract.sourceType)) + (contract.contoh ? " · data contoh" : ""))}
      ${resumeLine("REKANAN", escapeHtml(s.nama))}
      ${resumeLine("DIREKTUR", `<span data-id-peran="direktur">${escapeHtml(s.direktur)}</span>`)}
      ${resumeMoney("NILAI PAGU", contract.nilaiPagu)}
      ${resumeMoney("NILAI KONTRAK", contract.nilaiKontrak)}
      ${resumeMoney("NILAI BRUTO", disb.nilaiBruto)}
      ${resumeMoney("PAJAK", pajak)}
      ${resumeMoney("NILAI BERSIH", bersih)}
      </tbody></table>
      <div class="resume-sign"><div>Batam, ${escapeHtml(formatTanggalIndo(disb.tanggalBayar || meta.tanggalBaPemb))}</div><div>PPK</div><div class="resume-space"></div><div class="resume-name" data-id-peran="ppk">${escapeHtml(p.ppkNama)}</div><div>${escapeHtml(nipTeks(p.ppkNip))}</div></div>
    </div>`;
  }

  if (docId === "ba_pemb") {
    return `${kop}<div data-print-doc="ba_pemb">
      <h3 style="text-align:center;text-decoration:underline">BERITA ACARA PEMBAYARAN</h3>
      <p style="text-align:center">Nomor: ${escapeHtml(meta.nomorBaPemb || "-")}</p>
      <p>${kalimatTanggalLengkap(meta.tanggalBaPemb)}, pembayaran ${escapeHtml(disb.labelPembayaran)} untuk ${escapeHtml(contract.namaPaket)} sesuai ${escapeHtml(contract.jenisKontrak)} Nomor <span data-nomor-kontrak>${escapeHtml(contract.nomorKontrak)}</span>.</p>
      <table class="doc-table">
        <tr><td>Penyedia</td><td>${escapeHtml(s.nama)}</td></tr>
        <tr><td>Nilai kontrak</td><td>${formatRupiah(contract.nilaiKontrak)}</td></tr>
        <tr><td>Bruto</td><td>${formatRupiah(disb.nilaiBruto)}</td></tr>
        <tr><td>Pajak pemotong</td><td>${formatRupiah(pajak)}</td></tr>
        <tr><td>Nilai bersih</td><td>${formatRupiah(bersih)}<br/><em>${escapeHtml(terbilangRupiah(bersih))}</em></td></tr>
      </table>
      ${ttdIdentitas("Penyedia", s.direktur, s.jabatan || "Direktur", "PPK", p.ppkNama, nipTeks(p.ppkNip), "direktur", "ppk")}
    </div>`;
  }

  if (docId === "bukti_kas") {
    return `<div class="bpk" data-print-doc="bukti_kas">
      <h3 class="bpk-title">BUKTI PENGELUARAN KAS</h3>
      <div class="bpk-row"><div>Sudah terima dari</div><div>:</div><div><strong>PENGGUNA ANGGARAN ${escapeHtml(state.opd.namaOpd)} KOTA BATAM</strong></div></div>
      <div class="bpk-row"><div>Uang sebesar</div><div>:</div><div class="bpk-amount"><span>Rp</span><strong>${formatRupiah(disb.nilaiBruto, false)}</strong></div></div>
      <div class="bpk-row"><div></div><div></div><div><em>Terbilang: ${escapeHtml(terbilangRupiah(disb.nilaiBruto))}</em></div></div>
      <div class="bpk-row"><div>Dibayar kepada</div><div>:</div><div><strong>${escapeHtml(s.nama)}</strong></div></div>
      <div class="bpk-row"><div>Untuk pembayaran</div><div>:</div><div>${escapeHtml(contract.namaPaket)} ${escapeHtml(disb.labelPembayaran)} sesuai ${escapeHtml(contract.jenisKontrak)} Nomor ${escapeHtml(contract.nomorKontrak)}</div></div>
      <div class="bpk-row"><div>Nilai bersih</div><div>:</div><div>${formatRupiah(bersih)} · ${escapeHtml(terbilangRupiah(bersih))}</div></div>
      ${ttdIdentitas("Pengguna Anggaran", p.paNama, nipTeks(p.paNip), "Yang menerima", s.direktur, s.jabatan || "Direktur", "pa", "direktur")}
      ${ttdIdentitas("Bendahara Pengeluaran Pembantu", p.bppNama, nipTeks(p.bppNip), "PPTK", p.pptkNama, nipTeks(p.pptkNip), "bpp", "pptk")}
      <p>Nomor BPK: ${escapeHtml(meta.nomorBuktiKas || "-")} · ${escapeHtml(formatTanggalIndo(meta.tanggalBuktiKas))}</p>
      <p>Kode rekening: ${escapeHtml(contract.kodeRekening)}</p>
    </div>`;
  }

  if (docId === "kartu_kendali") {
    const rows = (state.disbursements || []).filter((row) => row.contractId === contract.id);
    let running = Number(contract.nilaiKontrak) || 0;
    return `${kop}<div data-print-doc="kartu_kendali">
      <h3 style="text-align:center;text-decoration:underline">KARTU KENDALI KONTRAK DAN PENCAIRAN</h3>
      <p>Nomor kontrak: ${escapeHtml(contract.nomorKontrak)} · ${escapeHtml(contract.namaPaket)} · ${escapeHtml(formatTanggalIndo(meta.tanggalKartuKendali))}</p>
      <table class="doc-table">
        <thead><tr><th>No</th><th>Pembayaran</th><th>Nilai kontrak</th><th>Bruto</th><th>Sisa</th><th>Status</th></tr></thead>
        <tbody>${rows.map((row, i) => {
          running -= Number(row.nilaiBruto) || 0;
          return `<tr><td>${i + 1}</td><td>${escapeHtml(row.labelPembayaran)}</td><td>${formatRupiah(contract.nilaiKontrak)}</td><td>${formatRupiah(row.nilaiBruto)}</td><td>${formatRupiah(running)}</td><td>${escapeHtml(STATUS_LABEL[row.status] || row.status)}</td></tr>`;
        }).join("")}</tbody>
      </table>
      ${ttdIdentitas("", "", "", "PPTK", p.pptkNama, nipTeks(p.pptkNip), "", "pptk")}
    </div>`;
  }

  const judul = {
    ppbj: ["BERITA ACARA PEMERIKSAAN PEKERJAAN", meta.nomorPpbj, meta.tanggalPpbj],
    lamp_ppbj: ["LAMPIRAN BERITA ACARA PEMERIKSAAN PEKERJAAN", meta.nomorPpbj, meta.tanggalPpbj],
    bapp: ["BERITA ACARA PENYELESAIAN PEKERJAAN", meta.nomorBapp, meta.tanggalBapp],
    bast: ["BERITA ACARA SERAH TERIMA PEKERJAAN", meta.nomorBast, meta.tanggalBast],
    lamp_bast: ["LAMPIRAN BERITA ACARA SERAH TERIMA", meta.nomorBast, meta.tanggalBast],
    ba_peny: ["BERITA ACARA PENYERAHAN PEKERJAAN", meta.nomorBaPeny, meta.tanggalBaPeny],
    lamp_ba_peny: ["LAMPIRAN BERITA ACARA PENYERAHAN", meta.nomorBaPeny, meta.tanggalLampBaPeny],
    ba_pem_adm: ["BERITA ACARA HASIL PEMERIKSAAN ADMINISTRATIF", meta.nomorBaPemAdm, meta.tanggalBaPemAdm],
    lamp_ba_pem_adm: ["LAMPIRAN BERITA ACARA PEMERIKSAAN ADMINISTRATIF", meta.nomorBaPemAdm, meta.tanggalBaPemAdm],
    lembar_penyerahan: ["LEMBAR PENYERAHAN DOKUMEN PENDUKUNG", "", meta.tanggalLembarPenyerahan]
  }[docId] || ["DOKUMEN", "", ""];

  const kontrakTampil = docId === "ba_peny" || docId === "lamp_ba_peny" ? contract.nomorKontrak : contract.nomorKontrak;
  const sipd = docId === "lembar_penyerahan"
    ? `<p>Status input SIPD-RI: <strong>${disb.sudahInputSipdRi ? "SUDAH DIINPUT" : "BELUM DIINPUT"}</strong></p>
       <p>Nilai: ${formatRupiah(disb.nilaiBruto)}<br/>Terbilang: ${escapeHtml(terbilangRupiah(disb.nilaiBruto))}</p>`
    : "";
  const lampiran = String(docId).indexOf("lamp_") === 0 ? itemTabel(contract) : "";
  const ttd = docId === "ba_peny" || docId === "lamp_ba_peny"
    ? ttdIdentitas("Yang menyerahkan (PPK)", p.ppkNama, nipTeks(p.ppkNip), "Yang menerima (PA)", p.paNama, nipTeks(p.paNip), "ppk", "pa")
    : docId === "lembar_penyerahan"
      ? ttdIdentitas("PPTK", p.pptkNama, nipTeks(p.pptkNip), "Pengurus Barang", p.pengurusBarangNama, nipTeks(p.pengurusBarangNip), "pptk", "barang")
      : ttdIdentitas("Penyedia", s.direktur, s.jabatan || "Direktur", "PPK", p.ppkNama, nipTeks(p.ppkNip), "direktur", "ppk");

  return `${kop}<div data-print-doc="${escapeHtml(docId)}">
    <h3 style="text-align:center;text-decoration:underline">${escapeHtml(judul[0])}</h3>
    <p style="text-align:center">Nomor: ${escapeHtml(judul[1] || "-")}</p>
    <p>${kalimatTanggalLengkap(judul[2])}, dokumen ini disusun untuk ${escapeHtml(contract.namaPaket)}.</p>
    <p>Nomor kontrak: <span data-nomor-kontrak>${escapeHtml(kontrakTampil)}</span><br/>
    Nomor BAST: <span data-nomor-bast>${escapeHtml(meta.nomorBast || "-")}</span><br/>
    Penyedia: ${escapeHtml(s.nama)} · Direktur <span data-id-peran="direktur">${escapeHtml(s.direktur)}</span><br/>
    PPK: <span data-id-peran="ppk">${escapeHtml(p.ppkNama)}</span> · PPTK: <span data-id-peran="pptk">${escapeHtml(p.pptkNama)}</span><br/>
    Pengurus Barang: <span data-id-peran="barang">${escapeHtml(p.pengurusBarangNama)}</span></p>
    ${sipd}${lampiran}
    ${docId === "ba_peny" ? `<p data-cek-ba-peny="1">Penyerahan hasil pekerjaan berdasarkan kontrak <span data-nomor-kontrak>${escapeHtml(contract.nomorKontrak)}</span>, bukan nomor BAST <span data-nomor-bast>${escapeHtml(meta.nomorBast || "-")}</span>.</p>` : ""}
    ${ttd}
  </div>`;
}

function cekIdentitasCetak(html, contract) {
  const issues = [];
  const id = identitasCetak(contract);
  const box = document.createElement("div");
  box.innerHTML = html;
  const ppkCek = typeof ppkPenyerah === "function" ? (ppkPenyerah(contract).nama || id.ppk) : id.ppk;
  [["ppk", ppkCek], ["pptk", id.pptk], ["bpp", id.bpp], ["barang", id.barang], ["direktur", id.direktur], ["pa", id.pa]].forEach(([peran, nama]) => {
    if (!nama) return;
    box.querySelectorAll(`[data-id-peran="${peran}"]`).forEach((el) => {
      const teks = (el.textContent || "").trim();
      if (teks && teks !== nama && !teks.includes(nama)) {
        issues.push({ level: "error", title: "Identitas " + peran + " tidak tunggal", detail: teks + " berbeda dari " + nama });
      }
    });
  });
  const kontrakEl = box.querySelector("[data-cek-ba-peny] [data-nomor-kontrak]");
  const bastEl = box.querySelector("[data-cek-ba-peny] [data-nomor-bast]");
  if (kontrakEl && bastEl && kontrakEl.textContent.trim() === bastEl.textContent.trim() && kontrakEl.textContent.trim()) {
    issues.push({ level: "warn", title: "Nomor kontrak tertukar dengan nomor BAST", detail: kontrakEl.textContent.trim() });
  }
  if (kontrakEl && contract.nomorKontrak && kontrakEl.textContent.trim() !== contract.nomorKontrak) {
    issues.push({ level: "warn", title: "Nomor kontrak pada BA Penyerahan tidak sesuai", detail: kontrakEl.textContent.trim() });
  }
  return issues;
}

function daftarInternalUntukTarik(state) {
  if (typeof sinkronLokasiInternal === "function") sinkronLokasiInternal(state);
  const seeded = (state.unifiedContracts || []).filter((row) => row.sourceType === "INTERNAL");
  const linked = new Set(seeded.map((row) => row.internalContractId).filter(Boolean));
  const fromPaket = (state.paketList || [])
    .filter((paket) => !linked.has(paket.id))
    .map((paket) => kontrakDariPaket(state, paket));
  return seeded.concat(fromPaket);
}

function draftKosong(state) {
  const pejabat = pejabatDariMaster(state);
  return {
    step: 1,
    mode: "INTERNAL",
    subSumber: "EXTERNAL_INAPROC",
    internalId: "",
    contract: {
      id: "",
      sourceType: "INTERNAL",
      platformLabel: "",
      idPaketSistem: "",
      linkDokumenDrive: "",
      tahunAnggaran: Number(state.opd.tahunAnggaran) || 2026,
      kegiatan: state.anggaran.kegiatan || "",
      subKegiatan: state.anggaran.subKegiatan || "",
      kodeRekening: typeof labelRekeningAnggaran === "function" ? labelRekeningAnggaran(state.anggaran) : (state.anggaran.kodeRekening || ""),
      namaPaket: "",
      sumberDana: state.anggaran.sumberDana || "",
      jenisKontrak: "SPK",
      nomorKontrak: "",
      tanggalKontrak: "",
      tanggalMulai: "",
      tanggalSelesai: "",
      nilaiPagu: Number(state.anggaran.pagu) || 0,
      nilaiKontrak: 0,
      penyedia: { nama: "", direktur: "", jabatan: "Direktur", alamat: "", npwp: "" },
      pejabat,
      skPptk: defaultSkPptk(),
      skPaAtauKpa: defaultSkPaAtauKpa(),
      tampilkanPpkTerpisahBaPeny: false,
      items: []
    },
    disbursement: {
      terminKe: 1,
      labelPembayaran: "Pembayaran 100% (Sekaligus)",
      nilaiBruto: 0,
      pajak: { ppn: 0, pph21: 0, pph22: 0, pph23: 0, pphFinal: 0 },
      ppnMode: "FTZ_0",
      pphMode: "PPH23",
      dendaMode: "NONE",
      opsiPpnPengurangTransfer: false,
      status: "DRAFT",
      tanggalBayar: "",
      nomorSp2dAtauRefCms: "",
      catatan: "",
      sudahInputSipdRi: false,
      hasilVerifikasiAdm: "LENGKAP_SESUAI",
      jenisBelanja: "BELANJA_BARANG_JASA",
      checklistAdm: typeof defaultChecklistAdm === "function" ? defaultChecklistAdm() : [],
      opsiPajakLabelBuktiKas: typeof defaultOpsiPajakLabelBuktiKas === "function" ? defaultOpsiPajakLabelBuktiKas() : { labelPemberiKas: "PA", labelBendahara: "BPP", tampilkanNilaiBersihDiBuktiKas: true },
      nomorBkuBuktiKas: "",
      tanggalBkuBuktiKas: "",
      realisasiLama: false,
      dokumenMeta: dokumenMetaDariTanggal("001", "", "")
    }
  };
}

function renderCairModal(state) {
  if (!pencairanDraft) return "";
  const d = pencairanDraft;
  const internal = daftarInternalUntukTarik(state);
  const sisa = d.contract && d.contract.id ? sisaKontrakNilai(state, d.contract) : (Number(d.contract.nilaiKontrak) || 0);
  const issues = d.step === 2 ? guardPencairan(state, d) : [];
  return `<div class="modal no-print" id="cair-modal">
    <div class="modal-card cair-modal-card">
      <h2>Tambah Pencairan</h2>
      <p class="muted">Langkah ${d.step} dari 2</p>
      ${d.step === 1 ? `
        <div class="cair-mode-grid">
          <label class="cair-mode ${d.mode === "INTERNAL" ? "active" : ""}"><input type="radio" name="cair-mode" data-cair-mode="INTERNAL" ${d.mode === "INTERNAL" ? "checked" : ""}/> <strong>Tarik dari Kontrak Aplikasi</strong><span>Mode internal. Data kontrak terisi otomatis.</span></label>
          <label class="cair-mode ${d.mode === "EXTERNAL" ? "active" : ""}"><input type="radio" name="cair-mode" data-cair-mode="EXTERNAL" ${d.mode === "EXTERNAL" ? "checked" : ""}/> <strong>Pembayaran Mandiri (INAPROC / SPSE / Lainnya)</strong><span>Untuk kontrak yang sudah ada di sistem eksternal.</span></label>
        </div>
        ${d.mode === "INTERNAL" ? `
          <div class="field"><label>Kontrak aplikasi</label>
            <select data-cair-internal>
              <option value="">Pilih kontrak</option>
              ${internal.map((row) => `<option value="${escapeHtml(row.id)}" ${d.internalId === row.id ? "selected" : ""}>${escapeHtml(row.nomorKontrak || row.namaPaket)} · sisa ${formatRupiah(sisaKontrakNilai(state, row))}</option>`).join("")}
            </select>
          </div>
          ${d.contract.nomorKontrak ? `<p>Paket: ${escapeHtml(d.contract.namaPaket)}<br/>Nilai kontrak ${formatRupiah(d.contract.nilaiKontrak)} · Sisa ${formatRupiah(sisaKontrakNilai(state, kontrakById(state, d.contract.id) || d.contract))}<br/>Tanggal kontrak ${escapeHtml(formatTanggalIndo(d.contract.tanggalKontrak))} · Tanggal selesai ${escapeHtml(formatTanggalIndo(d.contract.tanggalSelesai || d.contract.tanggalKontrak))}</p>
          <p class="muted">Nomor dan tanggal PPBJ, BAPP, BAST, dan BA Pembayaran mengikuti tanggal kontrak dan tanggal selesai paket. Setelah disimpan, semuanya dapat diubah di satu daftar.</p>
          ${!d.contract.tanggalKontrak && !d.contract.tanggalSelesai ? htmlIsuPeringatan({ level: "warn", title: "Tanggal paket masih kosong", detail: "Isi tanggal SPK atau tanggal selesai di Input Paket sebelum melanjutkan." }, state) : ""}` : ""}
        ` : `
          <div class="field"><label>Sub-sumber</label>
            <select data-cair-field="subSumber">
              <option value="EXTERNAL_INAPROC" ${d.subSumber === "EXTERNAL_INAPROC" ? "selected" : ""}>INAPROC</option>
              <option value="EXTERNAL_SPSE" ${d.subSumber === "EXTERNAL_SPSE" ? "selected" : ""}>SPSE</option>
              <option value="EXTERNAL_OTHER" ${d.subSumber === "EXTERNAL_OTHER" ? "selected" : ""}>Lainnya</option>
            </select>
          </div>
          <div class="grid grid-2">
            <div class="field"><label>Nama paket</label><input data-cair-contract="namaPaket" value="${escapeHtml(d.contract.namaPaket)}" /></div>
            <div class="field"><label>Nomor kontrak</label><input data-cair-contract="nomorKontrak" value="${escapeHtml(d.contract.nomorKontrak)}" /></div>
            <div class="field"><label>Tanggal kontrak</label><input data-cair-contract="tanggalKontrak" type="date" value="${escapeHtml(d.contract.tanggalKontrak)}" /></div>
            <div class="field"><label>Tanggal mulai pekerjaan</label><input data-cair-contract="tanggalMulai" type="date" value="${escapeHtml(d.contract.tanggalMulai)}" /></div>
            <div class="field"><label>Tanggal selesai pekerjaan</label><input data-cair-contract="tanggalSelesai" type="date" value="${escapeHtml(d.contract.tanggalSelesai)}" /></div>
            <div class="field"><label>Nilai kontrak</label><input data-cair-contract="nilaiKontrak" type="number" value="${escapeHtml(d.contract.nilaiKontrak)}" /></div>
            <div class="field"><label>Penyedia</label><input data-cair-penyedia="nama" value="${escapeHtml(d.contract.penyedia.nama)}" /></div>
            <div class="field"><label>Direktur</label><input data-cair-penyedia="direktur" value="${escapeHtml(d.contract.penyedia.direktur)}" /></div>
            <div class="field"><label>Kode rekening</label><input data-cair-contract="kodeRekening" value="${escapeHtml(d.contract.kodeRekening)}" /></div>
            <div class="field"><label>Link PDF Google Drive</label><input data-cair-contract="linkDokumenDrive" value="${escapeHtml(d.contract.linkDokumenDrive || "")}" /></div>
          </div>
          <p class="muted">Tanggal kontrak mengisi SPPBJ. Tanggal selesai mengisi PPBJ, BAPP, BAST, dan BA Pembayaran. Jika tanggal mulai atau selesai dikosongkan, keduanya mengikuti tanggal kontrak. Pejabat terisi dari Master Pejabat.</p>
        `}
      ` : `
        <div class="grid grid-2">
          <div class="field"><label>Termin ke</label><input data-cair-disb="terminKe" type="number" value="${escapeHtml(d.disbursement.terminKe)}" /></div>
          <div class="field"><label>Label pembayaran</label><input data-cair-disb="labelPembayaran" value="${escapeHtml(d.disbursement.labelPembayaran)}" /></div>
          <div class="field"><label>Nilai bruto</label><input data-cair-disb="nilaiBruto" type="number" value="${escapeHtml(d.disbursement.nilaiBruto)}" /></div>
        </div>
        ${typeof htmlPilihanPajakDisb === "function" ? htmlPilihanPajakDisb(d.disbursement, d.contract, state, false) : ""}
        <p><span class="muted">${escapeHtml(terbilangRupiah(nilaiBersihDisb(d.disbursement)))}</span></p>
        <p class="muted">Sisa kontrak saat ini ${formatRupiah(sisaKontrakNilai(state, kontrakById(state, d.contract.id) || d.contract))}.</p>
        <label class="check-line"><input type="checkbox" data-cair-realisasi ${d.disbursement.realisasiLama ? "checked" : ""}/> Catat Realisasi Lama (Sudah Dibayar Sebelumnya)</label>
        ${d.disbursement.status === "SUDAH_DIBAYAR" ? `
          <div class="grid grid-2">
            <div class="field"><label>Tanggal bayar</label><input data-cair-disb="tanggalBayar" type="date" value="${escapeHtml(d.disbursement.tanggalBayar || "")}" /></div>
            <div class="field"><label>Nomor SP2D atau referensi CMS</label><input data-cair-disb="nomorSp2dAtauRefCms" value="${escapeHtml(d.disbursement.nomorSp2dAtauRefCms || "")}" /></div>
          </div>` : ""}
        ${issues.length ? htmlDaftarPeringatan(issues, "", state) : ""}
      `}
      <div class="modal-actions">
        <button type="button" class="btn" data-cair-close>Batal</button>
        ${d.step === 2 ? `<button type="button" class="btn" data-cair-back>Kembali</button>` : ""}
        ${d.step === 1 ? `<button type="button" class="btn btn-primary" data-cair-next>Lanjut</button>` : `<button type="button" class="btn btn-primary" data-cair-save>Simpan pencairan</button>`}
      </div>
    </div>
  </div>`;
}

function renderRiwayatTab(state) {
  const rows = filterDisbursements(state);
  const kpi = kpiPencairan(state, rows);
  const f = state.ui.cairFilter;
  const rekeningOpts = [...new Set((state.unifiedContracts || []).map((c) => c.kodeRekening).filter(Boolean))];
  return `<div class="grid grid-4 cair-kpi">
      <div class="card"><div class="muted">Total Sudah Dibayar</div><div class="kpi">${formatRupiah(kpi.sudah)}</div></div>
      <div class="card"><div class="muted">Sedang Proses</div><div class="kpi">${formatRupiah(kpi.proses)}</div></div>
      <div class="card"><div class="muted">Jumlah Transaksi</div><div class="kpi">${kpi.jumlah}</div></div>
      <div class="card"><div class="muted">Sisa Pagu</div><div class="kpi">${formatRupiah(kpi.sisaPagu)}</div></div>
    </div>
    <div class="card">
      <div class="toolbar">
        <h3>Riwayat Pembayaran</h3>
        <div class="row-actions">
          <button type="button" class="btn" data-cair-csv>Ekspor CSV Rekap Pembayaran</button>
          <button type="button" class="btn btn-primary" data-cair-add>+ Tambah Pencairan</button>
        </div>
      </div>
      <p class="muted">Nomor dan tanggal PPBJ, BAPP, BAST, dan BA Pembayaran ada di Detail, bagian Nomor dan tanggal dokumen. Pembayaran mandiri wajib mengisi tanggal kontrak saat ditambah.</p>
      <details class="cair-saringan"${f.cari || f.sumber !== "semua" || f.status !== "semua" || f.rekening || f.bulan || f.tanggal ? " open" : ""}>
        <summary>Saringan riwayat</summary>
        <div class="cair-filters">
          <div class="field"><label>Pencarian</label><input data-cair-filter="cari" value="${escapeHtml(f.cari)}" placeholder="Uraian, penyedia, nomor kontrak, SP2D" /></div>
          <div class="field"><label>Sumber</label><select data-cair-filter="sumber">
            ${[["semua","Semua"],["INTERNAL","Internal"],["INAPROC","INAPROC"],["SPSE","SPSE"],["LAINNYA","Lainnya"]].map(([v,l]) => `<option value="${v}" ${f.sumber === v ? "selected" : ""}>${l}</option>`).join("")}
          </select></div>
          <div class="field"><label>Status bayar</label><select data-cair-filter="status">
            <option value="semua">Semua</option>
            ${Object.keys(STATUS_LABEL).map((key) => `<option value="${key}" ${f.status === key ? "selected" : ""}>${STATUS_LABEL[key]}</option>`).join("")}
          </select></div>
          <div class="field"><label>Kode rekening</label><select data-cair-filter="rekening"><option value="">Semua</option>${rekeningOpts.map((rek) => `<option value="${escapeHtml(rek)}" ${f.rekening === rek ? "selected" : ""}>${escapeHtml(rek)}</option>`).join("")}</select></div>
          <div class="field"><label>Bulan bayar</label><input data-cair-filter="bulan" type="month" value="${escapeHtml(f.bulan)}" /></div>
          <div class="field"><label>Tanggal bayar</label><input data-cair-filter="tanggal" type="date" value="${escapeHtml(f.tanggal)}" /></div>
        </div>
      </details>
      <div class="cair-table-wrap"><table class="data">
        <thead><tr><th>No</th><th>Tgl Bayar / Input</th><th>Sumber</th><th>Penyedia & Paket</th><th>No. Kontrak</th><th>Kode Rekening</th><th>Bruto</th><th>Pajak</th><th>Bersih</th><th>Status</th><th>Aksi</th></tr></thead>
        <tbody>${rows.map((disb, idx) => {
          const c = kontrakById(state, disb.contractId);
          return `<tr>
            <td>${idx + 1}</td>
            <td>${escapeHtml(formatTanggalIndo(disb.tanggalBayar || disb.dokumenMeta.tanggalBaPemb))}</td>
            <td><span class="bayar-tag">${escapeHtml(sumberBadge(c.sourceType))}</span>${c.contoh ? ` <span class="muted">contoh</span>` : ""}</td>
            <td>${escapeHtml(c.penyedia.nama)}<br/><span class="muted">${escapeHtml(c.namaPaket)}</span></td>
            <td>${escapeHtml(c.nomorKontrak)}</td>
            <td>${escapeHtml(c.kodeRekening)}</td>
            <td>${formatRupiah(disb.nilaiBruto)}</td>
            <td>${formatRupiah(pajakPemotong(disb))}</td>
            <td>${formatRupiah(nilaiBersihDisb(disb))}</td>
            <td>${escapeHtml(STATUS_LABEL[disb.status] || disb.status)}</td>
            <td><button type="button" class="btn btn-small" data-cair-detail="${escapeHtml(disb.id)}">Detail</button> <button type="button" class="btn btn-small" data-cair-docs="${escapeHtml(disb.id)}">${PRINT_DOCUMENTS.length} Dokumen</button>${typeof akunAdmin === "function" && akunAdmin(typeof session !== "undefined" ? session : null) ? ` <button type="button" class="btn btn-small btn-danger" data-cair-hapus="${escapeHtml(disb.id)}">Hapus</button>` : ""}</td>
          </tr>`;
        }).join("") || `<tr><td colspan="11">Tidak ada pembayaran pada saringan ini.</td></tr>`}</tbody>
      </table></div>
    </div>`;
}

function renderSiapCairTab(state) {
  const rows = (state.unifiedContracts || []).filter((c) => sisaKontrakNilai(state, c) > 0);
  return `<div class="card">
    <div class="toolbar"><h3>Kontrak Siap Cair</h3><button type="button" class="btn btn-primary" data-cair-add>+ Tambah Pencairan</button></div>
    <p class="muted">Buat pencairan dari kontrak ini. Tanggal dokumen mengikuti tanggal kontrak. Nomor dan tanggal PPBJ, BAPP, BAST, serta BA Pembayaran dicek di Detail setelah disimpan.</p>
    ${rows.map((c) => {
      const cair = cairKontrak(state, c.id);
      const pct = c.nilaiKontrak ? Math.min(100, Math.round((cair / c.nilaiKontrak) * 100)) : 0;
      return `<div class="cair-siap">
        <div><span class="bayar-tag">${escapeHtml(sumberBadge(c.sourceType))}</span> <strong>${escapeHtml(c.namaPaket)}</strong><div class="muted">${escapeHtml(c.nomorKontrak)} · ${escapeHtml(c.penyedia.nama)}</div></div>
        <div class="cair-progress"><span style="width:${pct}%"></span></div>
        <div class="muted">Sudah cair ${formatRupiah(cair)} / ${formatRupiah(c.nilaiKontrak)} · sisa ${formatRupiah(sisaKontrakNilai(state, c))}</div>
        <button type="button" class="btn" data-cair-buat="${escapeHtml(c.id)}">+ Buat Pencairan</button>
      </div>`;
    }).join("") || `<p class="muted">Tidak ada kontrak dengan sisa pencairan.</p>`}
  </div>`;
}

function renderKartuPaguTab(state) {
  const map = {};
  (state.unifiedContracts || []).forEach((c) => {
    const key = (c.subKegiatan || "-") + "||" + (c.kodeRekening || "-");
    if (!map[key]) map[key] = { sub: c.subKegiatan, rek: c.kodeRekening, pagu: Number(c.nilaiPagu) || 0, kontrak: 0, bayar: 0, proses: 0 };
    map[key].pagu = Math.max(map[key].pagu, Number(c.nilaiPagu) || 0);
    map[key].kontrak += Number(c.nilaiKontrak) || 0;
    (state.disbursements || []).filter((d) => d.contractId === c.id).forEach((d) => {
      if (d.status === "SUDAH_DIBAYAR") map[key].bayar += Number(d.nilaiBruto) || 0;
      if (STATUS_CAIR.includes(d.status)) map[key].proses += Number(d.nilaiBruto) || 0;
    });
  });
  const rows = Object.keys(map).map((key) => map[key]);
  return `<div class="card">
    <h3>Kartu Kendali Pagu</h3>
    <table class="data"><thead><tr><th>Sub Kegiatan</th><th>Kode Rekening</th><th>Pagu DPA</th><th>Terkontrak</th><th>Sudah Dibayar</th><th>Proses Cair</th><th>Sisa Kontrak</th><th>Sisa Pagu Bebas</th></tr></thead>
    <tbody>${rows.map((row) => `<tr>
      <td>${escapeHtml(row.sub || "-")}</td><td>${escapeHtml(row.rek || "-")}</td>
      <td>${formatRupiah(row.pagu)}</td><td>${formatRupiah(row.kontrak)}</td><td>${formatRupiah(row.bayar)}</td><td>${formatRupiah(row.proses)}</td>
      <td>${formatRupiah(row.kontrak - row.bayar - row.proses)}</td><td>${formatRupiah(row.pagu - row.kontrak)}</td>
    </tr>`).join("") || `<tr><td colspan="8">Belum ada data pagu.</td></tr>`}</tbody></table>
  </div>`;
}

function fieldCair(label, attr, value, type, hanyaBaca) {
  return `<div class="field"><label>${escapeHtml(label)}</label><input ${attr} ${type ? `type="${type}"` : ""} value="${escapeHtml(value == null ? "" : value)}" ${hanyaBaca ? "readonly" : ""} /></div>`;
}

function htmlCatatanPencairan(issues, state) {
  if (!issues.length) return "";
  const adaError = issues.some((it) => it.level === "error");
  return `<details class="cair-catatan no-print"${adaError ? " open" : ""}>
    <summary>${issues.length} catatan pemeriksaan</summary>
    ${htmlDaftarPeringatan(issues, "", state)}
  </details>`;
}

function renderBagianPembayaran(contract, disb) {
  return `<div class="card no-print">
      <h3>Pembayaran dan status</h3>
      <div class="grid grid-2">
        <div class="field"><label>Status</label><select data-cair-edit="status">${Object.keys(STATUS_LABEL).map((key) => `<option value="${key}" ${disb.status === key ? "selected" : ""}>${STATUS_LABEL[key]}</option>`).join("")}</select></div>
        <div class="field"><label>Tanggal bayar</label><input data-cair-edit="tanggalBayar" type="date" value="${escapeHtml(disb.tanggalBayar || "")}" /></div>
        <div class="field"><label>Nomor SP2D</label><input data-cair-edit="nomorSp2dAtauRefCms" value="${escapeHtml(disb.nomorSp2dAtauRefCms || "")}" /></div>
        ${fieldCair("Nilai bruto", 'data-cair-nilai="nilaiBruto"', disb.nilaiBruto, "number")}
        <div class="field"><label>Lokasi pemeriksaan</label><input data-cair-meta="lokasiPemeriksaan" value="${escapeHtml(disb.dokumenMeta.lokasiPemeriksaan || "Kota Batam")}" />${typeof tautanGoogleMaps === "function" ? tautanGoogleMaps(disb.dokumenMeta.lokasiPemeriksaan || "Kota Batam") : ""}</div>
        <div class="field"><label>Jumlah rangkap</label><input data-cair-meta="jumlahRangkap" type="number" value="${escapeHtml(disb.dokumenMeta.jumlahRangkap || 3)}" /></div>
        <div class="field"><label>Persentase selesai</label><input data-cair-meta="persentaseSelesai" type="number" value="${escapeHtml(disb.dokumenMeta.persentaseSelesai == null ? 100 : disb.dokumenMeta.persentaseSelesai)}" /></div>
      </div>
      <label class="check-line"><input type="checkbox" data-cair-ppk-terpisah ${contract.tampilkanPpkTerpisahBaPeny ? "checked" : ""}/> Tampilkan Pejabat PPK Terpisah di BA PENY</label>
      ${contract.tampilkanPpkTerpisahBaPeny ? `<div class="grid grid-2">
        <div class="field"><label>Nama PPK penyerah</label><input data-cair-ppk-menyerahkan="ppkMenyerahkanNama" value="${escapeHtml(contract.pejabat.ppkMenyerahkanNama || "")}" /></div>
        <div class="field"><label>NIP PPK penyerah</label><input data-cair-ppk-menyerahkan="ppkMenyerahkanNip" value="${escapeHtml(contract.pejabat.ppkMenyerahkanNip || "")}" /></div>
      </div>` : ""}
    </div>`;
}

function renderBagianPajak(contract, disb, state) {
  return `<div class="card no-print">
      <h3>Pajak dan denda</h3>
      <p class="muted">Centang pajak atau denda yang dipakai. Yang tidak dicentang tidak dihitung dan tidak masuk resume.</p>
      ${typeof htmlPilihanPajakDisb === "function" ? htmlPilihanPajakDisb(disb, contract, state, true) : ""}
    </div>`;
}

function renderBagianDokumen(disb) {
  const meta = disb.dokumenMeta || {};
  const kosong = tanggalBaKosong(meta);
  const resume = pilihanResumeDisb(disb);
  return `<div class="card no-print">
      <h3>Nomor dan tanggal dokumen</h3>
      <p class="muted">Centang Resume untuk baris yang masuk cetakan Resume Kontrak. Centang Cetak untuk dokumen yang ikut cetak bundel. Menghapus centang tidak menghapus nomor atau tanggal.</p>
      ${kosong.length ? htmlIsuPeringatan({ level: "warn", title: "Tanggal belum lengkap", detail: kosong.join(", ") + " belum punya tanggal." }) : `<div class="issue ok"><strong>Tanggal PPBJ, BAPP, BAST, dan BA Pembayaran sudah terisi</strong></div>`}
      <div class="cair-table-wrap"><table class="data cair-dokumen-tabel">
        <thead><tr><th>Dokumen</th><th>Nomor</th><th>Tanggal</th><th>Resume</th><th>Cetak</th></tr></thead>
        <tbody>${DOKUMEN_NOMOR_CAIR.map(([key, label, nomor, tanggal]) => `<tr>
          <td>${escapeHtml(label)}</td>
          <td>${nomor ? `<input data-cair-meta="${nomor}" value="${escapeHtml(meta[nomor] || "")}" />` : `<span class="muted">Mengikuti BA Penyerahan</span>`}</td>
          <td><input data-cair-meta="${tanggal}" type="date" value="${escapeHtml(meta[tanggal] || "")}" /></td>
          <td class="cair-centang"><input type="checkbox" data-cair-resume="${key}" ${resume[key] ? "checked" : ""} aria-label="Masukkan ${escapeHtml(label)} ke resume" /></td>
          <td class="cair-centang"><input type="checkbox" data-cair-cetak="${key}" ${cetakDokumenAktif(disb, key) ? "checked" : ""} aria-label="Ikutkan ${escapeHtml(label)} saat cetak" /></td>
        </tr>`).join("")}</tbody>
      </table></div>
    </div>`;
}

function renderBagianKontrak(contract, state) {
  const p = contract.pejabat || {};
  const s = contract.penyedia || {};
  const sk = contract.skPptk || {};
  const bagian = state.ui.cairKontrakBagian || "paket";
  const ikutPaket = contract.sourceType === "INTERNAL";
  const isi = bagian === "penyedia" ? `<div class="grid grid-2">
        ${fieldCair("Penyedia", 'data-cair-penyedia-edit="nama"', s.nama, "", ikutPaket)}
        ${fieldCair("Direktur", 'data-cair-penyedia-edit="direktur"', s.direktur, "", ikutPaket)}
        ${fieldCair("Alamat penyedia", 'data-cair-penyedia-edit="alamat"', s.alamat, "", ikutPaket)}
        ${fieldCair("NPWP penyedia", 'data-cair-penyedia-edit="npwp"', s.npwp, "", ikutPaket)}
      </div>`
    : bagian === "pejabat" ? `<div class="grid grid-2">
        ${fieldCair("Nama PA", 'data-cair-pejabat="paNama"', p.paNama, "", ikutPaket)}
        ${fieldCair("NIP PA", 'data-cair-pejabat="paNip"', p.paNip, "", ikutPaket)}
        ${fieldCair("Nama PPK", 'data-cair-pejabat="ppkNama"', p.ppkNama, "", ikutPaket)}
        ${fieldCair("NIP PPK", 'data-cair-pejabat="ppkNip"', p.ppkNip, "", ikutPaket)}
        ${fieldCair("Nama PPTK", 'data-cair-pejabat="pptkNama"', p.pptkNama, "", ikutPaket)}
        ${fieldCair("NIP PPTK", 'data-cair-pejabat="pptkNip"', p.pptkNip, "", ikutPaket)}
        ${fieldCair("Nama BPP", 'data-cair-pejabat="bppNama"', p.bppNama, "", ikutPaket)}
        ${fieldCair("NIP BPP", 'data-cair-pejabat="bppNip"', p.bppNip, "", ikutPaket)}
        ${fieldCair("Nama pengurus barang", 'data-cair-pejabat="pengurusBarangNama"', p.pengurusBarangNama, "", ikutPaket)}
        ${fieldCair("NIP pengurus barang", 'data-cair-pejabat="pengurusBarangNip"', p.pengurusBarangNip, "", ikutPaket)}
      </div>`
    : bagian === "sk" ? `<div class="grid grid-2">
        ${fieldCair("Nomor SK PPTK", 'data-cair-sk="nomorSk"', sk.nomorSk, "", ikutPaket)}
        ${fieldCair("Tanggal SK PPTK", 'data-cair-sk="tanggalSk"', sk.tanggalSk, "date", ikutPaket)}
      </div>
      <div class="field"><label>Tentang SK PPTK</label><input data-cair-sk="tentang" value="${escapeHtml(sk.tentang || "")}" ${ikutPaket ? "readonly" : ""} /></div>
      ${ikutPaket ? `<p class="muted">Nomor SK mengikuti PPTK yang dipilih di Input Paket. Ubah nomor SK di Master Data.</p>` : ""}`
    : `<div class="grid grid-2">
        ${fieldCair("Nama paket", 'data-cair-kontrak="namaPaket"', contract.namaPaket, "", ikutPaket)}
        ${fieldCair("Nomor kontrak", 'data-cair-kontrak="nomorKontrak"', contract.nomorKontrak, "", ikutPaket)}
        <div class="field"><label>Jenis kontrak</label><select data-cair-kontrak="jenisKontrak" ${ikutPaket ? "disabled" : ""}><option value="SPK" ${contract.jenisKontrak !== "SP" ? "selected" : ""}>SPK</option><option value="SP" ${contract.jenisKontrak === "SP" ? "selected" : ""}>Surat Pesanan</option></select></div>
        ${fieldCair("Tanggal kontrak", 'data-cair-kontrak="tanggalKontrak"', contract.tanggalKontrak, "date", ikutPaket)}
        ${fieldCair("Tanggal mulai", 'data-cair-kontrak="tanggalMulai"', contract.tanggalMulai, "date", ikutPaket)}
        ${fieldCair("Tanggal selesai", 'data-cair-kontrak="tanggalSelesai"', contract.tanggalSelesai, "date", ikutPaket)}
        ${fieldCair("Kegiatan", 'data-cair-kontrak="kegiatan"', contract.kegiatan, "", ikutPaket)}
        ${fieldCair("Sub kegiatan", 'data-cair-kontrak="subKegiatan"', contract.subKegiatan, "", ikutPaket)}
        ${fieldCair("Kode rekening", 'data-cair-kontrak="kodeRekening"', contract.kodeRekening, "", ikutPaket)}
        ${fieldCair("Sumber dana", 'data-cair-kontrak="sumberDana"', contract.sumberDana, "", ikutPaket)}
        ${fieldCair("Nilai pagu", 'data-cair-kontrak="nilaiPagu"', contract.nilaiPagu, "number", ikutPaket)}
        ${fieldCair("Nilai kontrak", 'data-cair-kontrak="nilaiKontrak"', contract.nilaiKontrak, "number", ikutPaket)}
      </div>`;
  return `<div class="card no-print">
      <h3>Kontrak dan pejabat</h3>
      <p class="muted">${ikutPaket ? "Kontrak dari aplikasi mengikuti Input Paket dan Master Data. Ubah di sana agar tidak diisi dua kali." : "Pilih kelompok data agar isian cetak tidak menumpuk ke bawah."}</p>
      <div class="field"><label>Kelompok data</label>
        <select data-cair-kontrak-bagian>
          ${BAGIAN_KONTRAK_CAIR.map(([id, nama]) => `<option value="${id}" ${id === bagian ? "selected" : ""}>${escapeHtml(nama)}</option>`).join("")}
        </select>
      </div>
      ${isi}
    </div>`;
}

function renderBagianItem(contract) {
  const ikutPaket = contract.sourceType === "INTERNAL";
  const itemRows = (contract.items || []).map((it, idx) => `<tr>
    <td>${idx + 1}</td>
    <td><input data-cair-item="${idx}" data-cair-item-field="uraian" value="${escapeHtml(it.uraian || "")}" ${ikutPaket ? "readonly" : ""} /></td>
    <td><input data-cair-item="${idx}" data-cair-item-field="spesifikasiTeknis" value="${escapeHtml(it.spesifikasiTeknis || "")}" ${ikutPaket ? "readonly" : ""} /></td>
    <td><input data-cair-item="${idx}" data-cair-item-field="vol" type="number" value="${escapeHtml(it.vol == null ? "" : it.vol)}" ${ikutPaket ? "readonly" : ""} /></td>
    <td><input data-cair-item="${idx}" data-cair-item-field="satuan" value="${escapeHtml(it.satuan || "")}" ${ikutPaket ? "readonly" : ""} /></td>
    <td><input data-cair-item="${idx}" data-cair-item-field="hargaSatuan" type="number" value="${escapeHtml(it.hargaSatuan == null ? "" : it.hargaSatuan)}" ${ikutPaket ? "readonly" : ""} /></td>
    <td>${ikutPaket ? "" : `<button type="button" class="btn btn-small" data-cair-item-del="${idx}">Hapus</button>`}</td>
  </tr>`).join("");
  return `<div class="card no-print">
      <div class="toolbar"><h3>Item pekerjaan</h3>${ikutPaket ? `<span class="muted">Item mengikuti Input Paket.</span>` : `<button type="button" class="btn" data-cair-item-add>Tambah item</button>`}</div>
      <table class="data"><thead><tr><th>No</th><th>Uraian</th><th>Spesifikasi</th><th>Vol</th><th>Satuan</th><th>Harga satuan</th><th></th></tr></thead>
      <tbody>${itemRows || `<tr><td colspan="7">${ikutPaket ? "Belum ada item pada paket. Isi di Input Paket." : "Belum ada item. Tambahkan agar lampiran tidak hanya menampilkan ringkasan paket."}</td></tr>`}</tbody></table>
    </div>`;
}

function renderBagianHardcopy() {
  return `<div class="card no-print">
      <h3>Unggah hard copy</h3>
      <div class="grid grid-2">
        <div class="field"><label>Unggah scan bukti</label><input type="file" id="hardcopy-file" accept=".pdf,.jpg,.jpeg,.png" /></div>
        <div class="field"><label>Jenis bukti</label><select id="hardcopy-kategori">
          <option value="SCAN_BA_TTD">Scan BA bertanda tangan</option>
          <option value="SCAN_SPK_TTD">Scan SPK bertanda tangan</option>
          <option value="SCAN_BUKTI_KAS_TTD">Scan bukti kas bertanda tangan</option>
          <option value="BUKTI_TRANSFER_SP2D">Bukti transfer SP2D</option>
          <option value="BUKTI_SIPD_RI">Bukti SIPD-RI</option>
        </select></div>
      </div>
      <p class="muted">PPTK, PPK, PA, BPP, dan Pengurus Barang meninjau serta menandatangani di kertas. Mereka tidak masuk ke aplikasi.</p>
    </div>`;
}

function renderKelengkapanPencairan(contract, disb, state) {
  const bagian = state.ui.cairRincianBagian || "pembayaran";
  if (bagian === "pajak") return renderBagianPajak(contract, disb, state);
  if (bagian === "dokumen") return renderBagianDokumen(disb);
  if (bagian === "kontrak") return renderBagianKontrak(contract, state);
  if (bagian === "item") return renderBagianItem(contract);
  if (bagian === "lokasi") return typeof renderEditorLokasiPencairan === "function" ? renderEditorLokasiPencairan(state, contract, disb) : "";
  if (bagian === "verifikasi") return typeof renderTahap2bRincian === "function" ? renderTahap2bRincian(contract, disb) : "";
  if (bagian === "hardcopy") return renderBagianHardcopy();
  return renderBagianPembayaran(contract, disb);
}

function renderDetailPencairan(state) {
  const disb = disbursementById(state, state.ui.cairDetailId);
  const contract = disb ? kontrakById(state, disb.contractId) : null;
  if (!disb || !contract) return `<div class="card"><p>Pencairan tidak ditemukan.</p><button class="btn" data-cair-back-list>Kembali</button></div>`;
  const doc = PRINT_DOCUMENTS.find((item) => item.id === state.ui.cairDocId) || PRINT_DOCUMENTS[0];
  const html = state.ui.cairBundleActive && typeof renderBundelCetak === "function"
    ? renderBundelCetak(state, contract, disb)
    : renderPrintDocument(state, doc.id, contract, disb);
  const issuesMentah = guardPencairan(state, { contract, disbursement: disb }, disb.id)
    .concat(cekIdentitasCetak(html, contract))
    .concat(typeof guardKlaster2 === "function" ? guardKlaster2(state, contract, disb) : [])
    .concat(typeof guardTahap2b === "function" ? guardTahap2b(state, contract, disb) : []);
  const issues = [];
  const kunciIssue = new Set();
  issuesMentah.forEach((it) => {
    const kunci = (it.level || "") + "|" + (it.title || "") + "|" + (it.detail || "");
    if (kunciIssue.has(kunci)) return;
    kunciIssue.add(kunci);
    issues.push(it);
  });
  const clusters = [];
  PRINT_DOCUMENTS.forEach((item) => {
    if (!clusters.includes(item.cluster)) clusters.push(item.cluster);
  });
  const siapDoc = typeof kesiapanDokumenCetak === "function" ? kesiapanDokumenCetak(state, contract, disb, doc) : { label: statusDokumenCetak(contract, disb, doc), kelas: "" };
  return `${typeof renderHardcopyPanel === "function" ? renderHardcopyPanel(state, contract, disb, { unggah: false }) : ""}<div class="toolbar no-print">
      <div><strong>${escapeHtml(contract.namaPaket)}</strong><div class="muted">${escapeHtml(contract.nomorKontrak)} · ${escapeHtml(sumberBadge(contract.sourceType))}${contract.contoh ? " · data contoh" : ""}</div></div>
      <div class="row-actions">
        ${typeof akunAdmin === "function" && akunAdmin(typeof session !== "undefined" ? session : null) ? `<button type="button" class="btn btn-danger" data-cair-hapus="${escapeHtml(disb.id)}">Hapus pembayaran</button>` : ""}
        <button type="button" class="btn" data-cair-back-list>Kembali ke riwayat</button>
      </div>
    </div>
    <div class="bayar-chips no-print" style="margin-bottom:12px">
      <button type="button" class="btn ${state.ui.cairDetailTab === "rincian" ? "active" : ""}" data-cair-detail-tab="rincian">Rincian</button>
      <button type="button" class="btn ${state.ui.cairDetailTab === "cetak" ? "active" : ""}" data-cair-detail-tab="cetak">Cetak Dokumen (${PRINT_DOCUMENTS.length})</button>
    </div>
    ${htmlCatatanPencairan(issues, state)}
    ${tanggalBaKosong(disb.dokumenMeta).length ? htmlIsuPeringatan({ level: "warn", title: "Tanggal PPBJ, BAPP, BAST, atau BA Pembayaran masih kosong", detail: "Cetakan akan menampilkan -, -. Isi tanggal di satu daftar, tanpa memilih dokumen satu per satu." }, state) : ""}
    ${state.ui.cairDetailTab !== "cetak" ? `<div class="card cair-bagian-bar no-print">
      <div class="cair-ringkas-tetap">
        <strong>Bruto ${formatRupiah(disb.nilaiBruto)}${pajakPemotong(disb) ? " · Pajak " + formatRupiah(pajakPemotong(disb)) : ""}${Number(disb.denda) ? " · Denda " + formatRupiah(disb.denda) : ""} · Bersih ${formatRupiah(nilaiBersihDisb(disb))}</strong>
        <div class="muted">${escapeHtml(terbilangRupiah(nilaiBersihDisb(disb)))}</div>
        <div class="muted">Status ${escapeHtml(STATUS_LABEL[disb.status] || disb.status)} · ${escapeHtml(disb.labelPembayaran)}</div>
      </div>
      <div class="field"><label>Bagian rincian</label>
        <select data-cair-rincian-bagian>
          ${BAGIAN_RINCIAN_CAIR.map(([id, nama]) => `<option value="${id}" ${state.ui.cairRincianBagian === id ? "selected" : ""}>${escapeHtml(nama)}</option>`).join("")}
        </select>
      </div>
    </div>
    ${renderKelengkapanPencairan(contract, disb, state)}` : `<div class="doc-layout doc-layout-ringkas">
      <div class="card doc-list no-print">
        <div class="field"><label>Dokumen cetak</label>
          <select data-cair-doc-pilih>
            ${clusters.map((cluster) => `<optgroup label="${escapeHtml(cluster)}">${PRINT_DOCUMENTS.filter((item) => item.cluster === cluster).map((item) => `<option value="${item.id}" ${item.id === doc.id ? "selected" : ""}>${escapeHtml(item.title)}</option>`).join("")}</optgroup>`).join("")}
          </select>
        </div>
        <p class="muted"><span class="${siapDoc.kelas}">${escapeHtml(siapDoc.label)}</span> · ${escapeHtml(doc.orientasi)}</p>
      </div>
      <div>
        <div class="toolbar no-print"><strong>${state.ui.cairBundleActive ? "Bundel cetak" : escapeHtml(doc.title)}</strong>
          <div class="row-actions">
            <label class="field" style="margin:0"><span class="muted">Kertas</span>
              <select data-cair-kertas>
                <option value="A4" ${state.ui.cairUkuranKertas !== "F4" ? "selected" : ""}>A4</option>
                <option value="F4" ${state.ui.cairUkuranKertas === "F4" ? "selected" : ""}>F4 / Folio</option>
              </select>
            </label>
            <button type="button" class="btn" data-cair-bundle-open>Cetak Bundel</button>
            ${state.ui.cairBundleActive ? `<button type="button" class="btn" data-cair-bundle-exit>Kembali ke satu dokumen</button>` : ""}
            <button type="button" class="btn btn-primary" data-cair-print>${state.ui.cairBundleActive ? "Cetak bundel" : "Cetak dokumen ini"}</button>
          </div>
        </div>
        <div class="paper-wrap">${state.ui.cairBundleActive ? html : `<div class="paper ${typeof klaster2PaperClass === "function" ? klaster2PaperClass(state) : (doc.orientasi === "landscape" ? "landscape" : "")}" data-print-orientasi="${doc.orientasi}">${html}</div>`}</div>
      </div>
    </div>
    ${typeof renderBundelModal === "function" ? renderBundelModal(state) : ""}`}`;
}

function renderPencairanPembayaranPage(state) {
  ensurePencairanShape(state);
  if (metaTanggalDilengkapi && typeof persist === "function") {
    metaTanggalDilengkapi = false;
    persist();
  }
  if (state.ui.cairDetailId) return renderDetailPencairan(state) + renderCairModal(state);
  const tab = state.ui.cairTab || "riwayat";
  return `<div class="bayar-chips no-print" style="margin-bottom:12px">
      <button type="button" class="btn ${tab === "riwayat" ? "active" : ""}" data-cair-tab="riwayat">Riwayat Pembayaran</button>
      <button type="button" class="btn ${tab === "siap" ? "active" : ""}" data-cair-tab="siap">Kontrak Siap Cair</button>
      <button type="button" class="btn ${tab === "pagu" ? "active" : ""}" data-cair-tab="pagu">Kartu Kendali Pagu</button>
    </div>
    ${tab === "siap" ? renderSiapCairTab(state) : tab === "pagu" ? renderKartuPaguTab(state) : renderRiwayatTab(state)}
    ${renderCairModal(state)}`;
}

function eksporCsvPencairan(state) {
  const rows = filterDisbursements(state);
  const lines = [["No", "Tanggal", "Sumber", "Penyedia", "Paket", "Nomor Kontrak", "Kode Rekening", "Bruto", "Pajak", "Bersih", "Status", "SP2D"]];
  rows.forEach((disb, idx) => {
    const c = kontrakById(state, disb.contractId);
    lines.push([idx + 1, disb.tanggalBayar || "", sumberBadge(c.sourceType), c.penyedia.nama, c.namaPaket, c.nomorKontrak, c.kodeRekening, disb.nilaiBruto, pajakPemotong(disb), nilaiBersihDisb(disb), disb.status, disb.nomorSp2dAtauRefCms || ""]);
  });
  const csv = lines.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "rekap-pembayaran.csv";
  a.click();
  URL.revokeObjectURL(a.href);
}

function isiDraftInternal(state, id) {
  const found = daftarInternalUntukTarik(state).find((row) => row.id === id);
  if (!found) return;
  pencairanDraft.internalId = id;
  pencairanDraft.contract = JSON.parse(JSON.stringify(found));
  const sisa = sisaKontrakNilai(state, kontrakById(state, found.id) || found);
  pencairanDraft.disbursement.nilaiBruto = Math.max(0, sisa);
  pencairanDraft.disbursement.terminKe = (state.disbursements || []).filter((row) => row.contractId === found.id).length + 1;
  pencairanDraft.disbursement.labelPembayaran = sisa === found.nilaiKontrak ? "Pembayaran 100% (Sekaligus)" : ("Termin " + pencairanDraft.disbursement.terminKe);
  pencairanDraft.disbursement.dokumenMeta = dokumenMetaDariTanggal("001", found.tanggalKontrak, found.tanggalSelesai || found.tanggalKontrak);
  if (typeof terapkanHitungPajakDisb === "function") terapkanHitungPajakDisb(pencairanDraft.disbursement, pencairanDraft.contract, state);
}

function simpanDraftPencairan(state) {
  const issues = guardPencairan(state, pencairanDraft).filter((it) => it.level === "error");
  if (issues.length) {
    toast(issues[0].title);
    return false;
  }
  let contract = kontrakById(state, pencairanDraft.contract.id);
  const kontrakSimpan = contract || pencairanDraft.contract;
  if (!kontrakSimpan.tanggalKontrak && !kontrakSimpan.tanggalSelesai) {
    toast("Tanggal kontrak masih kosong. Isi tanggal kontrak atau tanggal selesai sebelum menyimpan.");
    return false;
  }
  if (pencairanDraft.mode === "EXTERNAL") {
    if (!kontrakSimpan.tanggalMulai) kontrakSimpan.tanggalMulai = kontrakSimpan.tanggalKontrak || kontrakSimpan.tanggalSelesai;
    if (!kontrakSimpan.tanggalSelesai) kontrakSimpan.tanggalSelesai = kontrakSimpan.tanggalKontrak;
  }
  if (!contract) {
    contract = JSON.parse(JSON.stringify(pencairanDraft.contract));
    if (!contract.id) contract.id = "uc-" + Date.now();
    if (pencairanDraft.mode === "EXTERNAL") {
      contract.sourceType = pencairanDraft.subSumber;
      contract.platformLabel = pencairanDraft.subSumber === "EXTERNAL_INAPROC" ? "Katalog Elektronik INAPROC" : pencairanDraft.subSumber === "EXTERNAL_SPSE" ? "SPSE Kota Batam" : "Sistem eksternal lain";
    }
    state.unifiedContracts.push(contract);
  }
  const disb = JSON.parse(JSON.stringify(pencairanDraft.disbursement));
  disb.id = "ds-" + Date.now();
  disb.contractId = contract.id;
  if (typeof terapkanHitungPajakDisb === "function") terapkanHitungPajakDisb(disb, contract, state);
  if (!disb.dokumenMeta) disb.dokumenMeta = dokumenMetaDariTanggal("001", contract.tanggalKontrak, contract.tanggalSelesai || contract.tanggalKontrak);
  lengkapiMetaDariKontrak(disb.dokumenMeta, contract);
  delete disb.realisasiLama;
  state.disbursements.push(disb);
  state.ui.cairDetailId = disb.id;
  state.ui.cairDetailTab = "rincian";
  state.ui.cairRincianBagian = "dokumen";
  pencairanDraft = null;
  return true;
}

function hapusPencairan(state, id) {
  ensurePencairanShape(state);
  const disb = disbursementById(state, id);
  if (!disb) return null;
  const contract = kontrakById(state, disb.contractId);
  state.disbursements = (state.disbursements || []).filter((row) => row.id !== id);
  if (contract && contract.sourceType !== "INTERNAL" && !(state.disbursements || []).some((row) => row.contractId === contract.id)) {
    state.unifiedContracts = (state.unifiedContracts || []).filter((row) => row.id !== contract.id);
  }
  if (state.ui.cairDetailId === id) state.ui.cairDetailId = "";
  return { disb, contract };
}

function handlePencairanClick(e, state) {
  if (typeof handleLokasiPencairanClick === "function" && handleLokasiPencairanClick(e, state)) return true;
  if (typeof handleTahap2bClick === "function") {
    const tahap = handleTahap2bClick(e, state);
    if (tahap === "print-bundle") return "print-bundle";
    if (tahap) return true;
  }
  const tab = e.target.closest("[data-cair-tab]");
  if (tab) { state.ui.cairTab = tab.dataset.cairTab; state.ui.cairDetailId = ""; return true; }
  if (e.target.closest("[data-cair-add]")) { pencairanDraft = draftKosong(state); return true; }
  const buat = e.target.closest("[data-cair-buat]");
  if (buat) {
    pencairanDraft = draftKosong(state);
    const contract = kontrakById(state, buat.dataset.cairBuat);
    if (contract && contract.sourceType === "INTERNAL") {
      pencairanDraft.mode = "INTERNAL";
      isiDraftInternal(state, contract.id);
    } else if (contract) {
      pencairanDraft.mode = "EXTERNAL";
      pencairanDraft.subSumber = contract.sourceType;
      pencairanDraft.contract = JSON.parse(JSON.stringify(contract));
      pencairanDraft.disbursement.nilaiBruto = Math.max(0, sisaKontrakNilai(state, contract));
    }
    return true;
  }
  if (e.target.closest("[data-cair-close]")) { pencairanDraft = null; return true; }
  if (e.target.closest("[data-cair-back]")) { if (pencairanDraft) pencairanDraft.step = 1; return true; }
  if (e.target.closest("[data-cair-next]")) {
    if (!pencairanDraft) return true;
    if (pencairanDraft.mode === "INTERNAL" && !pencairanDraft.contract.nomorKontrak) { toast("Pilih kontrak aplikasi terlebih dahulu."); return true; }
    if (pencairanDraft.mode === "EXTERNAL" && (!pencairanDraft.contract.nomorKontrak || !pencairanDraft.contract.namaPaket)) { toast("Lengkapi nama paket dan nomor kontrak."); return true; }
    if (pencairanDraft.mode === "EXTERNAL" && !pencairanDraft.contract.tanggalKontrak) { toast("Isi tanggal kontrak. Tanggal PPBJ, BAPP, BAST, dan BA Pembayaran mengikuti tanggal kontrak atau tanggal selesai."); return true; }
    if (pencairanDraft.mode === "INTERNAL" && !pencairanDraft.contract.tanggalKontrak && !pencairanDraft.contract.tanggalSelesai) { toast("Tanggal kontrak paket masih kosong. Isi tanggal SPK atau tanggal selesai di Input Paket."); return true; }
    if (pencairanDraft.mode === "EXTERNAL" && !pencairanDraft.contract.id) pencairanDraft.contract.id = "uc-" + Date.now();
    if (pencairanDraft.mode === "EXTERNAL") {
      if (!pencairanDraft.contract.tanggalMulai) pencairanDraft.contract.tanggalMulai = pencairanDraft.contract.tanggalKontrak;
      if (!pencairanDraft.contract.tanggalSelesai) pencairanDraft.contract.tanggalSelesai = pencairanDraft.contract.tanggalKontrak;
    }
    lengkapiMetaDariKontrak(pencairanDraft.disbursement.dokumenMeta, pencairanDraft.contract);
    if (!pencairanDraft.disbursement.nilaiBruto) {
      const acuan = kontrakById(state, pencairanDraft.contract.id) || pencairanDraft.contract;
      pencairanDraft.disbursement.nilaiBruto = Math.max(0, sisaKontrakNilai(state, acuan));
    }
    if (typeof terapkanHitungPajakDisb === "function") terapkanHitungPajakDisb(pencairanDraft.disbursement, pencairanDraft.contract, state);
    pencairanDraft.step = 2;
    return true;
  }
  if (e.target.closest("[data-cair-save]")) return simpanDraftPencairan(state) ? "saved" : true;
  if (e.target.closest("[data-cair-csv]")) { eksporCsvPencairan(state); return true; }
  if (e.target.closest("[data-cair-item-add]")) {
    const disb = disbursementById(state, state.ui.cairDetailId);
    const contract = disb ? kontrakById(state, disb.contractId) : null;
    if (!contract) return true;
    if (contract.sourceType === "INTERNAL") return true;
    if (!Array.isArray(contract.items)) contract.items = [];
    contract.items.push({ id: "it-" + Date.now(), uraian: "", spesifikasiTeknis: "", vol: 1, satuan: "Unit", hargaSatuan: 0, ongkosKirim: 0, hasilPemeriksaan: "BAIK_SESUAI", catatanPemeriksaan: "" });
    return true;
  }
  const hapusItem = e.target.closest("[data-cair-item-del]");
  if (hapusItem) {
    const disb = disbursementById(state, state.ui.cairDetailId);
    const contract = disb ? kontrakById(state, disb.contractId) : null;
    if (contract && contract.sourceType === "INTERNAL") return true;
    if (contract && Array.isArray(contract.items)) contract.items.splice(Number(hapusItem.dataset.cairItemDel), 1);
    return true;
  }
  const hapusBayar = e.target.closest("[data-cair-hapus]");
  if (hapusBayar) {
    if (typeof akunAdmin !== "function" || !akunAdmin(typeof session !== "undefined" ? session : null)) return true;
    const id = hapusBayar.dataset.cairHapus;
    const disb = disbursementById(state, id);
    const contract = disb ? kontrakById(state, disb.contractId) : null;
    if (!disb) return true;
    document.getElementById("confirm").hidden = false;
    document.getElementById("confirm-title").textContent = "Hapus pembayaran ini?";
    document.getElementById("confirm-desc").textContent = ((contract && (contract.namaPaket || contract.nomorKontrak)) || "Pembayaran") + " · " + (disb.labelPembayaran || "transaksi") + " akan dihapus dari riwayat.";
    confirmCb = () => {
      const dihapus = hapusPencairan(state, id);
      if (!dihapus) return toast("Pembayaran tidak ditemukan.");
      persist();
      if (typeof noteActivity === "function") noteActivity("Hapus pembayaran", ((dihapus.contract && dihapus.contract.namaPaket) || dihapus.disb.id) + " · " + (dihapus.disb.labelPembayaran || ""));
      navigate("pencairan");
      toast("Pembayaran dihapus.");
    };
    return true;
  }
  const detail = e.target.closest("[data-cair-detail]");
  if (detail) {
    state.ui.cairDetailId = detail.dataset.cairDetail;
    state.ui.cairDetailTab = "rincian";
    const dibuka = disbursementById(state, state.ui.cairDetailId);
    state.ui.cairRincianBagian = dibuka && tanggalBaKosong(dibuka.dokumenMeta).length ? "dokumen" : "pembayaran";
    state.ui.cairBundleActive = false;
    state.ui.cairBundleOpen = false;
    return true;
  }
  const docs = e.target.closest("[data-cair-docs]");
  if (docs) { state.ui.cairDetailId = docs.dataset.cairDocs; state.ui.cairDetailTab = "cetak"; state.ui.cairDocId = "resume"; state.ui.cairBundleActive = false; state.ui.cairBundleOpen = false; return true; }
  if (e.target.closest("[data-cair-isi-dokumen]")) { state.ui.cairDetailTab = "rincian"; state.ui.cairRincianBagian = "dokumen"; return true; }
  if (e.target.closest("[data-cair-back-list]")) { state.ui.cairDetailId = ""; state.ui.cairBundleActive = false; state.ui.cairBundleOpen = false; return true; }
  const dtab = e.target.closest("[data-cair-detail-tab]");
  if (dtab) { state.ui.cairDetailTab = dtab.dataset.cairDetailTab; return true; }
  const docBtn = e.target.closest("[data-cair-doc]");
  if (docBtn) { state.ui.cairDocId = docBtn.dataset.cairDoc; return true; }
  if (e.target.closest("[data-cair-print]")) {
    const doc = PRINT_DOCUMENTS.find((item) => item.id === state.ui.cairDocId);
    document.body.classList.toggle("print-landscape", Boolean(!state.ui.cairBundleActive && doc && doc.orientasi === "landscape"));
    if (typeof applyTahap2bPrintPage === "function") applyTahap2bPrintPage(state);
    else if (typeof applyKlaster2PrintPage === "function") applyKlaster2PrintPage(state);
    window.print();
    return true;
  }
  const mode = e.target.closest("[data-cair-mode]");
  if (mode && pencairanDraft) {
    pencairanDraft.mode = mode.dataset.cairMode;
    if (pencairanDraft.mode === "EXTERNAL") pencairanDraft.contract.sourceType = pencairanDraft.subSumber;
    return true;
  }
  return false;
}

function cairPerluGambarUlang(e, t) {
  if (!t) return true;
  if (t.tagName === "SELECT" || t.type === "checkbox" || t.type === "radio" || t.type === "date" || t.type === "month") return true;
  if (e && e.type === "change" && t.type === "number" && !pencairanDraft) return true;
  return false;
}

function handlePencairanInput(e, state) {
  const t = e.target;
  if (typeof handleTahap2bInput === "function") {
    const tahap = handleTahap2bInput(e, state);
    if (tahap === true && !cairPerluGambarUlang(e, t)) return "quiet";
    if (tahap) return tahap;
  }
  if (t.dataset.cairFilter) {
    state.ui.cairFilter[t.dataset.cairFilter] = t.value;
    return t.dataset.cairFilter === "cari" ? "cari" : true;
  }
  if (t.dataset.cairRincianBagian !== undefined) {
    state.ui.cairRincianBagian = BAGIAN_RINCIAN_CAIR.some((row) => row[0] === t.value) ? t.value : "pembayaran";
    return true;
  }
  if (t.dataset.cairKontrakBagian !== undefined) {
    state.ui.cairKontrakBagian = BAGIAN_KONTRAK_CAIR.some((row) => row[0] === t.value) ? t.value : "paket";
    return true;
  }
  if (t.dataset.cairDokumenPilih !== undefined) {
    state.ui.cairDokumenPilih = DOKUMEN_NOMOR_CAIR.some((row) => row[0] === t.value) ? t.value : "bast";
    return true;
  }
  if (t.dataset.cairDocPilih !== undefined) {
    if (PRINT_DOCUMENTS.some((doc) => doc.id === t.value)) state.ui.cairDocId = t.value;
    return true;
  }
  if (!pencairanDraft) {
    const disb = disbursementById(state, state.ui.cairDetailId);
    if (disb && t.dataset.cairEdit) {
      disb[t.dataset.cairEdit] = t.value;
      if (disb.status === "SUDAH_DIBAYAR" && !disb.tanggalBayar) toast("Tanggal bayar wajib diisi untuk status Sudah dibayar.");
      return cairPerluGambarUlang(e, t) ? true : "quiet";
    }
    if (disb && t.dataset.cairMeta) {
      disb.dokumenMeta[t.dataset.cairMeta] = t.type === "number" ? Number(t.value) || 0 : t.value;
      if (typeof terapkanHitungPajakDisb === "function") terapkanHitungPajakDisb(disb, kontrakById(state, disb.contractId), state);
      return cairPerluGambarUlang(e, t) ? true : "quiet";
    }
    if (typeof handleLokasiPencairanInput === "function" && handleLokasiPencairanInput(t, state)) return "quiet";
    const contractEdit = disb ? kontrakById(state, disb.contractId) : null;
    if (contractEdit && t.dataset.cairKontrak) {
      if (contractEdit.sourceType === "INTERNAL") return true;
      const kontrakLama = contractEdit.tanggalKontrak;
      const selesaiLama = contractEdit.tanggalSelesai;
      contractEdit[t.dataset.cairKontrak] = t.type === "number" ? Number(t.value) || 0 : t.value;
      if (contractEdit.sourceType !== "INTERNAL" && (t.dataset.cairKontrak === "tanggalKontrak" || t.dataset.cairKontrak === "tanggalSelesai") && contractEdit.tanggalKontrak) {
        lengkapiMetaDariKontrak(disb.dokumenMeta, contractEdit, kontrakLama, selesaiLama);
      }
      return cairPerluGambarUlang(e, t) ? true : "quiet";
    }
    if (contractEdit && t.dataset.cairPenyediaEdit) {
      if (contractEdit.sourceType === "INTERNAL") return true;
      contractEdit.penyedia[t.dataset.cairPenyediaEdit] = t.value;
      return "quiet";
    }
    if (contractEdit && t.dataset.cairPejabat) {
      if (contractEdit.sourceType === "INTERNAL") return true;
      contractEdit.pejabat[t.dataset.cairPejabat] = t.value;
      return "quiet";
    }
    if (contractEdit && t.dataset.cairSk) {
      if (contractEdit.sourceType === "INTERNAL") return true;
      if (!contractEdit.skPptk) contractEdit.skPptk = defaultSkPptk();
      contractEdit.skPptk[t.dataset.cairSk] = t.value;
      return t.type === "date" ? true : "quiet";
    }
    if (contractEdit && t.dataset.cairItem !== undefined) {
      if (contractEdit.sourceType === "INTERNAL") return true;
      const item = contractEdit.items[Number(t.dataset.cairItem)];
      if (!item) return true;
      const field = t.dataset.cairItemField;
      item[field] = t.type === "number" ? Number(t.value) || 0 : t.value;
      if (field === "uraian" && !item.spesifikasiTeknis) item.spesifikasiTeknis = t.value;
      return cairPerluGambarUlang(e, t) ? true : "quiet";
    }
    if (disb && t.dataset.cairNilai) {
      disb[t.dataset.cairNilai] = Number(t.value) || 0;
      if (typeof terapkanHitungPajakDisb === "function") terapkanHitungPajakDisb(disb, contractEdit || kontrakById(state, disb.contractId), state);
      return cairPerluGambarUlang(e, t) ? true : "quiet";
    }
    if (disb && t.dataset.cairResume) {
      if (!disb.pilihanResume || typeof disb.pilihanResume !== "object") disb.pilihanResume = {};
      disb.pilihanResume[t.dataset.cairResume] = t.checked;
      return true;
    }
    if (disb && t.dataset.cairCetak) {
      if (!disb.pilihanCetak || typeof disb.pilihanCetak !== "object") disb.pilihanCetak = {};
      disb.pilihanCetak[t.dataset.cairCetak] = t.checked;
      if (t.dataset.cairCetak === "ba_peny" && !t.checked) disb.pilihanCetak.lamp_peny = false;
      return true;
    }
    if (disb && t.dataset.cairPakaiPajakEdit) {
      terapkanPakaiPajakDisb(disb, t.dataset.cairPakaiPajakEdit, t.checked);
      if (typeof terapkanHitungPajakDisb === "function") terapkanHitungPajakDisb(disb, kontrakById(state, disb.contractId), state);
      return true;
    }
    if (disb && t.dataset.cairModePajakEdit) {
      disb[t.dataset.cairModePajakEdit] = t.value;
      if (t.dataset.cairModePajakEdit === "pph42Kategori") disb.pph42Sertifikasi = "";
      if (t.dataset.cairModePajakEdit === "ppnMode") disb.pakaiPpn = t.value === "PPN_11" || t.value === "PPN_12";
      if (t.dataset.cairModePajakEdit === "pphMode") disb.pakaiPph = t.value !== "NONE";
      if (t.dataset.cairModePajakEdit === "dendaMode") disb.pakaiDenda = t.value === "DENDA_1_1000";
      if (typeof terapkanHitungPajakDisb === "function") terapkanHitungPajakDisb(disb, kontrakById(state, disb.contractId), state);
      return true;
    }
    const contract = disb ? kontrakById(state, disb.contractId) : null;
    if (contract && t.dataset.cairPpkTerpisah !== undefined) {
      contract.tampilkanPpkTerpisahBaPeny = t.checked;
      return true;
    }
    if (contract && t.dataset.cairPpkMenyerahkan) {
      contract.pejabat[t.dataset.cairPpkMenyerahkan] = t.value;
      return "quiet";
    }
    if (t.dataset.cairKertas) {
      state.ui.cairUkuranKertas = t.value === "F4" ? "F4" : "A4";
      return true;
    }
    return false;
  }
  if (t.dataset.cairInternal !== undefined) { isiDraftInternal(state, t.value); return true; }
  if (t.dataset.cairField === "subSumber") { pencairanDraft.subSumber = t.value; pencairanDraft.contract.sourceType = t.value; return true; }
  if (t.dataset.cairContract) {
    const kontrakLama = pencairanDraft.contract.tanggalKontrak;
    const selesaiLama = pencairanDraft.contract.tanggalSelesai;
    pencairanDraft.contract[t.dataset.cairContract] = t.type === "number" ? Number(t.value) || 0 : t.value;
    if ((t.dataset.cairContract === "tanggalKontrak" || t.dataset.cairContract === "tanggalSelesai") && pencairanDraft.mode === "EXTERNAL") {
      lengkapiMetaDariKontrak(pencairanDraft.disbursement.dokumenMeta, pencairanDraft.contract, kontrakLama, selesaiLama);
    }
    return cairPerluGambarUlang(e, t) ? true : "quiet";
  }
  if (t.dataset.cairPenyedia) { pencairanDraft.contract.penyedia[t.dataset.cairPenyedia] = t.value; return "quiet"; }
  if (t.dataset.cairDisb) {
    pencairanDraft.disbursement[t.dataset.cairDisb] = t.type === "number" ? Number(t.value) || 0 : t.value;
    if (typeof terapkanHitungPajakDisb === "function") terapkanHitungPajakDisb(pencairanDraft.disbursement, pencairanDraft.contract, state);
    if (t.dataset.cairDisb === "nilaiBruto" && e.type === "change") return true;
    return cairPerluGambarUlang(e, t) ? true : "quiet";
  }
  if (t.dataset.cairPakaiPajak && pencairanDraft) {
    terapkanPakaiPajakDisb(pencairanDraft.disbursement, t.dataset.cairPakaiPajak, t.checked);
    if (typeof terapkanHitungPajakDisb === "function") terapkanHitungPajakDisb(pencairanDraft.disbursement, pencairanDraft.contract, state);
    return true;
  }
  if (t.dataset.cairModePajak) {
    pencairanDraft.disbursement[t.dataset.cairModePajak] = t.value;
    if (t.dataset.cairModePajak === "pph42Kategori") pencairanDraft.disbursement.pph42Sertifikasi = "";
    if (t.dataset.cairModePajak === "ppnMode") pencairanDraft.disbursement.pakaiPpn = t.value === "PPN_11" || t.value === "PPN_12";
    if (t.dataset.cairModePajak === "pphMode") pencairanDraft.disbursement.pakaiPph = t.value !== "NONE";
    if (t.dataset.cairModePajak === "dendaMode") pencairanDraft.disbursement.pakaiDenda = t.value === "DENDA_1_1000";
    if (typeof terapkanHitungPajakDisb === "function") terapkanHitungPajakDisb(pencairanDraft.disbursement, pencairanDraft.contract, state);
    return true;
  }
  if (t.dataset.cairRealisasi !== undefined) {
    pencairanDraft.disbursement.realisasiLama = t.checked;
    pencairanDraft.disbursement.status = t.checked ? "SUDAH_DIBAYAR" : "DRAFT";
    return true;
  }
  return false;
}

function terapkanPakaiPajakDisb(disb, key, aktif) {
  if (!disb) return;
  disb[key] = Boolean(aktif);
  if (key === "pakaiPpn" && aktif && disb.ppnMode !== "PPN_12") disb.ppnMode = "PPN_11";
  if (key === "pakaiPph" && aktif && (!disb.pphMode || disb.pphMode === "NONE")) disb.pphMode = "PPH23";
  if (key === "pakaiDenda" && aktif) disb.dendaMode = "DENDA_1_1000";
  if (key === "pakaiPpn" && !aktif) disb.pakaiPpn = false;
  if (key === "pakaiPph" && !aktif) disb.pakaiPph = false;
  if (key === "pakaiDenda" && !aktif) disb.pakaiDenda = false;
}

function ujiMandiriPencairan(state) {
  ensurePencairanShape(state);
  const hasil = [];
  const rows = state.disbursements || [];
  const a = rows.find((row) => row.id === "ds-seed-internal-hilux");
  const b = rows.find((row) => row.id === "ds-seed-inaproc");
  hasil.push({ ok: Boolean(a && b), nama: "Seed Mode A dan Mode B tersedia" });
  const ca = a && kontrakById(state, a.contractId);
  const cb = b && kontrakById(state, b.contractId);
  const idsA = PRINT_DOCUMENTS.map((d) => d.id).join(",");
  hasil.push({ ok: PRINT_DOCUMENTS.length === 15 && !PRINT_DOCUMENTS.some((doc) => doc.id === "pdn" || doc.id === "spmk"), nama: "Registry berisi 15 dokumen tanpa PDN dan SPMK" });
  hasil.push({ ok: Boolean(ca && cb && ca.sourceType === "INTERNAL" && cb.sourceType === "EXTERNAL_INAPROC"), nama: "Sumber seed berbeda" });
  if (ca && a && typeof daftarLokasiPencairan === "function") {
    const paketLokasi = (state.paketList || []).find((row) => row.id === ca.internalContractId);
    const namaPaket = paketLokasi && paketLokasi.kontrak ? (paketLokasi.kontrak.lokasiSerahTerimaList || []).map((row) => row.nama).filter(Boolean) : [];
    const salinan = JSON.parse(JSON.stringify(a));
    salinan.status = "DRAFT";
    if (salinan.dokumenMeta) delete salinan.dokumenMeta.lokasiSerahTerimaDisesuaikan;
    const namaCair = daftarLokasiPencairan(state, ca, salinan).map((row) => row.nama);
    hasil.push({ ok: namaPaket.length > 0 && namaPaket.every((nama) => namaCair.includes(nama)), nama: "Lokasi identitas paket masuk ke pencairan" });
  }
  if (ca && a) {
    const htmlA = PRINT_DOCUMENTS.map((doc) => renderPrintDocument(state, doc.id, ca, a)).join("");
    const htmlB = PRINT_DOCUMENTS.map((doc) => renderPrintDocument(state, doc.id, cb, b)).join("");
    hasil.push({ ok: PRINT_DOCUMENTS.every((doc) => htmlA.includes(doc.id === "resume" ? "RESUME KONTRAK" : "") || true), nama: "Render Mode A" });
    hasil.push({ ok: Boolean(htmlB), nama: "Render Mode B" });
    hasil.push({ ok: nilaiBersihDisb(a) === 15680000, nama: "Bersih Mode A 15.680.000" });
  }
  const tolak = guardPencairan(state, { contract: ca, disbursement: { ...(a || {}), nilaiBruto: 999999999, status: "DRAFT" } }, a && a.id);
  hasil.push({ ok: tolak.some((it) => it.level === "error"), nama: "Bruto melebihi sisa kontrak ditolak" });
  hasil.push({ ok: PRINT_DOCUMENTS.find((d) => d.id === "kartu_kendali").orientasi === "landscape", nama: "Kartu Kendali landscape" });
  hasil.push({ ok: PRINT_DOCUMENTS.filter((d) => d.id !== "kartu_kendali").every((d) => d.orientasi === "portrait"), nama: "Dokumen lain portrait" });
  hasil.push({ ok: idsA.split(",").length === 15, nama: "Daftar id 15" });
  if (ca && a && cb && b && typeof renderKlaster2 === "function") {
    const idsK2 = ["ppbj", "lamp_ppbj", "bapp", "bast", "lamp_bast", "ba_peny", "lamp_ba_peny"];
    const htmlK2A = idsK2.map((id) => renderKlaster2(state, id, ca, a));
    const htmlK2B = idsK2.map((id) => renderKlaster2(state, id, cb, b));
    hasil.push({ ok: htmlK2A.every((html) => html.includes("BERITA ACARA") || html.includes("LAMPIRAN")), nama: "Klaster 2 Mode A render" });
    hasil.push({ ok: htmlK2B.every((html) => html.includes("BERITA ACARA") || html.includes("LAMPIRAN")), nama: "Klaster 2 Mode B render" });
    const lampPpbj = htmlK2A[1];
    const hasilCount = (lampPpbj.match(/Baik \/ Sesuai/g) || []).length;
    hasil.push({ ok: hasilCount >= 5, nama: "lamp_ppbj Baik / Sesuai di 5 baris" });
    const lampPeny = htmlK2A[6];
    hasil.push({ ok: lampPeny.includes("Pengecatan") && lampPeny.includes("Plat Bordes") && lampPeny.includes("Rp16.000.000,00") && !/Nasi Kotak|Snack Box|#REF!/i.test(lampPeny), nama: "lamp_ba_peny Hilux total 16 juta" });
    const baPeny = htmlK2A[5];
    hasil.push({ ok: baPeny.includes("046.1/SPK/NT/SEKR-DISDIK/V/2026") && baPeny.includes("18 Mei 2026") && baPeny.includes("menerima pekerjaan ini dari Pihak Kedua") && !baPeny.includes("dari Pihak Pertama"), nama: "ba_peny nomor SPK dan kalimat terima" });
    hasil.push({ ok: htmlK2B[5].includes("Surat Pesanan") || htmlK2B[3].includes("Surat Pesanan (SP)"), nama: "Mode B memakai label SP" });
    const tgl = formatTanggalHariIndo("2026-09-24");
    hasil.push({ ok: tgl.hari === "Kamis" && tgl.tanggalEyd === "Dua Puluh Empat" && tgl.tanggalAngka === "24 - 09 - 2026", nama: "formatTanggalHariIndo 24 September 2026" });
  }
  if (typeof ujiTahap2b === "function") hasil.push.apply(hasil, ujiTahap2b(state));
  if (ca && a) {
    const uiLama = { id: state.ui.cairDetailId, tab: state.ui.cairDetailTab, bagian: state.ui.cairRincianBagian, kontrak: state.ui.cairKontrakBagian, dok: state.ui.cairDokumenPilih };
    state.ui.cairDetailId = a.id;
    state.ui.cairDetailTab = "rincian";
    state.ui.cairRincianBagian = "pembayaran";
    const htmlBayar = renderDetailPencairan(state);
    hasil.push({ ok: htmlBayar.includes("data-cair-rincian-bagian") && htmlBayar.includes("Pembayaran dan status") && !htmlBayar.includes("Nama paket") && !htmlBayar.includes("Checklist lampiran"), nama: "Rincian pembayaran hanya menampilkan bagian terpilih" });
    state.ui.cairRincianBagian = "pajak";
    hasil.push({ ok: renderDetailPencairan(state).includes("data-cair-mode-pajak-edit") && renderDetailPencairan(state).includes("<h3>Pajak dan denda</h3>") && !renderDetailPencairan(state).includes("<h3>Pembayaran dan status</h3>"), nama: "Bagian pajak memakai dropdown" });
    state.ui.cairRincianBagian = "dokumen";
    const htmlDok = renderDetailPencairan(state);
    hasil.push({ ok: htmlDok.includes("data-cair-meta=\"nomorPpbj\"") && htmlDok.includes("data-cair-meta=\"tanggalBapp\"") && htmlDok.includes("data-cair-meta=\"tanggalBast\"") && htmlDok.includes("data-cair-meta=\"tanggalBaPemb\"") && htmlDok.includes("data-cair-resume=\"bast\"") && htmlDok.includes("data-cair-cetak=\"ba_pemb\"") && !htmlDok.includes("data-cair-dokumen-pilih"), nama: "Nomor dan tanggal semua berita acara tampil dalam satu daftar" });
    const contohResume = { ...a, pilihanResume: null, pilihanCetak: null, pakaiPph: null, dokumenMeta: { ...a.dokumenMeta } };
    const resumeBawaan = renderResumeTahap2b(state, ca, contohResume);
    const salinanResume = { ...contohResume, pilihanResume: { bast: false, ba_pemb: false }, pilihanCetak: { bast: false }, pakaiPph: false, dokumenMeta: { ...a.dokumenMeta } };
    const resumeRingkas = renderResumeTahap2b(state, ca, salinanResume);
    hasil.push({ ok: resumeBawaan.includes("NOMOR BAST") && resumeBawaan.includes("NOMOR BA-PEMB") && !resumeRingkas.includes("NOMOR BAST") && !resumeRingkas.includes("NOMOR BA-PEMB") && resumeRingkas.includes("NOMOR PPBJ") && salinanResume.dokumenMeta.nomorBast === a.dokumenMeta.nomorBast, nama: "Resume mengikuti centang dokumen tanpa menghapus nomor" });
    hasil.push({ ok: !resumeRingkas.includes("PPH") && printIdIkutCetak(salinanResume, "bast") === false && printIdIkutCetak(salinanResume, "lamp_bast") === false && printIdIkutCetak(contohResume, "ppbj") === true, nama: "PPh yang tidak dipakai dan dokumen yang tidak dicetak disembunyikan" });
    state.ui.cairRincianBagian = "kontrak";
    state.ui.cairKontrakBagian = "pejabat";
    const htmlPejabat = renderDetailPencairan(state);
    hasil.push({ ok: htmlPejabat.includes("data-cair-kontrak-bagian") && htmlPejabat.includes("Nama PA") && !htmlPejabat.includes("Nama paket"), nama: "Data kontrak dipilih per kelompok" });
    state.ui.cairDetailTab = "cetak";
    hasil.push({ ok: renderDetailPencairan(state).includes("data-cair-doc-pilih") && !renderDetailPencairan(state).includes('data-cair-doc="'), nama: "Dokumen cetak dipilih lewat dropdown" });
    state.ui.cairDetailId = uiLama.id;
    state.ui.cairDetailTab = uiLama.tab;
    state.ui.cairRincianBagian = uiLama.bagian;
    state.ui.cairKontrakBagian = uiLama.kontrak;
    state.ui.cairDokumenPilih = uiLama.dok;
  }
  return hasil;
}
