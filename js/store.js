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
    dendaMode: "NONE",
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

function defaultKoreksiItems() {
  return [
    { id: "it-a", kode: "a", jenisBaris: "item", jenisItem: "HS", uraian: "Pengecatan & Body Repair", spek: "Perawatan body repair sesuai spesifikasi.", satuan: "Paket", volHps: 1, hargaHps: 9000000, volPen: 1, hargaPen: 8700000, jumlahPenawaranTertulis: null, volNego: 1, hargaNego: 8600000, hsNegosiasi: 8600000, ongkir: 0, hasil: "Baik/Cukup/Sesuai" },
    { id: "it-b", kode: "b", jenisBaris: "item", jenisItem: "HS", uraian: "Stop Lamp", spek: "Penggantian stop lamp.", satuan: "Set", volHps: 1, hargaHps: 1900000, volPen: 1, hargaPen: 1800000, jumlahPenawaranTertulis: null, volNego: 1, hargaNego: 1700000, hsNegosiasi: 1700000, ongkir: 0, hasil: "Baik/Cukup/Sesuai" },
    { id: "it-c", kode: "c", jenisBaris: "item", jenisItem: "HS", uraian: "Pergantian Inner Fender (Spatbor Dalam Kiri & Kanan)", spek: "Penggantian inner fender kiri dan kanan.", satuan: "Set", volHps: 1, hargaHps: 950000, volPen: 1, hargaPen: 950000, jumlahPenawaranTertulis: null, volNego: 1, hargaNego: 900000, hsNegosiasi: 900000, ongkir: 0, hasil: "Baik/Cukup/Sesuai" },
    { id: "it-d", kode: "d", jenisBaris: "item", jenisItem: "HS", uraian: "Pergantian Tutup Air Semprot & Nozzle Wiper (Cap & Nozzle Washer)", spek: "Penggantian cap dan nozzle washer.", satuan: "Set", volHps: 1, hargaHps: 350000, volPen: 1, hargaPen: 350000, jumlahPenawaranTertulis: null, volNego: 1, hargaNego: 300000, hsNegosiasi: 300000, ongkir: 0, hasil: "Baik/Cukup/Sesuai" },
    { id: "it-e", kode: "e", jenisBaris: "item", jenisItem: "HS", uraian: "Penambahan & Pemasangan Plat Bordes Bak", spek: "Pemasangan plat bordes bak.", satuan: "Paket", volHps: 1, hargaHps: 4700000, volPen: 1, hargaPen: 4700000, jumlahPenawaranTertulis: null, volNego: 1, hargaNego: 4500000, hsNegosiasi: 4500000, ongkir: 0, hasil: "Baik/Cukup/Sesuai" }
  ];
}

function defaultKoreksiConfig() {
  return {
    jamMulai: "09.30",
    jamSelesai: "selesai",
    tempatPelaksanaan: "Kantor Dinas Pendidikan Kota Batam",
    dasarHukum: [
      "Peraturan Presiden Nomor 16 Tahun 2018 tentang Pengadaan Barang/Jasa Pemerintah beserta perubahannya",
      "Peraturan LKPP Nomor 12 Tahun 2021 tentang Pedoman Pelaksanaan Pengadaan Barang/Jasa Pemerintah Melalui Penyedia"
    ],
    jenisKontrak: "HARGA_SATUAN",
    metodePengadaan: "Pengadaan Langsung (Non-Tender)",
    opsiPajak: "NON_PKP",
    tarifPpnPersen: 11,
    tampilkanTtdPenyedia: false,
    ukuranKertas: "A4",
    orientasi: "portrait",
    fontCetak: "Times New Roman",
    tampilkanSen: false,
    totalPenawaranTertulis: 16500000
  };
}

function defaultAspekKlarifikasi() {
  return [
    { id: "asp-1", aspek: "Lingkup dan Spesifikasi", hasilKlarifikasi: "Lingkup dan spesifikasi pekerjaan sesuai dokumen pengadaan dan disepakati.", status: "SESUAI" },
    { id: "asp-2", aspek: "Jangka Waktu Pelaksanaan", hasilKlarifikasi: "Jangka waktu pelaksanaan disepakati sesuai jadwal mulai dan selesai kerja.", status: "SESUAI" },
    { id: "asp-3", aspek: "Bahan/Suku Cadang dan Standar Pengerjaan", hasilKlarifikasi: "Bahan, suku cadang, dan standar pengerjaan sesuai spesifikasi teknis.", status: "SESUAI" },
    { id: "asp-4", aspek: "Garansi/Perbaikan Cacat Mutu", hasilKlarifikasi: "Penyedia menjamin perbaikan cacat mutu sesuai ketentuan pengadaan.", status: "SESUAI" },
    { id: "asp-5", aspek: "Ketersediaan Tenaga Teknis dan Peralatan", hasilKlarifikasi: "Tenaga teknis dan peralatan tersedia untuk menyelesaikan pekerjaan.", status: "SESUAI" }
  ];
}

function defaultNegosiasiConfig() {
  return {
    jamMulaiNegosiasi: "10.00",
    jamSelesaiNegosiasi: "13.00",
    masaPelaksanaanHari: 197,
    ukuranKertas: "A4",
    orientasi: "portrait",
    fontCetak: "Times New Roman",
    aspekKlarifikasiTeknis: defaultAspekKlarifikasi()
  };
}

function defaultEvaluasiAdm() {
  return [
    { id: "adm-1", unsur: "Harga penawaran dicantumkan dalam angka dan huruf", nilaiTampil: "", adaStatus: "A", hasil: "MS", keterangan: "Sesuai" },
    { id: "adm-2", unsur: "Syarat substansial dokumen penawaran", nilaiTampil: "", adaStatus: "A", hasil: "MS", keterangan: "Sesuai" },
    { id: "adm-3", unsur: "Penandatangan surat penawaran", nilaiTampil: "", adaStatus: "A", hasil: "MS", keterangan: "Ditandatangani pejabat berwenang" },
    { id: "adm-4", unsur: "Masa berlaku penawaran", nilaiTampil: "", adaStatus: "A", hasil: "MS", keterangan: "Sesuai" },
    { id: "adm-5", unsur: "Jangka waktu pelaksanaan", nilaiTampil: "", adaStatus: "A", hasil: "MS", keterangan: "Sesuai" },
    { id: "adm-6", unsur: "Tanggal surat penawaran", nilaiTampil: "", adaStatus: "A", hasil: "MS", keterangan: "Sesuai" },
    { id: "adm-7", unsur: "Surat kuasa apabila dikuasakan", nilaiTampil: "", adaStatus: "TD", hasil: "MS", keterangan: "Ditandatangani langsung oleh Direktur/Pimpinan" }
  ];
}

function defaultEvaluasiTeknis() {
  return [
    { id: "tek-1", unsur: "Spesifikasi teknis / brosur", adaStatus: "A", hasil: "MS", keterangan: "Sesuai" },
    { id: "tek-2", unsur: "Jadwal pelaksanaan", adaStatus: "A", hasil: "MS", keterangan: "Sesuai" },
    { id: "tek-3", unsur: "Layanan purna jual", adaStatus: "A", hasil: "MS", keterangan: "Sesuai" },
    { id: "tek-4", unsur: "Tenaga teknis", adaStatus: "A", hasil: "MS", keterangan: "Sesuai" },
    { id: "tek-5", unsur: "Subkontrak", adaStatus: "TD", hasil: "MS", keterangan: "Tidak dipersyaratkan" }
  ];
}

function defaultEvaluasiKualifikasi() {
  return [
    { id: "kua-1", unsur: "Formulir Isian Kualifikasi", dokumenBukti: "Formulir isian kualifikasi", adaStatus: "A", evaluasi: "MS", pembuktian: "SAH", keterangan: "Sesuai" },
    { id: "kua-2", unsur: "Perizinan Berusaha / NIB dan KBLI sesuai", dokumenBukti: "NIB melalui OSS", adaStatus: "A", evaluasi: "MS", pembuktian: "SAH", keterangan: "NIB/OSS aktif" },
    { id: "kua-3", unsur: "Surat Pernyataan", dokumenBukti: "Surat pernyataan penyedia", adaStatus: "A", evaluasi: "MS", pembuktian: "SAH", keterangan: "Sesuai" },
    { id: "kua-4", unsur: "Pernyataan Tidak Masuk Daftar Hitam", dokumenBukti: "Surat pernyataan", adaStatus: "A", evaluasi: "MS", pembuktian: "SAH", keterangan: "Sesuai" },
    { id: "kua-5", unsur: "NPWP", dokumenBukti: "NPWP", adaStatus: "A", evaluasi: "MS", pembuktian: "SAH", keterangan: "Sesuai" },
    { id: "kua-6", unsur: "Bukti Kewajiban Pajak / SPT", dokumenBukti: "SPT tahunan", adaStatus: "A", evaluasi: "MS", pembuktian: "SAH", keterangan: "Sesuai" },
    { id: "kua-7", unsur: "Pengalaman Pekerjaan", dokumenBukti: "Kontrak atau referensi pekerjaan sejenis", adaStatus: "A", evaluasi: "MS", pembuktian: "SAH", keterangan: "Sesuai" }
  ];
}

function defaultEvaluasiConfig() {
  return {
    jamMulaiEvaluasi: "09.45",
    jamSelesaiEvaluasi: "10.00",
    metodeEvaluasi: "Sistem Gugur (Pass/Fail)",
    masaBerlakuPenawaranHari: 15,
    satuanMasaBerlakuPenawaran: "HK_KALENDER",
    menggunakanSuratKuasa: false,
    ukuranKertas: "A4",
    orientasi: "portrait",
    fontCetak: "Times New Roman",
    evaluasiAdm: defaultEvaluasiAdm(),
    evaluasiTeknis: defaultEvaluasiTeknis(),
    evaluasiKualifikasi: defaultEvaluasiKualifikasi()
  };
}

function applySuratKuasaRule(state) {
  if (!state.evaluasiBa || state.evaluasiBa.menggunakanSuratKuasa) return;
  const row = (state.evaluasiBa.evaluasiAdm || []).find((item) => item.id === "adm-7" || /surat kuasa/i.test(item.unsur || ""));
  if (!row) return;
  row.adaStatus = "TD";
  row.hasil = "MS";
  row.keterangan = "Ditandatangani langsung oleh Direktur/Pimpinan";
}

function defaultSppbjConfig() {
  return {
    lampiranSppbj: "1 (satu) berkas",
    nomorBahp: "",
    tanggalBahp: "2026-05-15",
    batasTtdSpk: "2026-05-18",
    tempatTtdSpk: "Kantor Dinas Pendidikan Kota Batam",
    jabatanPenandatanganSppbj: "PPK",
    wajibJaminanPelaksanaan: false,
    persenJaminanPelaksanaan: 5,
    masaBerlakuJaminanHari: "",
    jaminanDari80PersenHps: false,
    dasarHukumSppbj: "Peraturan Presiden Nomor 16 Tahun 2018 tentang Pengadaan Barang/Jasa Pemerintah sebagaimana telah diubah dengan Peraturan Presiden Nomor 12 Tahun 2021 beserta perubahannya dan aturan turunannya",
    tembusanSppbj: ["Pengguna Anggaran", "Pejabat Pengadaan Barang/Jasa", "Arsip"],
    ukuranKertas: "A4",
    fontCetak: "Times New Roman"
  };
}

function defaultUndanganConfig() {
  return {
    nomorUndangan: "028/UND-PP/DISDIK/V/2026",
    tanggalUndangan: "2026-05-11",
    lampiranUndangan: "1 (satu) berkas (Dokumen Pengadaan Langsung & BQ tanpa harga)",
    teleponLayananPengadaan: "(0778) 327082 / (0778) 324442",
    tampilkanLampiranJadwalGantt: false,
    ukuranKertas: "A4",
    fontCetak: "Times New Roman",
    jadwalPengadaan: [
      { id: "tahap-undang", namaTahap: "Undangan & Pengambilan Dokumen", tanggalMulai: "2026-05-11", tanggalSelesai: "2026-05-12", jamMulai: "08:00", jamSelesai: "16:00", tampilDiUndangan: false, keterangan: "Tahap internal" },
      { id: "tahap-masuk", namaTahap: "Pemasukan Dokumen Penawaran", tanggalMulai: "2026-05-13", tanggalSelesai: "2026-05-13", jamMulai: "09:00", jamSelesai: "16:00", tampilDiUndangan: true, keterangan: "" },
      { id: "tahap-evaluasi", namaTahap: "Pembukaan dan Evaluasi Dokumen Penawaran", tanggalMulai: "2026-05-14", tanggalSelesai: "2026-05-14", jamMulai: "08:00", jamSelesai: "10:00", tampilDiUndangan: true, keterangan: "" },
      { id: "tahap-nego", namaTahap: "Klarifikasi dan Negosiasi Teknis dan Harga", tanggalMulai: "2026-05-14", tanggalSelesai: "2026-05-14", jamMulai: "10:00", jamSelesai: "13:00", tampilDiUndangan: true, keterangan: "" },
      { id: "tahap-bahp", namaTahap: "Berita Acara Hasil Pengadaan Langsung", tanggalMulai: "2026-05-15", tanggalSelesai: "2026-05-15", jamMulai: "09:00", jamSelesai: "11:00", tampilDiUndangan: true, keterangan: "" },
      { id: "tahap-spk", namaTahap: "Penandatanganan Surat Perintah Kerja (SPK)", tanggalMulai: "2026-05-18", tanggalSelesai: "2026-05-18", jamMulai: "08:30", jamSelesai: "16:00", tampilDiUndangan: true, keterangan: "" }
    ]
  };
}

function defaultHpsConfig() {
  return {
    modeDokumenHps: "HPS",
    nomorHps: "",
    tanggalHps: "2026-05-11",
    batasAkhirPemasukanPenawaran: "2026-05-13",
    tampilkanCatatanKerahasiaan: true,
    tampilkanInfoSisaPagu: true,
    tampilkanLampiranSumberHps: false,
    ukuranKertas: "A4",
    fontCetak: "Times New Roman",
    sumberReferensiHps: []
  };
}

function defaultPenawaranConfig() {
  return {
    lampiranPenawaran: "1 (satu) berkas",
    kotaPenawaran: "Batam",
    masaBerlakuPenawaranHari: 15,
    satuanMasaBerlakuPenawaran: "HARI_KALENDER",
    tampilkanAreaMeterai: true,
    cetakPanduanMeterai: false,
    daftarLampiranPenawaran: [
      "Daftar Kuantitas dan Harga (RAB Penawaran)",
      "Spesifikasi teknis dan brosur",
      "Surat pernyataan kesanggupan",
      "Dokumen kualifikasi penyedia"
    ],
    ukuranKertas: "A4",
    fontCetak: "Times New Roman",
    ujiMarginKop: false,
    totalTersinkron: 16500000,
    kopPenyediaConfig: {
      tinggiRuangKopMm: 40,
      ruangKopDiSemuaHalaman: true,
      tampilkanPanduanDiPreview: true,
      labelPanduanPreview: "Ruang Kop Surat Penyedia (Kosong saat dicetak)",
      gambarKopDataUrl: null,
      modeCetakKop: "KOSONG"
    }
  };
}

function defaultHariLibur(year) {
  const y = String(year || "2026");
  if (y === "2026") return [{ tanggal: "2026-05-14", nama: "Kenaikan Yesus Kristus" }];
  return [];
}

function hurufItem(idx) {
  return String.fromCharCode(97 + (idx % 26));
}

