function kopSurat() {
  return `<div class="kop"><img src="assets/kop-disdik-batam.png?v=20261226kop" alt="Kop surat Dinas Pendidikan Kota Batam" /></div>`;
}

function ttdTwo(leftTitle, leftSub, leftName, leftId, rightTitle, rightSub, rightName, rightId) {
  return `<table class="sign"><tr>
    <td><div>${leftTitle}</div><div>${leftSub}</div><div class="space"></div><div style="font-weight:700;text-decoration:underline">${escapeHtml(leftName)}</div><div>${escapeHtml(leftId)}</div></td>
    <td><div>${rightTitle}</div><div>${rightSub}</div><div class="space"></div><div style="font-weight:700;text-decoration:underline">${escapeHtml(rightName)}</div><div>${escapeHtml(rightId)}</div></td>
  </tr></table>`;
}

function itemRows(items, volKey, hargaKey, withOngkir) {
  return items.map((it, i) => {
    const jumlah = (Number(it[volKey]) || 0) * (Number(it[hargaKey]) || 0) + (withOngkir ? Number(it.ongkir) || 0 : 0);
    return `<tr>
      <td style="text-align:center">${i + 1}</td>
      <td>${escapeHtml(it.uraian)}</td>
      <td style="text-align:center">${it[volKey]}</td>
      <td style="text-align:center">${escapeHtml(it.satuan)}</td>
      <td style="text-align:right">${formatRupiah(it[hargaKey], false)}</td>
      <td style="text-align:right">${formatRupiah(jumlah, false)}</td>
    </tr>`;
  }).join("");
}

function kontrakDocs(state) {
  const sp = [
    { id: "hps", title: "HPS / BQ" },
    { id: "sppbj", title: "SPPBJ" },
    { id: "sp", title: "Surat Pesanan (SP)" },
    { id: "spmk", title: "SPMK" },
    { id: "tkdn", title: "Surat Pernyataan PDN" }
  ];
  if (state.kontrak.mode === "SP") return sp;
  if (typeof sumberProsesKontrak === "function" && sumberProsesKontrak(state.kontrak) === "SPSE") {
    return [
      { id: "hps", title: "HPS / BQ" },
      { id: "sppbj", title: "SPPBJ" },
      { id: "sp", title: "SPK" },
      { id: "spmk", title: "SPMK" },
      { id: "tkdn", title: "Surat Pernyataan PDN" }
    ];
  }
  return [
    { id: "undangan", title: "Undangan Pengadaan Langsung" },
    { id: "hps", title: "HPS / BQ" },
    { id: "penawaran", title: "Surat Penawaran Penyedia" },
    { id: "koreksi", title: "BA Koreksi Aritmatik" },
    { id: "eva", title: "BA Evaluasi Penawaran" },
    { id: "negosiasi", title: "BA Klarifikasi dan Negosiasi" },
    { id: "sppbj", title: "SPPBJ" },
    { id: "sp", title: "SPK" },
    { id: "spmk", title: "SPMK" },
    { id: "tkdn", title: "Surat Pernyataan PDN" }
  ];
}

function pencairanDocs() {
  return pembayaranDocs().filter((doc) => doc.kelompok === "kontrak");
}

