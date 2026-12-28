function labelPembuktian(value) {
  const text = String(value || "").toUpperCase();
  if (text === "TIDAK_SAH" || text === "TIDAK SAH") return "Tidak Sah";
  return "Sah";
}

function buildEvaluasiData(state) {
  applySuratKuasaRule(state);
  const koreksi = buildKoreksiData(state);
  const k = state.kontrak || {};
  const cfg = state.evaluasiBa || defaultEvaluasiConfig();
  return {
    instansi: koreksi.instansi,
    dokumen: {
      nomorBaEvaluasi: (k.nomor && k.nomor.evaluasi) || "",
      tanggalBaEvaluasi: (k.tanggal && k.tanggal.evaluasi) || "",
      jamMulaiEvaluasi: cfg.jamMulaiEvaluasi || "09.45",
      jamSelesaiEvaluasi: cfg.jamSelesaiEvaluasi || "10.00",
      tempatPelaksanaan: koreksi.dokumen.tempatPelaksanaan,
      dasarHukum: koreksi.dokumen.dasarHukum,
      metodePengadaan: koreksi.dokumen.metodePengadaan,
      metodeEvaluasi: cfg.metodeEvaluasi || "Sistem Gugur (Pass/Fail)",
      masaBerlakuPenawaranHari: Number(cfg.masaBerlakuPenawaranHari) || 15,
      satuanMasaBerlakuPenawaran: cfg.satuanMasaBerlakuPenawaran === "HK_KERJA" ? "HK_KERJA" : "HK_KALENDER",
      menggunakanSuratKuasa: Boolean(cfg.menggunakanSuratKuasa),
      ukuranKertas: cfg.ukuranKertas === "F4" ? "F4" : "A4",
      orientasi: cfg.orientasi === "landscape" ? "landscape" : "portrait",
      fontCetak: cfg.fontCetak || "Times New Roman",
      nomorBaKoreksi: koreksi.dokumen.nomorBa,
      tanggalBaKoreksi: koreksi.dokumen.tanggalBa,
      jamSelesaiKoreksi: koreksi.dokumen.jamSelesai,
      tanggalBaNegosiasi: (k.tanggal && k.tanggal.negosiasi) || "",
      jamMulaiNegosiasi: (state.negosiasi && state.negosiasi.jamMulaiNegosiasi) || ""
    },
    pejabatPengadaan: koreksi.pejabatPengadaan,
    ppk: koreksi.ppk,
    paket: {
      ...koreksi.paket,
      kodeRup: (state.anggaran && state.anggaran.kodeRup) || ""
    },
    evaluasiAdm: cfg.evaluasiAdm || [],
    evaluasiTeknis: cfg.evaluasiTeknis || [],
    evaluasiKualifikasi: cfg.evaluasiKualifikasi || [],
    hariLiburNasional: koreksi.hariLiburNasional
  };
}

function hitungEvaluasi(data, hasilKoreksi) {
  const totalHps = hasilKoreksi ? hasilKoreksi.totalHps : 0;
  const totalKoreksi = hasilKoreksi ? hasilKoreksi.totalKoreksi : 0;
  const rasioTerhadapHps = totalHps > 0 ? (totalKoreksi / totalHps) * 100 : 0;
  const selisihHps = totalHps - totalKoreksi;
  const persenEfisiensiAwal = totalHps > 0 ? (selisihHps / totalHps) * 100 : 0;
  const itemTimpang = (hasilKoreksi && hasilKoreksi.itemTimpang) || [];
  const itemNol = (hasilKoreksi && hasilKoreksi.itemTanpaHarga) || [];
  const lulusAdm = (data.evaluasiAdm || []).length > 0 && data.evaluasiAdm.every((row) => row.hasil === "MS");
  const lulusTeknis = (data.evaluasiTeknis || []).length > 0 && data.evaluasiTeknis.every((row) => row.hasil === "MS");
  const lulusHarga = totalKoreksi <= totalHps;
  const lulusKualifikasi = (data.evaluasiKualifikasi || []).length > 0 && data.evaluasiKualifikasi.every((row) => row.evaluasi === "MS" && row.pembuktian === "SAH");
  const alasan = [];
  if (!lulusAdm) alasan.push("evaluasi administrasi tidak memenuhi syarat");
  if (!lulusTeknis) alasan.push("evaluasi teknis tidak memenuhi syarat");
  if (!lulusHarga) alasan.push("harga penawaran terkoreksi melebihi HPS");
  if (!lulusKualifikasi) alasan.push("evaluasi atau pembuktian kualifikasi tidak memenuhi syarat");
  return {
    totalHps,
    totalKoreksi,
    rasioTerhadapHps,
    selisihHps,
    persenEfisiensiAwal,
    itemTimpang,
    itemNol,
    lulusAdm,
    lulusTeknis,
    lulusHarga,
    lulusKualifikasi,
    kesimpulanAkhir: lulusAdm && lulusTeknis && lulusHarga && lulusKualifikasi ? "LULUS" : "GUGUR",
    alasanGugur: alasan
  };
}

