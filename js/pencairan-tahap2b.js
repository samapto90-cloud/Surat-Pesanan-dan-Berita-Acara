const TAHAP2B_DOC_IDS = ["resume", "ba_pem_adm", "lamp_ba_pem_adm", "ba_pemb", "lembar_penyerahan", "kartu_kendali", "bukti_kas"];
const BUNDLE_PRESETS = {
  semua: PRINT_DOCUMENTS.map((doc) => doc.id),
  kontrak: ["resume", "sppbj"],
  serah: ["ppbj", "lamp_ppbj", "bapp", "bast", "lamp_bast", "ba_peny", "lamp_ba_peny"],
  bayar: ["ba_pem_adm", "lamp_ba_pem_adm", "ba_pemb", "lembar_penyerahan", "kartu_kendali", "bukti_kas"]
};

function defaultChecklistAdm() {
  return [
    { id: "adm-1", no: "1", jenis: "Dokumen program/penganggaran (DPA)", status: "SESUAI", keterangan: "" },
    { id: "adm-2", no: "2", jenis: "SK PA/KPA/PPK dan SK PPTK", status: "SESUAI", keterangan: "" },
    { id: "adm-3", no: "3", jenis: "Pengumuman RUP pada aplikasi SIRUP", status: "SESUAI", keterangan: "" },
    { id: "adm-4a", no: "4a", jenis: "Dokumen persiapan pengadaan: HPS (PBJ yang perlu HPS)", status: "SESUAI", keterangan: "" },
    { id: "adm-4b", no: "4b", jenis: "Dokumen persiapan pengadaan: Spesifikasi teknis / KAK", status: "SESUAI", keterangan: "" },
    { id: "adm-4c", no: "4c", jenis: "Dokumen persiapan pengadaan: Gambar rencana (bila diperlukan)", status: "NA", keterangan: "" },
    { id: "adm-5", no: "5", jenis: "Dokumen proses pemilihan penyedia / E-Purchasing", status: "SESUAI", keterangan: "" },
    { id: "adm-6", no: "6", jenis: "Dokumen Kontrak (SPK/SP) dan perubahannya (jika ada)", status: "SESUAI", keterangan: "" },
    { id: "adm-7", no: "7", jenis: "Hasil cetak Pembayaran (BA Pembayaran pada SPSE / INAPROC)", status: "SESUAI", keterangan: "" },
    { id: "adm-8", no: "8", jenis: "Hasil cetak Layar (Form Realisasi / Pencatatan Non-Tender / E-Purchasing)", status: "NA", keterangan: "Pencatatan Non-Tender / Swakelola*)" },
    { id: "adm-9", no: "9", jenis: "Berita Acara Pemeriksaan Pekerjaan dan Lampirannya (tanda tangan PPTK, Penyedia, & diketahui PPK)", status: "SESUAI", keterangan: "" },
    { id: "adm-10", no: "10", jenis: "Berita Acara Penyelesaian Pekerjaan (BAPP) & BAST", status: "SESUAI", keterangan: "" }
  ];
}

function defaultOpsiPajakLabelBuktiKas() {
  return { labelPemberiKas: "PA", labelBendahara: "BPP", tampilkanNilaiBersihDiBuktiKas: true };
}

function ensureTahap2bDisbursement(row) {
  if (!row) return row;
  if (row.hasilVerifikasiAdm !== "TIDAK_SESUAI") row.hasilVerifikasiAdm = "LENGKAP_SESUAI";
  if (row.jenisBelanja !== "BELANJA_MODAL") row.jenisBelanja = "BELANJA_BARANG_JASA";
  if (!Array.isArray(row.checklistAdm) || !row.checklistAdm.length) row.checklistAdm = defaultChecklistAdm();
  const baku = defaultChecklistAdm();
  baku.forEach((item, idx) => {
    if (!row.checklistAdm[idx]) row.checklistAdm[idx] = { ...item };
    const cur = row.checklistAdm[idx];
    if (!cur.id) cur.id = item.id;
    if (!cur.no) cur.no = item.no;
    if (!cur.jenis) cur.jenis = item.jenis;
    if (String(cur.jenis).includes("SPSE 4.3")) cur.jenis = item.jenis;
    if (!["SESUAI", "TIDAK_SESUAI", "NA"].includes(cur.status)) cur.status = item.status;
    if (cur.keterangan == null) cur.keterangan = item.keterangan || "";
  });
  if (!row.opsiPajakLabelBuktiKas) row.opsiPajakLabelBuktiKas = defaultOpsiPajakLabelBuktiKas();
  const opsi = row.opsiPajakLabelBuktiKas;
  if (opsi.labelPemberiKas !== "KPA") opsi.labelPemberiKas = "PA";
  if (opsi.labelBendahara !== "BP") opsi.labelBendahara = "BPP";
  if (opsi.tampilkanNilaiBersihDiBuktiKas == null) opsi.tampilkanNilaiBersihDiBuktiKas = true;
  opsi.tampilkanNilaiBersihDiBuktiKas = Boolean(opsi.tampilkanNilaiBersihDiBuktiKas);
  if (row.nomorBkuBuktiKas == null) row.nomorBkuBuktiKas = (row.dokumenMeta && row.dokumenMeta.nomorBuktiKas) || "";
  if (row.tanggalBkuBuktiKas == null) row.tanggalBkuBuktiKas = (row.dokumenMeta && row.dokumenMeta.tanggalBuktiKas) || "";
  if (row.dokumenMeta) {
    if (!row.dokumenMeta.tanggalResume) row.dokumenMeta.tanggalResume = row.tanggalBayar || row.dokumenMeta.tanggalBaPemb || "";
    if (row.dokumenMeta.dokumentasiLengkap == null) row.dokumenMeta.dokumentasiLengkap = true;
    row.dokumenMeta.dokumentasiLengkap = Boolean(row.dokumenMeta.dokumentasiLengkap);
  }
  if (row.id === "ds-seed-internal-hilux" && row.dokumenMeta && row.dokumenMeta.tanggalBuktiKas === "2026-10-14") {
    row.dokumenMeta.tanggalBuktiKas = "2026-10-12";
    if (!row.tanggalBkuBuktiKas || row.tanggalBkuBuktiKas === "2026-10-14") row.tanggalBkuBuktiKas = "2026-10-12";
  }
  if (row.id === "ds-seed-inaproc" && row.dokumenMeta && /\/IX\/2026$/.test(row.dokumenMeta.nomorBaPeny || "")) {
    row.dokumenMeta.nomorPpbj = "INP/PPBJ/DISDIK/VI/2026";
    row.dokumenMeta.nomorBapp = "INP/BAPP/DISDIK/VI/2026";
    row.dokumenMeta.nomorBast = "INP/BAST/DISDIK/VI/2026";
    row.dokumenMeta.nomorBaPeny = "INP/BA.PENY/DISDIK/VI/2026";
    if (row.dokumenMeta.persentaseSelesai === 100) row.dokumenMeta.persentaseSelesai = 59;
  }
  return row;
}

function kopTahap2b(state) {
  return typeof kopKlaster2 === "function" ? kopKlaster2(state) : (typeof kopSurat === "function" ? kopSurat() : "");
}

function kotaTahap2b(state) {
  return typeof kotaDariPemda === "function" ? kotaDariPemda(state.opd && state.opd.pemda) : "Batam";
}

function uangTahap2b(n) {
  return typeof uangSen === "function" ? uangSen(n) : ("Rp" + formatAngkaId(n, true));
}

function terbilangTahap2b(n) {
  return terbilangRupiah(n);
}

function uangDanTerbilang(n) {
  return uangTahap2b(n) + " (" + terbilangTahap2b(n) + ")";
}

function sisaKontrakDinamis(state, contract, disb) {
  const rows = (state.disbursements || []).filter((row) => row.contractId === contract.id);
  const urut = rows.slice().sort((a, b) => (Number(a.terminKe) || 0) - (Number(b.terminKe) || 0) || String(a.id).localeCompare(String(b.id)));
  let running = Number(contract.nilaiKontrak) || 0;
  let sisa = running;
  urut.forEach((row) => {
    running -= Number(row.nilaiBruto) || 0;
    if (!disb || row.id === disb.id) sisa = running;
  });
  return sisa;
}

function akumulasiSebelumnya(state, contract, disb) {
  return (state.disbursements || [])
    .filter((row) => row.contractId === contract.id && row.id !== disb.id && (Number(row.terminKe) || 0) < (Number(disb.terminKe) || 0))
    .reduce((sum, row) => sum + (Number(row.nilaiBruto) || 0), 0);
}

function resumeBaris(label, value) {
  return `<tr class="resume-row"><td class="resume-label">${label}</td><td class="resume-colon">:</td><td class="resume-value">${value}</td></tr>`;
}