function getDefaultState() {
  return {
    ui: { page: "dashboard", inputTab: "umum", selectedDoc1: "undangan", selectedDoc2: "resume_pencairan", selectedTerminIdx: 0, selectedPaketId: "paket-1", kontrakPicked: false, saringSisaPagu: true, pembayaranView: "hub", pembayaranFilter: "semua", pembayaranCari: "", pembayaranKontrakPicked: false, selectedDocUmum: "rekap_pembayaran", cairTab: "riwayat", cairDetailId: "", cairDocId: "resume", cairDetailTab: "rincian", cairRincianBagian: "pembayaran", cairKontrakBagian: "paket", cairDokumenPilih: "bast", cairFilter: { cari: "", sumber: "semua", status: "semua", rekening: "", bulan: "", tanggal: "" }, koreksiMode: "ringkas", negoMode: "ringkas" },
    opd: {
      pemda: "PEMERINTAH KOTA BATAM",
      namaOpd: "DINAS PENDIDIKAN",
      alamat: "Jl. Pramuka, Kelurahan Sungai Harapan, Kecamatan Sekupang, Kota Batam",
      kodePos: "29428",
      telepon: "(0778) 327082",
      faksimile: "(0778) 324442",
      website: "https://disdik.batam.go.id",
      laman: "https://disdik.batam.go.id",
      email: "disdik@batam.go.id",
      logoDataUrl: "",
      tahunAnggaran: "2026"
    },
    pejabat: {
      pa: { nama: "Nama Pengguna Anggaran", nip: "", jabatan: "Pengguna Anggaran", jabatanResmi: "Pengguna Anggaran", unitKerja: "DINAS PENDIDIKAN", alamatUnit: "Jl. Pramuka, Kelurahan Sungai Harapan, Kecamatan Sekupang, Kota Batam" },
      ppk: { nama: "Hendri Arulan, S.Pd., M.M", nip: "19670719 199103 1 009", jabatan: "Pejabat Pembuat Komitmen", jabatanResmi: "Pejabat Pembuat Komitmen", unitKerja: "DINAS PENDIDIKAN", alamatUnit: "Jl. Pramuka, Kelurahan Sungai Harapan, Kecamatan Sekupang, Kota Batam" },
      kpa: { nama: "", nip: "", jabatan: "Kuasa Pengguna Anggaran", jabatanResmi: "Kuasa Pengguna Anggaran", unitKerja: "DINAS PENDIDIKAN", alamatUnit: "Jl. Pramuka, Kelurahan Sungai Harapan, Kecamatan Sekupang, Kota Batam" },
      kabid: { nama: "", nip: "", jabatan: "Kepala Bidang", jabatanResmi: "Kepala Bidang", unitKerja: "DINAS PENDIDIKAN", alamatUnit: "Jl. Pramuka, Kelurahan Sungai Harapan, Kecamatan Sekupang, Kota Batam" },
      pptk: { nama: "Nama PPTK", nip: "", jabatan: "Pejabat Pelaksana Teknis Kegiatan" },
      pp: { nama: "Dapit Maelibi, S.T", nip: "19770809 200903 1 002", jabatan: "Pejabat Pengadaan Barang/Jasa", skNomor: "" },
      bendahara: { nama: "Nama Bendahara", nip: "", jabatan: "Bendahara Pengeluaran Pembantu" },
      pengurusBarang: { nama: "Nama Pengurus Barang", nip: "", jabatan: "Pengurus Barang Pengguna" }
    },
    rekanan: {
      nama: "CV. SUKSES BERJAYA SEJAHTERA",
      direktur: "Putri Prihantini",
      jabatan: "Direktur",
      alamat: "Jalan Hang Lekiu Kavling Sambau, Desa/Kelurahan Sambau, Kec. Nongsa, Kota Batam, Provinsi Kepulauan Riau",
      npwp: "1091 0312 1100 8916",
      statusPkp: "NON_PKP",
      bank: "Bank Contoh",
      noRek: ""
    },
    anggaran: {
      sumberDana: "APBD Kota Batam Tahun Anggaran 2026",
      kegiatan: "Pemeliharaan Barang Milik Daerah Penunjang Urusan Pemerintahan Daerah",
      subKegiatan: "Penyediaan Jasa Pemeliharaan, Biaya Pemeliharaan, Pajak dan Perizinan Kendaraan Dinas Operasional atau Lapangan",
      kodeRekening: "5.1.02.03.002.00035",
      uraianBelanja: "Belanja Pemeliharaan Alat Angkutan-Alat Angkutan Darat Bermotor-Kendaraan Dinas Bermotor Perorangan",
      pekerjaan: "",
      kodeKegiatan: "",
      kodeSubKegiatan: "",
      dpaId: "",
      pagu: 225100000,
      kodeRup: "52681155",
      noSk: "",
      tglSk: "2025-12-12"
    },
    dpa: {
      fileName: "",
      mimeType: "",
      size: 0,
      uploadedAt: "",
      catatan: "",
      selectedId: "",
      dokumen: []
    },
    kontrak: {
      mode: "SPK",
      sumberProses: "PENCATATAN_NON_TENDER",
      metodePemilihan: "Pengadaan Langsung",
      kodePaketSistem: "",
      nomorPesananSistem: "",
      nomorPencatatan: "",
      jenisPengadaan: "JASA_LAINNYA",
      jenisBelanja: "BARANG_JASA",
      namaPaket: "Belanja Perawatan Kendaraan Dinas Operasional Roda Empat (Body Repair)",
      objekPekerjaan: "Perawatan Body Repair Toyota Hilux Single Cabin",
      masaPelaksanaanHari: 197,
      lokasi: "Kota Batam, Provinsi Kepulauan Riau",
      lokasiSerahTerimaList: [{ id: "lok-1", nama: "Kantor Dinas Pendidikan Kota Batam", alamat: "Jl. Pramuka, Kelurahan Sungai Harapan, Kecamatan Sekupang, Kota Batam" }],
      tkdnPersen: 85,
      ftzBatamNote: true,
      syaratKhususSp: "Harga sudah termasuk seluruh biaya material, jasa pemasangan, dan pengiriman ke lokasi Dinas Pendidikan Kota Batam.",
      nomor: {
        undangan: "028/UND-PP/DISDIK/V/2026",
        penawaran: "0012/PNW/SIBH/V/2026",
        koreksi: "028.1/BA-KA/PP/SEKR-DISDIK/V/2026",
        evaluasi: "028.1b/BA-EP/PP/SEKR-DISDIK/V/2026",
        negosiasi: "028.2/BA-NTH/PP/SEKR-DISDIK/V/2026",
        sppbj: "046.1/SPPBJ/NT/SEKR-DISDIK/V/2026",
        spk: "046.1/SPK/NT/SEKR-DISDIK/V/2026",
        spmk: "046.1/SPMK/NT/SEKR-DISDIK/V/2026",
        tkdn: "001/TKDN/DISDIK/V/2026"
      },
      tanggal: {
        undangan: "2026-05-11",
        penawaran: "2026-05-13",
        koreksi: "2026-05-14",
        evaluasi: "2026-05-14",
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
      items: defaultKoreksiItems()
    },
    koreksi: defaultKoreksiConfig(),
    negosiasi: defaultNegosiasiConfig(),
    evaluasiBa: defaultEvaluasiConfig(),
    sppbj: defaultSppbjConfig(),
    penawaran: defaultPenawaranConfig(),
    hps: defaultHpsConfig(),
    undangan: defaultUndanganConfig(),
    kontrakCetak: defaultKontrakCetakConfig(),
    spmk: defaultSpmkConfig(),
    pdn: defaultPdnConfig(),
    hariLiburNasional: defaultHariLibur("2026"),
    pencairan: [defaultTermin(1, 16000000)],
    paketList: [],
    unifiedContracts: [],
    disbursements: [],
    pencairanSeeded: false
  };
}

function paketLabel(paket) {
  const nomor = paket && paket.kontrak && paket.kontrak.nomor ? paket.kontrak.nomor.spk : "";
  return nomor || "Nomor kontrak belum diisi";
}

function salinAnggaran(sumber) {
  const a = sumber || {};
  return {
    sumberDana: a.sumberDana || "",
    kegiatan: a.kegiatan || "",
    subKegiatan: a.subKegiatan || "",
    kodeRekening: a.kodeRekening || "",
    uraianBelanja: a.uraianBelanja || "",
    pekerjaan: a.pekerjaan || "",
    kodeKegiatan: a.kodeKegiatan || "",
    kodeSubKegiatan: a.kodeSubKegiatan || "",
    dpaId: a.dpaId || "",
    pagu: Number(a.pagu) || 0,
    kodeRup: a.kodeRup || "",
    noSk: a.noSk || "",
    tglSk: a.tglSk || "",
    konsolidasi: Boolean(a.konsolidasi),
    gabungan: bentukGabunganDpa(a.gabungan)
  };
}

function bentukGabunganDpa(list) {
  if (!Array.isArray(list)) return [];
  return list.filter(Boolean).map((row, idx) => ({
    id: String(row.id || ("gab-" + idx + "-" + (row.kodeRekening || "") + "-" + (row.pekerjaan || ""))),
    dpaId: String(row.dpaId || ""),
    subKegiatan: String(row.subKegiatan || ""),
    kodeRekening: String(row.kodeRekening || ""),
    uraianBelanja: String(row.uraianBelanja || ""),
    pekerjaan: String(row.pekerjaan || ""),
    pagu: Number(row.pagu) || 0
  })).filter((row) => row.kodeRekening);
}

function daftarGabunganAnggaran(anggaran) {
  const a = anggaran || {};
  if (!a.konsolidasi) return [];
  return bentukGabunganDpa(a.gabungan);
}

function kunciGabunganDpa(baris) {
  return [baris && baris.dpaId || "", baris && baris.kodeRekening || "", baris && baris.pekerjaan || ""].join("|");
}

function labelRekeningAnggaran(anggaran) {
  const lines = daftarGabunganAnggaran(anggaran);
  if (!lines.length) return String((anggaran && anggaran.kodeRekening) || "");
  return [...new Set(lines.map((row) => row.kodeRekening).filter(Boolean))].join(", ");
}

function labelPekerjaanAnggaran(anggaran) {
  const lines = daftarGabunganAnggaran(anggaran);
  if (!lines.length) return String((anggaran && (anggaran.pekerjaan || anggaran.uraianBelanja)) || "");
  return lines.map((row) => row.pekerjaan || row.uraianBelanja || row.kodeRekening).filter(Boolean).join("; ");
}

function sinkronAnggaranDariGabungan(state) {
  const lines = daftarGabunganAnggaran(state.anggaran);
  if (!lines.length) return;
  const pertama = lines[0];
  state.anggaran.dpaId = pertama.dpaId || state.anggaran.dpaId;
  state.anggaran.subKegiatan = pertama.subKegiatan || state.anggaran.subKegiatan;
  state.anggaran.kodeRekening = pertama.kodeRekening;
  state.anggaran.uraianBelanja = pertama.uraianBelanja || "";
  state.anggaran.pekerjaan = lines.length === 1 ? (pertama.pekerjaan || "") : labelPekerjaanAnggaran(state.anggaran);
  state.anggaran.pagu = lines.reduce((sum, row) => sum + (Number(row.pagu) || 0), 0);
}

function anggaranPaket(state, paket) {
  if (paket && paket.anggaran && typeof paket.anggaran === "object") return paket.anggaran;
  return (state && state.anggaran) || {};
}

const PERAN_PEJABAT = [
  { id: "pa", label: "Pengguna Anggaran (PA)", singkat: "PA", skJenis: "KEPUTUSAN_WALI_KOTA", jumlah: 1, unit: true },
  { id: "kpa", label: "Kuasa Pengguna Anggaran (KPA)", singkat: "KPA", skJenis: "KEPUTUSAN_WALI_KOTA", jumlah: 4, unit: true },
  { id: "ppk", label: "Pejabat Pembuat Komitmen (PPK)", singkat: "PPK", skJenis: "KEPUTUSAN_WALI_KOTA", jumlah: 4, unit: true },
  { id: "pptk", label: "Pejabat Pelaksana Teknis Kegiatan (PPTK)", singkat: "PPTK", skJenis: "KEPUTUSAN_KEPALA_DINAS", jumlah: 12, unit: false },
  { id: "pp", label: "Pejabat Pengadaan", singkat: "PP", skJenis: "KEPUTUSAN_KEPALA_DINAS", jumlah: 1, unit: false },
  { id: "kabid", label: "Kepala Bidang", singkat: "Kabid", skJenis: "KEPUTUSAN_KEPALA_DINAS", jumlah: 0, unit: true },
  { id: "bendahara", label: "Bendahara Pengeluaran Pembantu", singkat: "BPP", skJenis: "KEPUTUSAN_KEPALA_DINAS", jumlah: 1, unit: false },
  { id: "pengurusBarang", label: "Pengurus Barang", singkat: "PB", skJenis: "KEPUTUSAN_KEPALA_DINAS", jumlah: 1, unit: false }
];

function metaPejabat(peran) {
  return PERAN_PEJABAT.find((row) => row.id === peran) || { id: peran, label: peran, singkat: peran, skJenis: "KEPUTUSAN_WALI_KOTA", jumlah: 0, unit: false };
}

function orangPejabatBaru(peran, sumber) {
  const meta = metaPejabat(peran);
  const s = sumber || {};
  return {
    id: String(s.id || ("pj-" + peran + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6))),
    nama: s.nama || "",
    nip: s.nip || "",
    jabatan: s.jabatan || meta.label,
    jabatanResmi: s.jabatanResmi || s.jabatan || meta.label,
    unitKerja: s.unitKerja || "",
    alamatUnit: s.alamatUnit || "",
    skJenis: s.skJenis === "KEPUTUSAN_KEPALA_DINAS" ? "KEPUTUSAN_KEPALA_DINAS" : (s.skJenis === "KEPUTUSAN_WALI_KOTA" ? "KEPUTUSAN_WALI_KOTA" : meta.skJenis),
    skNomor: s.skNomor || "",
    skTanggal: s.skTanggal || "",
    skTentang: s.skTentang || ""
  };
}

function salinOrangPejabat(orang) {
  return orangPejabatBaru((orang && orang.peran) || "", orang || {});
}

function pilihanPejabatKosong() {
  const pilihan = {};
  PERAN_PEJABAT.forEach((row) => { pilihan[row.id] = ""; });
  return pilihan;
}

function daftarOrangPejabat(state, peran) {
  return ((state && state.daftarPejabat && state.daftarPejabat[peran]) || []).filter(Boolean);
}

function orangPejabatById(state, peran, id) {
  const daftar = daftarOrangPejabat(state, peran);
  return daftar.find((row) => row.id === id) || daftar[0] || orangPejabatBaru(peran, (state && state.pejabat && state.pejabat[peran]) || {});
}

function pastikanPilihanPejabat(state, pilihan) {
  const hasil = Object.assign(pilihanPejabatKosong(), pilihan || {});
  PERAN_PEJABAT.forEach((meta) => {
    const daftar = daftarOrangPejabat(state, meta.id);
    if (!daftar.find((row) => row.id === hasil[meta.id])) hasil[meta.id] = (daftar[0] && daftar[0].id) || "";
  });
  return hasil;
}

function labelOrangPejabat(orang, idx) {
  const nama = String((orang && orang.nama) || "").trim();
  const nip = String((orang && orang.nip) || "").trim();
  if (nama && nip) return nama + " · " + nip;
  if (nama) return nama;
  return "Pejabat " + (idx + 1) + " belum diisi";
}

function ensureDaftarPejabat(state) {
  if (!state.pejabat || typeof state.pejabat !== "object") state.pejabat = getDefaultState().pejabat;
  if (!state.daftarPejabat || typeof state.daftarPejabat !== "object") state.daftarPejabat = {};
  PERAN_PEJABAT.forEach((meta) => {
    const lama = Array.isArray(state.daftarPejabat[meta.id]) ? state.daftarPejabat[meta.id] : [];
    const sumber = lama.length ? lama : [state.pejabat[meta.id] || {}];
    state.daftarPejabat[meta.id] = sumber.map((row, idx) => orangPejabatBaru(meta.id, Object.assign({}, row, {
      id: row && row.id ? row.id : ("pj-" + meta.id + "-" + (idx + 1))
    })));
    if (!state.daftarPejabat[meta.id].length) state.daftarPejabat[meta.id] = [orangPejabatBaru(meta.id, {})];
    state.daftarPejabat[meta.id].forEach((orang) => {
      if (meta.unit && !orang.unitKerja) orang.unitKerja = (state.opd && state.opd.namaOpd) || "";
      if (meta.unit && !orang.alamatUnit) orang.alamatUnit = (state.opd && state.opd.alamat) || "";
    });
  });
  if (!state.pejabatPilihan || typeof state.pejabatPilihan !== "object") state.pejabatPilihan = pilihanPejabatKosong();
  state.pejabatPilihan = pastikanPilihanPejabat(state, state.pejabatPilihan);
  const skPpkLama = state.spmk && state.spmk.skPengangkatanPaAtauPpk;
  const ppkAwal = state.daftarPejabat.ppk[0];
  if (ppkAwal && !ppkAwal.skNomor && skPpkLama && skPpkLama.nomorSk) {
    ppkAwal.skNomor = skPpkLama.nomorSk;
    ppkAwal.skTanggal = skPpkLama.tanggalSk || ppkAwal.skTanggal;
    ppkAwal.skJenis = skPpkLama.jenisSk === "KEPUTUSAN_KEPALA_DINAS" ? "KEPUTUSAN_KEPALA_DINAS" : "KEPUTUSAN_WALI_KOTA";
  }
  const skPptkLama = state.spmk && state.spmk.skPptk;
  const pptkAwal = state.daftarPejabat.pptk[0];
  if (pptkAwal && !pptkAwal.skNomor && skPptkLama && skPptkLama.nomorSk) {
    pptkAwal.skNomor = skPptkLama.nomorSk;
    pptkAwal.skTanggal = skPptkLama.tanggalSk || pptkAwal.skTanggal;
  }
  (state.paketList || []).forEach((paket) => {
    paket.pejabatPilihan = pastikanPilihanPejabat(state, paket.pejabatPilihan || state.pejabatPilihan);
  });
  const aktif = (state.paketList || []).find((paket) => state.ui && paket.id === state.ui.selectedPaketId);
  if (aktif) state.pejabatPilihan = pastikanPilihanPejabat(state, aktif.pejabatPilihan);
  terapkanPejabatPaket(state);
}