function guardEvaluasi(data, hasil) {
  const issues = [];
  const tgl = data.dokumen.tanggalBaEvaluasi;
  const d = parseDateSafe(tgl);
  if (d && (d.getDay() === 0 || d.getDay() === 6)) {
    issues.push({ level: "error", title: "Tanggal BA evaluasi jatuh pada akhir pekan", detail: `${hariIndo(tgl)}, ${formatTanggalIndo(tgl)}` });
  }
  const libur = (data.hariLiburNasional || []).find((row) => row.tanggal === tgl);
  if (libur) issues.push({ level: "error", title: "Tanggal BA evaluasi jatuh pada hari libur nasional", detail: `${formatTanggalIndo(tgl)} — ${libur.nama || "Libur nasional"}` });
  const koreksiD = parseDateSafe(data.dokumen.tanggalBaKoreksi);
  const evaD = parseDateSafe(tgl);
  const negoD = parseDateSafe(data.dokumen.tanggalBaNegosiasi);
  if (koreksiD && evaD && koreksiD > evaD) issues.push({ level: "error", title: "Tanggal evaluasi mendahului koreksi aritmatik", detail: `${formatTanggalIndo(data.dokumen.tanggalBaKoreksi)} setelah ${formatTanggalIndo(tgl)}` });
  if (evaD && negoD && evaD > negoD) issues.push({ level: "error", title: "Tanggal negosiasi mendahului evaluasi", detail: `${formatTanggalIndo(tgl)} setelah ${formatTanggalIndo(data.dokumen.tanggalBaNegosiasi)}` });
  if (koreksiD && evaD && koreksiD.getTime() === evaD.getTime()) {
    const mulai = parseJamMenit(data.dokumen.jamMulaiEvaluasi);
    const selesai = parseJamMenit(data.dokumen.jamSelesaiKoreksi);
    if (mulai != null && selesai != null && mulai < selesai) issues.push({ level: "error", title: "Jam evaluasi mendahului selesai koreksi", detail: `Evaluasi mulai ${data.dokumen.jamMulaiEvaluasi}, koreksi selesai ${data.dokumen.jamSelesaiKoreksi}.` });
  }
  if (evaD && negoD && evaD.getTime() === negoD.getTime()) {
    const selesaiEva = parseJamMenit(data.dokumen.jamSelesaiEvaluasi);
    const mulaiNego = parseJamMenit(data.dokumen.jamMulaiNegosiasi);
    if (selesaiEva != null && mulaiNego != null && selesaiEva > mulaiNego) issues.push({ level: "error", title: "Jam evaluasi melewati mulai negosiasi", detail: `Evaluasi selesai ${data.dokumen.jamSelesaiEvaluasi}, negosiasi mulai ${data.dokumen.jamMulaiNegosiasi}.` });
  }
  (data.evaluasiKualifikasi || []).forEach((row) => {
    const blob = `${row.unsur || ""} ${row.dokumenBukti || ""} ${row.keterangan || ""}`;
    if (/\b(SIUP|TDP|DOMISILI)\b/i.test(blob) && !/NIB|OSS/i.test(blob)) {
      issues.push({ level: "warn", title: "Kualifikasi masih memakai istilah arsip lama", detail: `${row.unsur}: sebutkan NIB/OSS aktif bila masih ada SIUP, TDP, atau Domisili.` });
    }
    if (/\bSYAH\b/i.test(blob) || /\bSYAH\b/i.test(String(row.pembuktian || ""))) {
      issues.push({ level: "warn", title: "Ejaan pembuktian perlu diseragamkan", detail: "Gunakan \"Sah\", bukan \"SYAH\"." });
    }
  });
  [...(data.evaluasiAdm || []), ...(data.evaluasiTeknis || [])].forEach((row) => {
    if (row.adaStatus === "TA" && row.hasil === "MS") {
      issues.push({ level: "warn", title: "Unsur tidak ada tetapi ditandai memenuhi syarat", detail: `${row.unsur}: Periksa kembali apakah unsur ini memang 'apabila diperlukan / tidak dipersyaratkan' di KAK/LDP.` });
    }
  });
  (data.evaluasiKualifikasi || []).forEach((row) => {
    if (row.adaStatus === "TA" && row.evaluasi === "MS") {
      issues.push({ level: "warn", title: "Unsur kualifikasi tidak ada tetapi ditandai memenuhi syarat", detail: `${row.unsur}: Periksa kembali apakah unsur ini memang 'apabila diperlukan / tidak dipersyaratkan' di KAK/LDP.` });
    }
  });
  if (hasil.kesimpulanAkhir === "GUGUR") {
    issues.push({ level: "error", title: "Evaluasi penawaran dinyatakan GUGUR", detail: hasil.alasanGugur.join("; ") || "Penyedia tidak lulus evaluasi." });
  }
  return issues;
}