function resumeUang(label, amount, attr) {
  return `<tr class="resume-row resume-money"${attr ? " " + attr : ""}><td class="resume-label">${label}</td><td class="resume-colon">:</td><td class="resume-value"><div class="resume-uang">${uangTahap2b(amount)}</div><div>${escapeHtml(terbilangTahap2b(amount))}</div></td></tr>`;
}

function resumeBaBaris(judul, nomor, tanggal) {
  const tgl = formatTanggalHariIndo(tanggal);
  return resumeBaris(judul, escapeHtml(nomor || "-"))
    + resumeBaris("HARI / TANGGAL", escapeHtml(tgl.hari) + ", " + escapeHtml(formatTanggalIndo(tanggal)));
}

function ttdKananTahap2b(kota, tanggal, jabatan, nama, nip, peran) {
  return `<div class="k2-ttd-kanan" data-id-peran="${escapeHtml(peran || "")}" data-ttd-nama="${escapeHtml(nama || "")}">
    <div>${escapeHtml(kota)}, ${escapeHtml(formatTanggalIndo(tanggal))}</div>
    <div>${jabatan}</div>
    <div class="k2-space"></div>
    <div class="k2-nama">${escapeHtml(nama || "")}</div>
    <div>${escapeHtml(nipTeks(nip))}</div>
  </div>`;
}

function labelPemberiKasTeks(opsi, opd) {
  const namaOpd = (opd && opd.namaOpd) || "DINAS PENDIDIKAN";
  return opsi.labelPemberiKas === "KPA"
    ? "KUASA PENGGUNA ANGGARAN " + namaOpd + " KOTA BATAM"
    : "PENGGUNA ANGGARAN " + namaOpd + " KOTA BATAM";
}

function labelBendaharaTeks(opsi) {
  return opsi.labelBendahara === "BP" ? "Bendahara Pengeluaran" : "Bendahara Pengeluaran Pembantu";
}

function pekerjaanSelesaiPenuh(contract, disb) {
  const persen = Number(disb.dokumenMeta && disb.dokumenMeta.persentaseSelesai);
  return persen >= 100 || Number(disb.nilaiBruto) === Number(contract.nilaiKontrak);
}

function renderResumeTahap2b(state, contract, disb) {
  const meta = disb.dokumenMeta || {};
  const p = contract.pejabat || {};
  const s = contract.penyedia || {};
  const pajak = disb.pajak || {};
  const bersih = nilaiBersihDisb(disb);
  const sisa = sisaKontrakDinamis(state, contract, disb);
  const durasi = hitungHariKalender(contract.tanggalMulai, contract.tanggalSelesai);
  const kota = kotaTahap2b(state);
  return `${kopTahap2b(state)}<div class="resume-sheet k2-doc" id="print-area-resume" data-print-doc="resume" data-nilai-bruto="${Number(disb.nilaiBruto) || 0}" data-nilai-bersih="${bersih}">
    <h3 class="resume-title">RESUME KONTRAK</h3>
    <table class="resume-table"><tbody>
    ${resumeBaris("NOMOR " + (contract.jenisKontrak === "SP" ? "SURAT PESANAN" : "SURAT PERINTAH KERJA"), escapeHtml(contract.nomorKontrak || "-"))}
    ${resumeBaris("TANGGAL KONTRAK", escapeHtml(formatTanggalIndo(contract.tanggalKontrak)))}
    ${resumeBaris("MASA PELAKSANAAN", durasi + " hari kalender (" + escapeHtml(formatTanggalIndo(contract.tanggalMulai)) + " s.d. " + escapeHtml(formatTanggalIndo(contract.tanggalSelesai)) + ")")}
    ${resumeBaris("NAMA PA", `<span data-id-peran="pa">${escapeHtml(p.paNama || "-")}</span>`)}
    ${resumeBaris("NIP PA", escapeHtml(p.paNip || "-"))}
    ${resumeBaris("NAMA PPK", `<span data-id-peran="ppk">${escapeHtml(p.ppkNama || "-")}</span>`)}
    ${resumeBaris("NIP PPK", escapeHtml(p.ppkNip || "-"))}
    ${resumeBaris("NAMA PPTK", `<span data-id-peran="pptk">${escapeHtml(p.pptkNama || "-")}</span>`)}
    ${resumeBaris("NIP PPTK", escapeHtml(p.pptkNip || "-"))}
    ${resumeBaris("NAMA BPP", `<span data-id-peran="bpp">${escapeHtml(p.bppNama || "-")}</span>`)}
    ${resumeBaris("NIP BPP", escapeHtml(p.bppNip || "-"))}
    ${resumeBaris("PENGURUS BARANG", `<span data-id-peran="barang" data-ttd-nama="${escapeHtml(p.pengurusBarangNama || "")}">${escapeHtml(p.pengurusBarangNama || "-")}</span>`)}
    ${resumeBaris("NIP PENGURUS BARANG", escapeHtml(p.pengurusBarangNip || "-"))}
    ${resumeBaris("KEGIATAN", escapeHtml(contract.kegiatan || "-"))}
    ${resumeBaris("SUB KEGIATAN", escapeHtml(contract.subKegiatan || "-"))}
    ${resumeBaris("PEKERJAAN", escapeHtml(contract.namaPaket || "-"))}
    ${resumeBaris("KODE REKENING", escapeHtml(contract.kodeRekening || "-"))}
    ${resumeBaris("SUMBER DANA", escapeHtml(contract.sumberDana || "-"))}
    ${resumeBaris("REKANAN", escapeHtml(s.nama || "-"))}
    ${resumeBaris("DIREKTUR", `<span data-id-peran="direktur">${escapeHtml(s.direktur || "-")}</span>`)}
    ${resumeBaris("ALAMAT", escapeHtml(s.alamat || "-"))}
    ${resumeBaris("NPWP", escapeHtml(s.npwp || "-"))}
    ${resumeUang("NILAI PAGU", contract.nilaiPagu)}
    ${resumeUang("NILAI KONTRAK", contract.nilaiKontrak)}
    ${resumeUang("NILAI PENCAIRAN (BRUTO)", disb.nilaiBruto, `data-resume-bruto="${Number(disb.nilaiBruto) || 0}"`)}
    ${resumeUang("SISA KONTRAK", sisa)}
    ${(typeof barisPotonganDisb === "function" ? barisPotonganDisb(disb, contract, state) : []).map((row) => resumeUang(String(row.label || "").toUpperCase(), row.amount)).join("")}
    ${resumeUang("NILAI BERSIH", bersih, `data-resume-bersih="${bersih}"`)}
    ${typeof resumeDokumenAktif === "function" && resumeDokumenAktif(disb, "sppbj") ? resumeBaBaris("NOMOR SPPBJ", meta.nomorSppbj, meta.tanggalSppbj) : ""}
    ${typeof resumeDokumenAktif !== "function" || resumeDokumenAktif(disb, "ppbj") ? resumeBaBaris("NOMOR PPBJ", meta.nomorPpbj, meta.tanggalPpbj) : ""}
    ${typeof resumeDokumenAktif !== "function" || resumeDokumenAktif(disb, "bapp") ? resumeBaBaris("NOMOR BAPP", meta.nomorBapp, meta.tanggalBapp) : ""}
    ${typeof resumeDokumenAktif !== "function" || resumeDokumenAktif(disb, "bast") ? resumeBaBaris("NOMOR BAST", meta.nomorBast, meta.tanggalBast) : ""}
    ${typeof resumeDokumenAktif !== "function" || resumeDokumenAktif(disb, "ba_peny") ? resumeBaBaris("NOMOR BA PENY", meta.nomorBaPeny, meta.tanggalBaPeny) : ""}
    ${typeof resumeDokumenAktif === "function" && resumeDokumenAktif(disb, "lamp_peny") ? resumeBaris("LAMPIRAN BA PENYERAHAN", escapeHtml(formatTanggalIndo(meta.tanggalLampBaPeny))) : ""}
    ${typeof resumeDokumenAktif !== "function" || resumeDokumenAktif(disb, "ba_adm") ? resumeBaBaris("NOMOR BA PEM ADM", meta.nomorBaPemAdm, meta.tanggalBaPemAdm) : ""}
    ${typeof resumeDokumenAktif !== "function" || resumeDokumenAktif(disb, "ba_pemb") ? resumeBaBaris("NOMOR BA-PEMB", meta.nomorBaPemb, meta.tanggalBaPemb) : ""}
    ${typeof resumeDokumenAktif === "function" && resumeDokumenAktif(disb, "bpk") ? resumeBaBaris("NOMOR BUKTI KAS", meta.nomorBuktiKas || disb.nomorBkuBuktiKas, meta.tanggalBuktiKas) : ""}
    </tbody></table>
    ${ttdKananTahap2b(kota, meta.tanggalResume || disb.tanggalBayar || meta.tanggalBaPemb, "PEJABAT PEMBUAT KOMITMEN", p.ppkNama, p.ppkNip, "ppk")}
  </div>`;
}