function terapkanPejabatPaket(state) {
  if (!state.daftarPejabat) return;
  state.pejabatPilihan = pastikanPilihanPejabat(state, state.pejabatPilihan);
  if (!state.pejabat) state.pejabat = {};
  PERAN_PEJABAT.forEach((meta) => {
    const orang = orangPejabatById(state, meta.id, state.pejabatPilihan[meta.id]);
    state.pejabat[meta.id] = orangPejabatBaru(meta.id, orang);
  });
  const aktif = (state.paketList || []).find((paket) => state.ui && paket.id === state.ui.selectedPaketId);
  if (aktif) aktif.pejabatPilihan = Object.assign(pilihanPejabatKosong(), state.pejabatPilihan);
  sinkronSkDariPejabat(state);
}

function pilihPejabatPaket(state, peran, id) {
  if (!PERAN_PEJABAT.some((row) => row.id === peran)) return;
  ensureDaftarPejabat(state);
  state.pejabatPilihan[peran] = id;
  terapkanPejabatPaket(state);
}

function tambahPejabat(state, peran) {
  ensureDaftarPejabat(state);
  const orang = orangPejabatBaru(peran, {
    unitKerja: (state.opd && state.opd.namaOpd) || "",
    alamatUnit: (state.opd && state.opd.alamat) || ""
  });
  state.daftarPejabat[peran].push(orang);
  return orang;
}

function hapusPejabat(state, peran, id) {
  ensureDaftarPejabat(state);
  const daftar = state.daftarPejabat[peran] || [];
  if (daftar.length <= 1) return false;
  state.daftarPejabat[peran] = daftar.filter((row) => row.id !== id);
  (state.paketList || []).forEach((paket) => {
    paket.pejabatPilihan = pastikanPilihanPejabat(state, paket.pejabatPilihan);
  });
  state.pejabatPilihan = pastikanPilihanPejabat(state, state.pejabatPilihan);
  terapkanPejabatPaket(state);
  return true;
}

function segarkanPejabatDariKatalog(state) {
  ensureDaftarPejabat(state);
}

function sinkronSkDariPejabat(state) {
  const ppk = (state.pejabat && state.pejabat.ppk) || {};
  const pa = (state.pejabat && state.pejabat.pa) || {};
  const pptk = (state.pejabat && state.pejabat.pptk) || {};
  if (!state.spmk || typeof state.spmk !== "object") return;
  const namaPa = String(pa.nama || "").trim().toLowerCase();
  const namaPpk = String(ppk.nama || "").trim().toLowerCase();
  state.spmk.skPengangkatanPaAtauPpk = {
    jenisSk: ppk.skJenis === "KEPUTUSAN_KEPALA_DINAS" ? "KEPUTUSAN_KEPALA_DINAS" : "KEPUTUSAN_WALI_KOTA",
    nomorSk: ppk.skNomor || "",
    tanggalSk: ppk.skTanggal || "",
    jabatanDalamSk: namaPa && namaPpk && namaPa === namaPpk ? "PA_MERANGKAP_PPK" : "PPK"
  };
  state.spmk.skPptk = {
    nomorSk: pptk.skNomor || "",
    tanggalSk: pptk.skTanggal || "",
    jenisSk: pptk.skJenis === "KEPUTUSAN_WALI_KOTA" ? "KEPUTUSAN_WALI_KOTA" : "KEPUTUSAN_KEPALA_DINAS",
    tentang: pptk.skTentang || ""
  };
}

function pejabatDariPilihan(state, pilihan) {
  const pilih = pastikanPilihanPejabat(state, pilihan);
  const pa = orangPejabatById(state, "pa", pilih.pa);
  const ppk = orangPejabatById(state, "ppk", pilih.ppk);
  const pptk = orangPejabatById(state, "pptk", pilih.pptk);
  const bpp = orangPejabatById(state, "bendahara", pilih.bendahara);
  const barang = orangPejabatById(state, "pengurusBarang", pilih.pengurusBarang);
  return {
    paNama: pa.nama || "",
    paNip: pa.nip || "",
    ppkNama: ppk.nama || "",
    ppkNip: ppk.nip || "",
    pptkNama: pptk.nama || "",
    pptkNip: pptk.nip || "",
    bppNama: bpp.nama || "",
    bppNip: bpp.nip || "",
    pengurusBarangNama: barang.nama || "",
    pengurusBarangNip: barang.nip || "",
    paJabatan: "Pengguna Anggaran (PA)",
    ppkMenyerahkanNama: "",
    ppkMenyerahkanNip: ""
  };
}

function skPptkDariPilihan(state, pilihan) {
  const pptk = orangPejabatById(state, "pptk", pastikanPilihanPejabat(state, pilihan).pptk);
  return {
    jenisSk: pptk.skJenis === "KEPUTUSAN_WALI_KOTA" ? "KEPUTUSAN_WALI_KOTA" : "KEPUTUSAN_KEPALA_DINAS",
    nomorSk: pptk.skNomor || "",
    tanggalSk: pptk.skTanggal || "",
    tentang: pptk.skTentang || ("Penetapan " + (pptk.jabatan || "Pejabat Pelaksana Teknis Kegiatan"))
  };
}