function statusLulus(ok) {
  return ok ? "MS" : "TMS";
}

function renderEvaluasi(state) {
  const data = buildEvaluasiData(state);
  const hasilKoreksi = hitungKoreksiAritmatik(buildKoreksiData(state));
  const hasil = hitungEvaluasi(data, hasilKoreksi);
  const dasar = data.dokumen.dasarHukum.map((item, idx) => `${idx + 1}. ${escapeHtml(item)}`).join("<br/>");
  const kota = kotaDariPemda(data.instansi.pemda);
  const masa = data.dokumen.masaBerlakuPenawaranHari + " hari " + (data.dokumen.satuanMasaBerlakuPenawaran === "HK_KERJA" ? "kerja" : "kalender");
  const adm = data.evaluasiAdm.map((row, idx) => `<tr><td class="c">${idx + 1}</td><td>${escapeHtml(row.unsur)}</td><td class="c">${escapeHtml(row.adaStatus)}</td><td class="c">${escapeHtml(row.hasil)}</td><td>${escapeHtml(row.keterangan || "")}</td></tr>`).join("");
  const tek = data.evaluasiTeknis.map((row, idx) => `<tr><td class="c">${idx + 1}</td><td>${escapeHtml(row.unsur)}</td><td class="c">${escapeHtml(row.adaStatus)}</td><td class="c">${escapeHtml(row.hasil)}</td><td>${escapeHtml(row.keterangan || "")}</td></tr>`).join("");
  const kua = data.evaluasiKualifikasi.map((row, idx) => `<tr><td class="c">${idx + 1}</td><td>${escapeHtml(row.unsur)}</td><td>${escapeHtml(row.dokumenBukti || "")}</td><td class="c">${escapeHtml(row.adaStatus)}</td><td class="c">${escapeHtml(row.evaluasi)}</td><td class="c">${escapeHtml(labelPembuktian(row.pembuktian))}</td><td>${escapeHtml(row.keterangan || "")}</td></tr>`).join("");
  const timpang = hasil.itemTimpang.length ? hasil.itemTimpang.map((row) => escapeHtml(row.kode + " " + row.uraian)).join("; ") : "Tidak ada";
  const nol = hasil.itemNol.length ? hasil.itemNol.map((row) => escapeHtml(row.kode + " " + row.uraian)).join("; ") : "Tidak ada";
  const kesimpulan = hasil.kesimpulanAkhir === "LULUS"
    ? `Penyedia dinyatakan LULUS evaluasi administrasi, teknis, kewajaran harga, dan kualifikasi, sehingga dapat dilanjutkan ke tahap Klarifikasi dan Negosiasi Teknis dan Harga.`
    : `Penyedia dinyatakan GUGUR karena ${hasil.alasanGugur.join(", ")}.`;
  return `<div class="ka-doc" id="print-area-evaluasi" style="font-family:'${escapeHtml(data.dokumen.fontCetak)}', 'Times New Roman', serif">
    ${kopKoreksi(data)}
    <h3 class="ka-title">BERITA ACARA EVALUASI PENAWARAN</h3>
    <p class="ka-nomor">(Evaluasi Administrasi, Teknis, Kewajaran Harga, dan Kualifikasi)<br/>Nomor: ${escapeHtml(data.dokumen.nomorBaEvaluasi || "-")}</p>
    <p class="ka-p">Pada hari ini, <strong>${escapeHtml(kalimatKomparisiTanggal(data.dokumen.tanggalBaEvaluasi))}</strong>, pukul ${escapeHtml(data.dokumen.jamMulaiEvaluasi)} WIB sampai dengan ${escapeHtml(data.dokumen.jamSelesaiEvaluasi)} WIB, bertempat di ${escapeHtml(data.dokumen.tempatPelaksanaan)}, saya yang bertanda tangan di bawah ini:</p>
    <div class="ka-id">
      ${barisData("Nama", escapeHtml(data.pejabatPengadaan.nama))}
      ${barisData("NIP", escapeHtml(data.pejabatPengadaan.nip || "-"))}
      ${barisData("Jabatan", escapeHtml(data.pejabatPengadaan.jabatan))}
    </div>
    <p class="ka-p">Berdasarkan:</p>
    <p class="ka-p">${dasar || "-"}</p>
    <p class="ka-p">serta Berita Acara Koreksi Aritmatik Nomor ${escapeHtml(data.dokumen.nomorBaKoreksi || "-")} tanggal ${escapeHtml(formatTanggalIndo(data.dokumen.tanggalBaKoreksi))}, telah melaksanakan evaluasi penawaran dengan metode ${escapeHtml(data.dokumen.metodeEvaluasi)}.</p>
    <h4 class="ka-bab">I. DATA PAKET PEKERJAAN DAN PENYEDIA</h4>
    ${barisData("Kegiatan", escapeHtml(data.paket.kegiatan))}
    ${barisData("Sub Kegiatan", escapeHtml(data.paket.subKegiatan))}
    ${barisData("Kode Rekening / Pekerjaan", escapeHtml(data.paket.kodeRekening) + " / " + escapeHtml(data.paket.namaPaket))}
    ${barisData("Uraian Paket Pekerjaan", escapeHtml(data.paket.objekPekerjaan))}
    ${barisData("Kode RUP", escapeHtml(data.paket.kodeRup || "-"))}
    ${barisData("Metode Pengadaan", escapeHtml(data.dokumen.metodePengadaan))}
    ${barisData("Metode Evaluasi", escapeHtml(data.dokumen.metodeEvaluasi))}
    ${barisData("Masa Berlaku Penawaran", escapeHtml(masa))}
    ${barisData("PPK", escapeHtml(data.ppk.nama) + " · NIP. " + escapeHtml(data.ppk.nip || "-"))}
    ${barisData("Nilai Pagu Anggaran", formatRupiah(data.paket.nilaiPagu) + "<br/><em>" + escapeHtml(terbilangRupiah(data.paket.nilaiPagu)) + "</em>")}
    ${barisData("Nilai Total HPS", formatRupiah(hasil.totalHps) + "<br/><em>" + escapeHtml(terbilangRupiah(hasil.totalHps)) + "</em>")}
    ${barisData("Nomor & Tanggal Undangan", escapeHtml(data.paket.nomorUndangan) + " · " + escapeHtml(formatTanggalIndo(data.paket.tanggalUndangan)))}
    ${barisData("Nama Penyedia", escapeHtml(data.paket.penyedia.nama))}
    ${barisData("NPWP", escapeHtml(data.paket.penyedia.npwp || "-"))}
    ${barisData("Nomor & Tanggal Surat Penawaran", escapeHtml(data.paket.nomorPenawaran) + " · " + escapeHtml(formatTanggalIndo(data.paket.tanggalPenawaran)))}
    ${barisData("Harga Penawaran Terkoreksi", formatRupiah(hasil.totalKoreksi) + "<br/><em>" + escapeHtml(terbilangRupiah(hasil.totalKoreksi)) + "</em>")}
    <h4 class="ka-bab">II. HASIL EVALUASI DOKUMEN PENAWARAN</h4>
    <p class="ka-note">A = Ada | TA = Tidak Ada | TD = Tidak Dipersyaratkan | MS = Memenuhi Syarat | TMS = Tidak Memenuhi Syarat</p>
    <div class="ka-eval-block">
      <p class="ka-p"><strong>A. Evaluasi Administrasi</strong></p>
      <table class="ka-table"><thead><tr><th>No</th><th>Unsur</th><th>Ada</th><th>Hasil</th><th>Keterangan</th></tr></thead><tbody>${adm}</tbody></table>
    </div>
    <div class="ka-eval-block">
      <p class="ka-p"><strong>B. Evaluasi Teknis</strong></p>
      <table class="ka-table"><thead><tr><th>No</th><th>Unsur</th><th>Ada</th><th>Hasil</th><th>Keterangan</th></tr></thead><tbody>${tek}</tbody></table>
    </div>
    <div class="ka-eval-block">
      <p class="ka-p"><strong>C. Evaluasi Kewajaran Harga</strong></p>
      <table class="ka-table">
        <thead><tr><th>Uraian</th><th>Nilai</th></tr></thead>
        <tbody>
          <tr><td>Nilai Total HPS</td><td class="r">${formatAngkaId(hasil.totalHps, true)}</td></tr>
          <tr><td>Harga Penawaran Terkoreksi</td><td class="r">${formatAngkaId(hasil.totalKoreksi, true)}</td></tr>
          <tr><td>Rasio terhadap HPS</td><td class="r">${formatPersenId(hasil.rasioTerhadapHps)}%</td></tr>
          <tr><td>Selisih terhadap HPS / efisiensi awal</td><td class="r">Rp${formatAngkaId(hasil.selisihHps, true)} (${formatPersenId(hasil.persenEfisiensiAwal)}%)</td></tr>
          <tr><td>Item harga satuan timpang &gt; 110% HPS</td><td>${timpang}</td></tr>
          <tr><td>Item harga nol atau kosong</td><td>${nol}</td></tr>
          <tr><td>Hasil kewajaran harga</td><td>${hasil.lulusHarga ? "Memenuhi syarat, harga terkoreksi berada pada atau di bawah HPS." : "Tidak memenuhi syarat, harga terkoreksi melebihi HPS."}</td></tr>
        </tbody>
      </table>
    </div>
    <div class="ka-eval-block">
      <p class="ka-p"><strong>D. Evaluasi dan Pembuktian Kualifikasi</strong></p>
      <table class="ka-table"><thead><tr><th>No</th><th>Unsur</th><th>Dokumen Bukti</th><th>Ada</th><th>Evaluasi</th><th>Pembuktian</th><th>Keterangan</th></tr></thead><tbody>${kua}</tbody></table>
    </div>
    <h4 class="ka-bab">III. REKAPITULASI DAN KESIMPULAN</h4>
    <div class="ka-close">
      <table class="ka-table ka-table-rapat">
        <colgroup>
          <col style="width:24%" /><col style="width:14%" /><col style="width:10%" /><col style="width:10%" />
          <col style="width:9%" /><col style="width:12%" /><col style="width:10%" /><col style="width:11%" />
        </colgroup>
        <thead><tr><th>Nama Penyedia</th><th>Harga<br/>Terkoreksi</th><th>Rasio thd.<br/>HPS</th><th>Administrasi</th><th>Teknis</th><th>Kewajaran<br/>Harga</th><th>Kualifikasi</th><th>Kesimpulan<br/>Akhir</th></tr></thead>
        <tbody><tr>
          <td>${escapeHtml(data.paket.penyedia.nama)}</td>
          <td class="r">${formatAngkaId(hasil.totalKoreksi, false)}</td>
          <td class="c">${formatPersenId(hasil.rasioTerhadapHps)}%</td>
          <td class="c">${statusLulus(hasil.lulusAdm)}</td>
          <td class="c">${statusLulus(hasil.lulusTeknis)}</td>
          <td class="c">${statusLulus(hasil.lulusHarga)}</td>
          <td class="c">${statusLulus(hasil.lulusKualifikasi)}</td>
          <td class="c"><strong>${escapeHtml(hasil.kesimpulanAkhir)}</strong></td>
        </tr></tbody>
      </table>
      <p class="ka-p">${escapeHtml(kesimpulan)}</p>
      <h4 class="ka-bab">IV. PENUTUP</h4>
      <p class="ka-p">Demikian Berita Acara Evaluasi Penawaran ini dibuat dengan sebenarnya untuk dipergunakan sebagaimana mestinya dan menjadi bagian dari dokumen pertanggungjawaban Pengadaan Barang/Jasa.</p>
      <div class="ka-ttd">
        <div class="ka-ttd-col">
          <div>Ditetapkan di ${escapeHtml(kota)}, ${escapeHtml(formatTanggalIndo(data.dokumen.tanggalBaEvaluasi))}</div>
          <div>Pejabat Pengadaan Barang/Jasa</div>
          <div class="ka-ttd-space"></div>
          <div class="ka-ttd-nama">${escapeHtml(data.pejabatPengadaan.nama)}</div>
          <div>NIP. ${escapeHtml(data.pejabatPengadaan.nip || "-")}</div>
        </div>
      </div>
    </div>
  </div>`;
}