function pembayaranDocs() {
  return [
    { id: "resume_pencairan", title: "Resume Kontrak & Pencairan", kelompok: "kontrak", ket: "Ringkasan nilai kontrak dan termin pembayaran.", cari: "resume pencairan" },
    { id: "ppbj", title: "BA Pemeriksaan Pekerjaan (PPBJ)", kelompok: "kontrak", ket: "Pemeriksaan hasil pekerjaan per termin.", cari: "ppbj pemeriksaan" },
    { id: "bapp", title: "BA Penyelesaian Pekerjaan (BAPP)", kelompok: "kontrak", ket: "Pernyataan pekerjaan selesai sesuai kontrak.", cari: "bapp penyelesaian" },
    { id: "bast", title: "BA Serah Terima (BAST)", kelompok: "kontrak", ket: "Serah terima hasil pekerjaan dari penyedia.", cari: "bast serah terima" },
    { id: "ba_peny", title: "BA Penyerahan", kelompok: "kontrak", ket: "Penyerahan hasil pekerjaan kepada Pengguna Anggaran.", cari: "penyerahan" },
    { id: "ba_pem_adm", title: "BA Pemeriksaan Administratif", kelompok: "kontrak", ket: "Pemeriksaan kelengkapan administrasi pembayaran.", cari: "administratif" },
    { id: "ba_pemb", title: "BA Pembayaran", kelompok: "kontrak", ket: "Berita acara pembayaran termin.", cari: "ba pembayaran" },
    { id: "lembar", title: "Lembar Penyerahan Dokumen", kelompok: "kontrak", ket: "Daftar dokumen pencairan yang diserahkan.", cari: "lembar" },
    { id: "kartu", title: "Kartu Kendali", kelompok: "kontrak", ket: "Kendali nilai kontrak dan sisa pembayaran.", cari: "kartu kendali" },
    { id: "bpk", title: "Bukti Pengeluaran Kas", kelompok: "kontrak", ket: "Bukti kas keluar untuk pembayaran penyedia.", cari: "bpk kuitansi kas" },
    { id: "rekap_pembayaran", title: "Rekap Pembayaran Tahun Anggaran", kelompok: "umum", ket: "Rekap seluruh kontrak dan realisasi pembayaran tahun ini.", cari: "rekap" },
    { id: "daftar_status_bayar", title: "Daftar Status Pembayaran", kelompok: "umum", ket: "Status termin dan SIPD tanpa membuka satu kontrak.", cari: "status sipd" }
  ];
}

function nilaiPaketRingkas(paket) {
  const kontrak = (paket && paket.kontrak) || {};
  const items = kontrak.items || [];
  let nego = 0;
  let ongkir = 0;
  items.forEach((it) => {
    const hsNego = it.hsNegosiasi == null || it.hsNegosiasi === "" ? (Number(it.hargaNego) || 0) : (Number(it.hsNegosiasi) || 0);
    const volNego = kontrak.mode === "SPK" ? (Number(it.volHps) || 0) : (Number(it.volNego) || 0);
    nego += volNego * hsNego;
    ongkir += Number(it.ongkir) || 0;
  });
  const dibayar = (paket.pencairan || []).reduce((acc, term) => acc + (Number(term.bruto) || 0), 0);
  const nilai = nego + ongkir;
  return { nilai, dibayar, sisa: nilai - dibayar };
}

function renderPembayaranUmumDoc(state, id) {
  const paketList = state.paketList || [];
  const rows = paketList.map((paket, idx) => {
    const ringkas = nilaiPaketRingkas(paket);
    const nomor = (paket.kontrak && paket.kontrak.nomor && paket.kontrak.nomor.spk) || "-";
    return { idx, paket, ringkas, nomor };
  });
  if (id === "daftar_status_bayar") {
    const body = rows.map((row) => (row.paket.pencairan || []).map((term, tIdx) => `<tr>
      <td>${row.idx + 1}.${tIdx + 1}</td>
      <td>${escapeHtml(row.nomor)}</td>
      <td>${escapeHtml((row.paket.kontrak && row.paket.kontrak.namaPaket) || "-")}</td>
      <td>${escapeHtml(term.label || ("Termin " + (tIdx + 1)))}</td>
      <td style="text-align:right">${formatRupiah(term.bruto)}</td>
      <td>${term.sipdStatus === "SUDAH_INPUT" ? "Sudah diinput" : "Belum diinput"}</td>
    </tr>`).join("")).join("");
    return `${kopSurat(state)}
      <h3 style="text-align:center;text-decoration:underline">DAFTAR STATUS PEMBAYARAN</h3>
      <p style="text-align:center">${escapeHtml(state.opd.namaOpd)} · Tahun Anggaran ${escapeHtml(state.opd.tahunAnggaran)}</p>
      <table class="doc-table">
        <thead><tr><th>No</th><th>Nomor kontrak</th><th>Paket</th><th>Termin</th><th>Nilai</th><th>SIPD</th></tr></thead>
        <tbody>${body || `<tr><td colspan="6">Belum ada data pembayaran.</td></tr>`}</tbody>
      </table>
      ${ttdTwo("", "", "", "", "Bendahara Pengeluaran", state.opd.namaOpd, state.pejabat.bendahara.nama, state.pejabat.bendahara.nip ? "NIP. " + state.pejabat.bendahara.nip : "")}`;
  }
  const totalNilai = rows.reduce((acc, row) => acc + row.ringkas.nilai, 0);
  const totalBayar = rows.reduce((acc, row) => acc + row.ringkas.dibayar, 0);
  return `${kopSurat(state)}
    <h3 style="text-align:center;text-decoration:underline">REKAP PEMBAYARAN TAHUN ANGGARAN</h3>
    <p style="text-align:center">${escapeHtml(state.opd.namaOpd)} · Tahun Anggaran ${escapeHtml(state.opd.tahunAnggaran)}</p>
    <table class="doc-table">
      <thead><tr><th>No</th><th>Nomor kontrak</th><th>Paket</th><th>Nilai kontrak</th><th>Dibayar</th><th>Sisa</th></tr></thead>
      <tbody>${rows.map((row) => `<tr>
        <td>${row.idx + 1}</td>
        <td>${escapeHtml(row.nomor)}</td>
        <td>${escapeHtml((row.paket.kontrak && row.paket.kontrak.namaPaket) || "-")}</td>
        <td style="text-align:right">${formatRupiah(row.ringkas.nilai)}</td>
        <td style="text-align:right">${formatRupiah(row.ringkas.dibayar)}</td>
        <td style="text-align:right">${formatRupiah(row.ringkas.sisa)}</td>
      </tr>`).join("")}</tbody>
      <tfoot><tr><td colspan="3"><strong>Jumlah</strong></td><td style="text-align:right"><strong>${formatRupiah(totalNilai)}</strong></td><td style="text-align:right"><strong>${formatRupiah(totalBayar)}</strong></td><td style="text-align:right"><strong>${formatRupiah(totalNilai - totalBayar)}</strong></td></tr></tfoot>
    </table>
    ${ttdTwo("", "", "", "", "Bendahara Pengeluaran", state.opd.namaOpd, state.pejabat.bendahara.nama, state.pejabat.bendahara.nip ? "NIP. " + state.pejabat.bendahara.nip : "")}`;
}