function penyediaBaru(sumber) {
  const s = sumber || {};
  const status = s.statusPkp === "PKP" || s.statusPkp === "NON_PKP" ? s.statusPkp : "";
  return {
    id: String(s.id || ("py-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6))),
    nama: s.nama || "",
    direktur: s.direktur || "",
    jabatan: s.jabatan || "Direktur",
    alamat: s.alamat || "",
    npwp: s.npwp || "",
    statusPkp: status,
    bank: s.bank || "",
    noRek: s.noRek || ""
  };
}

function salinPenyediaKeRekanan(penyedia) {
  const p = penyediaBaru(penyedia);
  return {
    nama: p.nama,
    direktur: p.direktur,
    jabatan: p.jabatan,
    alamat: p.alamat,
    npwp: p.npwp,
    statusPkp: p.statusPkp,
    bank: p.bank,
    noRek: p.noRek
  };
}

function daftarPenyedia(state) {
  return ((state && state.daftarPenyedia) || []).filter(Boolean);
}

function penyediaById(state, id) {
  const daftar = daftarPenyedia(state);
  return daftar.find((row) => row.id === id) || daftar[0] || penyediaBaru((state && state.rekanan) || {});
}

function pastikanPenyediaId(state, id) {
  const daftar = daftarPenyedia(state);
  if (daftar.find((row) => row.id === id)) return id;
  return (daftar[0] && daftar[0].id) || "";
}

function labelPenyedia(row, idx) {
  const nama = String((row && row.nama) || "").trim();
  const npwp = String((row && row.npwp) || "").trim();
  if (nama && npwp) return nama + " · " + npwp;
  if (nama) return nama;
  return "Penyedia " + ((idx || 0) + 1) + " belum diisi";
}

function ensureDaftarPenyedia(state) {
  if (!state.rekanan || typeof state.rekanan !== "object") state.rekanan = getDefaultState().rekanan;
  const lama = Array.isArray(state.daftarPenyedia) ? state.daftarPenyedia.filter(Boolean) : [];
  if (!lama.length) {
    state.daftarPenyedia = [penyediaBaru(Object.assign({}, state.rekanan, { id: state.rekanan.id || "py-1" }))];
  } else {
    state.daftarPenyedia = lama.map((row, idx) => penyediaBaru(Object.assign({}, row, {
      id: row && row.id ? row.id : ("py-" + (idx + 1))
    })));
  }
  if (!state.daftarPenyedia.length) state.daftarPenyedia = [penyediaBaru({ id: "py-1" })];
  if (!state.penyediaId) state.penyediaId = state.daftarPenyedia[0].id;
  state.penyediaId = pastikanPenyediaId(state, state.penyediaId);
  (state.paketList || []).forEach((paket) => {
    paket.penyediaId = pastikanPenyediaId(state, paket.penyediaId || state.penyediaId);
  });
  const aktif = (state.paketList || []).find((paket) => state.ui && paket.id === state.ui.selectedPaketId);
  if (aktif) state.penyediaId = pastikanPenyediaId(state, aktif.penyediaId);
  terapkanPenyediaPaket(state);
}

function terapkanPenyediaPaket(state) {
  if (!Array.isArray(state.daftarPenyedia) || !state.daftarPenyedia.length) return;
  state.penyediaId = pastikanPenyediaId(state, state.penyediaId);
  state.rekanan = salinPenyediaKeRekanan(penyediaById(state, state.penyediaId));
  const aktif = (state.paketList || []).find((paket) => state.ui && paket.id === state.ui.selectedPaketId);
  if (aktif) aktif.penyediaId = state.penyediaId;
  if (state.spmk && state.rekanan.jabatan) state.spmk.jabatanDirekturPenyedia = state.rekanan.jabatan;
}

function pilihPenyediaPaket(state, id) {
  ensureDaftarPenyedia(state);
  state.penyediaId = pastikanPenyediaId(state, id);
  terapkanPenyediaPaket(state);
}

function tambahPenyedia(state) {
  ensureDaftarPenyedia(state);
  const row = penyediaBaru({});
  state.daftarPenyedia.push(row);
  return row;
}

function hapusPenyedia(state, id) {
  ensureDaftarPenyedia(state);
  if (state.daftarPenyedia.length <= 1) return false;
  state.daftarPenyedia = state.daftarPenyedia.filter((row) => row.id !== id);
  (state.paketList || []).forEach((paket) => {
    paket.penyediaId = pastikanPenyediaId(state, paket.penyediaId);
  });
  state.penyediaId = pastikanPenyediaId(state, state.penyediaId);
  terapkanPenyediaPaket(state);
  return true;
}

function segarkanPenyediaDariKatalog(state) {
  ensureDaftarPenyedia(state);
}

function penyediaDariPaket(state, paket) {
  const id = (paket && paket.penyediaId) || (state && state.penyediaId);
  if (daftarPenyedia(state).length) return salinPenyediaKeRekanan(penyediaById(state, id));
  return salinPenyediaKeRekanan((state && state.rekanan) || {});
}

function syncActivePaket(state) {
  if (!state.paketList || !state.paketList.length) return;
  const row = state.paketList.find((p) => p.id === state.ui.selectedPaketId) || state.paketList[0];
  row.kontrak = state.kontrak;
  row.pencairan = state.pencairan;
  row.anggaran = salinAnggaran(state.anggaran);
  if (typeof pastikanPilihanPejabat === "function") row.pejabatPilihan = pastikanPilihanPejabat(state, state.pejabatPilihan);
  if (typeof pastikanPenyediaId === "function") row.penyediaId = pastikanPenyediaId(state, state.penyediaId);
  state.ui.selectedPaketId = row.id;
}

function loadPaket(state, id) {
  syncActivePaket(state);
  const row = state.paketList.find((p) => p.id === id) || state.paketList[0];
  if (!row) return;
  state.ui.selectedPaketId = row.id;
  state.kontrak = row.kontrak;
  state.pencairan = row.pencairan;
  if (row.anggaran && typeof row.anggaran === "object") state.anggaran = salinAnggaran(row.anggaran);
  if (typeof ensureDaftarPejabat === "function") {
    ensureDaftarPejabat(state);
    state.pejabatPilihan = pastikanPilihanPejabat(state, row.pejabatPilihan);
    terapkanPejabatPaket(state);
  }
  if (typeof ensureDaftarPenyedia === "function") {
    ensureDaftarPenyedia(state);
    state.penyediaId = pastikanPenyediaId(state, row.penyediaId);
    terapkanPenyediaPaket(state);
  }
  state.ui.selectedTerminIdx = 0;
}

function lepaskanPaketTerkait(state, id) {
  const linked = (state.unifiedContracts || []).filter((row) => row.internalContractId === id || row.id === "uc-" + id);
  const linkedIds = new Set(linked.map((row) => row.id));
  state.unifiedContracts = (state.unifiedContracts || []).filter((row) => !linkedIds.has(row.id) && row.internalContractId !== id);
  state.disbursements = (state.disbursements || []).filter((row) => !linkedIds.has(row.contractId));
}

function hapusPaketById(state, id, opsi) {
  syncActivePaket(state);
  if (!state.paketList || !state.paketList.length) return null;
  const paket = state.paketList.find((row) => row.id === id);
  if (!paket) return null;
  const terakhir = state.paketList.length <= 1;
  if (terakhir && !(opsi && opsi.kosongkanTerakhir)) return null;
  lepaskanPaketTerkait(state, id);
  state.paketList = state.paketList.filter((row) => row.id !== id);
  state.ui.kontrakPicked = false;
  state.ui.cairDetailId = "";
  if (!state.paketList.length) {
    state.ui.selectedPaketId = "";
    createPaket(state);
    state.kontrak.namaPaket = "";
    if (state.kontrak.nomor) state.kontrak.nomor.spk = "";
    syncActivePaket(state);
    return paket;
  }
  const next = state.paketList[0];
  state.ui.selectedPaketId = next.id;
  state.kontrak = next.kontrak;
  state.pencairan = next.pencairan;
  if (next.anggaran && typeof next.anggaran === "object") state.anggaran = salinAnggaran(next.anggaran);
  if (typeof ensureDaftarPejabat === "function") {
    state.pejabatPilihan = pastikanPilihanPejabat(state, next.pejabatPilihan);
    terapkanPejabatPaket(state);
  }
  if (typeof ensureDaftarPenyedia === "function") {
    state.penyediaId = pastikanPenyediaId(state, next.penyediaId);
    terapkanPenyediaPaket(state);
  }
  state.ui.selectedTerminIdx = 0;
  return paket;
}

function hapusPaketAktif(state, opsi) {
  return hapusPaketById(state, state.ui.selectedPaketId, opsi);
}

function createPaket(state) {
  syncActivePaket(state);
  const n = state.paketList.length + 1;
  const fresh = getDefaultState();
  const year = state.opd.tahunAnggaran || "2026";
  fresh.kontrak.namaPaket = "Paket baru " + n;
  fresh.kontrak.objekPekerjaan = "";
  fresh.kontrak.items = [];
  fresh.kontrak.nomorPencatatan = "";
  fresh.kontrak.kodePaketSistem = "";
  fresh.kontrak.nomorPesananSistem = "";
  fresh.kontrak.nomor.spk = String(n).padStart(3, "0") + "/SP/DISDIK/I/" + year;
  fresh.kontrak.nomor.sppbj = String(n).padStart(3, "0") + "/SPPBJ/DISDIK/I/" + year;
  fresh.kontrak.nomor.spmk = String(n).padStart(3, "0") + "/SPMK/DISDIK/I/" + year;
  fresh.kontrak.nomor.tkdn = String(n).padStart(3, "0") + "/TKDN/DISDIK/I/" + year;
  const paket = {
    id: "paket-" + Date.now(),
    kontrak: fresh.kontrak,
    pencairan: [defaultTermin(1, 0)],
    anggaran: salinAnggaran({
      sumberDana: state.anggaran && state.anggaran.sumberDana,
      noSk: state.anggaran && state.anggaran.noSk,
      tglSk: state.anggaran && state.anggaran.tglSk
    }),
    pejabatPilihan: typeof pastikanPilihanPejabat === "function" ? pastikanPilihanPejabat(state, state.pejabatPilihan) : undefined,
    penyediaId: typeof pastikanPenyediaId === "function" ? pastikanPenyediaId(state, state.penyediaId) : undefined
  };
  state.paketList.push(paket);
  loadPaket(state, paket.id);
  if (state.ui) state.ui.inputTab = "umum";
  return paket;
}

function emptyDpa() {
  return { fileName: "", mimeType: "", size: 0, uploadedAt: "", catatan: "", selectedId: "", dokumen: [] };
}

function dpaJenisLabel(jenis) {
  if (jenis === "PERGESERAN") return "Pergeseran";
  if (jenis === "PERUBAHAN") return "Perubahan";
  return "DPA murni";
}

function subKegiatanDariNamaBerkas(name) {
  return String(name || "").replace(/\.[^.]+$/, "").replace(/^\d+\s+/, "").trim();
}

function daftarDpa(state) {
  return (state && state.dpa && Array.isArray(state.dpa.dokumen)) ? state.dpa.dokumen : [];
}

function dpaAktifUntukSub(state, subKegiatan) {
  const sub = String(subKegiatan || "").trim().toLowerCase();
  const docs = daftarDpa(state).filter((row) => row && row.aktif !== false);
  if (!sub) return docs[0] || null;
  return docs.find((row) => String(row.subKegiatan || "").trim().toLowerCase() === sub) || null;
}

function bentukPekerjaanDpa(list) {
  if (!Array.isArray(list)) return [];
  return list.filter(Boolean).map((row) => ({
    nama: String(row.nama || ""),
    pagu: Number(row.pagu) || 0
  })).filter((row) => row.nama);
}

function bentukRincianDpa(list) {
  if (!Array.isArray(list)) return [];
  return list.filter(Boolean).map((row) => ({
    kode: String(row.kode || ""),
    uraian: String(row.uraian || ""),
    pagu: Number(row.pagu) || 0,
    pekerjaan: bentukPekerjaanDpa(row.pekerjaan)
  })).filter((row) => row.kode);
}

function bentukDokumenDpa(row) {
  return {
    id: String(row.id),
    fileName: String(row.fileName || ""),
    mimeType: String(row.mimeType || ""),
    size: Number(row.size) || 0,
    uploadedAt: String(row.uploadedAt || ""),
    jenis: ["DPA", "PERGESERAN", "PERUBAHAN"].includes(row.jenis) ? row.jenis : "DPA",
    subKegiatan: String(row.subKegiatan || ""),
    kodeSubKegiatan: String(row.kodeSubKegiatan || ""),
    kegiatan: String(row.kegiatan || ""),
    kodeKegiatan: String(row.kodeKegiatan || ""),
    sumberDana: String(row.sumberDana || ""),
    nomorDokumen: String(row.nomorDokumen || ""),
    pagu: Number(row.pagu) || 0,
    catatan: String(row.catatan || ""),
    aktif: row.aktif !== false,
    rincian: bentukRincianDpa(row.rincian)
  };
}

function terapkanHasilParseDpa(row, parsed) {
  if (!row || !parsed) return row;
  if (parsed.subKegiatan) row.subKegiatan = parsed.subKegiatan;
  if (parsed.kodeSubKegiatan) row.kodeSubKegiatan = parsed.kodeSubKegiatan;
  if (parsed.kegiatan) row.kegiatan = parsed.kegiatan;
  if (parsed.kodeKegiatan) row.kodeKegiatan = parsed.kodeKegiatan;
  if (parsed.sumberDana) row.sumberDana = parsed.sumberDana;
  if (parsed.nomorDokumen && !row.nomorDokumen) row.nomorDokumen = parsed.nomorDokumen;
  if (Number(parsed.pagu) > 0) row.pagu = Number(parsed.pagu);
  row.rincian = bentukRincianDpa(parsed.rincian);
  return row;
}

function dpaPunyaKatalog(row) {
  return Boolean(row && Array.isArray(row.rincian) && row.rincian.length);
}

function daftarDpaKatalog(state) {
  return daftarDpa(state).filter((row) => row && row.aktif !== false && dpaPunyaKatalog(row));
}

function labelKegiatanDpa(row) {
  const nama = String((row && row.kegiatan) || "").trim();
  const kode = String((row && row.kodeKegiatan) || "").trim();
  return kode && nama ? kode + " - " + nama : (nama || kode);
}

function labelSubKegiatanDpa(row) {
  const nama = String((row && row.subKegiatan) || "").trim();
  const kode = String((row && row.kodeSubKegiatan) || "").trim();
  return kode && nama ? kode + " - " + nama : (nama || kode || (row && row.fileName) || "");
}

function daftarKegiatanDpa(state) {
  const seen = new Set();
  const hasil = [];
  daftarDpaKatalog(state).forEach((row) => {
    const key = String(row.kodeKegiatan || row.kegiatan || "").trim().toLowerCase();
    if (!key || seen.has(key)) return;
    seen.add(key);
    hasil.push({ kode: row.kodeKegiatan || "", nama: row.kegiatan || "", label: labelKegiatanDpa(row) });
  });
  return hasil;
}

function daftarSubKegiatanDpa(state, kegiatan) {
  const pilih = String(kegiatan || "").trim().toLowerCase();
  return daftarDpaKatalog(state).filter((row) => {
    if (!pilih) return true;
    return String(row.kegiatan || "").trim().toLowerCase() === pilih
      || String(row.kodeKegiatan || "").trim().toLowerCase() === pilih
      || labelKegiatanDpa(row).toLowerCase() === pilih;
  });
}

function dokumenDpaUntukAnggaran(state) {
  const a = (state && state.anggaran) || {};
  const docs = daftarDpaKatalog(state);
  if (a.dpaId) {
    const byId = docs.find((row) => row.id === a.dpaId);
    if (byId) return byId;
  }
  const sub = String(a.subKegiatan || "").trim();
  if (!sub && !String(a.kodeRekening || "").trim()) return null;
  return dpaAktifUntukSub(state, a.subKegiatan) && dpaPunyaKatalog(dpaAktifUntukSub(state, a.subKegiatan))
    ? dpaAktifUntukSub(state, a.subKegiatan)
    : docs.find((row) => String(row.subKegiatan || "").trim().toLowerCase() === sub.toLowerCase()) || null;
}

function rekeningDpaUntukAnggaran(state) {
  const doc = dokumenDpaUntukAnggaran(state);
  const kode = String((state.anggaran && state.anggaran.kodeRekening) || "");
  if (!doc) return null;
  return (doc.rincian || []).find((row) => row.kode === kode) || null;
}

function pekerjaanDpaUntukAnggaran(state) {
  const rek = rekeningDpaUntukAnggaran(state);
  const nama = String((state.anggaran && state.anggaran.pekerjaan) || "");
  if (!rek || !nama) return null;
  return (rek.pekerjaan || []).find((row) => row.nama === nama) || null;
}

function kosongkanPilihanAnggaranDpa(state, opsi) {
  if (!state.anggaran) return;
  if (!(opsi && opsi.keepKegiatan)) {
    state.anggaran.kegiatan = "";
    state.anggaran.kodeKegiatan = "";
  }
  state.anggaran.subKegiatan = "";
  state.anggaran.kodeSubKegiatan = "";
  state.anggaran.dpaId = "";
  state.anggaran.kodeRekening = "";
  state.anggaran.uraianBelanja = "";
  state.anggaran.pekerjaan = "";
  state.anggaran.pagu = 0;
  if (state.anggaran.konsolidasi) {
    state.anggaran.gabungan = [];
    if (typeof tarikItemDariGabunganDpa === "function") tarikItemDariGabunganDpa(state);
  }
}

function terapkanPilihanAnggaranDpa(state, pilih) {
  const docs = daftarDpaKatalog(state);
  if (!docs.length) return false;
  const opsi = pilih || {};
  const bertahap = Boolean(opsi.bertahap);
  if (bertahap && Object.prototype.hasOwnProperty.call(opsi, "kegiatan") && !opsi.kegiatan) {
    kosongkanPilihanAnggaranDpa(state);
    return true;
  }
  const kegiatan = opsi.kegiatan || (state.anggaran && state.anggaran.kegiatan) || "";
  if (bertahap && Object.prototype.hasOwnProperty.call(opsi, "dpaId") && !opsi.dpaId) {
    const row = daftarKegiatanDpa(state).find((item) => item.nama === kegiatan || item.kode === kegiatan || item.label === kegiatan);
    kosongkanPilihanAnggaranDpa(state, { keepKegiatan: true });
    state.anggaran.kegiatan = (row && row.nama) || kegiatan;
    state.anggaran.kodeKegiatan = (row && row.kode) || "";
    return true;
  }
  const subDocs = daftarSubKegiatanDpa(state, kegiatan);
  const doc = (opsi.dpaId && docs.find((row) => row.id === opsi.dpaId))
    || subDocs.find((row) => row.id === (state.anggaran && state.anggaran.dpaId))
    || (bertahap ? null : (subDocs[0] || docs[0]));
  if (!doc) return false;
  const rekeningList = doc.rincian || [];
  const kodeRekDiminta = Object.prototype.hasOwnProperty.call(opsi, "kodeRekening")
    ? opsi.kodeRekening
    : (state.anggaran && state.anggaran.kodeRekening);
  let rekening = kodeRekDiminta ? rekeningList.find((row) => row.kode === kodeRekDiminta) || null : null;
  if (!rekening && !bertahap) rekening = rekeningList[0] || null;
  const pekerjaanList = (rekening && rekening.pekerjaan) || [];
  const namaKerjaDiminta = Object.prototype.hasOwnProperty.call(opsi, "pekerjaan")
    ? opsi.pekerjaan
    : (state.anggaran && state.anggaran.pekerjaan);
  let pekerjaan = rekening && namaKerjaDiminta ? pekerjaanList.find((row) => row.nama === namaKerjaDiminta) || null : null;
  if (!pekerjaan && rekening && !bertahap) pekerjaan = pekerjaanList[0] || null;
  state.anggaran.dpaId = doc.id;
  state.anggaran.kegiatan = doc.kegiatan || state.anggaran.kegiatan;
  state.anggaran.kodeKegiatan = doc.kodeKegiatan || "";
  state.anggaran.subKegiatan = doc.subKegiatan || state.anggaran.subKegiatan;
  state.anggaran.kodeSubKegiatan = doc.kodeSubKegiatan || "";
  if (doc.sumberDana) state.anggaran.sumberDana = doc.sumberDana;
  if (rekening) {
    state.anggaran.kodeRekening = rekening.kode;
    state.anggaran.uraianBelanja = rekening.uraian || "";
    state.anggaran.pagu = paguPilihanDpa(pekerjaan, rekening, doc);
  } else {
    state.anggaran.kodeRekening = "";
    state.anggaran.uraianBelanja = "";
    state.anggaran.pagu = Number(doc.pagu) || 0;
  }
  state.anggaran.pekerjaan = pekerjaan ? pekerjaan.nama : "";
  state.dpa.selectedId = doc.id;
  if (typeof sinkronDpaAktif === "function") sinkronDpaAktif(state);
  return true;
}

function paguPilihanDpa(pekerjaan, rekening, doc) {
  if (pekerjaan && pekerjaan.pagu != null && pekerjaan.pagu !== "") return Number(pekerjaan.pagu) || 0;
  if (rekening && rekening.pagu != null && rekening.pagu !== "") return Number(rekening.pagu) || 0;
  return Number(doc && doc.pagu) || 0;
}

function cariBarisDpaUnik(state, kodeRekening, pekerjaan) {
  const kode = String(kodeRekening || "").trim();
  const nama = String(pekerjaan || "").trim();
  if (!kode) return null;
  const hits = [];
  daftarDpaKatalog(state).forEach((doc) => {
    (doc.rincian || []).forEach((rek) => {
      if (String(rek.kode || "") !== kode) return;
      if (!nama) {
        hits.push({ doc, rek, kerja: null });
        return;
      }
      const kerja = (rek.pekerjaan || []).find((row) => String(row.nama || "") === nama);
      if (kerja) hits.push({ doc, rek, kerja });
    });
  });
  if (nama) return hits.length === 1 ? hits[0] : null;
  return hits.length === 1 ? hits[0] : null;
}

function samakanNilaiAnggaran(target, key, value) {
  const berikut = key === "pagu" ? (Number(value) || 0) : (value == null ? "" : value);
  const sekarang = key === "pagu" ? (Number(target[key]) || 0) : (target[key] == null ? "" : target[key]);
  if (String(sekarang) === String(berikut)) return false;
  target[key] = berikut;
  return true;
}

function selaraskanAnggaranDenganDpa(anggaran, state) {
  if (!anggaran || typeof daftarDpaKatalog !== "function" || !daftarDpaKatalog(state).length) return false;
  let berubah = false;
  if (anggaran.konsolidasi) {
    const lines = bentukGabunganDpa(anggaran.gabungan);
    lines.forEach((row) => {
      const hit = cariBarisDpaUnik(state, row.kodeRekening, row.pekerjaan);
      if (!hit) return;
      const pagu = paguPilihanDpa(hit.kerja, hit.rek, hit.doc);
      berubah = samakanNilaiAnggaran(row, "dpaId", hit.doc.id) || berubah;
      berubah = samakanNilaiAnggaran(row, "subKegiatan", hit.doc.subKegiatan || "") || berubah;
      berubah = samakanNilaiAnggaran(row, "uraianBelanja", hit.rek.uraian || "") || berubah;
      berubah = samakanNilaiAnggaran(row, "pagu", pagu) || berubah;
    });
    anggaran.gabungan = lines;
    const paguGabung = lines.reduce((sum, row) => sum + (Number(row.pagu) || 0), 0);
    if (lines.length) {
      berubah = samakanNilaiAnggaran(anggaran, "pagu", paguGabung) || berubah;
      berubah = samakanNilaiAnggaran(anggaran, "dpaId", lines[0].dpaId || anggaran.dpaId || "") || berubah;
      berubah = samakanNilaiAnggaran(anggaran, "subKegiatan", lines[0].subKegiatan || anggaran.subKegiatan || "") || berubah;
    }
    return berubah;
  }
  const hit = cariBarisDpaUnik(state, anggaran.kodeRekening, anggaran.pekerjaan);
  if (!hit) return false;
  const pagu = paguPilihanDpa(hit.kerja, hit.rek, hit.doc);
  berubah = samakanNilaiAnggaran(anggaran, "dpaId", hit.doc.id) || berubah;
  berubah = samakanNilaiAnggaran(anggaran, "kegiatan", hit.doc.kegiatan || anggaran.kegiatan || "") || berubah;
  berubah = samakanNilaiAnggaran(anggaran, "kodeKegiatan", hit.doc.kodeKegiatan || "") || berubah;
  berubah = samakanNilaiAnggaran(anggaran, "subKegiatan", hit.doc.subKegiatan || "") || berubah;
  berubah = samakanNilaiAnggaran(anggaran, "kodeSubKegiatan", hit.doc.kodeSubKegiatan || "") || berubah;
  if (hit.doc.sumberDana) berubah = samakanNilaiAnggaran(anggaran, "sumberDana", hit.doc.sumberDana) || berubah;
  berubah = samakanNilaiAnggaran(anggaran, "kodeRekening", hit.rek.kode) || berubah;
  berubah = samakanNilaiAnggaran(anggaran, "uraianBelanja", hit.rek.uraian || "") || berubah;
  berubah = samakanNilaiAnggaran(anggaran, "pekerjaan", hit.kerja ? hit.kerja.nama : (anggaran.pekerjaan || "")) || berubah;
  berubah = samakanNilaiAnggaran(anggaran, "pagu", pagu) || berubah;
  return berubah;
}

function selaraskanSemuaAnggaranDpa(state) {
  if (!state) return false;
  let berubah = selaraskanAnggaranDenganDpa(state.anggaran, state);
  (state.paketList || []).forEach((paket) => {
    if (paket && paket.anggaran && selaraskanAnggaranDenganDpa(paket.anggaran, state)) berubah = true;
  });
  if (state.ui && state.ui.selectedPaketId) {
    const aktif = (state.paketList || []).find((paket) => paket.id === state.ui.selectedPaketId);
    if (aktif && aktif.anggaran) state.anggaran = salinAnggaran(aktif.anggaran);
  }
  return berubah;
}

function peringatanAnggaranPaket(state) {
  const kerja = String((state && state.anggaran && state.anggaran.pekerjaan) || "").trim().toLowerCase();
  if (!kerja || (state.anggaran && state.anggaran.konsolidasi)) return "";
  const nama = String((state.kontrak && state.kontrak.namaPaket) || "").trim().toLowerCase();
  const objek = String((state.kontrak && state.kontrak.objekPekerjaan) || "").trim().toLowerCase();
  const cocok = (teks) => !teks || teks.includes(kerja) || kerja.includes(teks);
  if (cocok(nama) && cocok(objek)) return "";
  return "Nama paket atau objek pekerjaan tidak sama dengan pekerjaan DPA yang dipilih. Pilih ulang pagu di Identitas paket agar nilai kontrak dicek ke baris DPA yang benar.";
}

function nilaiPaketUntukPagu(paket) {
  if (typeof nilaiPaketDariState === "function") return nilaiPaketDariState(paket);
  const kontrak = (paket && paket.kontrak) || {};
  return (kontrak.items || []).reduce((sum, it) => {
    const hs = it.hsNegosiasi == null || it.hsNegosiasi === "" ? (Number(it.hargaNego) || 0) : (Number(it.hsNegosiasi) || 0);
    const vol = kontrak.mode === "SPK" ? (Number(it.volHps) || 0) : (Number(it.volNego) || 0);
    return sum + vol * hs + (Number(it.ongkir) || 0);
  }, 0);
}

function barisCocokFilterPagu(baris, filter) {
  const pilih = filter || {};
  if (pilih.kodeRekening && String(baris.kodeRekening || "") !== String(pilih.kodeRekening)) return false;
  if (pilih.pekerjaan && String(baris.pekerjaan || "") !== String(pilih.pekerjaan)) return false;
  if (pilih.subKegiatan && String(baris.subKegiatan || "").trim().toLowerCase() !== String(pilih.subKegiatan).trim().toLowerCase()) return false;
  return true;
}

function cocokAnggaranPagu(anggaran, filter) {
  const a = anggaran || {};
  const lines = daftarGabunganAnggaran(a);
  if (lines.length) return lines.some((baris) => barisCocokFilterPagu(baris, filter));
  if (filter.kodeRekening && String(a.kodeRekening || "") !== String(filter.kodeRekening)) return false;
  if (filter.pekerjaan && String(a.pekerjaan || "") !== String(filter.pekerjaan)) return false;
  if (filter.subKegiatan && String(a.subKegiatan || "").trim().toLowerCase() !== String(filter.subKegiatan).trim().toLowerCase()) return false;
  return true;
}

function nilaiItemUntukPagu(kontrak, it) {
  if (!it || it.jenisBaris === "header") return 0;
  const hs = it.hsNegosiasi == null || it.hsNegosiasi === "" ? (Number(it.hargaNego) || 0) : (Number(it.hsNegosiasi) || 0);
  const vol = kontrak && kontrak.mode === "SPK" ? (Number(it.volHps) || 0) : (Number(it.volNego) || Number(it.volHps) || 0);
  return vol * hs + (Number(it.ongkir) || 0);
}

function nilaiPaketUntukFilter(paket, filter) {
  const a = (paket && paket.anggaran) || {};
  const kontrak = (paket && paket.kontrak) || {};
  const pilih = filter || {};
  const lines = daftarGabunganAnggaran(a);
  if (lines.length && (pilih.kodeRekening || pilih.pekerjaan)) {
    if (!lines.some((baris) => barisCocokFilterPagu(baris, pilih))) return 0;
    const items = kontrak.items || [];
    const bertanda = items.some((it) => it && (it.sumberDpa || it.kodeRekening || it.pekerjaan));
    if (bertanda) {
      return items.reduce((sum, it) => {
        if (pilih.kodeRekening && String(it.kodeRekening || "") !== String(pilih.kodeRekening)) return sum;
        if (pilih.pekerjaan && String(it.pekerjaan || "") !== String(pilih.pekerjaan)) return sum;
        return sum + nilaiItemUntukPagu(kontrak, it);
      }, 0);
    }
  }
  if (!cocokAnggaranPagu(a, pilih)) return 0;
  return nilaiPaketUntukPagu(paket);
}

function nilaiPaketIniUntukFilter(state, filter) {
  return nilaiPaketUntukFilter({
    kontrak: state.kontrak,
    anggaran: state.anggaran
  }, filter);
}

function sisaPaguTersedia(state, filter) {
  return ringkasPaguAnggaran(state, Object.assign({}, filter || {}, { nilaiPaketIni: 0 })).sisa;
}

function identitasMasihOtomatis(nilai, state, labelLama) {
  const teks = String(nilai || "").trim();
  if (!teks) return true;
  if (/^Paket baru \d+$/i.test(teks) || /^Konsolidasi /i.test(teks)) return true;
  if (teks === "Perawatan Body Repair Toyota Hilux Single Cabin") return true;
  const lama = String(labelLama || "").trim();
  if (lama && (teks === lama || teks === "Konsolidasi " + lama)) return true;
  const a = (state && state.anggaran) || {};
  const lines = daftarGabunganAnggaran(a);
  const namaBaris = lines.map((row) => row.pekerjaan || row.uraianBelanja || row.kodeRekening).filter(Boolean);
  if (namaBaris.includes(teks)) return true;
  if (teks === String(a.pekerjaan || "").trim() || teks === String(a.uraianBelanja || "").trim()) return true;
  if (lines.length > 1 && teks === namaBaris.join("; ")) return true;
  const bagian = teks.replace(/^Konsolidasi\s+/i, "").split(";").map((item) => item.trim()).filter(Boolean);
  if (bagian.length > 1 && bagian.every((nama) => namaBaris.includes(nama))) return true;
  return false;
}

function isiIdentitasDariPekerjaan(state, labelLama) {
  const gabungan = daftarGabunganAnggaran(state.anggaran);
  const kerja = gabungan.length > 1
    ? labelPekerjaanAnggaran(state.anggaran)
    : String((state.anggaran && (state.anggaran.pekerjaan || state.anggaran.uraianBelanja)) || "").trim();
  if (!state.kontrak) return;
  if (!kerja) return;
  const namaIsi = gabungan.length > 1 ? "Konsolidasi " + kerja : kerja;
  if (identitasMasihOtomatis(state.kontrak.namaPaket, state, labelLama)) state.kontrak.namaPaket = namaIsi;
  if (identitasMasihOtomatis(state.kontrak.objekPekerjaan, state, labelLama)) state.kontrak.objekPekerjaan = kerja;
}

function itemDariBarisGabungan(baris, idx) {
  const nama = baris.pekerjaan || baris.uraianBelanja || baris.kodeRekening;
  return {
    id: "it-dpa-" + Date.now() + "-" + idx,
    kode: typeof hurufItem === "function" ? hurufItem(idx) : String(idx + 1),
    jenisBaris: "item",
    jenisItem: "LS",
    uraian: nama,
    spek: [baris.kodeRekening, baris.uraianBelanja].filter(Boolean).join(" · "),
    spesifikasiRingkas: "",
    satuan: "Paket",
    volHps: 1,
    hargaHps: 0,
    volPen: 1,
    hargaPen: 0,
    jumlahPenawaranTertulis: null,
    volNego: 1,
    hargaNego: 0,
    hsNegosiasi: 0,
    ongkir: 0,
    hasil: "Baik/Cukup/Sesuai",
    kodeRekening: baris.kodeRekening || "",
    pekerjaan: baris.pekerjaan || "",
    sumberDpa: kunciGabunganDpa(baris)
  };
}

function tarikItemDariGabunganDpa(state) {
  if (!state.kontrak) return;
  const lines = daftarGabunganAnggaran(state.anggaran);
  const kunciAktif = new Set(lines.map(kunciGabunganDpa));
  const lama = Array.isArray(state.kontrak.items) ? state.kontrak.items : [];
  const manual = lama.filter((it) => !it || !it.sumberDpa);
  const otomatis = lama.filter((it) => it && it.sumberDpa && kunciAktif.has(it.sumberDpa));
  const sudah = new Set(otomatis.map((it) => it.sumberDpa));
  lines.forEach((baris) => {
    const kunci = kunciGabunganDpa(baris);
    if (sudah.has(kunci)) return;
    otomatis.push(itemDariBarisGabungan(baris, otomatis.length + manual.length));
    sudah.add(kunci);
  });
  state.kontrak.items = otomatis.concat(manual);
  state.kontrak.items.forEach((it, idx) => {
    if (!it.kode) it.kode = typeof hurufItem === "function" ? hurufItem(idx) : String(idx + 1);
  });
}

function tambahGabunganDpa(state, baris) {
  if (!state.anggaran) return false;
  state.anggaran.konsolidasi = true;
  if (!Array.isArray(state.anggaran.gabungan)) state.anggaran.gabungan = [];
  const row = bentukGabunganDpa([Object.assign({ id: "gab-" + Date.now() + "-" + Math.random().toString(16).slice(2, 6) }, baris)])[0];
  if (!row) return false;
  if (state.anggaran.gabungan.some((item) => kunciGabunganDpa(item) === kunciGabunganDpa(row))) return false;
  const labelLama = labelPekerjaanAnggaran(state.anggaran);
  state.anggaran.gabungan.push(row);
  sinkronAnggaranDariGabungan(state);
  tarikItemDariGabunganDpa(state);
  isiIdentitasDariPekerjaan(state, labelLama);
  return true;
}

function hapusGabunganDpa(state, id) {
  if (!state.anggaran || !Array.isArray(state.anggaran.gabungan)) return;
  const labelLama = labelPekerjaanAnggaran(state.anggaran);
  state.anggaran.gabungan = state.anggaran.gabungan.filter((row) => row.id !== id);
  if (state.anggaran.gabungan.length) sinkronAnggaranDariGabungan(state);
  else {
    state.anggaran.kodeRekening = state.ui && state.ui.dpaGabungRekening ? state.ui.dpaGabungRekening : "";
    state.anggaran.uraianBelanja = "";
    state.anggaran.pekerjaan = "";
    state.anggaran.pagu = 0;
  }
  tarikItemDariGabunganDpa(state);
  isiIdentitasDariPekerjaan(state, labelLama);
}

function setKonsolidasiAnggaran(state, aktif) {
  if (!state.anggaran) return;
  state.anggaran.konsolidasi = Boolean(aktif);
  if (!Array.isArray(state.anggaran.gabungan)) state.anggaran.gabungan = [];
  if (state.anggaran.konsolidasi && !state.anggaran.gabungan.length && state.anggaran.kodeRekening && state.anggaran.pekerjaan) {
    tambahGabunganDpa(state, {
      dpaId: state.anggaran.dpaId,
      subKegiatan: state.anggaran.subKegiatan,
      kodeRekening: state.anggaran.kodeRekening,
      uraianBelanja: state.anggaran.uraianBelanja,
      pekerjaan: state.anggaran.pekerjaan,
      pagu: state.anggaran.pagu
    });
    return;
  }
  if (!state.anggaran.konsolidasi) {
    const pertama = state.anggaran.gabungan[0] || null;
    state.anggaran.gabungan = [];
    if (pertama) {
      state.anggaran.dpaId = pertama.dpaId || state.anggaran.dpaId;
      state.anggaran.subKegiatan = pertama.subKegiatan || state.anggaran.subKegiatan;
      state.anggaran.kodeRekening = pertama.kodeRekening || "";
      state.anggaran.uraianBelanja = pertama.uraianBelanja || "";
      state.anggaran.pekerjaan = pertama.pekerjaan || "";
      state.anggaran.pagu = Number(pertama.pagu) || 0;
    }
    if (state.kontrak && Array.isArray(state.kontrak.items)) {
      state.kontrak.items = state.kontrak.items.filter((it) => !it || !it.sumberDpa);
      if (!state.kontrak.items.length) {
        state.kontrak.items.push({ id: "it-" + Date.now(), kode: "a", jenisBaris: "item", jenisItem: "HS", uraian: "Item baru", spek: "", spesifikasiRingkas: "", satuan: "Unit", volHps: 1, hargaHps: 0, volPen: 1, hargaPen: 0, jumlahPenawaranTertulis: null, volNego: 1, hargaNego: 0, hsNegosiasi: 0, ongkir: 0, hasil: "Baik/Cukup/Sesuai" });
      }
    }
    if (typeof isiIdentitasDariPekerjaan === "function") isiIdentitasDariPekerjaan(state);
  }
}

function ringkasPaguAnggaran(state, filter) {
  const pilih = filter || {};
  const paketIni = Number(pilih.nilaiPaketIni);
  const nilaiIni = Number.isFinite(paketIni) ? paketIni : (typeof calcTotals === "function" ? calcTotals(state).totalKontrak : 0);
  let paketLain = 0;
  (state.paketList || []).forEach((paket) => {
    if (!paket || paket.id === state.ui.selectedPaketId) return;
    paketLain += nilaiPaketUntukFilter(paket, pilih);
  });
  let eksternal = 0;
  (state.unifiedContracts || []).forEach((row) => {
    if (!row || row.internalContractId) return;
    if (pilih.kodeRekening) {
      const kode = String(row.kodeRekening || "");
      const daftar = kode.split(",").map((item) => item.trim()).filter(Boolean);
      if (kode !== String(pilih.kodeRekening) && !daftar.includes(String(pilih.kodeRekening))) return;
    }
    if (pilih.subKegiatan && String(row.subKegiatan || "").trim().toLowerCase() !== String(pilih.subKegiatan).trim().toLowerCase()) return;
    eksternal += Number(row.nilaiKontrak) || 0;
  });
  const pagu = Number(pilih.pagu) || 0;
  const terpakai = nilaiIni + paketLain + eksternal;
  return {
    pagu,
    paketIni: nilaiIni,
    paketLain,
    eksternal,
    terpakai,
    sisa: pagu - terpakai
  };
}

function sinkronDpaAktif(state) {
  const docs = daftarDpa(state);
  const selected = docs.find((row) => row.id === state.dpa.selectedId) || docs.find((row) => row.aktif !== false) || docs[0] || null;
  state.dpa.selectedId = selected ? selected.id : "";
  state.dpa.fileName = selected ? selected.fileName : "";
  state.dpa.mimeType = selected ? selected.mimeType : "";
  state.dpa.size = selected ? Number(selected.size) || 0 : 0;
  state.dpa.uploadedAt = selected ? selected.uploadedAt : "";
}

function ensureStateShape(state) {
  const defaults = getDefaultState();
  if (!state.opd || typeof state.opd !== "object") state.opd = defaults.opd;
  if (!state.anggaran || typeof state.anggaran !== "object") state.anggaran = defaults.anggaran;
  if (!state.kontrak || typeof state.kontrak !== "object") state.kontrak = defaults.kontrak;
  if (!state.kontrak.nomor || typeof state.kontrak.nomor !== "object") state.kontrak.nomor = Object.assign({}, defaults.kontrak.nomor);
  if (!state.kontrak.tanggal || typeof state.kontrak.tanggal !== "object") state.kontrak.tanggal = Object.assign({}, defaults.kontrak.tanggal);
  if (!Array.isArray(state.kontrak.items)) state.kontrak.items = [];
  if (!state.dpa || typeof state.dpa !== "object") state.dpa = emptyDpa();
  state.dpa.fileName = state.dpa.fileName || "";
  state.dpa.mimeType = state.dpa.mimeType || "";
  state.dpa.size = Number(state.dpa.size) || 0;
  state.dpa.uploadedAt = state.dpa.uploadedAt || "";
  state.dpa.catatan = state.dpa.catatan || "";
  state.dpa.selectedId = state.dpa.selectedId || "";
  if (!Array.isArray(state.dpa.dokumen)) state.dpa.dokumen = [];
  state.dpa.dokumen = state.dpa.dokumen.filter((row) => row && row.id && row.fileName).map(bentukDokumenDpa);
  if (!state.dpa.dokumen.length && state.dpa.fileName) {
    state.dpa.dokumen.push(bentukDokumenDpa({
      id: "dpa-lama",
      fileName: state.dpa.fileName,
      mimeType: state.dpa.mimeType,
      size: state.dpa.size,
      uploadedAt: state.dpa.uploadedAt,
      jenis: "DPA",
      subKegiatan: (state.anggaran && state.anggaran.subKegiatan) || "",
      nomorDokumen: "",
      pagu: Number(state.anggaran && state.anggaran.pagu) || 0,
      catatan: state.dpa.catatan || "",
      aktif: true
    }));
    state.dpa.selectedId = "dpa-lama";
  }
  if (!state.anggaran.pekerjaan) state.anggaran.pekerjaan = "";
  if (!state.anggaran.kodeKegiatan) state.anggaran.kodeKegiatan = "";
  if (!state.anggaran.kodeSubKegiatan) state.anggaran.kodeSubKegiatan = "";
  if (!state.anggaran.dpaId) state.anggaran.dpaId = "";
  state.anggaran.konsolidasi = Boolean(state.anggaran.konsolidasi);
  state.anggaran.gabungan = bentukGabunganDpa(state.anggaran.gabungan);
  sinkronDpaAktif(state);
  if (!state.ui) state.ui = getDefaultState().ui;
  if (state.ui.saringSisaPagu === undefined) state.ui.saringSisaPagu = true;
  if (state.ui.kontrakPicked === undefined) state.ui.kontrakPicked = false;
  if (!state.ui.pembayaranView) state.ui.pembayaranView = "hub";
  if (!["kontrak", "umum"].includes(state.ui.pembayaranFilter)) state.ui.pembayaranFilter = "semua";
  if (state.ui.pembayaranCari == null) state.ui.pembayaranCari = "";
  if (state.ui.pembayaranKontrakPicked === undefined) state.ui.pembayaranKontrakPicked = false;
  if (!state.ui.selectedDocUmum) state.ui.selectedDocUmum = "rekap_pembayaran";
  if (!state.ui.koreksiMode) state.ui.koreksiMode = "ringkas";
  if (!state.ui.negoMode) state.ui.negoMode = "ringkas";
  ensureKoreksiShape(state);
  ensureNegosiasiShape(state);
  ensureEvaluasiShape(state);
  ensureSppbjShape(state);
  ensurePenawaranShape(state);
  ensureHpsShape(state);
  ensureUndanganShape(state);
  ensureKontrakCetakShape(state);
  ensureSpmkShape(state);
  ensurePdnShape(state);
  if (typeof ensureDaftarPejabat === "function") ensureDaftarPejabat(state);
  if (typeof ensureDaftarPenyedia === "function") ensureDaftarPenyedia(state);
  if (typeof ensurePencairanShape === "function") ensurePencairanShape(state);
  if (!Array.isArray(state.paketList) || !state.paketList.length) {
    state.paketList = [{
      id: state.ui.selectedPaketId || "paket-1",
      kontrak: state.kontrak,
      pencairan: state.pencairan,
      anggaran: salinAnggaran(state.anggaran),
      pejabatPilihan: typeof pastikanPilihanPejabat === "function" ? pastikanPilihanPejabat(state, state.pejabatPilihan) : undefined,
      penyediaId: typeof pastikanPenyediaId === "function" ? pastikanPenyediaId(state, state.penyediaId) : undefined
    }];
  }
  if (!state.ui.selectedPaketId || !state.paketList.find((p) => p.id === state.ui.selectedPaketId)) {
    state.ui.selectedPaketId = state.paketList[0].id;
  }
  const active = state.paketList.find((p) => p.id === state.ui.selectedPaketId);
  if (!active.kontrak || typeof active.kontrak !== "object") active.kontrak = state.kontrak;
  if (!active.kontrak.nomor || typeof active.kontrak.nomor !== "object") active.kontrak.nomor = Object.assign({}, defaults.kontrak.nomor);
  if (!active.kontrak.tanggal || typeof active.kontrak.tanggal !== "object") active.kontrak.tanggal = Object.assign({}, defaults.kontrak.tanggal);
  if (!Array.isArray(active.pencairan)) active.pencairan = Array.isArray(state.pencairan) ? state.pencairan : defaults.pencairan;
  state.paketList.forEach((paket) => {
    if (!paket.anggaran || typeof paket.anggaran !== "object") paket.anggaran = salinAnggaran(state.anggaran);
    else paket.anggaran = salinAnggaran(paket.anggaran);
    if (typeof pastikanPilihanPejabat === "function") paket.pejabatPilihan = pastikanPilihanPejabat(state, paket.pejabatPilihan || state.pejabatPilihan);
    if (typeof pastikanPenyediaId === "function") paket.penyediaId = pastikanPenyediaId(state, paket.penyediaId || state.penyediaId);
  });
  state.kontrak = active.kontrak;
  state.pencairan = active.pencairan;
  if (active.anggaran) state.anggaran = salinAnggaran(Object.assign({}, state.anggaran, active.anggaran));
  if (typeof ensureDaftarPejabat === "function") {
    state.pejabatPilihan = pastikanPilihanPejabat(state, active.pejabatPilihan || state.pejabatPilihan);
    terapkanPejabatPaket(state);
  }
  if (typeof ensureDaftarPenyedia === "function") {
    state.penyediaId = pastikanPenyediaId(state, active.penyediaId || state.penyediaId);
    terapkanPenyediaPaket(state);
  }
  if (Array.isArray(state.pencairan)) {
    state.pencairan.forEach((tr) => {
      if (!tr || typeof tr !== "object") return;
      if (!tr.ppnMode) tr.ppnMode = "FTZ_0";
      if (!tr.pphMode) tr.pphMode = "PPH23";
      if (tr.dendaMode !== "DENDA_1_1000") tr.dendaMode = "NONE";
    });
  }
  if (typeof pastikanSumberKontrak === "function") {
    pastikanSumberKontrak(state.kontrak);
    state.paketList.forEach((paket) => pastikanSumberKontrak(paket.kontrak));
  }
  if (state.koreksi && typeof labelMetodePaket === "function" && typeof sumberProsesKontrak === "function") {
    const sumber = sumberProsesKontrak(state.kontrak);
    const metodeLama = state.koreksi.metodePengadaan || "";
    if (sumber !== "PENCATATAN_NON_TENDER" && (!metodeLama || /Pengadaan Langsung/.test(metodeLama))) {
      state.koreksi.metodePengadaan = labelMetodePaket(state);
    }
  }
  if (typeof sinkronIdentitasSistem === "function") sinkronIdentitasSistem(state);
  if (typeof selaraskanSemuaAnggaranDpa === "function") selaraskanSemuaAnggaranDpa(state);
  if (typeof ensurePencairanShape === "function") ensurePencairanShape(state);
  if (typeof ensureLokasiSerahTerima === "function") ensureLokasiSerahTerima(state);
  return state;
}

function ensureKoreksiShape(state) {
  const fresh = getDefaultState();
  if (!state.opd) state.opd = fresh.opd;
  state.opd.faksimile = state.opd.faksimile || "";
  state.opd.laman = state.opd.laman || state.opd.website || "";
  state.opd.website = state.opd.website || state.opd.laman || "";
  state.opd.logoDataUrl = state.opd.logoDataUrl || "";
  if (!state.pejabat) state.pejabat = fresh.pejabat;
  if (!state.pejabat.pp) state.pejabat.pp = fresh.pejabat.pp;
  if (state.pejabat.pp.skNomor === undefined) state.pejabat.pp.skNomor = "";
  if (typeof ensureDaftarPejabat === "function") ensureDaftarPejabat(state);
  if (!state.rekanan) state.rekanan = fresh.rekanan;
  if (!state.rekanan.statusPkp) state.rekanan.statusPkp = "";
  if (typeof ensureDaftarPenyedia === "function") ensureDaftarPenyedia(state);
  if (!state.anggaran || typeof state.anggaran !== "object") state.anggaran = fresh.anggaran;
  if (!state.kontrak) state.kontrak = fresh.kontrak;
  if (!state.kontrak.nomor) state.kontrak.nomor = fresh.kontrak.nomor;
  if (!state.kontrak.tanggal) state.kontrak.tanggal = fresh.kontrak.tanggal;
  if (!Array.isArray(state.kontrak.items)) state.kontrak.items = fresh.kontrak.items;
  if (!Array.isArray(state.pencairan) || !state.pencairan.length) state.pencairan = fresh.pencairan;
  state.pencairan.forEach((tr) => {
    if (!tr.ppnMode) tr.ppnMode = "FTZ_0";
    if (!tr.pphMode) tr.pphMode = "PPH23";
    if (tr.dendaMode !== "DENDA_1_1000") tr.dendaMode = "NONE";
  });
  if (!state.kontrak.objekPekerjaan) state.kontrak.objekPekerjaan = state.kontrak.namaPaket || "";
  if (typeof pastikanSumberKontrak === "function") pastikanSumberKontrak(state.kontrak);
  const cfg = defaultKoreksiConfig();
  if (!state.koreksi || typeof state.koreksi !== "object") {
    state.koreksi = { ...cfg, totalPenawaranTertulis: null };
  }
  Object.keys(cfg).forEach((key) => {
    if (key === "totalPenawaranTertulis") return;
    if (state.koreksi[key] === undefined || state.koreksi[key] === null || state.koreksi[key] === "") state.koreksi[key] = cfg[key];
  });
  if (!Array.isArray(state.koreksi.dasarHukum) || !state.koreksi.dasarHukum.length) state.koreksi.dasarHukum = cfg.dasarHukum.slice();
  state.koreksi.tarifPpnPersen = Number(state.koreksi.tarifPpnPersen) || 11;
  state.koreksi.tampilkanTtdPenyedia = Boolean(state.koreksi.tampilkanTtdPenyedia);
  state.koreksi.tampilkanSen = Boolean(state.koreksi.tampilkanSen);
  if (state.koreksi.totalPenawaranTertulis === undefined || state.koreksi.totalPenawaranTertulis === null || state.koreksi.totalPenawaranTertulis === "") {
    state.koreksi.totalPenawaranTertulis = null;
  } else {
    state.koreksi.totalPenawaranTertulis = Number(state.koreksi.totalPenawaranTertulis);
  }
  if (!Array.isArray(state.hariLiburNasional)) state.hariLiburNasional = defaultHariLibur(state.opd.tahunAnggaran);
  (state.kontrak.items || []).forEach((it, idx) => {
    if (!it.kode) it.kode = hurufItem(idx);
    if (!it.jenisBaris) it.jenisBaris = "item";
    if (!it.jenisItem) it.jenisItem = "HS";
    if (it.jumlahPenawaranTertulis === undefined || it.jumlahPenawaranTertulis === "") it.jumlahPenawaranTertulis = null;
    if (it.hargaPen === "") it.hargaPen = null;
    if (it.spesifikasiRingkas == null) it.spesifikasiRingkas = "";
  });
  (state.paketList || []).forEach((paket) => {
    if (!paket.kontrak) return;
    if (!paket.kontrak.objekPekerjaan) paket.kontrak.objekPekerjaan = paket.kontrak.namaPaket || "";
    if (typeof pastikanSumberKontrak === "function") pastikanSumberKontrak(paket.kontrak);
    (paket.kontrak.items || []).forEach((it, idx) => {
      if (!it.kode) it.kode = hurufItem(idx);
      if (!it.jenisBaris) it.jenisBaris = "item";
      if (!it.jenisItem) it.jenisItem = "HS";
      if (it.jumlahPenawaranTertulis === undefined || it.jumlahPenawaranTertulis === "") it.jumlahPenawaranTertulis = null;
    });
  });
}

function syncItemNegosiasi(it) {
  if (it.hsNegosiasi === undefined || it.hsNegosiasi === null || it.hsNegosiasi === "") {
    it.hsNegosiasi = it.hargaNego == null || it.hargaNego === "" ? 0 : Number(it.hargaNego) || 0;
  } else {
    it.hsNegosiasi = Number(it.hsNegosiasi) || 0;
  }
  it.hargaNego = it.hsNegosiasi;
  if (it.volHps != null) it.volNego = Number(it.volHps) || 0;
}

function sinkronMasaPelaksanaan(state) {
  if (!state || !state.kontrak) return 0;
  const mulai = state.kontrak.tanggal && state.kontrak.tanggal.mulai;
  const selesai = state.kontrak.tanggal && state.kontrak.tanggal.selesai;
  const hitung = typeof hitungHariKalender === "function" ? hitungHariKalender(mulai, selesai) : 0;
  state.kontrak.masaPelaksanaanHari = hitung || 0;
  if (state.negosiasi) state.negosiasi.masaPelaksanaanHari = state.kontrak.masaPelaksanaanHari;
  return state.kontrak.masaPelaksanaanHari;
}

function ensureNegosiasiShape(state) {
  const cfg = defaultNegosiasiConfig();
  if (!state.negosiasi || typeof state.negosiasi !== "object") state.negosiasi = defaultNegosiasiConfig();
  ["jamMulaiNegosiasi", "jamSelesaiNegosiasi", "ukuranKertas", "orientasi", "fontCetak"].forEach((key) => {
    if (!state.negosiasi[key]) state.negosiasi[key] = cfg[key];
  });
  if (!state.kontrak) return;
  sinkronMasaPelaksanaan(state);
  if (!Array.isArray(state.negosiasi.aspekKlarifikasiTeknis) || !state.negosiasi.aspekKlarifikasiTeknis.length) {
    state.negosiasi.aspekKlarifikasiTeknis = defaultAspekKlarifikasi();
  }
  state.negosiasi.aspekKlarifikasiTeknis.forEach((row, idx) => {
    if (!row.id) row.id = "asp-" + (idx + 1);
    if (!row.status) row.status = "CATATAN";
    row.aspek = row.aspek || "";
    row.hasilKlarifikasi = row.hasilKlarifikasi || "";
  });
  (state.kontrak.items || []).forEach(syncItemNegosiasi);
  (state.paketList || []).forEach((paket) => {
    if (paket.kontrak && Array.isArray(paket.kontrak.items)) paket.kontrak.items.forEach(syncItemNegosiasi);
  });
}

function ensureEvaluasiShape(state) {
  const cfg = defaultEvaluasiConfig();
  if (!state.evaluasiBa || typeof state.evaluasiBa !== "object") state.evaluasiBa = defaultEvaluasiConfig();
  ["jamMulaiEvaluasi", "jamSelesaiEvaluasi", "metodeEvaluasi", "satuanMasaBerlakuPenawaran", "ukuranKertas", "orientasi", "fontCetak"].forEach((key) => {
    if (!state.evaluasiBa[key]) state.evaluasiBa[key] = cfg[key];
  });
  if (state.evaluasiBa.masaBerlakuPenawaranHari == null || state.evaluasiBa.masaBerlakuPenawaranHari === "") state.evaluasiBa.masaBerlakuPenawaranHari = 15;
  state.evaluasiBa.masaBerlakuPenawaranHari = Number(state.evaluasiBa.masaBerlakuPenawaranHari) || 15;
  state.evaluasiBa.menggunakanSuratKuasa = Boolean(state.evaluasiBa.menggunakanSuratKuasa);
  if (!Array.isArray(state.evaluasiBa.evaluasiAdm) || state.evaluasiBa.evaluasiAdm.length < 7) state.evaluasiBa.evaluasiAdm = defaultEvaluasiAdm();
  if (!Array.isArray(state.evaluasiBa.evaluasiTeknis) || state.evaluasiBa.evaluasiTeknis.length < 5) state.evaluasiBa.evaluasiTeknis = defaultEvaluasiTeknis();
  if (!Array.isArray(state.evaluasiBa.evaluasiKualifikasi) || state.evaluasiBa.evaluasiKualifikasi.length < 7) state.evaluasiBa.evaluasiKualifikasi = defaultEvaluasiKualifikasi();
  if (state.kontrak) {
    if (!state.kontrak.nomor) state.kontrak.nomor = {};
    if (!state.kontrak.tanggal) state.kontrak.tanggal = {};
    if (!state.kontrak.nomor.evaluasi) state.kontrak.nomor.evaluasi = "028.1b/BA-EP/PP/SEKR-DISDIK/V/2026";
    if (!state.kontrak.tanggal.evaluasi) state.kontrak.tanggal.evaluasi = state.kontrak.tanggal.koreksi || "2026-05-14";
  }
  applySuratKuasaRule(state);
}

function ensureSppbjShape(state) {
  const cfg = defaultSppbjConfig();
  if (!state.sppbj || typeof state.sppbj !== "object") state.sppbj = defaultSppbjConfig();
  ["lampiranSppbj", "tanggalBahp", "batasTtdSpk", "tempatTtdSpk", "jabatanPenandatanganSppbj", "dasarHukumSppbj", "ukuranKertas", "fontCetak"].forEach((key) => {
    if (state.sppbj[key] === undefined || state.sppbj[key] === null || state.sppbj[key] === "") state.sppbj[key] = cfg[key];
  });
  if (state.sppbj.nomorBahp == null) state.sppbj.nomorBahp = "";
  if (state.sppbj.persenJaminanPelaksanaan == null || state.sppbj.persenJaminanPelaksanaan === "") state.sppbj.persenJaminanPelaksanaan = 5;
  state.sppbj.persenJaminanPelaksanaan = Number(state.sppbj.persenJaminanPelaksanaan) || 0;
  if (state.sppbj.masaBerlakuJaminanHari == null) state.sppbj.masaBerlakuJaminanHari = "";
  state.sppbj.wajibJaminanPelaksanaan = Boolean(state.sppbj.wajibJaminanPelaksanaan);
  state.sppbj.jaminanDari80PersenHps = Boolean(state.sppbj.jaminanDari80PersenHps);
  if (state.sppbj.jabatanPenandatanganSppbj !== "PA_MERANGKAP_PPK") state.sppbj.jabatanPenandatanganSppbj = "PPK";
  if (!Array.isArray(state.sppbj.tembusanSppbj) || !state.sppbj.tembusanSppbj.length) state.sppbj.tembusanSppbj = cfg.tembusanSppbj.slice();
  if (state.kontrak && state.kontrak.nomor && state.kontrak.nomor.sppbj === "001/SPPBJ/DISDIK/V/2026") {
    state.kontrak.nomor.sppbj = "046.1/SPPBJ/NT/SEKR-DISDIK/V/2026";
  }
  if (state.kontrak && state.kontrak.tanggal && !state.kontrak.tanggal.sppbj) state.kontrak.tanggal.sppbj = "2026-05-18";
}

function ensurePenawaranShape(state) {
  const cfg = defaultPenawaranConfig();
  if (!state.penawaran || typeof state.penawaran !== "object") state.penawaran = defaultPenawaranConfig();
  ["lampiranPenawaran", "kotaPenawaran", "satuanMasaBerlakuPenawaran", "ukuranKertas", "fontCetak"].forEach((key) => {
    if (!state.penawaran[key]) state.penawaran[key] = cfg[key];
  });
  if (state.penawaran.masaBerlakuPenawaranHari == null || state.penawaran.masaBerlakuPenawaranHari === "") state.penawaran.masaBerlakuPenawaranHari = 15;
  state.penawaran.masaBerlakuPenawaranHari = Number(state.penawaran.masaBerlakuPenawaranHari) || 15;
  state.penawaran.satuanMasaBerlakuPenawaran = state.penawaran.satuanMasaBerlakuPenawaran === "HARI_KERJA" || state.penawaran.satuanMasaBerlakuPenawaran === "HK_KERJA" ? "HARI_KERJA" : "HARI_KALENDER";
  state.penawaran.tampilkanAreaMeterai = state.penawaran.tampilkanAreaMeterai !== false;
  state.penawaran.cetakPanduanMeterai = Boolean(state.penawaran.cetakPanduanMeterai);
  state.penawaran.ujiMarginKop = Boolean(state.penawaran.ujiMarginKop);
  if (!Array.isArray(state.penawaran.daftarLampiranPenawaran) || !state.penawaran.daftarLampiranPenawaran.length) {
    state.penawaran.daftarLampiranPenawaran = cfg.daftarLampiranPenawaran.slice();
  }
  if (!state.penawaran.kopPenyediaConfig || typeof state.penawaran.kopPenyediaConfig !== "object") state.penawaran.kopPenyediaConfig = { ...cfg.kopPenyediaConfig };
  const kop = state.penawaran.kopPenyediaConfig;
  const tinggi = Number(kop.tinggiRuangKopMm);
  kop.tinggiRuangKopMm = Number.isFinite(tinggi) ? Math.max(0, Math.min(80, tinggi)) : 40;
  kop.ruangKopDiSemuaHalaman = kop.ruangKopDiSemuaHalaman !== false;
  kop.tampilkanPanduanDiPreview = kop.tampilkanPanduanDiPreview !== false;
  if (!kop.labelPanduanPreview) kop.labelPanduanPreview = cfg.kopPenyediaConfig.labelPanduanPreview;
  if (kop.gambarKopDataUrl === undefined) kop.gambarKopDataUrl = null;
  kop.modeCetakKop = kop.modeCetakKop === "GAMBAR_UPLOAD" ? "GAMBAR_UPLOAD" : "KOSONG";
  if (state.kontrak && state.kontrak.nomor && !state.kontrak.nomor.penawaran) state.kontrak.nomor.penawaran = "0012/PNW/SIBH/V/2026";
  if (state.kontrak && state.kontrak.tanggal && !state.kontrak.tanggal.penawaran) state.kontrak.tanggal.penawaran = "2026-05-13";
  if (typeof sinkronPenawaranKeModulLain === "function") sinkronPenawaranKeModulLain(state);
}

function ensurePdnShape(state) {
  const cfg = defaultPdnConfig();
  if (!state.pdn || typeof state.pdn !== "object") state.pdn = defaultPdnConfig();
  if (state.pdn.nomorSuratPdn == null) state.pdn.nomorSuratPdn = cfg.nomorSuratPdn;
  if (state.pdn.tampilkanNomorSuratPdn === undefined) state.pdn.tampilkanNomorSuratPdn = true;
  if (!state.pdn.tanggalSuratPdn) state.pdn.tanggalSuratPdn = cfg.tanggalSuratPdn;
  if (!["PA", "KPA", "KABID_LAINNYA"].includes(state.pdn.penandatanganPdn)) state.pdn.penandatanganPdn = "PPK";
  if (!state.pdn.labelJabatanTampilPdn) state.pdn.labelJabatanTampilPdn = cfg.labelJabatanTampilPdn;
  if (!["BARANG_PDN", "CAMPURAN_DENGAN_JUSTIFIKASI"].includes(state.pdn.cakupanPdn)) state.pdn.cakupanPdn = "JASA_DAN_BAHAN_LOKAL";
  if (state.pdn.justifikasiImporOpsional == null) state.pdn.justifikasiImporOpsional = "";
  state.pdn.tampilkanTabelStatusTkdnItem = Boolean(state.pdn.tampilkanTabelStatusTkdnItem);
  if (!Array.isArray(state.pdn.dataTkdnItems)) state.pdn.dataTkdnItems = [];
  const items = (state.kontrak && state.kontrak.items) || [];
  items.forEach((it, idx) => {
    const id = it.kode || ("item-" + idx);
    if (!state.pdn.dataTkdnItems.find((row) => row.itemId === id)) {
      state.pdn.dataTkdnItems.push({ itemId: id, statusPdn: "JASA_LOKAL", nilaiTkdnPersen: "", nomorSertifikatTkdn: "", sumberVerifikasi: "" });
    }
  });
  if (state.pdn.ukuranKertas !== "F4") state.pdn.ukuranKertas = "A4";
  if (!state.pdn.fontCetak) state.pdn.fontCetak = cfg.fontCetak;
  if (!state.pejabat.kpa) state.pejabat.kpa = { nama: "", nip: "", jabatan: "Kuasa Pengguna Anggaran" };
  if (!state.pejabat.kabid) state.pejabat.kabid = { nama: "", nip: "", jabatan: "Kepala Bidang" };
  ["pa", "ppk", "kpa", "kabid"].forEach((key) => {
    const orang = state.pejabat[key];
    if (!orang) return;
    if (!orang.jabatanResmi) orang.jabatanResmi = orang.jabatan || "";
    if (!orang.unitKerja) orang.unitKerja = (state.opd && state.opd.namaOpd) || "";
    if (!orang.alamatUnit) orang.alamatUnit = (state.opd && state.opd.alamat) || "";
  });
  if (state.kontrak && state.kontrak.tanggal && !state.kontrak.tanggal.tkdn) state.kontrak.tanggal.tkdn = state.pdn.tanggalSuratPdn;
  if (typeof sinkronkanPdn === "function") sinkronkanPdn(state);
}

function ensureSpmkShape(state) {
  const cfg = defaultSpmkConfig();
  if (!state.spmk || typeof state.spmk !== "object") state.spmk = defaultSpmkConfig();
  if (!state.spmk.nomorSpmk) state.spmk.nomorSpmk = (state.kontrak && state.kontrak.nomor && state.kontrak.nomor.spmk) || cfg.nomorSpmk;
  if (!state.spmk.tanggalSpmk) state.spmk.tanggalSpmk = (state.kontrak && state.kontrak.tanggal && state.kontrak.tanggal.spmk) || cfg.tanggalSpmk;
  if (!state.spmk.skPengangkatanPaAtauPpk) state.spmk.skPengangkatanPaAtauPpk = { ...cfg.skPengangkatanPaAtauPpk };
  if (!state.spmk.skPengangkatanPaAtauPpk.nomorSk) state.spmk.skPengangkatanPaAtauPpk.nomorSk = cfg.skPengangkatanPaAtauPpk.nomorSk;
  if (!state.spmk.skPengangkatanPaAtauPpk.tanggalSk) state.spmk.skPengangkatanPaAtauPpk.tanggalSk = cfg.skPengangkatanPaAtauPpk.tanggalSk;
  if (!state.spmk.skPptk) state.spmk.skPptk = { nomorSk: "" };
  if (typeof ensureDaftarPejabat === "function") ensureDaftarPejabat(state);
  if (typeof sinkronSkDariPejabat === "function") sinkronSkDariPejabat(state);
  else {
    if (state.spmk.skPengangkatanPaAtauPpk.jenisSk !== "KEPUTUSAN_KEPALA_DINAS") state.spmk.skPengangkatanPaAtauPpk.jenisSk = "KEPUTUSAN_WALI_KOTA";
    if (!state.spmk.skPengangkatanPaAtauPpk.nomorSk) state.spmk.skPengangkatanPaAtauPpk.nomorSk = cfg.skPengangkatanPaAtauPpk.nomorSk;
    if (!state.spmk.skPengangkatanPaAtauPpk.tanggalSk) state.spmk.skPengangkatanPaAtauPpk.tanggalSk = cfg.skPengangkatanPaAtauPpk.tanggalSk;
    if (state.spmk.skPengangkatanPaAtauPpk.jabatanDalamSk !== "PPK") state.spmk.skPengangkatanPaAtauPpk.jabatanDalamSk = "PA_MERANGKAP_PPK";
  }
  state.spmk.batasMulaiKerjaHari = Number(state.spmk.batasMulaiKerjaHari) || 1;
  if (state.spmk.modeRedaksiIsiSpmk !== "MENUNGGU_TTD_KONTRAK") state.spmk.modeRedaksiIsiSpmk = "PASCA_KONTRAK";
  if (state.spmk.tampilkanRincianItemDiKetentuan === undefined) state.spmk.tampilkanRincianItemDiKetentuan = true;
  if (!state.spmk.jabatanDirekturPenyedia) state.spmk.jabatanDirekturPenyedia = (state.rekanan && state.rekanan.jabatan) || "Direktur";
  if (state.spmk.ukuranKertas !== "F4") state.spmk.ukuranKertas = "A4";
  if (!state.spmk.fontCetak) state.spmk.fontCetak = cfg.fontCetak;
  if (typeof sinkronkanSpmk === "function") sinkronkanSpmk(state);
}

function ensureKontrakCetakShape(state) {
  const cfg = defaultKontrakCetakConfig();
  if (!state.kontrakCetak || typeof state.kontrakCetak !== "object") state.kontrakCetak = defaultKontrakCetakConfig();
  if (state.kontrakCetak.jenisKontrak !== "SP") state.kontrakCetak.jenisKontrak = state.kontrak && state.kontrak.mode === "SP" ? "SP" : "SPK";
  if (!state.kontrakCetak.nomorKontrakSpk) state.kontrakCetak.nomorKontrakSpk = (state.kontrak && state.kontrak.nomor && state.kontrak.mode !== "SP" && state.kontrak.nomor.spk) || cfg.nomorKontrakSpk;
  if (!state.kontrakCetak.nomorKontrakSp) state.kontrakCetak.nomorKontrakSp = cfg.nomorKontrakSp;
  if (!state.kontrakCetak.tanggalKontrak) state.kontrakCetak.tanggalKontrak = (state.kontrak && state.kontrak.tanggal && state.kontrak.tanggal.spk) || cfg.tanggalKontrak;
  if (state.kontrakCetak.dasarPengenaanDenda !== "BAGIAN_KONTRAK") state.kontrakCetak.dasarPengenaanDenda = "TOTAL_KONTRAK";
  if (!state.kontrakCetak.sumberDanaTampil) state.kontrakCetak.sumberDanaTampil = (state.anggaran && state.anggaran.sumberDana) || cfg.sumberDanaTampil;
  state.kontrakCetak.persenPph23 = Number(state.kontrakCetak.persenPph23);
  if (!Number.isFinite(state.kontrakCetak.persenPph23)) state.kontrakCetak.persenPph23 = cfg.persenPph23;
  if (state.kontrakCetak.dikenakanPph23 === undefined) state.kontrakCetak.dikenakanPph23 = true;
  if (!state.kontrakCetak.rekeningBankPenyedia) state.kontrakCetak.rekeningBankPenyedia = { namaBank: "", nomorRekening: "", atasNama: "" };
  if (state.kontrakCetak.tampilkanSyaratUmum === undefined) state.kontrakCetak.tampilkanSyaratUmum = true;
  if (!Array.isArray(state.kontrakCetak.klausulSyaratUmumSpk) || !state.kontrakCetak.klausulSyaratUmumSpk.length) state.kontrakCetak.klausulSyaratUmumSpk = defaultKlausulSpk();
  if (!Array.isArray(state.kontrakCetak.klausulSyaratUmumSp) || !state.kontrakCetak.klausulSyaratUmumSp.length) state.kontrakCetak.klausulSyaratUmumSp = defaultKlausulSp();
  if (state.kontrakCetak.ukuranKertas !== "F4") state.kontrakCetak.ukuranKertas = "A4";
  if (!state.kontrakCetak.fontCetak) state.kontrakCetak.fontCetak = cfg.fontCetak;
  if (!state.kontrakCetak.epurchasingMeta || typeof state.kontrakCetak.epurchasingMeta !== "object") state.kontrakCetak.epurchasingMeta = cfg.epurchasingMeta;
  if (state.kontrakCetak.epurchasingMeta.platform !== "TOKO_DARING") state.kontrakCetak.epurchasingMeta.platform = "KATALOG_ELEKTRONIK_INAPROC";
  state.kontrakCetak.epurchasingMeta.biayaOngkirTotal = Number(state.kontrakCetak.epurchasingMeta.biayaOngkirTotal) || 0;
  if (typeof sinkronkanKontrakAktif === "function") sinkronkanKontrakAktif(state);
}

function ensureUndanganShape(state) {
  const cfg = defaultUndanganConfig();
  if (!state.undangan || typeof state.undangan !== "object") state.undangan = defaultUndanganConfig();
  if (!state.undangan.lampiranUndangan) state.undangan.lampiranUndangan = cfg.lampiranUndangan;
  if (!state.undangan.teleponLayananPengadaan) state.undangan.teleponLayananPengadaan = cfg.teleponLayananPengadaan;
  state.undangan.tampilkanLampiranJadwalGantt = Boolean(state.undangan.tampilkanLampiranJadwalGantt);
  if (state.undangan.ukuranKertas !== "F4") state.undangan.ukuranKertas = "A4";
  if (!state.undangan.fontCetak) state.undangan.fontCetak = cfg.fontCetak;
  if (!Array.isArray(state.undangan.jadwalPengadaan) || !state.undangan.jadwalPengadaan.length) {
    state.undangan.jadwalPengadaan = cfg.jadwalPengadaan.map((row) => ({ ...row }));
  }
  state.undangan.jadwalPengadaan.forEach((row, idx) => {
    if (!row.id) row.id = "tahap-" + idx;
    if (!row.tanggalSelesai) row.tanggalSelesai = row.tanggalMulai || "";
    row.tampilDiUndangan = row.tampilDiUndangan !== false;
  });
  if (state.kontrak && state.kontrak.nomor) {
    state.kontrak.nomor.undangan = String(state.kontrak.nomor.undangan || cfg.nomorUndangan).trim().replace(/\s*\/\s*/g, "/");
    state.undangan.nomorUndangan = state.kontrak.nomor.undangan;
  }
  if (state.kontrak && state.kontrak.tanggal) {
    if (!state.kontrak.tanggal.undangan) state.kontrak.tanggal.undangan = cfg.tanggalUndangan;
    state.undangan.tanggalUndangan = state.kontrak.tanggal.undangan;
  }
  if (typeof salinTanggalProsesKeJadwal === "function") salinTanggalProsesKeJadwal(state);
  else if (typeof salinJadwalKeKontrak === "function") salinJadwalKeKontrak(state);
}

function ensureHpsShape(state) {
  const cfg = defaultHpsConfig();
  if (!state.hps || typeof state.hps !== "object") state.hps = defaultHpsConfig();
  state.hps.modeDokumenHps = state.hps.modeDokumenHps === "BQ" ? "BQ" : "HPS";
  if (state.hps.nomorHps == null) state.hps.nomorHps = "";
  if (!state.hps.tanggalHps) state.hps.tanggalHps = cfg.tanggalHps;
  if (!state.hps.batasAkhirPemasukanPenawaran) state.hps.batasAkhirPemasukanPenawaran = cfg.batasAkhirPemasukanPenawaran;
  if (state.hps.modeDokumenHps === "BQ") {
    state.hps.tampilkanCatatanKerahasiaan = false;
    state.hps.tampilkanInfoSisaPagu = false;
    state.hps.tampilkanLampiranSumberHps = false;
  } else {
    state.hps.tampilkanCatatanKerahasiaan = state.hps.tampilkanCatatanKerahasiaan !== false;
    state.hps.tampilkanInfoSisaPagu = state.hps.tampilkanInfoSisaPagu !== false;
    state.hps.tampilkanLampiranSumberHps = Boolean(state.hps.tampilkanLampiranSumberHps);
  }
  if (state.hps.ukuranKertas !== "F4") state.hps.ukuranKertas = "A4";
  if (!state.hps.fontCetak) state.hps.fontCetak = cfg.fontCetak;
  if (!Array.isArray(state.hps.sumberReferensiHps)) state.hps.sumberReferensiHps = [];
}

function salinHargaKoreksiKeNegosiasi(state) {
  (state.kontrak.items || []).forEach((it) => {
    if (it.jenisBaris === "header") return;
    const hs = it.hargaPen == null || it.hargaPen === "" ? 0 : Number(it.hargaPen) || 0;
    it.hsNegosiasi = hs;
    it.hargaNego = hs;
    it.volNego = Number(it.volHps) || 0;
  });
}

function hasDpaFile(state) {
  return daftarDpa(state).length > 0 || Boolean(state && state.dpa && state.dpa.fileName);
}

function syncDpaChecklist(state) {
  const docs = daftarDpa(state);
  const uploaded = docs.length > 0 || Boolean(state && state.dpa && state.dpa.fileName);
  const ket = docs.length > 1 ? docs.length + " berkas rujukan" : (uploaded ? "Rujukan: " + ((docs[0] && docs[0].fileName) || state.dpa.fileName) : "Belum diunggah");
  (state.pencairan || []).forEach((term) => {
    const row = (term.checklistAdm || []).find((c) => c.id === "c1");
    if (!row) return;
    row.status = uploaded ? "OK" : "NOK";
    row.ket = ket;
  });
}

const memoryState = {};

function siapkanTahunBaru(state, year) {
  const y = String(year || "2026");
  const fresh = getDefaultState();
  state.opd.tahunAnggaran = y;
  state.anggaran = salinAnggaran({
    sumberDana: "APBD Kota Batam Tahun Anggaran " + y
  });
  state.dpa = emptyDpa();
  state.rekanan = { nama: "", direktur: "", jabatan: "Direktur", alamat: "", npwp: "", statusPkp: "", bank: "", noRek: "" };
  state.daftarPenyedia = [penyediaBaru({ id: "py-1" })];
  state.penyediaId = "py-1";
  fresh.kontrak.namaPaket = "Paket baru 1";
  fresh.kontrak.objekPekerjaan = "";
  fresh.kontrak.items = [];
  fresh.kontrak.nomorPencatatan = "";
  fresh.kontrak.kodePaketSistem = "";
  fresh.kontrak.nomorPesananSistem = "";
  fresh.kontrak.nomor.spk = "001/SP/DISDIK/I/" + y;
  fresh.kontrak.nomor.sppbj = "001/SPPBJ/DISDIK/I/" + y;
  fresh.kontrak.nomor.spmk = "001/SPMK/DISDIK/I/" + y;
  fresh.kontrak.nomor.tkdn = "001/TKDN/DISDIK/I/" + y;
  state.kontrak = fresh.kontrak;
  state.pencairan = [defaultTermin(1, 0)];
  state.paketList = [{
    id: "paket-1",
    kontrak: state.kontrak,
    pencairan: state.pencairan,
    anggaran: salinAnggaran(state.anggaran),
    penyediaId: "py-1"
  }];
  if (state.ui) state.ui.selectedPaketId = "paket-1";
  state.unifiedContracts = [];
  state.disbursements = [];
  state.pencairanSeeded = true;
  state.hariLiburNasional = defaultHariLibur(y);
  return state;
}

function freshState(year) {
  const y = String(year || "2026");
  const fresh = ensureStateShape(getDefaultState());
  fresh.opd.tahunAnggaran = y;
  if (y !== "2026") siapkanTahunBaru(fresh, y);
  return fresh;
}

function loadState(year) {
  const y = String(year || activeYear);
  setActiveYear(y);
  if (memoryState[y]) return memoryState[y];
  try {
    let raw = localStorage.getItem(yearStorageKey(y));
    if (!raw && y === "2026") raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.opd && (parsed.kontrak || parsed.paketList)) {
        const state = ensureStateShape(parsed);
        state.opd.tahunAnggaran = y;
        memoryState[y] = state;
        return state;
      }
    }
  } catch (e) {}
  const fresh = freshState(y);
  memoryState[y] = fresh;
  return fresh;
}