function renderEvaluasiToolbar(state) {
  const cfg = state.evaluasiBa || defaultEvaluasiConfig();
  const hasil = hitungEvaluasi(buildEvaluasiData(state), hitungKoreksiAritmatik(buildKoreksiData(state)));
  const rowEditor = (kind, rows, fields) => rows.map((row, idx) => `<div class="item-card"><strong>${escapeHtml(row.unsur)}</strong><div class="grid grid-4">${fields.map((field) => {
    if (field === "adaStatus") return `<select data-eva="${kind}" data-idx="${idx}" data-field="adaStatus">${["A","TA","TD"].map((v) => `<option ${row.adaStatus === v ? "selected" : ""}>${v}</option>`).join("")}</select>`;
    if (field === "hasil") return `<select data-eva="${kind}" data-idx="${idx}" data-field="hasil">${["MS","TMS"].map((v) => `<option ${row.hasil === v ? "selected" : ""}>${v}</option>`).join("")}</select>`;
    if (field === "evaluasi") return `<select data-eva="${kind}" data-idx="${idx}" data-field="evaluasi">${["MS","TMS"].map((v) => `<option ${row.evaluasi === v ? "selected" : ""}>${v}</option>`).join("")}</select>`;
    if (field === "pembuktian") return `<select data-eva="${kind}" data-idx="${idx}" data-field="pembuktian"><option value="SAH" ${row.pembuktian === "SAH" ? "selected" : ""}>Sah</option><option value="TIDAK_SAH" ${row.pembuktian === "TIDAK_SAH" ? "selected" : ""}>Tidak Sah</option></select>`;
    return `<input data-eva="${kind}" data-idx="${idx}" data-field="${field}" value="${escapeHtml(row[field] || "")}" />`;
  }).join("")}</div></div>`).join("");
  return `<div class="card no-print ka-tools">
    <p class="muted">Nomor dan tanggal BA evaluasi mengikuti Input Paket.</p>
    <div class="grid grid-4">
      <div class="field"><label>Nomor BA evaluasi</label><input value="${escapeHtml(state.kontrak.nomor.evaluasi || "")}" readonly /></div>
      <div class="field"><label>Tanggal BA evaluasi</label><input type="date" value="${escapeHtml(state.kontrak.tanggal.evaluasi || "")}" readonly /></div>
      <div class="field"><label>Jam mulai</label><input data-path="evaluasiBa.jamMulaiEvaluasi" value="${escapeHtml(cfg.jamMulaiEvaluasi)}" /></div>
      <div class="field"><label>Jam selesai</label><input data-path="evaluasiBa.jamSelesaiEvaluasi" value="${escapeHtml(cfg.jamSelesaiEvaluasi)}" /></div>
      <div class="field"><label>Metode evaluasi</label><input data-path="evaluasiBa.metodeEvaluasi" value="${escapeHtml(cfg.metodeEvaluasi)}" /></div>
      <div class="field"><label>Masa berlaku penawaran (hari)</label><input data-path="evaluasiBa.masaBerlakuPenawaranHari" type="number" value="${escapeHtml(cfg.masaBerlakuPenawaranHari)}" /></div>
      <div class="field"><label>Satuan masa berlaku</label><select data-path="evaluasiBa.satuanMasaBerlakuPenawaran"><option value="HK_KALENDER" ${cfg.satuanMasaBerlakuPenawaran !== "HK_KERJA" ? "selected" : ""}>Hari kalender</option><option value="HK_KERJA" ${cfg.satuanMasaBerlakuPenawaran === "HK_KERJA" ? "selected" : ""}>Hari kerja</option></select></div>
      <div class="field"><label>Ukuran kertas</label><select data-path="evaluasiBa.ukuranKertas"><option value="A4" ${cfg.ukuranKertas === "A4" ? "selected" : ""}>A4</option><option value="F4" ${cfg.ukuranKertas === "F4" ? "selected" : ""}>F4 / Folio</option></select></div>
      <div class="field"><label>Orientasi</label><select data-path="evaluasiBa.orientasi"><option value="portrait" ${cfg.orientasi !== "landscape" ? "selected" : ""}>Portrait</option><option value="landscape" ${cfg.orientasi === "landscape" ? "selected" : ""}>Landscape</option></select></div>
      <div class="field"><label>Font cetak</label><select data-path="evaluasiBa.fontCetak">${["Times New Roman","Arial","Bookman Old Style"].map((f) => `<option ${cfg.fontCetak === f ? "selected" : ""}>${f}</option>`).join("")}</select></div>
    </div>
    <label class="check-line"><input type="checkbox" data-path="evaluasiBa.menggunakanSuratKuasa" ${cfg.menggunakanSuratKuasa ? "checked" : ""}/> Penawaran ditandatangani dengan surat kuasa</label>
    ${hasil.kesimpulanAkhir === "GUGUR" ? `<div class="issue error"><strong>Evaluasi GUGUR</strong><div>Lanjut ke negosiasi memerlukan konfirmasi.</div></div><button type="button" class="btn" id="btn-lanjut-nego">Lanjut ke negosiasi</button>` : `<button type="button" class="btn btn-primary" id="btn-lanjut-nego">Lanjut ke negosiasi</button>`}
    <h3>Administrasi</h3>${rowEditor("evaluasiAdm", cfg.evaluasiAdm, ["adaStatus", "hasil", "keterangan"])}
    <h3>Teknis</h3>${rowEditor("evaluasiTeknis", cfg.evaluasiTeknis, ["adaStatus", "hasil", "keterangan"])}
    <h3>Kualifikasi</h3>${rowEditor("evaluasiKualifikasi", cfg.evaluasiKualifikasi, ["dokumenBukti", "adaStatus", "evaluasi", "pembuktian"])}
  </div>`;
}