function resumeLine(label, value) {
  return `<tr class="resume-row"><td class="resume-label">${label}</td><td class="resume-colon">:</td><td class="resume-value">${value}</td></tr>`;
}

function resumeMoney(label, amount, zeroDash) {
  const n = Math.round(Number(amount) || 0);
  const shown = zeroDash && n === 0 ? "-" : formatRupiah(n, false);
  const words = n === 0 ? "Nol" : terbilangRupiah(n);
  return `<tr class="resume-row resume-money"><td class="resume-label">${label}</td><td class="resume-colon">:</td><td class="resume-value"><div class="resume-rp"><span>Rp</span><span>${shown}</span></div><div>${escapeHtml(words)}</div></td></tr>`;
}

function resumeBa(title, nomor, tanggal) {
  return `${resumeLine(title, escapeHtml(nomor || "-"))}
    ${resumeLine("HARI", escapeHtml(hariIndo(tanggal)))}
    ${resumeLine("TANGGAL", escapeHtml(formatTanggalIndo(tanggal)))}`;
}

function renderResumeKontrak(state, term) {
  const k = state.kontrak, p = state.pejabat, r = state.rekanan, a = state.anggaran;
  const tot = calcTotals(state);
  const selected = term || (state.pencairan && state.pencairan[state.ui.selectedTerminIdx]) || (state.pencairan && state.pencairan[0]) || null;
  const tax = selected ? calcTax(selected, state) : { pph: 0, pphLabel: "PPh", ppn: 0, denda: 0, bersih: tot.totalKontrak, barisTampil: [] };
  const nilaiPencairan = (state.pencairan || []).reduce((sum, item) => sum + (Number(item.bruto) || 0), 0);
  const sisa = tot.totalKontrak - nilaiPencairan;
  const durasi = hitungHariKalender(k.tanggal.mulai, k.tanggal.selesai);
  const kontrakTitle = k.mode === "SPK" ? "SURAT PERINTAH KERJA" : "SURAT PESANAN";
  const barisPajakResume = (tax.barisTampil || []).map((row) => resumeMoney(escapeHtml(String(row.label || "").toUpperCase()), row.amount)).join("");
  const tglTtd = selected && selected.tglBaPemb ? selected.tglBaPemb : k.tanggal.spk;
  const nip = (value) => value ? "NIP. " + escapeHtml(value) : "NIP.";
  return `<div class="resume-sheet">
    <h3 class="resume-title">RESUME KONTRAK</h3>
    <table class="resume-table"><tbody>
    ${resumeLine(kontrakTitle, escapeHtml(k.nomor.spk))}
    ${resumeLine("TANGGAL", "Tanggal " + escapeHtml(formatTanggalIndo(k.tanggal.spk)))}
    ${resumeLine("MASA PELAKSANAAN", durasi + " Hari Kalender ( " + escapeHtml(formatTanggalIndo(k.tanggal.mulai)) + " s.d " + escapeHtml(formatTanggalIndo(k.tanggal.selesai)) + ")")}
    ${resumeLine("NAMA PPK", escapeHtml(p.ppk.nama))}
    ${resumeLine("NIP PPK", escapeHtml(p.ppk.nip || "-"))}
    ${resumeLine("NAMA PPTK", escapeHtml(p.pptk.nama))}
    ${resumeLine("NIP PPTK", escapeHtml(p.pptk.nip || "-"))}
    ${resumeLine("NAMA BENDAHARA PENGELUARAN PEMBANTU", escapeHtml(p.bendahara.nama))}
    ${resumeLine("NIP BENDAHARA PENGELUARAN PEMBANTU", escapeHtml(p.bendahara.nip || "-"))}
    ${resumeLine("BENDAHARA BARANG", escapeHtml(p.pengurusBarang.nama))}
    ${resumeLine("NIP BENDAHARA BARANG", escapeHtml(p.pengurusBarang.nip || "-"))}
    <tr class="resume-gap-row"><td colspan="3"></td></tr>
    ${resumeLine("KEGIATAN", escapeHtml(a.kegiatan))}
    ${resumeLine("SUB KEGIATAN", escapeHtml(a.subKegiatan))}
    ${resumeLine("PEKERJAAN", escapeHtml(k.namaPaket) + (selected ? " " + escapeHtml(selected.label) : "") + "<br/>" + escapeHtml(typeof labelRekeningAnggaran === "function" ? labelRekeningAnggaran(a) : a.kodeRekening) + " " + escapeHtml((typeof daftarGabunganAnggaran === "function" && daftarGabunganAnggaran(a).length) ? daftarGabunganAnggaran(a).map((row) => row.uraianBelanja || row.pekerjaan || "").filter(Boolean).join("; ") : (a.uraianBelanja || "")))}
    ${resumeLine("SUMBER DANA", escapeHtml(a.sumberDana))}
    <tr class="resume-gap-row"><td colspan="3"></td></tr>
    ${resumeLine("REKANAN", escapeHtml(r.nama))}
    ${resumeLine("DIREKTUR", escapeHtml(r.direktur))}
    ${resumeLine("ALAMAT", escapeHtml(r.alamat || "-"))}
    ${resumeLine("NPWP", escapeHtml(r.npwp || "-"))}
    <tr class="resume-gap-row"><td colspan="3"></td></tr>
    ${resumeMoney("NILAI PAGU", a.pagu)}
    ${resumeMoney("NILAI KONTRAK", tot.totalKontrak)}
    ${resumeMoney("NILAI PENCAIRAN", nilaiPencairan)}
    ${resumeMoney("SISA PENCAIRAN", sisa, true)}
    ${barisPajakResume}
    ${resumeMoney("NILAI BERSIH", tax.bersih)}
    <tr class="resume-gap-row"><td colspan="3"></td></tr>
    ${selected ? resumeBa("B.A PEMERIKSAAN HASIL PEKERJAAN NOMOR", selected.noPpbj, selected.tglPpbj) : ""}
    <tr class="resume-gap-row"><td colspan="3"></td></tr>
    ${selected ? resumeBa("B.A PENYELESAIAN PEKERJAAN NOMOR", selected.noBapp, selected.tglBapp) : ""}
    <tr class="resume-gap-row"><td colspan="3"></td></tr>
    ${selected ? resumeBa("B.A SERAH TERIMA PEKERJAAN NOMOR", selected.noBast, selected.tglBast) : ""}
    <tr class="resume-gap-row"><td colspan="3"></td></tr>
    ${selected ? resumeBa("B.A HASIL PEMERIKSAAN ADMINISTRATIF NOMOR", selected.noBaPemAdm, selected.tglBaPemAdm) : ""}
    <tr class="resume-gap-row"><td colspan="3"></td></tr>
    ${selected ? resumeBa("B.A PEMBAYARAN", selected.noBaPemb, selected.tglBaPemb) : ""}
    </tbody></table>
    <div class="resume-sign">
      <div>Batam, ${escapeHtml(formatTanggalIndo(tglTtd))}</div>
      <div>MENGETAHUI</div>
      <div>PEJABAT PEMBUAT KOMITMEN</div>
      <div>DINAS PENDIDIKAN KOTA BATAM</div>
      <div class="resume-space"></div>
      <div class="resume-name">${escapeHtml(p.ppk.nama)}</div>
      <div>${nip(p.ppk.nip)}</div>
    </div>
  </div>`;
}