async function hydrateState(year) {
  const y = String(year || activeYear);
  setActiveYear(y);
  const local = loadState(y);
  if (typeof remoteStoreAvailable !== "function" || await remoteStoreAvailable()) {
    try {
      const remote = await api("/api/workspace/" + y);
      if (remote && remote.state && !Array.isArray(remote.state) && remote.state.opd) {
        const state = ensureStateShape(remote.state);
        state.opd.tahunAnggaran = y;
        memoryState[y] = state;
        try { localStorage.setItem(yearStorageKey(y), JSON.stringify(state)); } catch (e) {}
        return state;
      }
    } catch (e) {}
  }
  memoryState[y] = local;
  return local;
}

function saveState(state) {
  const y = String((state && state.opd && state.opd.tahunAnggaran) || activeYear);
  setActiveYear(y);
  syncActivePaket(state);
  memoryState[y] = state;
  try { localStorage.setItem(yearStorageKey(y), JSON.stringify(state)); } catch (e) {}
  if (typeof remoteStoreAvailable === "function") {
    remoteStoreAvailable().then((ok) => {
      if (ok) api("/api/workspace/" + y, { method: "PUT", body: JSON.stringify({ state }) }).catch(() => {});
    });
    return;
  }
  if (typeof apiAvailable === "function") {
    apiAvailable().then((ok) => {
      if (ok) api("/api/workspace/" + y, { method: "PUT", body: JSON.stringify({ state }) }).catch(() => {});
    });
    return;
  }
  api("/api/workspace/" + y, { method: "PUT", body: JSON.stringify({ state }) }).catch(() => {});
}