function renderEvaluasiGuardPanel(state) {
  const data = buildEvaluasiData(state);
  const hasil = hitungEvaluasi(data, hitungKoreksiAritmatik(buildKoreksiData(state)));
  const issues = guardEvaluasi(data, hasil);
  return `<div class="card no-print ka-guard">
    <h3>Peringatan evaluasi penawaran</h3>
    ${issues.length ? issues.map((it) => `<div class="issue ${it.level}"><strong>${escapeHtml(it.title)}</strong><div>${escapeHtml(it.detail)}</div></div>`).join("") : `<div class="issue ok"><strong>Tidak ada peringatan evaluasi</strong></div>`}
  </div>`;
}

function applyEvaluasiPrintPage(state) {
  const cfg = (state && state.evaluasiBa) || {};
  let tag = document.getElementById("print-page-style");
  if (!tag) {
    tag = document.createElement("style");
    tag.id = "print-page-style";
    document.head.appendChild(tag);
  }
  const orient = cfg.orientasi === "landscape" ? "landscape" : "portrait";
  const pageSize = cfg.ukuranKertas === "F4" ? `${orient === "landscape" ? "330mm 215mm" : "215mm 330mm"}` : `A4 ${orient}`;
  tag.textContent = `@media print { @page { size: ${pageSize}; margin: 1.5cm 1.5cm 1.8cm 2cm; } }`;
}

function evaPaperClass(state) {
  const cfg = state.evaluasiBa || {};
  const f4 = cfg.ukuranKertas === "F4" ? " paper-f4" : " paper-a4-doc";
  const land = cfg.orientasi === "landscape" ? " landscape" : "";
  return ("paper-ka" + f4 + land).trim();
}

function evaluasiGugur(state) {
  if (!state || !state.kontrak || state.kontrak.mode !== "SPK") return false;
  const hasil = hitungEvaluasi(buildEvaluasiData(state), hitungKoreksiAritmatik(buildKoreksiData(state)));
  return hasil.kesimpulanAkhir === "GUGUR";
}