function renderKontrakDoc(state, id) {
  const k = state.kontrak, p = state.pejabat, r = state.rekanan, a = state.anggaran;
  const tot = calcTotals(state);
  const durasi = hitungHariKalender(k.tanggal.mulai, k.tanggal.selesai);
  const modeLabel = k.mode === "SP" ? "Surat Pesanan" : "SPK";

  if (id === "penawaran") {
    return renderPenawaran(state);
  }

  if (id === "hps") {
    return renderHps(state);
  }

  if (id === "undangan") {
    return renderUndangan(state);
  }

  if (id === "koreksi") {
    return renderKoreksiAritmatik(state);
  }

  if (id === "negosiasi") {
    return renderNegosiasi(state);
  }

  if (id === "eva") {
    return renderEvaluasi(state);
  }

  if (id === "sppbj") {
    return renderSppbj(state);
  }

  if (id === "sp") {
    return renderKontrakCetak(state);
  }

  if (id === "spmk") {
    return renderSpmk(state);
  }

  if (id === "tkdn") {
    return renderSuratPdn(state);
  }
  return "";
}

function renderPencairanDoc(state, id, term) {
  const k = state.kontrak, p = state.pejabat, r = state.rekanan, a = state.anggaran;
  const tot = calcTotals(state);
  const tax = calcTax(term, state);

  if (id === "resume_pencairan") {
    return renderResumeKontrak(state, term);
  }

  if (id === "ppbj") {
    return `${kopSurat(state)}
      <h3 style="text-align:center;text-decoration:underline">BERITA ACARA PEMERIKSAAN PEKERJAAN</h3>
      <p style="text-align:center">Nomor: ${escapeHtml(term.noPpbj)}</p>
      <p>${kalimatTanggalLengkap(term.tglPpbj)}, telah diperiksa hasil pekerjaan <strong>${escapeHtml(k.namaPaket)}</strong>.</p>
      <table class="doc-table">
        <thead><tr><th>No</th><th>Uraian</th><th>Vol</th><th>Satuan</th><th>Hasil</th></tr></thead>
        <tbody>${k.items.map((it, i) => `<tr><td>${i + 1}</td><td>${escapeHtml(it.uraian)}</td><td>${it.volNego}</td><td>${escapeHtml(it.satuan)}</td><td>${escapeHtml(it.hasil)}</td></tr>`).join("")}</tbody>
      </table>
      ${ttdTwo("Penyedia", r.nama, r.direktur, r.jabatan, p.pptk.jabatan, state.opd.namaOpd, p.pptk.nama, "NIP. " + p.pptk.nip)}`;
  }

  if (id === "bapp") {
    return `${kopSurat(state)}
      <h3 style="text-align:center;text-decoration:underline">BERITA ACARA PENYELESAIAN PEKERJAAN</h3>
      <p style="text-align:center">Nomor: ${escapeHtml(term.noBapp)}</p>
      <p>${kalimatTanggalLengkap(term.tglBapp)}, pekerjaan <strong>${escapeHtml(k.namaPaket)}</strong> dinyatakan selesai sesuai ${escapeHtml(k.mode)} ${escapeHtml(k.nomor.spk)}.</p>
      ${ttdTwo("Penyedia", r.nama, r.direktur, r.jabatan, "PPK", state.opd.namaOpd, p.ppk.nama, "NIP. " + p.ppk.nip)}`;
  }

  if (id === "bast") {
    return `${kopSurat(state)}
      <h3 style="text-align:center;text-decoration:underline">BERITA ACARA SERAH TERIMA PEKERJAAN</h3>
      <p style="text-align:center">Nomor: ${escapeHtml(term.noBast)}</p>
      <p>${kalimatTanggalLengkap(term.tglBast)}, ${escapeHtml(r.nama)} menyerahkan hasil pekerjaan kepada PPK sesuai ${escapeHtml(k.mode)} Nomor ${escapeHtml(typeof hitungKontrakState === "function" ? hitungKontrakState(state).hasil.nomorKontrakAktif : k.nomor.spk)} tanggal ${formatTanggalIndo(typeof hitungKontrakState === "function" ? hitungKontrakState(state).hasil.tanggalKontrak : k.tanggal.spk)} pada lokasi ${typeof htmlLokasiSerahTerimaCetak === "function" ? htmlLokasiSerahTerimaCetak(typeof daftarLokasiKontrak === "function" ? daftarLokasiKontrak(state) : []) : escapeHtml(k.lokasi || "Kota Batam")}.</p>
      <table class="doc-table">
        <thead><tr><th>No</th><th>Uraian</th><th>Spesifikasi</th><th>Vol</th><th>Jumlah</th></tr></thead>
        <tbody>${k.items.map((it, i) => `<tr><td>${i + 1}</td><td>${escapeHtml(it.uraian)}</td><td>${escapeHtml(it.spek)}</td><td>${it.volNego}</td><td>${formatRupiah(lineTotal(it, "volNego", "hargaNego"))}</td></tr>`).join("")}</tbody>
      </table>
      <p><strong>Total:</strong> ${formatRupiah(typeof hitungKontrakState === "function" ? hitungKontrakState(state).hasil.nilaiKontrakBruto : tot.totalKontrak)}</p>
      ${ttdTwo("Yang menyerahkan", r.nama, r.direktur, r.jabatan, "Yang menerima (PPK)", state.opd.namaOpd, p.ppk.nama, "NIP. " + p.ppk.nip)}`;
  }

  if (id === "ba_peny") {
    return `${kopSurat(state)}
      <h3 style="text-align:center;text-decoration:underline">BERITA ACARA PENYERAHAN PEKERJAAN</h3>
      <p style="text-align:center">Nomor: ${escapeHtml(term.noBaPeny)}</p>
      <p>${kalimatTanggalLengkap(term.tglBaPeny)}, PPK menyerahkan hasil pekerjaan <strong>${escapeHtml(k.namaPaket)}</strong> kepada Pengguna Anggaran.</p>
      ${ttdTwo("Yang menyerahkan (PPK)", state.opd.namaOpd, p.ppk.nama, "NIP. " + p.ppk.nip, "Yang menerima (PA)", state.opd.namaOpd, p.pa.nama, "NIP. " + p.pa.nip)}`;
  }

  if (id === "ba_pem_adm") {
    const allOk = term.checklistAdm.every((c) => c.status !== "NOK");
    return `${kopSurat(state)}
      <h3 style="text-align:center;text-decoration:underline">BERITA ACARA PEMERIKSAAN ADMINISTRATIF</h3>
      <p style="text-align:center">Nomor: ${escapeHtml(term.noBaPemAdm)} · ${formatTanggalIndo(term.tglBaPemAdm)}</p>
      <table class="doc-table">
        <thead><tr><th>No</th><th>Dokumen</th><th>Status</th><th>Keterangan</th></tr></thead>
        <tbody>${term.checklistAdm.map((c, i) => `<tr><td>${i + 1}</td><td>${escapeHtml(c.label)}</td><td>${c.status === "OK" ? "Lengkap" : c.status === "NA" ? "Tidak perlu" : "Tidak lengkap"}</td><td>${escapeHtml(c.ket)}</td></tr>`).join("")}</tbody>
      </table>
      <p><strong>Kesimpulan:</strong> ${allOk ? "LENGKAP SESUAI" : "TIDAK LENGKAP"}</p>
      ${ttdTwo("", "", "", "", p.pptk.jabatan, state.opd.namaOpd, p.pptk.nama, "NIP. " + p.pptk.nip)}`;
  }

  if (id === "ba_pemb") {
    return `${kopSurat(state)}
      <h3 style="text-align:center;text-decoration:underline">BERITA ACARA PEMBAYARAN</h3>
      <p style="text-align:center">Nomor: ${escapeHtml(term.noBaPemb)}</p>
      <p>${kalimatTanggalLengkap(term.tglBaPemb)}, pembayaran ${escapeHtml(term.label)} untuk ${escapeHtml(k.namaPaket)} sesuai ${escapeHtml(k.mode)} Nomor ${escapeHtml(typeof hitungKontrakState === "function" ? hitungKontrakState(state).hasil.nomorKontrakAktif : k.nomor.spk)} tanggal ${formatTanggalIndo(typeof hitungKontrakState === "function" ? hitungKontrakState(state).hasil.tanggalKontrak : k.tanggal.spk)}.</p>
      <table class="doc-table">
        <tr><td>Nilai kontrak</td><td>${formatRupiah(typeof hitungKontrakState === "function" ? hitungKontrakState(state).hasil.nilaiKontrakBruto : tot.totalKontrak)}</td></tr>
        <tr><td>Bruto termin ini</td><td>${formatRupiah(term.bruto)}</td></tr>
        ${(tax.barisTampil || []).map((row) => `<tr><td>${escapeHtml(row.label)}</td><td>${formatRupiah(row.amount)}</td></tr>`).join("")}
        <tr><td><strong>Nilai bersih</strong></td><td><strong>${formatRupiah(tax.bersih)}</strong></td></tr>
      </table>
      ${tax.ppn ? `<p>Catatan: PPN ditampilkan terpisah dan tidak mengurangi nilai bersih pada versi ini.</p>` : ""}
      ${ttdTwo("Penyedia", r.nama, r.direktur, r.jabatan, "PPK", state.opd.namaOpd, p.ppk.nama, "NIP. " + p.ppk.nip)}`;
  }

  if (id === "lembar") {
    return `${kopSurat(state)}
      <h3 style="text-align:center;text-decoration:underline">LEMBAR PENYERAHAN DOKUMEN PENCAIRAN</h3>
      <p>PPTK: ${escapeHtml(p.pptk.nama)}<br/>Pekerjaan: ${escapeHtml(k.namaPaket)}<br/>Nilai: ${formatRupiah(term.bruto)}</p>
      <p>Status SIPD-RI: <strong>${term.sipdStatus === "SUDAH_INPUT" ? "SUDAH DIINPUT" : "BELUM DIINPUT"}</strong></p>
      ${ttdTwo("PPTK", state.opd.namaOpd, p.pptk.nama, "NIP. " + p.pptk.nip, "Pengurus Barang", state.opd.namaOpd, p.pengurusBarang.nama, "NIP. " + p.pengurusBarang.nip)}`;
  }

  if (id === "kartu") {
    let running = tot.totalKontrak;
    return `${kopSurat(state)}
      <h3 style="text-align:center;text-decoration:underline">KARTU KENDALI KONTRAK DAN PENCAIRAN</h3>
      <table class="doc-table">
        <thead><tr><th>No</th><th>Termin</th><th>Nilai kontrak</th><th>Pencairan</th><th>Sisa</th></tr></thead>
        <tbody>${state.pencairan.map((tr, i) => {
          running -= Number(tr.bruto) || 0;
          return `<tr><td>${i + 1}</td><td>${escapeHtml(tr.label)}</td><td>${formatRupiah(tot.totalKontrak)}</td><td>${formatRupiah(tr.bruto)}</td><td>${formatRupiah(running)}</td></tr>`;
        }).join("")}</tbody>
      </table>
      ${ttdTwo("", "", "", "", p.pptk.jabatan, state.opd.namaOpd, p.pptk.nama, "NIP. " + p.pptk.nip)}`;
  }

  if (id === "bpk") {
    const kontrakLabel = k.mode === "SPK" ? "Surat Perintah Kerja" : "Surat Pesanan";
    const untuk = `${escapeHtml(k.namaPaket)} ${escapeHtml(term.label)} Sesuai dengan ${kontrakLabel} Nomor : ${escapeHtml(k.nomor.spk)} Tanggal ${formatTanggalIndo(k.tanggal.spk)} dan Berita Acara Pemeriksaan Pekerjaan dengan Nomor : ${escapeHtml(term.noPpbj)} Tanggal ${formatTanggalIndo(term.tglPpbj)}`;
    const taxLine = (amount) => formatRupiah(amount, false);
    const barisKas = tax.barisTampil || [];
    const jumlahPajak = (Number(tax.ppn) || 0) + (Number(tax.pph) || 0);
    const bulanTahun = (() => {
      const d = parseDateSafe(term.tglBpk);
      if (!d || isNaN(d.getTime())) return "-";
      return BULAN[d.getMonth()] + " " + d.getFullYear();
    })();
    const nip = (value) => value ? "NIP. " + escapeHtml(value) : "NIP.";
    return `<div class="bpk">
      <h3 class="bpk-title">BUKTI PENGELUARAN KAS</h3>
      <div class="bpk-row"><div>Sudah terima dari</div><div>:</div><div><strong>PENGGUNA ANGGARAN ${escapeHtml(state.opd.namaOpd)} KOTA BATAM</strong></div></div>
      <div class="bpk-row"><div>Uang sebesar</div><div>:</div><div class="bpk-amount"><span>Rp</span><strong>${formatRupiah(term.bruto, false)}</strong></div></div>
      <div class="bpk-row"><div></div><div></div><div><em>Terbilang: ${escapeHtml(terbilangRupiah(term.bruto))}</em></div></div>
      <div class="bpk-row"><div>Dibayar kepada</div><div>:</div><div><strong>${escapeHtml(r.nama)}</strong>${r.alamat ? "<br/>" + escapeHtml(r.alamat) : ""}</div></div>
      <div class="bpk-row"><div>Untuk pembayaran</div><div>:</div><div>${untuk}</div></div>
      <div class="bpk-pair bpk-sign-grid">
        <div class="bpk-role"><div>Pengguna Anggaran</div><div>${escapeHtml(state.opd.namaOpd)} Kota Batam</div></div>
        <div class="bpk-role"><div>Batam, ${formatTanggalIndo(term.tglBpk)}</div><div>Yang menerima,</div><div>${escapeHtml(r.nama)}</div></div>
        <div class="bpk-space"></div>
        <div class="bpk-space"><span class="bpk-materai">materai</span></div>
        <div class="bpk-name">${escapeHtml(p.pa.nama)}</div>
        <div class="bpk-name">${escapeHtml(r.direktur)}</div>
        <div>${nip(p.pa.nip)}</div>
        <div>${escapeHtml(r.jabatan || "DIREKTUR")}</div>
      </div>
      <div class="bpk-lunas">LUNAS DIBAYAR</div>
      <div class="bpk-pair bpk-sign-grid">
        <div class="bpk-role"><div>Bendahara Pengeluaran</div></div>
        <div class="bpk-role"><div>Pejabat Pelaksana Teknis Kegiatan (PPTK),</div><div>${escapeHtml(a.subKegiatan || p.pptk.jabatan)}</div></div>
        <div class="bpk-space"></div>
        <div class="bpk-space"></div>
        <div class="bpk-name">${escapeHtml(p.bendahara.nama)}</div>
        <div class="bpk-name">${escapeHtml(p.pptk.nama)}</div>
        <div>${nip(p.bendahara.nip)}</div>
        <div>${nip(p.pptk.nip)}</div>
      </div>
      <div class="bpk-pair bpk-book">
        <div>
          <div><strong>Telah dibukukan</strong></div>
          ${barisKas.length ? barisKas.map((row) => `<div class="bpk-tax"><span>${escapeHtml(row.label)}</span><span>Rp.</span><span>${taxLine(row.amount)}</span></div>`).join("") : `<div class="bpk-tax"><span>Tidak ada pungutan</span><span>Rp.</span><span>${taxLine(0)}</span></div>`}
          ${tax.denda ? `<div class="bpk-tax"><span>Nilai bersih setelah denda</span><span>Rp.</span><span>${taxLine(tax.bersih)}</span></div>` : ""}
          <div class="bpk-tax"><span>JUMLAH PAJAK</span><span>Rp.</span><span>${taxLine(jumlahPajak)}</span></div>
        </div>
        <div>
          <div><strong>Telah dibukukan BPK</strong></div>
          <div class="bpk-meta"><span>Nomor</span><span>:</span><span>${escapeHtml(term.noBpk || "")}</span></div>
          <div class="bpk-meta"><span>Tanggal</span><span>:</span><span>${escapeHtml(bulanTahun)}</span></div>
          <div class="bpk-meta"><span>Kode Rekening</span><span>:</span><span>${escapeHtml(typeof labelRekeningAnggaran === "function" ? labelRekeningAnggaran(a) : a.kodeRekening)}</span></div>
          <div class="bpk-meta"><span>Tahun Anggaran</span><span>:</span><span>Tahun Anggaran ${escapeHtml(state.opd.tahunAnggaran)}</span></div>
        </div>
      </div>
      <p class="bpk-note">*) sesuaikan dengan penanggung jawab kegiatan</p>
      <p class="bpk-note">**) sesuaikan dengan penerima (Pegawai NIP; atau Masyarakat/Badan Usaha dengan Alamat)</p>
      <p class="bpk-note">***) bendahara kerja</p>
    </div>`;
  }
  return "";
}