function clearYearState(year) {
  delete memoryState[String(year)];
  try {
    localStorage.removeItem(yearStorageKey(year));
    if (String(year) === "2026") localStorage.removeItem(STORAGE_KEY);
  } catch (e) {}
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
    const hsNego = it.hsNegosiasi == null || it.hsNegosiasi === "" ? (Number(it.hargaNego) || 0) : (Number(it.hsNegosiasi) || 0);
    const volNego = state.kontrak.mode === "SPK" ? (Number(it.volHps) || 0) : (Number(it.volNego) || 0);
    nego += volNego * hsNego;
    ongkir += Number(it.ongkir) || 0;
  });
  let totalKontrak = nego + ongkir;
  if (typeof hitungKontrakState === "function") totalKontrak = hitungKontrakState(state).hasil.nilaiKontrakBruto;
  const totalPencairan = (state.pencairan || []).reduce((acc, t) => acc + (Number(t.bruto) || 0), 0);
  const hpsResmi = typeof buildHpsData === "function" && typeof hitungHps === "function"
    ? hitungHps(buildHpsData(state)).totalHps
    : hps + ongkir;
  return {
    hps: hpsResmi,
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

function calcTax(termin, state) {
  if (typeof hitungPajakTermin === "function") return hitungPajakTermin(termin, state);
  const bruto = Number(termin && termin.bruto) || 0;
  return { ppn: 0, ppnLabel: "PPN 0% (FTZ Batam / tidak dipungut)", pph: 0, pphLabel: "Tanpa potongan PPh", denda: 0, bersih: bruto, totalPungut: 0, barisTampil: [] };
}

function runGuardrails(state) {
  const issues = [];
  const tot = calcTotals(state);
  const k = state.kontrak;
  const t = k.tanggal;
  const totalSemua = (state.paketList || []).reduce((acc, paket) => {
    const items = (paket.kontrak && paket.kontrak.items) || [];
    return acc + items.reduce((sum, it) => {
      const hsNego = it.hsNegosiasi == null || it.hsNegosiasi === "" ? (Number(it.hargaNego) || 0) : (Number(it.hsNegosiasi) || 0);
      return sum + (Number(it.volHps) || 0) * hsNego + (Number(it.ongkir) || 0);
    }, 0);
  }, 0) || tot.totalKontrak;
  const paguAktif = dpaAktifUntukSub(state, state.anggaran && state.anggaran.subKegiatan);
  const paguPilihan = Number(state.anggaran && state.anggaran.pagu);
  const adaPilihanPagu = Boolean(state.anggaran && (state.anggaran.konsolidasi || state.anggaran.pekerjaan || state.anggaran.kodeRekening));
  const paguCek = adaPilihanPagu && Number.isFinite(paguPilihan) ? paguPilihan : (paguAktif && Number(paguAktif.pagu) > 0 ? Number(paguAktif.pagu) : 0);
  const bedaDpa = typeof peringatanAnggaranPaket === "function" ? peringatanAnggaranPaket(state) : "";
  if (bedaDpa) issues.push({ level: "warn", title: "Pekerjaan DPA tidak sesuai paket", detail: bedaDpa });
  const subAktifUnik = new Set(daftarDpa(state).filter((row) => row.aktif !== false && String(row.subKegiatan || "").trim()).map((row) => String(row.subKegiatan).trim().toLowerCase()));
  const nilaiCek = subAktifUnik.size > 1 ? tot.totalKontrak : totalSemua;
  if (nilaiCek > paguCek) {
    issues.push({ level: "error", title: "Nilai kontrak melebihi pagu DPA", detail: `${formatRupiah(nilaiCek)} > ${formatRupiah(paguCek)}` });
  }
  daftarDpa(state).filter((row) => row.aktif !== false && Number(row.pagu) > 0 && row.subKegiatan).forEach((row) => {
    const terpakai = (state.unifiedContracts || []).filter((c) => String(c.subKegiatan || "").trim().toLowerCase() === String(row.subKegiatan).trim().toLowerCase()).reduce((sum, c) => sum + (Number(c.nilaiKontrak) || 0), 0);
    if (terpakai > Number(row.pagu)) {
      issues.push({ level: "error", title: "Kontrak melebihi pagu " + row.subKegiatan, detail: `${formatRupiah(terpakai)} > ${formatRupiah(row.pagu)}` });
    }
  });
  if (!hasDpaFile(state)) {
    issues.push({ level: "warn", title: "DPA rujukan belum diunggah", detail: "Unggah berkas DPA agar pagu, kegiatan, dan kode rekening dapat dicek terhadap dokumen anggaran." });
  }
  if (typeof daftarLokasiKontrak === "function") {
    const lokasiSerah = daftarLokasiKontrak(state).filter((row) => String(row.nama || row.alamat || "").trim());
    if (!lokasiSerah.length) issues.push({ level: "error", title: "Lokasi serah terima belum diisi", detail: "Isi sekurang-kurangnya satu lokasi serah terima. Paket dapat diserahkan di lebih dari satu lokasi." });
  }
  if (tot.nego > tot.hps && k.mode === "SPK") {
    issues.push({ level: "error", title: "Nilai negosiasi melebihi HPS", detail: `${formatRupiah(tot.nego)} > ${formatRupiah(tot.hps)}` });
  }
  if (k.mode === "SPK" && (typeof paketProsesNonTender !== "function" || paketProsesNonTender(k))) {
    const limitMap = { BARANG: 200000000, JASA_LAINNYA: 200000000, KONSTRUKSI: 400000000, JASA_KONSULTANSI: 100000000 };
    const lim = limitMap[k.jenisPengadaan] || 200000000;
    if (tot.totalKontrak > lim) {
      issues.push({ level: "error", title: "Melebihi batas nilai SPK", detail: `Batas untuk jenis ini ${formatRupiah(lim)}.` });
    }
  }
  const seq = [];
  if (typeof paketProsesNonTender === "function" ? paketProsesNonTender(k) : k.mode === "SPK") seq.push(["Undangan", t.undangan], ["Penawaran", t.penawaran], ["Negosiasi", t.negosiasi]);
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
    if (!p || typeof p !== "object") return;
    const digits = String(p.nip || "").replace(/\s+/g, "");
    if (digits && !/^\d{18}$/.test(digits)) {
      issues.push({ level: "warn", title: `NIP ${p.jabatan} perlu dicek`, detail: "Standar NIP PNS 18 digit." });
    }
    if (!p.nama) issues.push({ level: "warn", title: `${p.jabatan} belum diisi`, detail: "Lengkapi master data pejabat." });
  });
  ["ppk", "pptk"].forEach((peran) => {
    const orang = state.pejabat && state.pejabat[peran];
    if (orang && orang.nama && !orang.skNomor) {
      issues.push({ level: "warn", title: "Nomor SK " + (orang.jabatan || peran) + " belum diisi", detail: "Isi nomor SK penetapan di Master Data. SPMK dan pencairan membaca nomor itu." });
    }
  });
  if (!state.rekanan.npwp) issues.push({ level: "warn", title: "NPWP penyedia belum diisi", detail: "Lengkapi NPWP penyedia di Master Data, lalu pilih penyedia itu di Input Paket." });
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
  if (state.kontrak && (typeof paketProsesNonTender === "function" ? paketProsesNonTender(state.kontrak) : state.kontrak.mode === "SPK") && typeof guardKoreksiAritmatik === "function") {
    const data = buildKoreksiData(state);
    guardKoreksiAritmatik(data, hitungKoreksiAritmatik(data)).forEach((issue) => issues.push(issue));
  }
  if (state.kontrak && (typeof paketProsesNonTender === "function" ? paketProsesNonTender(state.kontrak) : state.kontrak.mode === "SPK") && typeof guardNegosiasi === "function") {
    const dataNego = buildNegosiasiData(state);
    const koreksi = hitungKoreksiAritmatik(buildKoreksiData(state));
    guardNegosiasi(dataNego, hitungNegosiasi(dataNego, koreksi)).forEach((issue) => issues.push(issue));
  }
  if (state.kontrak && (typeof paketProsesNonTender === "function" ? paketProsesNonTender(state.kontrak) : state.kontrak.mode === "SPK") && typeof guardEvaluasi === "function") {
    const dataEva = buildEvaluasiData(state);
    const koreksiEva = hitungKoreksiAritmatik(buildKoreksiData(state));
    guardEvaluasi(dataEva, hitungEvaluasi(dataEva, koreksiEva)).forEach((issue) => issues.push(issue));
  }
  if (typeof guardHps === "function") {
    guardHps(state).forEach((issue) => issues.push(issue));
  }
  if (typeof guardUndangan === "function") {
    guardUndangan(state).forEach((issue) => issues.push(issue));
  }
  if (typeof guardKontrakCetak === "function") {
    guardKontrakCetak(state).forEach((issue) => issues.push(issue));
  }
  if (typeof guardSpmk === "function") {
    guardSpmk(state).forEach((issue) => issues.push(issue));
  }
  if (typeof guardSuratPdn === "function") {
    guardSuratPdn(state).forEach((issue) => issues.push(issue));
  }
  if (typeof guardPenawaran === "function") {
    guardPenawaran(state).forEach((issue) => issues.push(issue));
  }
  if (typeof guardSppbj === "function") {
    guardSppbj(state).forEach((issue) => issues.push(issue));
  }
  if (typeof guardRegisterPencairan === "function") {
    guardRegisterPencairan(state).forEach((issue) => issues.push(issue));
  }
  return issues;
}

function setByPath(obj, path, val) {
  const parts = path.split(".");
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) cur = cur[parts[i]];
  cur[parts[parts.length - 1]] = val;
}