function renderBaPemAdm(state, contract, disb) {
  const meta = disb.dokumenMeta || {};
  const p = contract.pejabat || {};
  const sk = contract.skPptk || defaultSkPptk();
  const tgl = formatTanggalHariIndo(meta.tanggalBaPemAdm);
  const lengkap = disb.hasilVerifikasiAdm !== "TIDAK_SESUAI";
  const poinA = lengkap
    ? `<p class="adm-hasil aktif"><strong>(a) LENGKAP SESUAI</strong></p>`
    : `<p class="adm-hasil redup"><s>(a) LENGKAP SESUAI</s></p>`;
  const poinB = lengkap
    ? `<p class="adm-hasil redup"><s>(b) TIDAK SESUAI / TIDAK LENGKAP</s></p>`
    : `<p class="adm-hasil aktif"><strong>(b) TIDAK SESUAI / TIDAK LENGKAP</strong></p>`;
  return `${kopTahap2b(state)}<div class="k2-doc" id="print-area-ba_pem_adm" data-print-doc="ba_pem_adm">
    <h3 class="ka-title">BERITA ACARA HASIL PEMERIKSAAN ADMINISTRATIF</h3>
    <p class="ka-nomor">Nomor: ${escapeHtml(meta.nomorBaPemAdm || "-")}</p>
    <p class="ka-p">${escapeHtml(tgl.tanggalPanjang)}, kami yang bertanda tangan di bawah ini:</p>
    <table class="k2-id">
      <tr><td>Nama</td><td>:</td><td data-id-peran="pptk">${escapeHtml(p.pptkNama || "-")}</td></tr>
      <tr><td>NIP</td><td>:</td><td>${escapeHtml(p.pptkNip || "-")}</td></tr>
      <tr><td>Jabatan</td><td>:</td><td>Pejabat Pelaksana Teknis Kegiatan</td></tr>
      <tr><td>Dasar SK PPTK</td><td>:</td><td>${escapeHtml(labelJenisSkKlaster2(sk.jenisSk))} Nomor ${escapeHtml(sk.nomorSk || "-")} tanggal ${escapeHtml(formatTanggalIndo(sk.tanggalSk))} tentang ${escapeHtml(sk.tentang || "-")}</td></tr>
    </table>
    <p class="ka-p">Telah melakukan pemeriksaan administratif kelengkapan dokumen pencairan dengan rincian sebagai berikut:</p>
    <table class="k2-id">
      <tr><td>Kegiatan</td><td>:</td><td>${escapeHtml(contract.kegiatan || "-")}</td></tr>
      <tr><td>Sub Kegiatan</td><td>:</td><td>${escapeHtml(contract.subKegiatan || "-")}</td></tr>
      <tr><td>Pekerjaan</td><td>:</td><td>${escapeHtml(contract.namaPaket || "-")}</td></tr>
      <tr><td>No. Kontrak</td><td>:</td><td>${escapeHtml(labelKontrak(contract))} Nomor ${escapeHtml(contract.nomorKontrak || "-")}</td></tr>
      <tr><td>Tanggal Kontrak</td><td>:</td><td>${escapeHtml(formatTanggalIndo(contract.tanggalKontrak))}</td></tr>
    </table>
    <p class="ka-p">Hasil pemeriksaan administratif dinyatakan:</p>
    ${poinA}
    ${poinB}
    <p class="ka-p">Berita Acara Hasil Pemeriksaan Administratif ini dibuat dalam ${Number(meta.jumlahRangkap) || 3} (${escapeHtml(terbilangCore(Number(meta.jumlahRangkap) || 3).toLowerCase())}) rangkap untuk dipergunakan sebagaimana mestinya.</p>
    <div class="k2-ttd-kanan" data-id-peran="pptk" data-ttd-nama="${escapeHtml(p.pptkNama || "")}">
      <div>PPTK</div>
      <div>${escapeHtml(contract.kegiatan || "")}</div>
      <div>${escapeHtml(contract.subKegiatan || "")}</div>
      <div class="k2-space"></div>
      <div class="k2-nama">${escapeHtml(p.pptkNama || "")}</div>
      <div>${escapeHtml(nipTeks(p.pptkNip))}</div>
    </div>
  </div>`;
}

function tandaChecklist(status, kolom) {
  if (status === "SESUAI" && kolom === "sesuai") return "√";
  if (status === "TIDAK_SESUAI" && kolom === "tidak") return "√";
  return "-";
}

function renderLampBaPemAdm(state, contract, disb) {
  const meta = disb.dokumenMeta || {};
  const p = contract.pejabat || {};
  const rows = (disb.checklistAdm || defaultChecklistAdm()).map((item) => `<tr>
    <td class="c">${escapeHtml(item.no || "")}</td>
    <td>${escapeHtml(item.jenis || "")}</td>
    <td class="c">${tandaChecklist(item.status, "sesuai")}</td>
    <td class="c">${tandaChecklist(item.status, "tidak")}</td>
    <td>${escapeHtml(item.keterangan || (item.status === "NA" ? "Tidak berlaku" : ""))}</td>
  </tr>`).join("");
  const catatan = (disb.checklistAdm || []).filter((item) => item.status === "NA" || String(item.keterangan || "").trim()).map((item) => escapeHtml((item.no || "") + ". " + (item.keterangan || "Tidak berlaku"))).join("<br/>");
  const kepala = `<h3 class="ka-title">LAMPIRAN BERITA ACARA HASIL PEMERIKSAAN ADMINISTRATIF</h3>
    <p class="ka-nomor">Nomor: ${escapeHtml(meta.nomorBaPemAdm || "-")}</p>`;
  const isi = `${barisMetaK2("Pekerjaan", escapeHtml(contract.namaPaket || "-"))}
    <table class="ka-table">
      <thead><tr><th>No</th><th>Jenis Dokumen</th><th>Lengkap Sesuai</th><th>Tidak Sesuai / Tidak Lengkap</th><th>Keterangan</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <p class="k2-catatan-kaki">${catatan || "Catatan: seluruh butir mengikuti hasil pemeriksaan administratif."}<br/>*) sesuaikan dengan metode pengadaan.</p>`;
  const ttd = ttdKananTahap2b(kotaTahap2b(state), meta.tanggalBaPemAdm, "PPTK", p.pptkNama, p.pptkNip, "pptk");
  if (typeof lampiranK2Html === "function") {
    return `${kopTahap2b(state)}${lampiranK2Html("lamp_ba_pem_adm", kepala, isi, ttd)}`;
  }
  return `${kopTahap2b(state)}<div class="k2-doc" id="print-area-lamp_ba_pem_adm" data-print-doc="lamp_ba_pem_adm">${kepala}${isi}${ttd}</div>`;
}

function barisHitungBaPemb(label, nilai, extra) {
  return `<tr>
    <td>${label}</td>
    <td class="r">${uangTahap2b(nilai)}</td>
    <td><em>${escapeHtml(terbilangTahap2b(nilai))}</em>${extra || ""}</td>
  </tr>`;
}

