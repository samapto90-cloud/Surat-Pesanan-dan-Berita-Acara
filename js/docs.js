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
    { id: "resume", title: "Resume Data Kontrak" },
    { id: "hps", title: "HPS" },
    { id: "sppbj", title: "SPPBJ" },
    { id: "sp", title: "Surat Pesanan (SP)" },
    { id: "spmk", title: "SPMK" },
    { id: "tkdn", title: "Pernyataan TKDN / PDN" }
  ];
  if (state.kontrak.mode === "SP") return sp;
  return [
    { id: "resume", title: "Resume Data Kontrak" },
    { id: "undangan", title: "Undangan Pengadaan Langsung" },
    { id: "hps", title: "HPS" },
    { id: "penawaran", title: "RAB / Penawaran Penyedia" },
    { id: "koreksi", title: "BA Koreksi Aritmatik" },
    { id: "negosiasi", title: "BA Negosiasi Harga" },
    { id: "eva", title: "BA Evaluasi" },
    { id: "sppbj", title: "SPPBJ" },
    { id: "sp", title: "SPK" },
    { id: "spmk", title: "SPMK" },
    { id: "tkdn", title: "Pernyataan TKDN / PDN" }
  ];
}

function pencairanDocs() {
  return [
    { id: "resume_pencairan", title: "Resume Kontrak & Pencairan" },
    { id: "ppbj", title: "BA Pemeriksaan Pekerjaan (PPBJ)" },
    { id: "bapp", title: "BA Penyelesaian Pekerjaan (BAPP)" },
    { id: "bast", title: "BA Serah Terima (BAST)" },
    { id: "ba_peny", title: "BA Penyerahan" },
    { id: "ba_pem_adm", title: "BA Pemeriksaan Administratif" },
    { id: "ba_pemb", title: "BA Pembayaran" },
    { id: "lembar", title: "Lembar Penyerahan Dokumen" },
    { id: "kartu", title: "Kartu Kendali" },
    { id: "bpk", title: "Bukti Pengeluaran Kas" }
  ];
}

function resumeLine(label, value) {
  return `<div class="resume-row"><div class="resume-label">${label}</div><div class="resume-colon">:</div><div class="resume-value">${value}</div></div>`;
}