function renderBaPemb(state, contract, disb) {
  const meta = disb.dokumenMeta || {};
  const p = contract.pejabat || {};
  const s = contract.penyedia || {};
  const pajak = disb.pajak || {};
  const bersih = nilaiBersihDisb(disb);
  const tgl = formatTanggalHariIndo(meta.tanggalBaPemb);
  const selesai = pekerjaanSelesaiPenuh(contract, disb);
  const persen = Number(meta.persentaseSelesai) || 0;
  const kalimat = selesai
    ? "bahwa Penyedia telah <strong>menyelesaikan seluruh pekerjaan (100%)</strong> sesuai dengan Berita Acara Pemeriksaan Pekerjaan dan BAST."
    : ("bahwa Penyedia telah melaksanakan pekerjaan sampai dengan <strong>tahap/termin ke-" + escapeHtml(String(disb.terminKe || 1)) + " (" + escapeHtml(String(persen)) + "%)</strong> sesuai dengan Berita Acara Pemeriksaan Pekerjaan.");
  const pajakBaris = (typeof barisPotonganDisb === "function" ? barisPotonganDisb(disb, contract, state) : [])
    .filter((row) => Number(row.amount) > 0 || row.jenis === "denda")
    .map((row) => barisHitungBaPemb(row.label, row.amount)).join("");
  const akumulasi = Number(disb.terminKe) > 1 ? barisHitungBaPemb("Akumulasi Pembayaran Sebelumnya", akumulasiSebelumnya(state, contract, disb)) : "";
  return `${kopTahap2b(state)}<div class="k2-doc" id="print-area-ba_pemb" data-print-doc="ba_pemb" data-nilai-bruto="${Number(disb.nilaiBruto) || 0}" data-nilai-bersih="${bersih}">
    <h3 class="ka-title">BERITA ACARA PEMBAYARAN</h3>
    <p class="ka-nomor">Nomor: ${escapeHtml(meta.nomorBaPemb || "-")}</p>
    <p class="ka-p">${escapeHtml(tgl.tanggalPanjang)}, kami yang bertanda tangan di bawah ini:</p>
    <div class="k2-pihak">
      <p><strong>Pihak Pertama</strong></p>
      ${barisMetaK2("Nama", `<span data-id-peran="ppk">${escapeHtml(p.ppkNama || "")}</span>`)}
      ${barisMetaK2("NIP", escapeHtml(p.ppkNip || "-"))}
      ${barisMetaK2("Jabatan", "Pejabat Pembuat Komitmen")}
    </div>
    <div class="k2-pihak">
      <p><strong>Pihak Kedua</strong></p>
      ${barisMetaK2("Nama", `<span data-id-peran="direktur">${escapeHtml(s.direktur || "")}</span>`)}
      ${barisMetaK2("Jabatan", escapeHtml(s.jabatan || "Direktur"))}
      ${barisMetaK2("Perusahaan", escapeHtml(s.nama || "-"))}
      ${barisMetaK2("Alamat", escapeHtml(s.alamat || "-"))}
    </div>
    <p class="ka-p">Berdasarkan:</p>
    <ol class="ba-pemb-dasar">
      <li>${escapeHtml(labelKontrak(contract))} Nomor ${escapeHtml(contract.nomorKontrak || "-")} tanggal ${escapeHtml(formatTanggalIndo(contract.tanggalKontrak))};</li>
      <li>Berita Acara Pemeriksaan Pekerjaan Nomor ${escapeHtml(meta.nomorPpbj || "-")} tanggal ${escapeHtml(formatTanggalIndo(meta.tanggalPpbj))};</li>
      <li>Berita Acara Serah Terima Pekerjaan Nomor ${escapeHtml(meta.nomorBast || "-")} tanggal ${escapeHtml(formatTanggalIndo(meta.tanggalBast))}.</li>
    </ol>
    <p class="ka-p" data-kalimat-progres="1">${kalimat}</p>
    <table class="ka-table ba-pemb-hitung">
      <thead><tr><th>Uraian</th><th>Nilai</th><th>Terbilang</th></tr></thead>
      <tbody>
        ${barisHitungBaPemb("Nilai Kontrak (" + kodeKontrak(contract) + ")", contract.nilaiKontrak)}
        ${akumulasi}
        ${barisHitungBaPemb("Nilai Pembayaran Saat Ini (Bruto)", disb.nilaiBruto)}
        ${pajakBaris}
        <tr class="ba-pemb-bersih"><td><strong>Nilai Bersih Diterima</strong></td><td class="r"><strong>${uangTahap2b(bersih)}</strong></td><td><em>${escapeHtml(terbilangTahap2b(bersih))}</em></td></tr>
      </tbody>
    </table>
    ${ttdK2(
      { atas: "Pihak Kedua", jabatan: s.nama || "", unit: "", nama: s.direktur || "", bawah: s.jabatan || "Direktur", peran: "direktur" },
      { atas: "Pihak Pertama", jabatan: "Pejabat Pembuat Komitmen", unit: "", nama: p.ppkNama || "", bawah: nipTeks(p.ppkNip), peran: "ppk" }
    )}
  </div>`;
}

function centangLembar(ok) {
  return ok ? "☑" : "☐";
}

function renderLembarPenyerahan(state, contract, disb) {
  const meta = disb.dokumenMeta || {};
  const p = contract.pejabat || {};
  const modal = disb.jenisBelanja === "BELANJA_MODAL";
  const subjudul = modal ? "BELANJA MODAL" : "BELANJA BARANG / JASA";
  const blok = (aktif, judul, isi) => `<div class="lembar-blok ${aktif ? "aktif" : "redup"}"><h4>${judul}</h4>${isi}</div>`;
  const daftar = (jenis) => `<ul class="lembar-cek">
    <li>${centangLembar(true)} Kontrak/SP/Kuitansi Nomor ${escapeHtml(contract.nomorKontrak || "-")}</li>
    <li>${centangLembar(true)} BA Pemeriksaan Pekerjaan Nomor ${escapeHtml(meta.nomorPpbj || "-")}</li>
    <li>${centangLembar(true)} BA Serah Terima Pekerjaan Nomor ${escapeHtml(meta.nomorBast || "-")}</li>
    <li>${centangLembar(meta.dokumentasiLengkap)} Dokumentasi ${jenis === "BELANJA_MODAL" ? "barang modal" : "pekerjaan"}</li>
  </ul>`;
  return `${kopTahap2b(state)}<div class="k2-doc lembar-penyerahan-doc" id="print-area-lembar_penyerahan" data-print-doc="lembar_penyerahan">
    <h3 class="ka-title">LEMBAR PENYERAHAN KELENGKAPAN DOKUMEN PENDUKUNG PENCAIRAN</h3>
    <p class="ka-nomor">${escapeHtml(subjudul)}</p>
    <table class="k2-id">
      <tr><td>Diterima dari</td><td>:</td><td>PPTK <span data-id-peran="pptk">${escapeHtml(p.pptkNama || "-")}</span>, ${escapeHtml(nipTeks(p.pptkNip))}</td></tr>
      <tr><td>Tanggal</td><td>:</td><td>${escapeHtml(formatTanggalIndo(meta.tanggalLembarPenyerahan))}</td></tr>
      <tr><td>Kegiatan</td><td>:</td><td>${escapeHtml(contract.kegiatan || "-")}</td></tr>
      <tr><td>Sub Kegiatan</td><td>:</td><td>${escapeHtml(contract.subKegiatan || "-")}</td></tr>
      <tr><td>Pekerjaan</td><td>:</td><td>${escapeHtml(contract.namaPaket || "-")}</td></tr>
      <tr><td>Nilai</td><td>:</td><td>${uangDanTerbilang(disb.nilaiBruto)}</td></tr>
    </table>
    ${blok(!modal, "BELANJA BARANG / JASA", daftar("BELANJA_BARANG_JASA"))}
    ${blok(modal, "BELANJA MODAL", daftar("BELANJA_MODAL"))}
    <p class="ka-p">Dokumen tersebut telah diterima untuk kelengkapan pencairan. Status input SIPD-RI Kota Batam: <strong>${disb.sudahInputSipdRi ? "SUDAH DIINPUT" : "BELUM DIINPUT"}</strong>.</p>
    <div class="k2-ttd-kanan" data-id-peran="barang" data-ttd-nama="${escapeHtml(p.pengurusBarangNama || "")}">
      <div>${escapeHtml(kotaTahap2b(state))}, ${escapeHtml(formatTanggalIndo(meta.tanggalLembarPenyerahan))}</div>
      <div>PENGURUS BARANG OPD</div>
      <div class="k2-space"></div>
      <div class="k2-nama">${escapeHtml(p.pengurusBarangNama || "")}</div>
      <div>${escapeHtml(nipTeks(p.pengurusBarangNip))}</div>
    </div>
  </div>`;
}

function renderKartuKendaliTahap2b(state, contract, disb) {
  const meta = disb.dokumenMeta || {};
  const p = contract.pejabat || {};
  const rows = (state.disbursements || [])
    .filter((row) => row.contractId === contract.id)
    .slice()
    .sort((a, b) => (Number(a.terminKe) || 0) - (Number(b.terminKe) || 0));
  let running = Number(contract.nilaiKontrak) || 0;
  let totalCair = 0;
  const body = rows.map((row, i) => {
    running -= Number(row.nilaiBruto) || 0;
    totalCair += Number(row.nilaiBruto) || 0;
    return `<tr>
      <td class="c">${i + 1}</td>
      <td>${escapeHtml(formatTanggalIndo(contract.tanggalKontrak))}</td>
      <td>${escapeHtml(contract.nomorKontrak || "-")}</td>
      <td>${escapeHtml(contract.namaPaket || "-")} / ${escapeHtml(row.labelPembayaran || ("Termin " + (row.terminKe || i + 1)))}</td>
      <td class="r">${formatAngkaId(contract.nilaiKontrak, true)}</td>
      <td class="r">${formatAngkaId(row.nilaiBruto, true)}</td>
      <td class="r">${formatAngkaId(running, true)}</td>
      <td>${escapeHtml(row.nomorSp2dAtauRefCms || "-")}</td>
    </tr>`;
  }).join("");
  const sisaAkhir = (Number(contract.nilaiKontrak) || 0) - totalCair;
  const barisKosong = Math.max(0, 4 - rows.length);
  const kosong = Array.from({ length: barisKosong }, (_, i) => `<tr class="kartu-kosong"><td class="c">${rows.length + i + 1}</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>`).join("");
  return `<div class="k2-doc kartu-kendali-doc print-landscape" id="print-area-kartu_kendali" data-print-doc="kartu_kendali">
    <div class="kartu-kop">
      <div>DINAS PENDIDIKAN KOTA BATAM</div>
      <div>TAHUN ANGGARAN ${escapeHtml(String(contract.tahunAnggaran || ""))}</div>
      <div class="kartu-judul">KARTU KENDALI</div>
    </div>
    <table class="k2-id kartu-meta">
      <tr><td>Unit Kerja</td><td>:</td><td>${escapeHtml((state.opd && state.opd.namaOpd) || "DINAS PENDIDIKAN")}</td><td>Kegiatan</td><td>:</td><td>${escapeHtml(contract.kegiatan || "-")}</td></tr>
      <tr><td>Sub Kegiatan</td><td>:</td><td>${escapeHtml(contract.subKegiatan || "-")}</td><td>Kode Rekening</td><td>:</td><td>${escapeHtml(contract.kodeRekening || "-")}</td></tr>
      <tr><td>Nomor Kontrak</td><td>:</td><td>${escapeHtml(contract.nomorKontrak || "-")}</td><td>Nilai Pagu</td><td>:</td><td>${uangTahap2b(contract.nilaiPagu)}</td></tr>
      <tr><td>Nilai Kontrak</td><td>:</td><td>${uangTahap2b(contract.nilaiKontrak)}</td><td>Pelaksana/Rekanan</td><td>:</td><td>${escapeHtml((contract.penyedia && contract.penyedia.nama) || "-")}</td></tr>
      <tr><td>Masa Kontrak</td><td>:</td><td colspan="4">${escapeHtml(formatTanggalIndo(contract.tanggalMulai))} s.d. ${escapeHtml(formatTanggalIndo(contract.tanggalSelesai))}</td></tr>
    </table>
    <table class="ka-table kartu-tabel">
      <thead><tr>
        <th>No</th><th>Tanggal Kontrak</th><th>Nomor Kontrak</th><th>Pekerjaan / Uraian (Termin)</th>
        <th>Nilai Kontrak (Rp)</th><th>Nilai Pencairan (Rp)</th><th>Sisa Kontrak (Rp)</th><th>Keterangan</th>
      </tr></thead>
      <tbody>${body || `<tr><td colspan="8">Belum ada transaksi pencairan.</td></tr>`}${body ? kosong : ""}</tbody>
      <tfoot><tr>
        <td colspan="5" class="r"><strong>JUMLAH</strong></td>
        <td class="r"><strong>${formatAngkaId(totalCair, true)}</strong></td>
        <td class="r"><strong>${formatAngkaId(sisaAkhir, true)}</strong></td>
        <td></td>
      </tr></tfoot>
    </table>
    ${ttdKananTahap2b(kotaTahap2b(state), meta.tanggalKartuKendali, "Pejabat Pelaksana Teknis Kegiatan", p.pptkNama, p.pptkNip, "pptk")}
  </div>`;
}

function pajakKasBaris(label, amount) {
  return `<div class="bpk-tax"><span>${label}</span><span>Rp</span><span>${formatAngkaId(amount, true)}</span></div>`;
}

function renderBuktiKasTahap2b(state, contract, disb) {
  const meta = disb.dokumenMeta || {};
  const p = contract.pejabat || {};
  const s = contract.penyedia || {};
  const pajak = disb.pajak || {};
  const opsi = disb.opsiPajakLabelBuktiKas || defaultOpsiPajakLabelBuktiKas();
  const bersih = nilaiBersihDisb(disb);
  const jumlahPajak = pajakTotal(disb);
  const kota = kotaTahap2b(state);
  const tanggal = meta.tanggalBuktiKas || disb.tanggalBayar || "";
  const pemberi = labelPemberiKasTeks(opsi, state.opd);
  const bendahara = labelBendaharaTeks(opsi);
  const untuk = `${escapeHtml(contract.namaPaket || "")} sesuai ${escapeHtml(labelKontrak(contract))} Nomor ${escapeHtml(contract.nomorKontrak || "-")} tanggal ${escapeHtml(formatTanggalIndo(contract.tanggalKontrak))} dan BAST Nomor ${escapeHtml(meta.nomorBast || "-")} tanggal ${escapeHtml(formatTanggalIndo(meta.tanggalBast))}`;
  return `<div class="bpk bpk-resmi k2-doc" id="print-area-bukti_kas" data-print-doc="bukti_kas" data-nilai-bruto="${Number(disb.nilaiBruto) || 0}" data-nilai-bersih="${bersih}" data-label-pemberi="${escapeHtml(opsi.labelPemberiKas)}" data-label-bendahara="${escapeHtml(opsi.labelBendahara)}">
    <div class="bpk-kop-resmi">PEMERINTAH KOTA BATAM</div>
    <h3 class="bpk-title">BUKTI PENGELUARAN KAS</h3>
    <div class="bpk-row"><div>Sudah terima dari</div><div>:</div><div data-pemberi-kas="${escapeHtml(opsi.labelPemberiKas)}"><strong>${escapeHtml(pemberi)}</strong></div></div>
    <div class="bpk-row"><div>Uang sebesar</div><div>:</div><div class="bpk-amount"><span>Rp</span><strong>${formatAngkaId(disb.nilaiBruto, true)}</strong></div></div>
    <div class="bpk-row"><div></div><div></div><div><em>${escapeHtml(terbilangTahap2b(disb.nilaiBruto))}</em></div></div>
    <div class="bpk-row"><div>Dibayar kepada</div><div>:</div><div><strong>${escapeHtml(s.nama || "-")}</strong>${s.alamat ? "<br/>" + escapeHtml(s.alamat) : ""}${s.npwp ? "<br/>NPWP " + escapeHtml(s.npwp) : ""}</div></div>
    <div class="bpk-row"><div>Untuk pembayaran</div><div>:</div><div>${untuk}</div></div>
    <div class="bpk-pair bpk-sign-grid">
      <div class="bpk-role" data-ttd-pemberi="${escapeHtml(opsi.labelPemberiKas)}"><div>${opsi.labelPemberiKas === "KPA" ? "Kuasa Pengguna Anggaran" : "Pengguna Anggaran"}</div><div>${escapeHtml((state.opd && state.opd.namaOpd) || "")} Kota Batam</div></div>
      <div class="bpk-role"><div>${escapeHtml(kota)}, ${escapeHtml(formatTanggalIndo(tanggal))}</div><div>Yang menerima,</div><div>${escapeHtml(s.nama || "")}</div></div>
      <div class="bpk-space"></div>
      <div class="bpk-space"><span class="bpk-materai">meterai Rp10.000</span></div>
      <div class="bpk-name" data-id-peran="pa">${escapeHtml(p.paNama || "")}</div>
      <div class="bpk-name" data-id-peran="direktur">${escapeHtml(s.direktur || "")}</div>
      <div>${escapeHtml(nipTeks(p.paNip))}</div>
      <div>${escapeHtml(s.jabatan || "Direktur")}</div>
    </div>
    <div class="bpk-lunas">LUNAS DIBAYAR</div>
    <div class="bpk-pair bpk-sign-grid">
      <div class="bpk-role" data-ttd-bendahara="${escapeHtml(opsi.labelBendahara)}"><div>${escapeHtml(bendahara)}</div></div>
      <div class="bpk-role"><div>PPTK</div></div>
      <div class="bpk-space"></div>
      <div class="bpk-space"></div>
      <div class="bpk-name" data-id-peran="bpp">${escapeHtml(p.bppNama || "")}</div>
      <div class="bpk-name" data-id-peran="pptk">${escapeHtml(p.pptkNama || "")}</div>
      <div>${escapeHtml(nipTeks(p.bppNip))}</div>
      <div>${escapeHtml(nipTeks(p.pptkNip))}</div>
    </div>
    <div class="bpk-pair bpk-book">
      <div>
        <div><strong>Telah dipungut:</strong></div>
        ${(typeof barisPotonganDisb === "function" ? barisPotonganDisb(disb, contract, state) : []).map((row) => pajakKasBaris(row.label, row.amount)).join("") || pajakKasBaris("Tidak ada pungutan", 0)}
        ${pajakKasBaris("JUMLAH PAJAK", jumlahPajak)}
        ${opsi.tampilkanNilaiBersihDiBuktiKas ? pajakKasBaris("Nilai Bersih Diterima", bersih) : ""}
      </div>
      <div>
        <div><strong>Telah dibukukan BPK:</strong></div>
        <div class="bpk-meta"><span>Nomor</span><span>:</span><span>${escapeHtml(disb.nomorBkuBuktiKas || meta.nomorBuktiKas || "-")}</span></div>
        <div class="bpk-meta"><span>Tanggal</span><span>:</span><span>${escapeHtml(formatTanggalIndo(disb.tanggalBkuBuktiKas || tanggal))}</span></div>
        <div class="bpk-meta"><span>Kode Rekening</span><span>:</span><span>${escapeHtml(contract.kodeRekening || "-")}</span></div>
        <div class="bpk-meta"><span>Tahun Anggaran</span><span>:</span><span>${escapeHtml(String(contract.tahunAnggaran || ""))}</span></div>
      </div>
    </div>
  </div>`;
}