function resumeMoney(label, amount, zeroDash) {
  const n = Math.round(Number(amount) || 0);
  const shown = zeroDash && n === 0 ? "-" : formatRupiah(n, false);
  const words = n === 0 ? "Nol" : terbilangRupiah(n);
  return `<div class="resume-row resume-money"><div class="resume-label">${label}</div><div class="resume-colon">:</div><div class="resume-value"><div class="resume-rp"><span>Rp</span><span>${shown}</span></div><div>${escapeHtml(words)}</div></div></div>`;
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
  const tax = selected ? calcTax(selected) : { pph: 0, pphLabel: "PPh", bersih: tot.totalKontrak };
  const nilaiPencairan = (state.pencairan || []).reduce((sum, item) => sum + (Number(item.bruto) || 0), 0);
  const sisa = tot.totalKontrak - nilaiPencairan;
  const durasi = hitungHariKalender(k.tanggal.mulai, k.tanggal.selesai);
  const kontrakTitle = k.mode === "SPK" ? "SURAT PERINTAH KERJA" : "SURAT PESANAN";
  const pajakLabel = "NILAI PAJAK (" + escapeHtml(tax.pphLabel || "PPh") + ")";
  const tglTtd = selected && selected.tglBaPemb ? selected.tglBaPemb : k.tanggal.spk;
  const nip = (value) => value ? "NIP. " + escapeHtml(value) : "NIP.";
  return `<div class="resume-sheet">
    <h3 class="resume-title">RESUME KONTRAK</h3>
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
    <div class="resume-gap"></div>
    ${resumeLine("KEGIATAN", escapeHtml(a.kegiatan))}
    ${resumeLine("SUB KEGIATAN", escapeHtml(a.subKegiatan))}
    ${resumeLine("PEKERJAAN", escapeHtml(k.namaPaket) + (selected ? " " + escapeHtml(selected.label) : "") + "<br/>" + escapeHtml(a.kodeRekening) + " " + escapeHtml(a.uraianBelanja || ""))}
    ${resumeLine("SUMBER DANA", escapeHtml(a.sumberDana))}
    <div class="resume-gap"></div>
    ${resumeLine("REKANAN", escapeHtml(r.nama))}
    ${resumeLine("DIREKTUR", escapeHtml(r.direktur))}
    ${resumeLine("ALAMAT", escapeHtml(r.alamat || "-"))}
    ${resumeLine("NPWP", escapeHtml(r.npwp || "-"))}
    <div class="resume-gap"></div>
    ${resumeMoney("NILAI PAGU", a.pagu)}
    ${resumeMoney("NILAI KONTRAK", tot.totalKontrak)}
    ${resumeMoney("NILAI PENCAIRAN", nilaiPencairan)}
    ${resumeMoney("SISA PENCAIRAN", sisa, true)}
    ${resumeMoney(pajakLabel, tax.pph)}
    ${resumeMoney("NILAI BERSIH", tax.bersih)}
    <div class="resume-gap"></div>
    ${selected ? resumeBa("B.A PEMERIKSAAN HASIL PEKERJAAN NOMOR", selected.noPpbj, selected.tglPpbj) : ""}
    <div class="resume-gap"></div>
    ${selected ? resumeBa("B.A PENYELESAIAN PEKERJAAN NOMOR", selected.noBapp, selected.tglBapp) : ""}
    <div class="resume-gap"></div>
    ${selected ? resumeBa("B.A SERAH TERIMA PEKERJAAN NOMOR", selected.noBast, selected.tglBast) : ""}
    <div class="resume-gap"></div>
    ${selected ? resumeBa("B.A HASIL PEMERIKSAAN ADMINISTRATIF NOMOR", selected.noBaPemAdm, selected.tglBaPemAdm) : ""}
    <div class="resume-gap"></div>
    ${selected ? resumeBa("B.A PEMBAYARAN", selected.noBaPemb, selected.tglBaPemb) : ""}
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

  if (id === "resume") {
    return renderResumeKontrak(state);
  }

  if (id === "hps" || id === "penawaran") {
    const isPen = id === "penawaran";
    const total = isPen ? tot.penawaran : tot.hps;
    return `${kopSurat(state)}
      <h3 style="text-align:center;text-decoration:underline">${isPen ? "RAB / SURAT PENAWARAN PENYEDIA" : "HARGA PERKIRAAN SENDIRI (HPS)"}</h3>
      <p>Paket: <strong>${escapeHtml(k.namaPaket)}</strong></p>
      <table class="doc-table">
        <thead><tr><th>No</th><th>Uraian</th><th>Vol</th><th>Satuan</th><th>Harga Satuan</th><th>Jumlah</th></tr></thead>
        <tbody>${itemRows(k.items, isPen ? "volPen" : "volHps", isPen ? "hargaPen" : "hargaHps", true)}</tbody>
        <tfoot><tr><td colspan="5" style="text-align:right"><strong>TOTAL</strong></td><td style="text-align:right"><strong>${formatRupiah(total, false)}</strong></td></tr></tfoot>
      </table>
      <p><strong>Terbilang:</strong> ${terbilangRupiah(total)}</p>
      ${ttdTwo("", "", "", "", "Batam, " + formatTanggalIndo(isPen ? k.tanggal.penawaran : k.tanggal.undangan), isPen ? r.direktur : p.ppk.jabatan, isPen ? r.nama : p.ppk.nama, isPen ? r.jabatan : "NIP. " + p.ppk.nip)}`;
  }

  if (id === "undangan") {
    return `${kopSurat(state)}
      <p>Nomor: ${escapeHtml(k.nomor.undangan)}<br/>Batam, ${formatTanggalIndo(k.tanggal.undangan)}</p>
      <p>Kepada Yth.<br/><strong>${escapeHtml(r.nama)}</strong><br/>${escapeHtml(r.alamat)}</p>
      <p>Dengan ini kami mengundang Saudara mengikuti Pengadaan Langsung paket <strong>${escapeHtml(k.namaPaket)}</strong> dengan HPS ${formatRupiah(tot.hps)}.</p>
      ${ttdTwo("", "", "", "", "Pejabat Pengadaan", state.opd.namaOpd, p.pp.nama, "NIP. " + p.pp.nip)}`;
  }

  if (id === "koreksi" || id === "negosiasi") {
    const nego = id === "negosiasi";
    return `${kopSurat(state)}
      <h3 style="text-align:center;text-decoration:underline">${nego ? "BERITA ACARA NEGOSIASI HARGA" : "BERITA ACARA KOREKSI ARITMATIK"}</h3>
      <p>Nomor: ${escapeHtml(nego ? k.nomor.negosiasi : k.nomor.koreksi)}</p>
      <p>${kalimatTanggalLengkap(nego ? k.tanggal.negosiasi : k.tanggal.koreksi)}, untuk paket <strong>${escapeHtml(k.namaPaket)}</strong> dengan penyedia <strong>${escapeHtml(r.nama)}</strong>.</p>
      <table class="doc-table">
        <thead><tr><th>No</th><th>Uraian</th><th>HPS</th><th>Penawaran</th><th>${nego ? "Negosiasi" : "Koreksi"}</th></tr></thead>
        <tbody>${k.items.map((it, i) => `<tr>
          <td>${i + 1}</td><td>${escapeHtml(it.uraian)}</td>
          <td>${formatRupiah(it.volHps * it.hargaHps)}</td>
          <td>${formatRupiah(it.volPen * it.hargaPen)}</td>
          <td>${formatRupiah(nego ? it.volNego * it.hargaNego : it.volPen * it.hargaPen)}</td>
        </tr>`).join("")}</tbody>
      </table>
      ${ttdTwo("Penyedia", r.nama, r.direktur, r.jabatan, "Pejabat Pengadaan", state.opd.namaOpd, p.pp.nama, "NIP. " + p.pp.nip)}`;
  }

  if (id === "eva") {
    const rows = [...k.evaluasi.adm, ...k.evaluasi.teknis, ...k.evaluasi.kualifikasi];
    return `${kopSurat(state)}
      <h3 style="text-align:center;text-decoration:underline">BERITA ACARA EVALUASI</h3>
      <p>Paket: ${escapeHtml(k.namaPaket)} · Penyedia: ${escapeHtml(r.nama)}</p>
      <table class="doc-table">
        <thead><tr><th>No</th><th>Kriteria</th><th>A/TA</th><th>MS/TMS</th><th>Keterangan</th></tr></thead>
        <tbody>${rows.map((row, i) => `<tr><td>${i + 1}</td><td>${escapeHtml(row.label)}</td><td>${escapeHtml(row.ada)}</td><td>${escapeHtml(row.status)}</td><td>${escapeHtml(row.ket)}</td></tr>`).join("")}</tbody>
      </table>
      ${ttdTwo("", "", "", "", "Pejabat Pengadaan", state.opd.namaOpd, p.pp.nama, "NIP. " + p.pp.nip)}`;
  }

  if (id === "sppbj") {
    return `${kopSurat(state)}
      <p>Nomor: ${escapeHtml(k.nomor.sppbj)}<br/>Batam, ${formatTanggalIndo(k.tanggal.sppbj)}</p>
      <p>Kepada Yth.<br/><strong>${escapeHtml(r.nama)}</strong><br/>${escapeHtml(r.alamat)}</p>
      <p>Berdasarkan hasil proses pengadaan paket <strong>${escapeHtml(k.namaPaket)}</strong>, kami menunjuk Saudara sebagai penyedia dengan nilai ${formatRupiah(tot.totalKontrak)} (${terbilangRupiah(tot.totalKontrak)}).</p>
      ${ttdTwo("", "", "", "", p.ppk.jabatan, state.opd.namaOpd, p.ppk.nama, "NIP. " + p.ppk.nip)}`;
  }

  if (id === "sp") {
    return `${kopSurat(state)}
      <h3 style="text-align:center;text-decoration:underline">${k.mode === "SP" ? "SURAT PESANAN (SP)" : "SURAT PERINTAH KERJA (SPK)"}</h3>
      <p style="text-align:center">Nomor: <strong>${escapeHtml(k.nomor.spk)}</strong> · ${formatTanggalIndo(k.tanggal.spk)}</p>
      <table class="doc-table">
        <tr><td>Satuan kerja</td><td>${escapeHtml(state.opd.pemda)} — ${escapeHtml(state.opd.namaOpd)}</td></tr>
        <tr><td>Paket</td><td>${escapeHtml(k.namaPaket)}</td></tr>
        <tr><td>Penyedia</td><td>${escapeHtml(r.nama)} · ${escapeHtml(r.alamat)}</td></tr>
        <tr><td>Waktu pelaksanaan</td><td>${durasi} hari kalender</td></tr>
      </table>
      <table class="doc-table" style="margin-top:10px">
        <thead><tr><th>No</th><th>Uraian</th><th>Vol</th><th>Satuan</th><th>Harga Satuan</th><th>Jumlah</th></tr></thead>
        <tbody>${itemRows(k.items, "volNego", "hargaNego", true)}</tbody>
        <tfoot><tr><td colspan="5" style="text-align:right"><strong>NILAI ${escapeHtml(k.mode)}</strong></td><td style="text-align:right"><strong>${formatRupiah(tot.totalKontrak, false)}</strong></td></tr></tfoot>
      </table>
      <p><strong>Terbilang:</strong> ${terbilangRupiah(tot.totalKontrak)}</p>
      ${k.syaratKhususSp ? `<p>${escapeHtml(k.syaratKhususSp)}</p>` : ""}
      ${k.ftzBatamNote ? `<p><strong>Ketentuan Pajak FTZ Batam:</strong> Penyerahan barang/jasa di KPBPB Batam mengikuti ketentuan perpajakan yang berlaku.</p>` : ""}
      ${ttdTwo("Penyedia", r.nama, r.direktur, r.jabatan, "PPK", state.opd.namaOpd, p.ppk.nama, "NIP. " + p.ppk.nip)}`;
  }

  if (id === "spmk") {
    return `${kopSurat(state)}
      <h3 style="text-align:center;text-decoration:underline">SURAT PERINTAH MULAI KERJA (SPMK)</h3>
      <p style="text-align:center">Nomor: ${escapeHtml(k.nomor.spmk)}</p>
      <p>Berdasarkan ${escapeHtml(k.mode)} Nomor ${escapeHtml(k.nomor.spk)}, ${escapeHtml(r.nama)} diperintahkan mulai melaksanakan <strong>${escapeHtml(k.namaPaket)}</strong> pada ${formatTanggalIndo(k.tanggal.mulai)} sampai ${formatTanggalIndo(k.tanggal.selesai)}.</p>
      ${ttdTwo("Menerima", r.nama, r.direktur, r.jabatan, p.ppk.jabatan, state.opd.namaOpd, p.ppk.nama, "NIP. " + p.ppk.nip)}`;
  }

  if (id === "tkdn") {
    return `${kopSurat(state)}
      <h3 style="text-align:center;text-decoration:underline">SURAT PERNYATAAN PENGGUNAAN PRODUK DALAM NEGERI</h3>
      <p style="text-align:center">Nomor: ${escapeHtml(k.nomor.tkdn)}</p>
      <p>Yang bertanda tangan di bawah ini, ${escapeHtml(p.ppk.nama)}, selaku ${escapeHtml(p.ppk.jabatan)}, menyatakan paket <strong>${escapeHtml(k.namaPaket)}</strong> mengutamakan PDN dengan TKDN ${escapeHtml(k.tkdnPersen)}%.</p>
      ${ttdTwo("", "", "", "", p.ppk.jabatan, state.opd.namaOpd, p.ppk.nama, "NIP. " + p.ppk.nip)}`;
  }
  return "";
}

function renderPencairanDoc(state, id, term) {
  const k = state.kontrak, p = state.pejabat, r = state.rekanan, a = state.anggaran;
  const tot = calcTotals(state);
  const tax = calcTax(term);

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
      <p>${kalimatTanggalLengkap(term.tglBast)}, ${escapeHtml(r.nama)} menyerahkan hasil pekerjaan kepada PPK.</p>
      <table class="doc-table">
        <thead><tr><th>No</th><th>Uraian</th><th>Spesifikasi</th><th>Vol</th><th>Jumlah</th></tr></thead>
        <tbody>${k.items.map((it, i) => `<tr><td>${i + 1}</td><td>${escapeHtml(it.uraian)}</td><td>${escapeHtml(it.spek)}</td><td>${it.volNego}</td><td>${formatRupiah(lineTotal(it, "volNego", "hargaNego"))}</td></tr>`).join("")}</tbody>
      </table>
      <p><strong>Total:</strong> ${formatRupiah(tot.totalKontrak)}</p>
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
      <p>${kalimatTanggalLengkap(term.tglBaPemb)}, pembayaran ${escapeHtml(term.label)} untuk ${escapeHtml(k.namaPaket)}.</p>
      <table class="doc-table">
        <tr><td>Nilai kontrak</td><td>${formatRupiah(tot.totalKontrak)}</td></tr>
        <tr><td>Bruto termin ini</td><td>${formatRupiah(term.bruto)}</td></tr>
        <tr><td>${escapeHtml(tax.pphLabel)}</td><td>${formatRupiah(tax.pph)}</td></tr>
        <tr><td><strong>Nilai bersih</strong></td><td><strong>${formatRupiah(tax.bersih)}</strong></td></tr>
      </table>
      <p>Catatan: PPN ditampilkan terpisah dan tidak mengurangi nilai bersih pada versi ini.</p>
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
    const taxLine = (amount) => amount ? formatRupiah(amount, false) : "-";
    const pphRows = [
      ["PPh 21", term.pphMode === "PPH21" ? tax.pph : 0],
      ["PPh 22", term.pphMode === "PPH22" ? tax.pph : 0],
      ["PPh 23", term.pphMode === "PPH23" ? tax.pph : 0],
      ["PPh Final", term.pphMode === "UMKM_05" ? tax.pph : 0]
    ];
    const jumlahPajak = (Number(tax.ppn) || 0) + (Number(tax.pph) || 0);
    const bulanTahun = (() => {
      const d = parseDateSafe(term.tglBpk);
      if (!d || isNaN(d.getTime())) return "-";
      return BULAN[d.getMonth()] + " " + d.getFullYear();
    })();
    const nip = (value) => value ? "NIP. " + escapeHtml(value) : "NIP.";
    return `<div class="bpk">
      <h3 class="bpk-title">BUKTI PENGELUARAN KAS</h3>
      <table class="bpk-table">
        <colgroup><col class="bpk-col-label" /><col /></colgroup>
        <tr><td class="bpk-label">Sudah terima dari :</td><td><strong>PENGGUNA ANGGARAN ${escapeHtml(state.opd.namaOpd)} KOTA BATAM</strong></td></tr>
        <tr><td class="bpk-label">Uang sebesar :</td><td><div class="bpk-amount"><span>Rp</span><strong>${formatRupiah(term.bruto, false)}</strong></div></td></tr>
        <tr><td class="bpk-label"></td><td><em>Terbilang: ${escapeHtml(terbilangRupiah(term.bruto))}</em></td></tr>
        <tr><td class="bpk-label">Dibayar kepada :</td><td><strong>${escapeHtml(r.nama)}</strong>${r.alamat ? "<br/>" + escapeHtml(r.alamat) : ""}</td></tr>
        <tr><td class="bpk-label">Untuk pembayaran :</td><td>${untuk}</td></tr>
      </table>
      <table class="bpk-table">
        <tr>
          <td class="bpk-sign">
            <div>Pengguna Anggaran</div>
            <div>${escapeHtml(state.opd.namaOpd)} Kota Batam</div>
            <div class="bpk-space"></div>
            <div class="bpk-name">${escapeHtml(p.pa.nama)}</div>
            <div>${nip(p.pa.nip)}</div>
          </td>
          <td class="bpk-sign">
            <div>Batam, ${formatTanggalIndo(term.tglBpk)}</div>
            <div>Yang menerima,</div>
            <div>${escapeHtml(r.nama)}</div>
            <div class="bpk-space"><span class="bpk-materai">materai</span></div>
            <div class="bpk-name">${escapeHtml(r.direktur)}</div>
            <div>${escapeHtml(r.jabatan || "DIREKTUR")}</div>
          </td>
        </tr>
      </table>
      <table class="bpk-table">
        <tr><td class="bpk-lunas" colspan="2">LUNAS DIBAYAR</td></tr>
        <tr>
          <td class="bpk-sign">
            <div>Bendahara Pengeluaran</div>
            <div class="bpk-space"></div>
            <div class="bpk-name">${escapeHtml(p.bendahara.nama)}</div>
            <div>${nip(p.bendahara.nip)}</div>
          </td>
          <td class="bpk-sign">
            <div>Pejabat Pelaksana Teknis Kegiatan (PPTK),</div>
            <div>${escapeHtml(a.subKegiatan || p.pptk.jabatan)}</div>
            <div class="bpk-space"></div>
            <div class="bpk-name">${escapeHtml(p.pptk.nama)}</div>
            <div>${nip(p.pptk.nip)}</div>
          </td>
        </tr>
      </table>
      <table class="bpk-table bpk-book">
        <tr>
          <td>
            <div><strong>Telah dibukukan</strong></div>
            <div class="bpk-tax"><span>PPN</span><span>Rp.</span><span>${taxLine(tax.ppn)}</span></div>
            ${pphRows.map(([label, amount]) => `<div class="bpk-tax"><span>${label}</span><span>Rp.</span><span>${taxLine(amount)}</span></div>`).join("")}
            <div class="bpk-tax"><span>JUMLAH</span><span>Rp.</span><span>${taxLine(jumlahPajak)}</span></div>
          </td>
          <td>
            <div><strong>Telah dibukukan BPK :</strong></div>
            <div class="bpk-meta"><span>Nomor</span><span>:</span><span>${escapeHtml(term.noBpk || "")}</span></div>
            <div class="bpk-meta"><span>Tanggal</span><span>:</span><span>${escapeHtml(bulanTahun)}</span></div>
            <div class="bpk-meta"><span>Kode Rekening</span><span>:</span><span>${escapeHtml(a.kodeRekening)}</span></div>
            <div class="bpk-meta"><span>Tahun Anggaran</span><span>:</span><span>Tahun Anggaran ${escapeHtml(state.opd.tahunAnggaran)}</span></div>
          </td>
        </tr>
      </table>
      <p class="bpk-note">*) sesuaikan dengan penanggung jawab kegiatan</p>
      <p class="bpk-note">**) sesuaikan dengan penerima (Pegawai NIP; atau Masyarakat/Badan Usaha dengan Alamat)</p>
      <p class="bpk-note">***) bendahara kerja</p>
    </div>`;
  }
  return "";
}