function renderTahap2b(state, docId, contract, disb) {
  if (docId === "resume") return renderResumeTahap2b(state, contract, disb);
  if (docId === "ba_pem_adm") return renderBaPemAdm(state, contract, disb);
  if (docId === "lamp_ba_pem_adm") return renderLampBaPemAdm(state, contract, disb);
  if (docId === "ba_pemb") return renderBaPemb(state, contract, disb);
  if (docId === "lembar_penyerahan") return renderLembarPenyerahan(state, contract, disb);
  if (docId === "kartu_kendali") return renderKartuKendaliTahap2b(state, contract, disb);
  if (docId === "bukti_kas") return renderBuktiKasTahap2b(state, contract, disb);
  return "";
}

function teksDariHtml(html) {
  return String(html || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
}

function guardTahap2b(state, contract, disb) {
  const issues = [];
  if (!contract || !disb) return issues;
  const meta = disb.dokumenMeta || {};
  const opsi = disb.opsiPajakLabelBuktiKas || defaultOpsiPajakLabelBuktiKas();
  if (meta.nomorBaPemAdm && meta.nomorBaPemb && meta.nomorBaPemAdm === meta.nomorBaPemb) {
    issues.push({ level: "warn", title: "Nomor BA kembar", detail: "Nomor BA pemeriksaan administratif sama dengan nomor BA pembayaran: " + meta.nomorBaPemAdm });
  }
  const htmlPemb = renderBaPemb(state, contract, disb);
  if (Number(meta.persentaseSelesai) === 100 && /masih dalam tahap penyelesaian/i.test(htmlPemb)) {
    issues.push({ level: "error", title: "Kalimat BA Pembayaran tidak sesuai progres", detail: "Pekerjaan sudah 100% tetapi masih tertulis masih dalam tahap penyelesaian." });
  }
  if (!meta.tanggalBuktiKas) {
    issues.push({ level: "warn", title: "Tanggal bukti kas kosong", detail: "Isi tanggal bukti pengeluaran kas sebelum dicetak." });
  }
  const htmlKas = renderBuktiKasTahap2b(state, contract, disb);
  const boxKas = document.createElement("div");
  boxKas.innerHTML = htmlKas;
  const pemberiIsi = (boxKas.querySelector("[data-pemberi-kas]") || {}).getAttribute ? boxKas.querySelector("[data-pemberi-kas]").getAttribute("data-pemberi-kas") : "";
  const pemberiTtd = boxKas.querySelector("[data-ttd-pemberi]") ? boxKas.querySelector("[data-ttd-pemberi]").getAttribute("data-ttd-pemberi") : "";
  if (pemberiIsi && pemberiTtd && pemberiIsi !== pemberiTtd) {
    issues.push({ level: "warn", title: "Label PA/KPA tidak seragam", detail: "Baris sudah terima dari memakai " + pemberiIsi + ", sedangkan tanda tangan memakai " + pemberiTtd + "." });
  }
  if (opsi.labelPemberiKas && pemberiTtd && opsi.labelPemberiKas !== pemberiTtd) {
    issues.push({ level: "warn", title: "Label PA/KPA berbeda dengan tanda tangan", detail: "Pilihan " + opsi.labelPemberiKas + " tidak sama dengan blok tanda tangan." });
  }
  const htmlSemua = PRINT_DOCUMENTS.map((doc) => renderPrintDocument(state, doc.id, contract, disb)).join("\n");
  const teks = teksDariHtml(htmlSemua);
  if (/#NAME\?|#REF!|Enambelas|Limabelas|SPSE 4\.3/.test(teks) || /#NAME\?|#REF!/.test(htmlSemua)) {
    issues.push({ level: "error", title: "Teks rusak atau tidak baku", detail: "Ditemukan #NAME?, #REF!, Enambelas, Limabelas, atau SPSE 4.3." });
  }
  const namaBarang = String((contract.pejabat && contract.pejabat.pengurusBarangNama) || "").trim();
  const boxAll = document.createElement("div");
  boxAll.innerHTML = htmlSemua;
  const namaTampil = [];
  boxAll.querySelectorAll('[data-id-peran="barang"]').forEach((el) => {
    const teksNama = (el.getAttribute("data-ttd-nama") || el.textContent || "").trim();
    if (teksNama) namaTampil.push(teksNama);
  });
  if (namaBarang && namaTampil.some((nama) => nama !== namaBarang && !nama.includes(namaBarang))) {
    issues.push({ level: "error", title: "Nama pengurus barang tidak tunggal", detail: "Nama pengurus barang harus " + namaBarang + " di seluruh dokumen." });
  }
  const htmlResume = renderResumeTahap2b(state, contract, disb);
  const brutoResume = Number((htmlResume.match(/data-nilai-bruto="([^"]+)"/) || [])[1]);
  const bersihResume = Number((htmlResume.match(/data-nilai-bersih="([^"]+)"/) || [])[1]);
  const brutoPemb = Number((htmlPemb.match(/data-nilai-bruto="([^"]+)"/) || [])[1]);
  const bersihPemb = Number((htmlPemb.match(/data-nilai-bersih="([^"]+)"/) || [])[1]);
  const brutoKas = Number((htmlKas.match(/data-nilai-bruto="([^"]+)"/) || [])[1]);
  const bersihKas = Number((htmlKas.match(/data-nilai-bersih="([^"]+)"/) || [])[1]);
  const brutoAcuan = Number(disb.nilaiBruto) || 0;
  const bersihAcuan = nilaiBersihDisb(disb);
  if ([brutoResume, brutoPemb, brutoKas].some((n) => n !== brutoAcuan) || [bersihResume, bersihPemb, bersihKas].some((n) => n !== bersihAcuan)) {
    issues.push({ level: "error", title: "Nilai bruto atau bersih tidak rekonsiliasi", detail: "Resume, BA Pembayaran, dan Bukti Kas harus memakai bruto " + uangTahap2b(brutoAcuan) + " dan bersih " + uangTahap2b(bersihAcuan) + "." });
  }
  const tahun = String(contract.tahunAnggaran || "");
  ["sppbj"].forEach((id) => {
    const html = renderPrintDocument(state, id, contract, disb);
    if (tahun && tahun !== "2024" && tahun !== "2025" && /Tahun Anggaran 2024|Tahun Anggaran 2025|TAHUN ANGGARAN 2024|TAHUN ANGGARAN 2025/.test(html)) {
      issues.push({ level: "error", title: "Sisa tahun lama pada " + id.toUpperCase(), detail: "Dokumen masih memuat tahun anggaran 2024 atau 2025." });
    }
    if (/>\s*0\s*</.test(html) && /direktur/i.test(html) && String((contract.penyedia && contract.penyedia.direktur) || "") === "0") {
      issues.push({ level: "error", title: "Nama direktur tertulis 0", detail: "Nama direktur pada " + id + " tidak sah." });
    }
  });
  return issues;
}

function kesiapanDokumenCetak(state, contract, disb, doc) {
  const dasar = statusDokumenCetak(contract, disb, doc);
  if (dasar !== "Siap Cetak") return { kode: "kurang", label: "Perlu Dilengkapi", kelas: "cair-perlu-lengkapi" };
  const issues = guardPencairan(state, { contract, disbursement: disb }, disb.id)
    .concat(typeof guardKlaster2 === "function" ? guardKlaster2(state, contract, disb) : [])
    .concat(typeof guardTahap2b === "function" ? guardTahap2b(state, contract, disb) : []);
  if (issues.some((it) => it.level === "error")) return { kode: "kurang", label: "Perlu Dilengkapi", kelas: "cair-perlu-lengkapi" };
  if (issues.some((it) => it.level === "warn")) return { kode: "warn", label: "Ada Peringatan", kelas: "cair-ada-peringatan" };
  return { kode: "siap", label: "Siap Cetak", kelas: "cair-siap-cetak" };
}

function idsBundelTerpilih(state) {
  const ids = Array.isArray(state.ui.cairBundleIds) ? state.ui.cairBundleIds : BUNDLE_PRESETS.semua.slice();
  return PRINT_DOCUMENTS.map((doc) => doc.id).filter((id) => ids.includes(id));
}

function renderBundelCetak(state, contract, disb) {
  const ids = idsBundelTerpilih(state);
  return `<div class="bundle-print" data-bundle-count="${ids.length}">${ids.map((id) => {
    const doc = PRINT_DOCUMENTS.find((item) => item.id === id);
    const html = renderPrintDocument(state, id, contract, disb);
    const land = doc && doc.orientasi === "landscape";
    return `<section class="bundle-page ${land ? "landscape print-landscape" : "portrait"}" data-bundle-doc="${escapeHtml(id)}">${html}</section>`;
  }).join("")}</div>`;
}

function renderBundelModal(state) {
  if (!state.ui.cairBundleOpen) return "";
  const dipilih = idsBundelTerpilih(state);
  return `<div class="modal no-print" id="cair-bundle-modal">
    <div class="modal-card cair-modal-card">
      <h2>Cetak Bundel Lengkap (${PRINT_DOCUMENTS.length} Dokumen)</h2>
      <p class="muted">Pilih dokumen yang akan dicetak berurutan. Kartu Kendali memakai kertas landscape.</p>
      <div class="row-actions" style="margin-bottom:10px">
        <button type="button" class="btn" data-cair-bundle-preset="semua">Semua ${PRINT_DOCUMENTS.length}</button>
        <button type="button" class="btn" data-cair-bundle-preset="kontrak">Klaster Kontrak</button>
        <button type="button" class="btn" data-cair-bundle-preset="serah">Klaster Serah Terima</button>
        <button type="button" class="btn" data-cair-bundle-preset="bayar">Klaster Pembayaran & Kas</button>
      </div>
      <div class="bundle-check-list">
        ${PRINT_DOCUMENTS.map((doc) => `<label class="check-line"><input type="checkbox" data-cair-bundle-doc="${doc.id}" ${dipilih.includes(doc.id) ? "checked" : ""}/> ${escapeHtml(doc.title)}</label>`).join("")}
      </div>
      <div class="modal-actions">
        <button type="button" class="btn" data-cair-bundle-close>Batal</button>
        <button type="button" class="btn btn-primary" data-cair-bundle-print>Cetak bundel terpilih</button>
      </div>
    </div>
  </div>`;
}

function renderTahap2bRincian(contract, disb) {
  const opsi = disb.opsiPajakLabelBuktiKas || defaultOpsiPajakLabelBuktiKas();
  const rows = (disb.checklistAdm || defaultChecklistAdm()).map((item, idx) => `<tr>
    <td>${escapeHtml(item.no || String(idx + 1))}</td>
    <td>${escapeHtml(item.jenis || "")}</td>
    <td><select data-cair-check-status="${idx}">
      <option value="SESUAI" ${item.status === "SESUAI" ? "selected" : ""}>Sesuai</option>
      <option value="TIDAK_SESUAI" ${item.status === "TIDAK_SESUAI" ? "selected" : ""}>Tidak sesuai</option>
      <option value="NA" ${item.status === "NA" ? "selected" : ""}>NA</option>
    </select></td>
    <td><input data-cair-check-ket="${idx}" value="${escapeHtml(item.keterangan || "")}" /></td>
  </tr>`).join("");
  return `<div class="card no-print" style="margin-top:12px">
    <h3>Verifikasi administratif dan bukti kas</h3>
    <div class="grid grid-2">
      <div class="field"><label>Hasil verifikasi administratif</label>
        <select data-cair-hasil-adm-pilih>
          <option value="LENGKAP_SESUAI" ${disb.hasilVerifikasiAdm !== "TIDAK_SESUAI" ? "selected" : ""}>Lengkap sesuai</option>
          <option value="TIDAK_SESUAI" ${disb.hasilVerifikasiAdm === "TIDAK_SESUAI" ? "selected" : ""}>Tidak sesuai / tidak lengkap</option>
        </select>
      </div>
      <div class="field"><label>Jenis belanja</label>
        <select data-cair-jenis-belanja>
          <option value="BELANJA_BARANG_JASA" ${disb.jenisBelanja !== "BELANJA_MODAL" ? "selected" : ""}>Belanja barang / jasa</option>
          <option value="BELANJA_MODAL" ${disb.jenisBelanja === "BELANJA_MODAL" ? "selected" : ""}>Belanja modal</option>
        </select>
      </div>
      <div class="field"><label>Tanggal resume</label><input data-cair-meta="tanggalResume" type="date" value="${escapeHtml(disb.dokumenMeta.tanggalResume || "")}" /></div>
      <div class="field"><label>Tanggal bukti kas</label><input data-cair-meta="tanggalBuktiKas" type="date" value="${escapeHtml(disb.dokumenMeta.tanggalBuktiKas || "")}" /></div>
      <div class="field"><label>Nomor BKU bukti kas</label><input data-cair-bku="nomorBkuBuktiKas" value="${escapeHtml(disb.nomorBkuBuktiKas || "")}" /></div>
      <div class="field"><label>Tanggal BKU bukti kas</label><input data-cair-bku="tanggalBkuBuktiKas" type="date" value="${escapeHtml(disb.tanggalBkuBuktiKas || "")}" /></div>
      <div class="field"><label>Pemberi kas</label>
        <select data-cair-opsi-kas="labelPemberiKas">
          <option value="PA" ${opsi.labelPemberiKas !== "KPA" ? "selected" : ""}>PA</option>
          <option value="KPA" ${opsi.labelPemberiKas === "KPA" ? "selected" : ""}>KPA</option>
        </select>
      </div>
      <div class="field"><label>Bendahara pada bukti kas</label>
        <select data-cair-opsi-kas="labelBendahara">
          <option value="BPP" ${opsi.labelBendahara !== "BP" ? "selected" : ""}>BPP</option>
          <option value="BP" ${opsi.labelBendahara === "BP" ? "selected" : ""}>BP</option>
        </select>
      </div>
    </div>
    <label class="check-line"><input type="checkbox" data-cair-opsi-bersih ${opsi.tampilkanNilaiBersihDiBuktiKas ? "checked" : ""}/> Tampilkan nilai bersih di bukti kas</label>
    <label class="check-line"><input type="checkbox" data-cair-sipd ${disb.sudahInputSipdRi ? "checked" : ""}/> Sudah input SIPD-RI Kota Batam</label>
    <label class="check-line"><input type="checkbox" data-cair-dokumentasi ${disb.dokumenMeta.dokumentasiLengkap ? "checked" : ""}/> Dokumentasi lengkap</label>
    <h4>Checklist lampiran BA pemeriksaan administratif</h4>
    <table class="data"><thead><tr><th>No</th><th>Jenis dokumen</th><th>Status</th><th>Keterangan</th></tr></thead><tbody>${rows}</tbody></table>
  </div>`;
}

function applyTahap2bPrintPage(state) {
  if (typeof applyKlaster2PrintPage === "function") applyKlaster2PrintPage(state);
  const bundle = Boolean(state.ui && state.ui.cairBundleActive);
  const ids = bundle ? idsBundelTerpilih(state) : [state.ui && state.ui.cairDocId];
  const adaLandscape = ids.some((id) => id === "kartu_kendali");
  document.body.classList.toggle("print-landscape", !bundle && state.ui && state.ui.cairDocId === "kartu_kendali");
  document.body.classList.toggle("print-bundle", bundle);
  let tag = document.getElementById("print-page-style");
  if (!tag) {
    tag = document.createElement("style");
    tag.id = "print-page-style";
    document.head.appendChild(tag);
  }
  if (bundle) {
    tag.textContent = "@media print { @page { size: A4 portrait; margin: 10mm; } @page kartu_landscape { size: A4 landscape; margin: 10mm; } @page kartu-landscape { size: A4 landscape; margin: 10mm; } .bundle-page.landscape, .bundle-page.print-landscape { page: kartu_landscape; width: 277mm !important; max-width: 277mm !important; min-width: 277mm !important; } .bundle-page.landscape .kartu-kendali-doc, .bundle-page.print-landscape .kartu-kendali-doc { width: 277mm !important; max-width: 277mm !important; } }";
  } else if (adaLandscape && state.ui.cairDocId === "kartu_kendali") {
    tag.textContent = "@media print { @page { size: A4 landscape; margin: 10mm; } @page kartu_landscape { size: A4 landscape; margin: 10mm; } .print-landscape { page: kartu_landscape; } }";
  }
}

function handleTahap2bClick(e, state) {
  if (e.target.closest("[data-cair-bundle-open]")) {
    state.ui.cairBundleOpen = true;
    const disbBundel = (state.disbursements || []).find((row) => row.id === state.ui.cairDetailId);
    const dasar = BUNDLE_PRESETS.semua.slice();
    state.ui.cairBundleIds = typeof idsCetakBawaanDisb === "function" ? idsCetakBawaanDisb(disbBundel, dasar) : dasar;
    return true;
  }
  if (e.target.closest("[data-cair-bundle-close]")) {
    state.ui.cairBundleOpen = false;
    return true;
  }
  const preset = e.target.closest("[data-cair-bundle-preset]");
  if (preset) {
    const disbPreset = (state.disbursements || []).find((row) => row.id === state.ui.cairDetailId);
    const dasarPreset = (BUNDLE_PRESETS[preset.dataset.cairBundlePreset] || BUNDLE_PRESETS.semua).slice();
    state.ui.cairBundleIds = typeof idsCetakBawaanDisb === "function" ? idsCetakBawaanDisb(disbPreset, dasarPreset) : dasarPreset;
    state.ui.cairBundleOpen = true;
    return true;
  }
  if (e.target.closest("[data-cair-bundle-print]")) {
    const dipilih = [...document.querySelectorAll("[data-cair-bundle-doc]:checked")].map((el) => el.dataset.cairBundleDoc);
    state.ui.cairBundleIds = dipilih.length ? dipilih : BUNDLE_PRESETS.semua.slice();
    state.ui.cairBundleOpen = false;
    state.ui.cairBundleActive = true;
    return "print-bundle";
  }
  if (e.target.closest("[data-cair-bundle-exit]")) {
    state.ui.cairBundleActive = false;
    return true;
  }
  return false;
}

function handleTahap2bInput(e, state) {
  const t = e.target;
  const disb = disbursementById(state, state.ui.cairDetailId);
  if (!disb) return false;
  if (t.dataset.cairHasilAdmPilih !== undefined) {
    disb.hasilVerifikasiAdm = t.value === "TIDAK_SESUAI" ? "TIDAK_SESUAI" : "LENGKAP_SESUAI";
    return true;
  }
  if (t.dataset.cairHasilAdm) {
    disb.hasilVerifikasiAdm = t.dataset.cairHasilAdm === "TIDAK_SESUAI" ? "TIDAK_SESUAI" : "LENGKAP_SESUAI";
    return true;
  }
  if (t.dataset.cairJenisBelanja !== undefined) {
    disb.jenisBelanja = t.value === "BELANJA_MODAL" ? "BELANJA_MODAL" : "BELANJA_BARANG_JASA";
    return true;
  }
  if (t.dataset.cairCheckStatus !== undefined) {
    const idx = Number(t.dataset.cairCheckStatus);
    if (disb.checklistAdm[idx]) disb.checklistAdm[idx].status = ["SESUAI", "TIDAK_SESUAI", "NA"].includes(t.value) ? t.value : "SESUAI";
    return true;
  }
  if (t.dataset.cairCheckKet !== undefined) {
    const idx = Number(t.dataset.cairCheckKet);
    if (disb.checklistAdm[idx]) disb.checklistAdm[idx].keterangan = t.value;
    return "quiet";
  }
  if (t.dataset.cairBku) {
    disb[t.dataset.cairBku] = t.value;
    return t.type === "date" ? true : "quiet";
  }
  if (t.dataset.cairOpsiKas) {
    disb.opsiPajakLabelBuktiKas = disb.opsiPajakLabelBuktiKas || defaultOpsiPajakLabelBuktiKas();
    disb.opsiPajakLabelBuktiKas[t.dataset.cairOpsiKas] = t.value;
    return true;
  }
  if (t.dataset.cairOpsiBersih !== undefined) {
    disb.opsiPajakLabelBuktiKas = disb.opsiPajakLabelBuktiKas || defaultOpsiPajakLabelBuktiKas();
    disb.opsiPajakLabelBuktiKas.tampilkanNilaiBersihDiBuktiKas = t.checked;
    return true;
  }
  if (t.dataset.cairSipd !== undefined) {
    disb.sudahInputSipdRi = t.checked;
    return true;
  }
  if (t.dataset.cairDokumentasi !== undefined) {
    disb.dokumenMeta.dokumentasiLengkap = t.checked;
    return true;
  }
  if (t.dataset.cairBundleDoc) {
    const ids = new Set(idsBundelTerpilih(state));
    if (t.checked) ids.add(t.dataset.cairBundleDoc);
    else ids.delete(t.dataset.cairBundleDoc);
    state.ui.cairBundleIds = PRINT_DOCUMENTS.map((doc) => doc.id).filter((id) => ids.has(id));
    return true;
  }
  return false;
}

function ujiTahap2b(state) {
  const hasil = [];
  const a = (state.disbursements || []).find((row) => row.id === "ds-seed-internal-hilux");
  const b = (state.disbursements || []).find((row) => row.id === "ds-seed-inaproc");
  const ca = a && kontrakById(state, a.contractId);
  const cb = b && kontrakById(state, b.contractId);
  if (!a || !ca) {
    hasil.push({ ok: false, nama: "Seed Hilux tersedia untuk Tahap 2B" });
    return hasil;
  }
  const resume = renderResumeTahap2b(state, ca, a);
  hasil.push({ ok: resume.includes("RESUME KONTRAK") && resume.includes("Rp16.000.000,00") && resume.includes("Rp320.000,00") && resume.includes("Rp15.680.000,00") && resume.includes("Rp0,00") && resume.includes("SISA KONTRAK"), nama: "Resume nilai Hilux" });
  hasil.push({ ok: resume.includes("Enam Belas Juta Rupiah") && resume.includes("Lima Belas Juta Enam Ratus Delapan Puluh Ribu Rupiah"), nama: "Resume terbilang EYD" });
  const pemb = renderBaPemb(state, ca, a);
  hasil.push({ ok: pemb.includes("menyelesaikan seluruh pekerjaan (100%)") && !/masih dalam tahap penyelesaian/i.test(pemb) && !/,00,-/.test(pemb), nama: "BA Pembayaran selesai 100%" });
  const kembar = { ...a, dokumenMeta: { ...a.dokumenMeta, nomorBaPemb: a.dokumenMeta.nomorBaPemAdm } };
  hasil.push({ ok: guardTahap2b(state, ca, kembar).some((it) => it.title === "Nomor BA kembar"), nama: "Peringatan nomor BA kembar" });
  const lembar = renderLembarPenyerahan(state, ca, a);
  hasil.push({ ok: !/#NAME\?/.test(lembar) && lembar.includes("ZAINAL MUTAQIN") && !/ZAENAL/.test(lembar), nama: "Lembar penyerahan pengurus barang tunggal" });
  const kartu = renderKartuKendaliTahap2b(state, ca, a);
  hasil.push({ ok: kartu.includes("Pejabat Pelaksana Teknis Kegiatan") && !/Pelaksanaan Teknis/.test(kartu) && kartu.includes("16.000.000,00") && kartu.includes("0,00") && !/>\s*5\s*</.test(kartu), nama: "Kartu kendali Hilux" });
  const kas = renderBuktiKasTahap2b(state, ca, a);
  hasil.push({ ok: kas.includes("Batam, 12 Oktober 2026") && kas.includes("320.000,00") && kas.includes("15.680.000,00") && kas.includes("PENGGUNA ANGGARAN") && kas.includes("Bendahara Pengeluaran Pembantu"), nama: "Bukti kas Hilux" });
  const bundleA = PRINT_DOCUMENTS.map((doc) => renderPrintDocument(state, doc.id, ca, a));
  const bundleB = cb && b ? PRINT_DOCUMENTS.map((doc) => renderPrintDocument(state, doc.id, cb, b)) : [];
  hasil.push({ ok: bundleA.length === 15 && bundleA.every((html) => html && html.length > 40), nama: "Bundel Mode A 15 dokumen" });
  hasil.push({ ok: bundleB.length === 15 && bundleB.every((html) => html && html.length > 40), nama: "Bundel Mode B 15 dokumen" });
  const sppBj = renderPrintDocument(state, "sppbj", ca, a);
  hasil.push({ ok: sppBj.includes("046.1/SPPBJ/NT/SEKR-DISDIK/V/2026") && sppBj.includes("Hilux") && !/Tahun Anggaran 2024|Tahun Anggaran 2025/.test(sppBj), nama: "SPPBJ dari kontrak terpadu" });
  return hasil;
}
