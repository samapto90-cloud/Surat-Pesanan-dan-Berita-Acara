function parseJamMenit(value) {
  const match = String(value || "").match(/(\d{1,2})[.:](\d{2})/);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function buildNegosiasiData(state) {
  const koreksi = buildKoreksiData(state);
  const k = state.kontrak || {};
  const cfg = state.negosiasi || defaultNegosiasiConfig();
  const items = (k.items || []).map((it, idx) => ({
    id: it.id || ("it-" + idx),
    kode: it.kode || hurufItem(idx),
    jenisBaris: it.jenisBaris || "item",
    uraian: it.uraian || "",
    satuan: it.satuan || "",
    volHps: Number(it.volHps) || 0,
    hsHps: Number(it.hargaHps) || 0,
    hsPenawaran: angkaAtauNull(it.hargaPen),
    hsNegosiasi: Number(it.hsNegosiasi != null ? it.hsNegosiasi : it.hargaNego) || 0
  }));
  return {
    instansi: koreksi.instansi,
    dokumen: {
      nomorBaNegosiasi: (k.nomor && k.nomor.negosiasi) || "",
      tanggalBaNegosiasi: (k.tanggal && k.tanggal.negosiasi) || "",
      jamMulaiNegosiasi: cfg.jamMulaiNegosiasi || "10.00",
      jamSelesaiNegosiasi: cfg.jamSelesaiNegosiasi || "13.00",
      tempatPelaksanaan: koreksi.dokumen.tempatPelaksanaan,
      dasarHukum: koreksi.dokumen.dasarHukum,
      metodePengadaan: koreksi.dokumen.metodePengadaan,
      opsiPajak: koreksi.dokumen.opsiPajak,
      tarifPpnPersen: koreksi.dokumen.tarifPpnPersen,
      ukuranKertas: cfg.ukuranKertas === "F4" ? "F4" : "A4",
      orientasi: cfg.orientasi === "landscape" ? "landscape" : "portrait",
      fontCetak: cfg.fontCetak || koreksi.dokumen.fontCetak || "Times New Roman",
      tampilkanSen: Boolean(koreksi.dokumen.tampilkanSen),
      modeTabel: (state.ui && state.ui.negoMode) === "lengkap" ? "lengkap" : "ringkas",
      nomorBaKoreksi: koreksi.dokumen.nomorBa,
      tanggalBaKoreksi: koreksi.dokumen.tanggalBa,
      jamSelesaiKoreksi: koreksi.dokumen.jamSelesai
    },
    pejabatPengadaan: koreksi.pejabatPengadaan,
    ppk: koreksi.ppk,
    paket: {
      ...koreksi.paket,
      kodeRup: (state.anggaran && state.anggaran.kodeRup) || "",
      masaPelaksanaanHari: Number(k.masaPelaksanaanHari) || 0,
      tanggalMulaiKerja: (k.tanggal && k.tanggal.mulai) || "",
      tanggalSelesaiKerja: (k.tanggal && k.tanggal.selesai) || "",
      tanggalSpk: (k.tanggal && k.tanggal.spk) || ""
    },
    items,
    aspekKlarifikasiTeknis: Array.isArray(cfg.aspekKlarifikasiTeknis) ? cfg.aspekKlarifikasiTeknis : [],
    hariLiburNasional: koreksi.hariLiburNasional
  };
}

function hitungNegosiasi(data, hasilKoreksi) {
  const koreksiRows = ((hasilKoreksi && hasilKoreksi.rows) || []).filter((row) => !row.header);
  const tarif = Number(data.dokumen.tarifPpnPersen) || 0;
  const ppnTerpisah = data.dokumen.opsiPajak === "PPN_TERPISAH";
  const rows = (data.items || []).map((it, idx) => {
    if (isHeaderItem(it)) return { ...it, header: true, flags: [] };
    const koreksiRow = koreksiRows.find((row) => row.id === it.id) || koreksiRows[idx] || {};
    const volKoreksi = Number(koreksiRow.volKoreksi != null ? koreksiRow.volKoreksi : it.volHps) || 0;
    const hsKoreksi = koreksiRow.hsKoreksi != null ? Number(koreksiRow.hsKoreksi) || 0 : (it.hsPenawaran == null ? 0 : Number(it.hsPenawaran) || 0);
    const hsNegosiasi = Number(it.hsNegosiasi) || 0;
    const jumlahHps = rupiahInt((Number(it.volHps) || 0) * (Number(it.hsHps) || 0));
    const jumlahPenawaranTerkoreksi = rupiahInt(volKoreksi * hsKoreksi);
    const jumlahNegosiasi = rupiahInt(volKoreksi * hsNegosiasi);
    const penurunanDariPenawaran = jumlahPenawaranTerkoreksi - jumlahNegosiasi;
    const efisiensiDariHps = jumlahHps - jumlahNegosiasi;
    const rasioTerhadapHps = jumlahHps > 0 ? (jumlahNegosiasi / jumlahHps) * 100 : 0;
    const penurunanPersen = jumlahPenawaranTerkoreksi > 0 ? (penurunanDariPenawaran / jumlahPenawaranTerkoreksi) * 100 : 0;
    const flags = [];
    if (hsNegosiasi <= 0) flags.push("HARGA_KOSONG");
    if (it.hsPenawaran != null && hsNegosiasi > Number(it.hsPenawaran)) flags.push("NAIK_DARI_PENAWARAN");
    if ((Number(it.hsHps) || 0) > 0 && hsNegosiasi > Number(it.hsHps)) flags.push("MELEBIHI_HPS");
    return {
      ...it,
      header: false,
      volKoreksi,
      hsKoreksi,
      hsNegosiasi,
      jumlahHps,
      jumlahPenawaranTerkoreksi,
      jumlahNegosiasi,
      penurunanDariPenawaran,
      efisiensiDariHps,
      rasioTerhadapHps,
      penurunanPersen,
      flags
    };
  });
  const itemRows = rows.filter((row) => !row.header);
  const subtotalHps = itemRows.reduce((sum, row) => sum + row.jumlahHps, 0);
  const subtotalPenawaranTerkoreksi = itemRows.reduce((sum, row) => sum + row.jumlahPenawaranTerkoreksi, 0);
  const subtotalNegosiasi = itemRows.reduce((sum, row) => sum + row.jumlahNegosiasi, 0);
  const ppnHps = ppnTerpisah ? rupiahInt(subtotalHps * tarif / 100) : 0;
  const ppnPenawaran = ppnTerpisah ? rupiahInt(subtotalPenawaranTerkoreksi * tarif / 100) : 0;
  const ppnNegosiasi = ppnTerpisah ? rupiahInt(subtotalNegosiasi * tarif / 100) : 0;
  const totalHps = subtotalHps + ppnHps;
  const totalPenawaranTerkoreksi = subtotalPenawaranTerkoreksi + ppnPenawaran;
  const totalNegosiasi = subtotalNegosiasi + ppnNegosiasi;
  const penurunanDariPenawaran = totalPenawaranTerkoreksi - totalNegosiasi;
  const efisiensiDariHps = totalHps - totalNegosiasi;
  const penurunanPersen = totalPenawaranTerkoreksi > 0 ? (penurunanDariPenawaran / totalPenawaranTerkoreksi) * 100 : 0;
  const efisiensiPersen = totalHps > 0 ? (efisiensiDariHps / totalHps) * 100 : 0;
  const rasioTerhadapHps = totalHps > 0 ? (totalNegosiasi / totalHps) * 100 : 0;
  let status = "SEPAKAT";
  if (totalNegosiasi > totalHps) status = "GAGAL_NEGO_MELEBIHI_HPS";
  else if (totalNegosiasi > totalPenawaranTerkoreksi) status = "NAIK_DARI_PENAWARAN";
  return {
    rows,
    subtotalHps,
    subtotalPenawaranTerkoreksi,
    subtotalNegosiasi,
    ppnHps,
    ppnPenawaran,
    ppnNegosiasi,
    totalHps,
    totalPenawaranTerkoreksi,
    totalNegosiasi,
    penurunanDariPenawaran,
    efisiensiDariHps,
    penurunanPersen,
    efisiensiPersen,
    rasioTerhadapHps,
    status,
    itemNaik: itemRows.filter((row) => row.flags.includes("NAIK_DARI_PENAWARAN")),
    ppnTerpisah
  };
}

function guardNegosiasi(data, hasil) {
  const issues = [];
  const tgl = data.dokumen.tanggalBaNegosiasi;
  const d = parseDateSafe(tgl);
  if (d && (d.getDay() === 0 || d.getDay() === 6)) {
    issues.push({ level: "error", title: "Tanggal BA negosiasi jatuh pada akhir pekan", detail: `${hariIndo(tgl)}, ${formatTanggalIndo(tgl)}` });
  }
  const libur = (data.hariLiburNasional || []).find((row) => row.tanggal === tgl);
  if (libur) {
    issues.push({ level: "error", title: "Tanggal BA negosiasi jatuh pada hari libur nasional", detail: `${formatTanggalIndo(tgl)} — ${libur.nama || "Libur nasional"}` });
  }
  const koreksiD = parseDateSafe(data.dokumen.tanggalBaKoreksi);
  const negoD = parseDateSafe(tgl);
  const spkD = parseDateSafe(data.paket.tanggalSpk);
  if (koreksiD && negoD && koreksiD > negoD) {
    issues.push({ level: "error", title: "Tanggal negosiasi mendahului koreksi aritmatik", detail: `${formatTanggalIndo(data.dokumen.tanggalBaKoreksi)} setelah ${formatTanggalIndo(tgl)}` });
  }
  if (negoD && spkD && negoD > spkD) {
    issues.push({ level: "error", title: "Tanggal SPK mendahului negosiasi", detail: `${formatTanggalIndo(tgl)} setelah ${formatTanggalIndo(data.paket.tanggalSpk)}` });
  }
  if (koreksiD && negoD && koreksiD.getTime() === negoD.getTime()) {
    const mulai = parseJamMenit(data.dokumen.jamMulaiNegosiasi);
    const selesaiKoreksi = parseJamMenit(data.dokumen.jamSelesaiKoreksi);
    if (mulai != null && selesaiKoreksi != null && mulai < selesaiKoreksi) {
      issues.push({ level: "error", title: "Jam negosiasi mendahului selesai koreksi", detail: `Negosiasi mulai ${data.dokumen.jamMulaiNegosiasi}, koreksi selesai ${data.dokumen.jamSelesaiKoreksi}.` });
    }
  }
  hasil.rows.filter((row) => !row.header).forEach((row) => {
    if (row.flags.includes("NAIK_DARI_PENAWARAN")) {
      issues.push({ level: "error", title: "Harga satuan negosiasi lebih tinggi dari harga penawaran", detail: `Item ${row.kode}: negosiasi ${formatRupiah(row.hsNegosiasi)}, penawaran ${formatRupiah(row.hsPenawaran)}.` });
    }
    if (row.flags.includes("MELEBIHI_HPS")) {
      issues.push({ level: "error", title: `Harga satuan negosiasi item ${row.kode} melebihi HPS`, detail: `${formatRupiah(row.hsNegosiasi)} > ${formatRupiah(row.hsHps)}` });
    }
    if (row.flags.includes("HARGA_KOSONG")) {
      issues.push({ level: "warn", title: `Harga negosiasi item ${row.kode} masih kosong`, detail: "Isi harga satuan hasil negosiasi." });
    }
  });
  if (hasil.totalNegosiasi > hasil.totalHps) {
    issues.push({ level: "error", title: "Total negosiasi melebihi HPS", detail: `${formatRupiah(hasil.totalNegosiasi)} > ${formatRupiah(hasil.totalHps)}` });
  }
  if (hasil.totalNegosiasi > data.paket.nilaiPagu) {
    issues.push({ level: "error", title: "Total negosiasi melebihi pagu", detail: `${formatRupiah(hasil.totalNegosiasi)} > ${formatRupiah(data.paket.nilaiPagu)}` });
  }
  if (hasil.status === "NAIK_DARI_PENAWARAN") {
    issues.push({ level: "error", title: "Total negosiasi naik dari penawaran terkoreksi", detail: "Kenaikan harga tidak wajar dan perlu klarifikasi atau peninjauan ulang." });
  }
  (data.aspekKlarifikasiTeknis || []).forEach((row) => {
    if (row.status !== "SESUAI") {
      issues.push({ level: "warn", title: "Aspek klarifikasi teknis belum sesuai", detail: `${row.aspek || "Aspek"} berstatus ${row.status || "belum diisi"}.` });
    }
  });
  const hariHitung = hitungHariKalender(data.paket.tanggalMulaiKerja, data.paket.tanggalSelesaiKerja);
  if (hariHitung && Number(data.paket.masaPelaksanaanHari) !== hariHitung) {
    issues.push({ level: "error", title: "Masa pelaksanaan tidak sesuai kalender", detail: `Tercatat ${data.paket.masaPelaksanaanHari} hari, selisih kalender ${hariHitung} hari.` });
  }
  return issues;
}

function kesimpulanNegosiasi(data, hasil) {
  const harga = hasil.status === "GAGAL_NEGO_MELEBIHI_HPS"
    ? `Negosiasi dinyatakan GAGAL karena total hasil negosiasi ${formatRupiah(hasil.totalNegosiasi)} melebihi total HPS ${formatRupiah(hasil.totalHps)}.`
    : hasil.status === "NAIK_DARI_PENAWARAN"
      ? `Total hasil negosiasi naik dari penawaran terkoreksi. Hal ini tidak wajar dan perlu klarifikasi atau peninjauan ulang.`
      : `Para pihak SEPAKAT atas harga hasil negosiasi ${formatRupiah(hasil.totalNegosiasi)} (${terbilangRupiah(hasil.totalNegosiasi)}), yang berada pada atau di bawah penawaran terkoreksi dan HPS.`;
  const turun = hasil.penurunanDariPenawaran >= 0
    ? `Penurunan dari penawaran terkoreksi sebesar ${formatRupiah(hasil.penurunanDariPenawaran)} atau ${formatPersenId(hasil.penurunanPersen)}%.`
    : `Harga hasil negosiasi naik ${formatRupiah(Math.abs(hasil.penurunanDariPenawaran))} dari penawaran terkoreksi.`;
  const item = hasil.itemNaik.length
    ? "Terdapat harga satuan negosiasi yang lebih tinggi dari harga penawaran: " + hasil.itemNaik.map((row) => row.kode + " " + row.uraian).join("; ") + "."
    : `Efisiensi terhadap HPS sebesar ${formatRupiah(Math.max(0, hasil.efisiensiDariHps))} atau ${formatPersenId(hasil.efisiensiPersen)}%, dengan rasio ${formatPersenId(hasil.rasioTerhadapHps)}% terhadap HPS.`;
  return [harga, turun, item];
}

function renderTabelNegoRingkas(data, hasil) {
  const sen = data.dokumen.tampilkanSen;
  const body = hasil.rows.map((row) => {
    if (row.header) return `<tr class="ka-headrow"><td>${escapeHtml(row.kode)}</td><td colspan="9"><strong>${escapeHtml(row.uraian)}</strong></td></tr>`;
    return `<tr>
      <td class="c">${escapeHtml(row.kode)}</td>
      <td>${escapeHtml(row.uraian)}</td>
      <td class="c">${escapeHtml(String(row.volKoreksi))} ${escapeHtml(row.satuan)}</td>
      <td class="r">${uangKa(row.jumlahHps, sen)}</td>
      <td class="r">${uangKa(row.jumlahPenawaranTerkoreksi, sen)}</td>
      <td class="r">${uangKa(row.hsNegosiasi, sen)}</td>
      <td class="r">${uangKa(row.jumlahNegosiasi, sen)}</td>
      <td class="r">${uangKa(row.penurunanDariPenawaran, sen)}</td>
      <td class="r">${uangKa(row.efisiensiDariHps, sen)}</td>
      <td class="c ka-nowrap">${formatPersenId(row.rasioTerhadapHps)}</td>
    </tr>`;
  }).join("");
  const extra = hasil.ppnTerpisah ? `
    <tr><td colspan="3" class="r"><strong>Subtotal</strong></td><td class="r">${uangKa(hasil.subtotalHps, sen)}</td><td class="r">${uangKa(hasil.subtotalPenawaranTerkoreksi, sen)}</td><td class="c">—</td><td class="r">${uangKa(hasil.subtotalNegosiasi, sen)}</td><td class="c">—</td><td class="c">—</td><td class="c">—</td></tr>
    <tr><td colspan="3" class="r"><strong>PPN ${formatPersenId(data.dokumen.tarifPpnPersen, 0)}%</strong></td><td class="r">${uangKa(hasil.ppnHps, sen)}</td><td class="r">${uangKa(hasil.ppnPenawaran, sen)}</td><td class="c">—</td><td class="r">${uangKa(hasil.ppnNegosiasi, sen)}</td><td class="c">—</td><td class="c">—</td><td class="c">—</td></tr>` : "";
  return `<table class="ka-table ka-table-rapat">
    <colgroup>
      <col style="width:4%" /><col style="width:21%" /><col style="width:8%" /><col style="width:11%" /><col style="width:11%" />
      <col style="width:11%" /><col style="width:11%" /><col style="width:8%" /><col style="width:8%" /><col style="width:7%" />
    </colgroup>
    <thead><tr>
      <th>No</th><th>Uraian Pekerjaan</th><th>Vol/Sat</th><th>HPS<br/>Jumlah<br/>(Rp)</th><th>Penawaran<br/>Terkoreksi<br/>(Rp)</th>
      <th>Negosiasi<br/>Satuan<br/>(Rp)</th><th>Negosiasi<br/>Jumlah<br/>(Rp)</th><th>Penurunan<br/>(Rp)</th><th>Efisiensi<br/>(Rp)</th><th>Rasio<br/>HPS<br/>(%)</th>
    </tr></thead>
    <tbody>${body}${extra}
      <tr><td colspan="3" class="r"><strong>Jumlah Total</strong></td><td class="r"><strong>${uangKa(hasil.totalHps, sen)}</strong></td><td class="r"><strong>${uangKa(hasil.totalPenawaranTerkoreksi, sen)}</strong></td><td class="c">—</td><td class="r"><strong>${uangKa(hasil.totalNegosiasi, sen)}</strong></td><td class="r"><strong>${uangKa(hasil.penurunanDariPenawaran, sen)}</strong></td><td class="r"><strong>${uangKa(hasil.efisiensiDariHps, sen)}</strong></td><td class="c"><strong>${formatPersenId(hasil.rasioTerhadapHps)}</strong></td></tr>
      <tr><td colspan="10"><strong>Terbilang negosiasi:</strong> ${escapeHtml(terbilangRupiah(hasil.totalNegosiasi))}</td></tr>
    </tbody>
  </table>`;
}

function renderTabelNegoLengkap(data, hasil) {
  const sen = data.dokumen.tampilkanSen;
  const body = hasil.rows.map((row) => {
    if (row.header) return `<tr class="ka-headrow"><td>${escapeHtml(row.kode)}</td><td colspan="13"><strong>${escapeHtml(row.uraian)}</strong></td></tr>`;
    return `<tr>
      <td class="c">${escapeHtml(row.kode)}</td>
      <td>${escapeHtml(row.uraian)}</td>
      <td class="c">${escapeHtml(row.satuan)}</td>
      <td class="c">${escapeHtml(String(row.volKoreksi))}</td>
      <td class="r">${uangKa(row.hsHps, sen)}</td>
      <td class="r">${uangKa(row.jumlahHps, sen)}</td>
      <td class="r">${uangKa(row.hsKoreksi, sen)}</td>
      <td class="r">${uangKa(row.jumlahPenawaranTerkoreksi, sen)}</td>
      <td class="r">${uangKa(row.hsNegosiasi, sen)}</td>
      <td class="r">${uangKa(row.jumlahNegosiasi, sen)}</td>
      <td class="r">${uangKa(row.penurunanDariPenawaran, sen)}</td>
      <td class="r">${uangKa(row.efisiensiDariHps, sen)}</td>
      <td class="c ka-nowrap">${formatPersenId(row.rasioTerhadapHps)}</td>
    </tr>`;
  }).join("");
  const extra = hasil.ppnTerpisah ? `
    <tr><td colspan="5" class="r"><strong>Subtotal</strong></td><td class="r">${uangKa(hasil.subtotalHps, sen)}</td><td class="c">—</td><td class="r">${uangKa(hasil.subtotalPenawaranTerkoreksi, sen)}</td><td class="c">—</td><td class="r">${uangKa(hasil.subtotalNegosiasi, sen)}</td><td class="c">—</td><td class="c">—</td><td class="c">—</td></tr>
    <tr><td colspan="5" class="r"><strong>PPN ${formatPersenId(data.dokumen.tarifPpnPersen, 0)}%</strong></td><td class="r">${uangKa(hasil.ppnHps, sen)}</td><td class="c">—</td><td class="r">${uangKa(hasil.ppnPenawaran, sen)}</td><td class="c">—</td><td class="r">${uangKa(hasil.ppnNegosiasi, sen)}</td><td class="c">—</td><td class="c">—</td><td class="c">—</td></tr>` : "";
  return `<table class="ka-table ka-table-full ka-table-rapat">
    <colgroup>
      <col style="width:4%" /><col style="width:18%" /><col style="width:5%" /><col style="width:5%" />
      <col style="width:8%" /><col style="width:8%" /><col style="width:8%" /><col style="width:8%" />
      <col style="width:8%" /><col style="width:8%" /><col style="width:7%" /><col style="width:7%" /><col style="width:6%" />
    </colgroup>
    <thead>
      <tr>
        <th rowspan="2">No</th><th rowspan="2">Uraian Pekerjaan</th><th rowspan="2">Sat</th><th rowspan="2">Vol</th>
        <th colspan="2">HPS</th><th colspan="2">Penawaran Terkoreksi</th><th colspan="2">Harga Negosiasi</th>
        <th rowspan="2">Penurunan (Rp)</th><th rowspan="2">Efisiensi (Rp)</th><th rowspan="2">Rasio (%)</th>
      </tr>
      <tr>
        <th>HS (Rp)</th><th>Jumlah (Rp)</th>
        <th>HS (Rp)</th><th>Jumlah (Rp)</th>
        <th>HS (Rp)</th><th>Jumlah (Rp)</th>
      </tr>
    </thead>
    <tbody>${body}${extra}
      <tr><td colspan="5" class="r"><strong>Jumlah Total</strong></td><td class="r"><strong>${uangKa(hasil.totalHps, sen)}</strong></td><td class="c">—</td><td class="r"><strong>${uangKa(hasil.totalPenawaranTerkoreksi, sen)}</strong></td><td class="c">—</td><td class="r"><strong>${uangKa(hasil.totalNegosiasi, sen)}</strong></td><td class="r"><strong>${uangKa(hasil.penurunanDariPenawaran, sen)}</strong></td><td class="r"><strong>${uangKa(hasil.efisiensiDariHps, sen)}</strong></td><td class="c"><strong>${formatPersenId(hasil.rasioTerhadapHps)}</strong></td></tr>
      <tr><td colspan="13"><strong>Terbilang negosiasi:</strong> ${escapeHtml(terbilangRupiah(hasil.totalNegosiasi))}</td></tr>
    </tbody>
  </table>`;
}

function renderNegosiasi(state) {
  const data = buildNegosiasiData(state);
  const hasilKoreksi = hitungKoreksiAritmatik(buildKoreksiData(state));
  const hasil = hitungNegosiasi(data, hasilKoreksi);
  const sen = data.dokumen.tampilkanSen;
  const dasar = data.dokumen.dasarHukum.map((item, idx) => `${idx + 1}. ${escapeHtml(item)}`).join("<br/>");
  const kesimpulan = kesimpulanNegosiasi(data, hasil);
  const kota = kotaDariPemda(data.instansi.pemda);
  const hari = Number(data.paket.masaPelaksanaanHari) || 0;
  const aspek = (data.aspekKlarifikasiTeknis || []).map((row, idx) => `<tr>
    <td class="c">${idx + 1}</td>
    <td>${escapeHtml(row.aspek)}</td>
    <td>${escapeHtml(row.hasilKlarifikasi)}</td>
    <td class="c">${escapeHtml(row.status)}</td>
  </tr>`).join("");
  return `<div class="ka-doc" id="print-area-negosiasi" style="font-family:'${escapeHtml(data.dokumen.fontCetak)}', 'Times New Roman', serif">
    ${kopKoreksi(data)}
    <h3 class="ka-title">BERITA ACARA KLARIFIKASI DAN NEGOSIASI TEKNIS DAN HARGA</h3>
    <p class="ka-nomor">Nomor: ${escapeHtml(data.dokumen.nomorBaNegosiasi || "-")}</p>
    <p class="ka-p">Pada hari ini, <strong>${escapeHtml(kalimatKomparisiTanggal(data.dokumen.tanggalBaNegosiasi))}</strong>, pukul ${escapeHtml(data.dokumen.jamMulaiNegosiasi)} WIB sampai dengan ${escapeHtml(data.dokumen.jamSelesaiNegosiasi)} WIB, bertempat di ${escapeHtml(data.dokumen.tempatPelaksanaan)}, kami yang bertanda tangan di bawah ini:</p>
    <p class="ka-p"><strong>1. Pihak Pejabat Pengadaan</strong></p>
    <div class="ka-id">
      ${barisData("Nama", escapeHtml(data.pejabatPengadaan.nama))}
      ${barisData("NIP", escapeHtml(data.pejabatPengadaan.nip || "-"))}
      ${barisData("Jabatan", escapeHtml(data.pejabatPengadaan.jabatan))}
    </div>
    <p class="ka-p"><strong>2. Pihak Penyedia</strong></p>
    <div class="ka-id">
      ${barisData("Nama", escapeHtml(data.paket.penyedia.direktur))}
      ${barisData("Jabatan", escapeHtml(data.paket.penyedia.jabatanPenandatangan))}
      ${barisData("Perusahaan", escapeHtml(data.paket.penyedia.nama))}
      ${barisData("Alamat", escapeHtml(data.paket.penyedia.alamat))}
      ${barisData("NPWP", escapeHtml(data.paket.penyedia.npwp || "-"))}
    </div>
    <p class="ka-p">Berdasarkan:</p>
    <p class="ka-p">${dasar || "-"}</p>
    <p class="ka-p">serta Berita Acara Koreksi Aritmatik Nomor ${escapeHtml(data.dokumen.nomorBaKoreksi || "-")} tanggal ${escapeHtml(formatTanggalIndo(data.dokumen.tanggalBaKoreksi))}, telah melaksanakan klarifikasi dan negosiasi teknis dan harga atas ${escapeHtml(data.dokumen.metodePengadaan)} untuk paket pekerjaan berikut.</p>
    <h4 class="ka-bab">I. DATA PAKET PEKERJAAN</h4>
    ${barisData("Kegiatan", escapeHtml(data.paket.kegiatan))}
    ${barisData("Sub Kegiatan", escapeHtml(data.paket.subKegiatan))}
    ${barisData("Kode Rekening / Pekerjaan", escapeHtml(data.paket.kodeRekening) + " / " + escapeHtml(data.paket.namaPaket))}
    ${barisData("Uraian Paket Pekerjaan", escapeHtml(data.paket.objekPekerjaan))}
    ${barisData("Kode RUP", escapeHtml(data.paket.kodeRup || "-"))}
    ${barisData("Metode Pengadaan", escapeHtml(data.dokumen.metodePengadaan))}
    ${barisData("Tahun Anggaran / Sumber Dana", escapeHtml(data.paket.tahunAnggaran) + " / " + escapeHtml(data.paket.sumberDana))}
    ${barisData("Lokasi Pekerjaan", escapeHtml(data.paket.lokasi))}
    ${barisData("PPK", escapeHtml(data.ppk.nama) + " · NIP. " + escapeHtml(data.ppk.nip || "-"))}
    ${barisData("Nilai Pagu Anggaran", formatRupiah(data.paket.nilaiPagu) + "<br/><em>" + escapeHtml(terbilangRupiah(data.paket.nilaiPagu)) + "</em>")}
    ${barisData("Nilai Total HPS", formatRupiah(hasil.totalHps) + "<br/><em>" + escapeHtml(terbilangRupiah(hasil.totalHps)) + "</em>")}
    ${barisData("Nomor & Tanggal Undangan", escapeHtml(data.paket.nomorUndangan) + " · " + escapeHtml(formatTanggalIndo(data.paket.tanggalUndangan)))}
    ${barisData("Nomor & Tanggal Surat Penawaran", escapeHtml(data.paket.nomorPenawaran) + " · " + escapeHtml(formatTanggalIndo(data.paket.tanggalPenawaran)))}
    ${barisData("Harga Penawaran Terkoreksi", formatRupiah(hasil.totalPenawaranTerkoreksi) + "<br/><em>" + escapeHtml(terbilangRupiah(hasil.totalPenawaranTerkoreksi)) + "</em>")}
    ${barisData("Jangka Waktu Pelaksanaan", hari + " (" + escapeHtml(terbilangCore(hari)) + ") hari kalender, " + escapeHtml(formatTanggalIndo(data.paket.tanggalMulaiKerja)) + " s.d. " + escapeHtml(formatTanggalIndo(data.paket.tanggalSelesaiKerja)))}
    <h4 class="ka-bab">II. HASIL KLARIFIKASI TEKNIS</h4>
    <table class="ka-table">
      <thead><tr><th>No</th><th>Aspek Klarifikasi Teknis</th><th>Hasil Klarifikasi / Kesepakatan</th><th>Status</th></tr></thead>
      <tbody>${aspek}</tbody>
    </table>
    <h4 class="ka-bab">III. HASIL NEGOSIASI HARGA</h4>
    ${data.dokumen.modeTabel === "lengkap" ? renderTabelNegoLengkap(data, hasil) : renderTabelNegoRingkas(data, hasil)}
    <p class="ka-note">${escapeHtml(catatanPajak({ dokumen: data.dokumen }))}</p>
    <h4 class="ka-bab">IV. REKAPITULASI DAN KESEPAKATAN</h4>
    <div class="ka-close">
      <table class="ka-table">
        <thead><tr><th>Uraian</th><th>Nilai (Rp)</th><th>Terbilang</th></tr></thead>
        <tbody>
          <tr><td>Nilai Total HPS</td><td class="r">${uangKa(hasil.totalHps, sen)}</td><td>${escapeHtml(terbilangRupiah(hasil.totalHps))}</td></tr>
          <tr><td>Harga Penawaran Terkoreksi</td><td class="r">${uangKa(hasil.totalPenawaranTerkoreksi, sen)}</td><td>${escapeHtml(terbilangRupiah(hasil.totalPenawaranTerkoreksi))}</td></tr>
          <tr><td>Harga Hasil Negosiasi (Disepakati)</td><td class="r">${uangKa(hasil.totalNegosiasi, sen)}</td><td>${escapeHtml(terbilangRupiah(hasil.totalNegosiasi))}</td></tr>
          <tr><td>Penurunan dari Penawaran</td><td class="r">${uangKa(hasil.penurunanDariPenawaran, sen)}</td><td>${escapeHtml(terbilangRupiah(Math.abs(hasil.penurunanDariPenawaran)))} (${formatPersenId(hasil.penurunanPersen)}%)</td></tr>
          <tr><td>Efisiensi terhadap HPS</td><td class="r">${uangKa(hasil.efisiensiDariHps, sen)}</td><td>${escapeHtml(terbilangRupiah(Math.abs(hasil.efisiensiDariHps)))} (${formatPersenId(hasil.efisiensiPersen)}%)</td></tr>
        </tbody>
      </table>
      <ol class="ka-ol">${kesimpulan.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ol>
      <h4 class="ka-bab">V. PENUTUP</h4>
      <p class="ka-p">Demikian Berita Acara Klarifikasi dan Negosiasi Teknis dan Harga ini dibuat dengan sebenarnya untuk dipergunakan sebagaimana mestinya dan menjadi bagian dari dokumen pertanggungjawaban Pengadaan Barang/Jasa.</p>
      <div class="ka-sign-grid ka-ttd-nego">
        <div></div>
        <div>${escapeHtml(kota)}, ${escapeHtml(formatTanggalIndo(data.dokumen.tanggalBaNegosiasi))}</div>
        <div>Menyetujui Hasil Klarifikasi &amp; Negosiasi,</div>
        <div>Pejabat Pengadaan Barang/Jasa</div>
        <div>${escapeHtml(data.paket.penyedia.nama)}</div>
        <div>${escapeHtml(data.instansi.namaOpd)}</div>
        <div class="ka-ttd-space"></div>
        <div class="ka-ttd-space"></div>
        <div class="ka-ttd-nama">${escapeHtml(data.paket.penyedia.direktur)}</div>
        <div class="ka-ttd-nama">${escapeHtml(data.pejabatPengadaan.nama)}</div>
        <div>${escapeHtml(data.paket.penyedia.jabatanPenandatangan)}</div>
        <div>NIP. ${escapeHtml(data.pejabatPengadaan.nip || "-")}</div>
      </div>
    </div>
  </div>`;
}

function renderNegosiasiToolbar(state) {
  const cfg = state.negosiasi || defaultNegosiasiConfig();
  const mode = (state.ui && state.ui.negoMode) || "ringkas";
  return `<div class="card no-print ka-tools">
    <div class="grid grid-4">
      <div class="field"><label>Mode tabel</label><select data-ui="negoMode"><option value="ringkas" ${mode === "ringkas" ? "selected" : ""}>Ringkas (portrait)</option><option value="lengkap" ${mode === "lengkap" ? "selected" : ""}>Lengkap (landscape)</option></select></div>
      <div class="field"><label>Ukuran kertas</label><select data-path="negosiasi.ukuranKertas"><option value="A4" ${cfg.ukuranKertas === "A4" ? "selected" : ""}>A4</option><option value="F4" ${cfg.ukuranKertas === "F4" ? "selected" : ""}>F4 / Folio</option></select></div>
      <div class="field"><label>Orientasi</label><select data-path="negosiasi.orientasi"><option value="portrait" ${cfg.orientasi !== "landscape" ? "selected" : ""}>Portrait</option><option value="landscape" ${cfg.orientasi === "landscape" ? "selected" : ""}>Landscape</option></select></div>
      <div class="field"><label>Font cetak</label><select data-path="negosiasi.fontCetak">${["Times New Roman","Arial","Bookman Old Style"].map((f) => `<option ${cfg.fontCetak === f ? "selected" : ""}>${f}</option>`).join("")}</select></div>
      <div class="field"><label>Jam mulai</label><input data-path="negosiasi.jamMulaiNegosiasi" value="${escapeHtml(cfg.jamMulaiNegosiasi)}" /></div>
      <div class="field"><label>Jam selesai</label><input data-path="negosiasi.jamSelesaiNegosiasi" value="${escapeHtml(cfg.jamSelesaiNegosiasi)}" /></div>
      <div class="field"><label>Masa pelaksanaan (hari)</label><input type="number" value="${escapeHtml(String(typeof sinkronMasaPelaksanaan === "function" ? sinkronMasaPelaksanaan(state) : (state.kontrak.masaPelaksanaanHari || 0)))}" readonly /></div>
      <div class="field"><label>Kode RUP</label><input value="${escapeHtml(state.anggaran.kodeRup)}" readonly /></div>
    </div>
    <div class="row-actions" style="margin-top:8px"><button type="button" class="btn" id="btn-salin-koreksi">Salin dari Harga Koreksi</button></div>
    <h3 style="margin-top:12px">Aspek klarifikasi teknis</h3>
    ${(cfg.aspekKlarifikasiTeknis || []).map((row, idx) => `<div class="grid grid-3">
      <input data-aspek="${idx}" data-field="aspek" value="${escapeHtml(row.aspek)}" />
      <input data-aspek="${idx}" data-field="hasilKlarifikasi" value="${escapeHtml(row.hasilKlarifikasi)}" />
      <select data-aspek="${idx}" data-field="status">
        ${["SESUAI","DISESUAIKAN","CATATAN"].map((st) => `<option ${row.status === st ? "selected" : ""}>${st}</option>`).join("")}
      </select>
    </div>`).join("")}
    <h3 style="margin-top:12px">Harga satuan negosiasi</h3>
    ${(state.kontrak.items || []).map((it, idx) => it.jenisBaris === "header" ? "" : `<div class="grid grid-3">
      <div>${escapeHtml(it.kode || "")} ${escapeHtml(it.uraian)}</div>
      <div class="muted">Koreksi ${formatRupiah(it.hargaPen || 0)}</div>
      <input type="number" data-item="${idx}" data-field="hsNegosiasi" value="${it.hsNegosiasi == null ? "" : escapeHtml(it.hsNegosiasi)}" />
    </div>`).join("")}
  </div>`;
}

function renderNegosiasiGuardPanel(state) {
  const data = buildNegosiasiData(state);
  const hasil = hitungNegosiasi(data, hitungKoreksiAritmatik(buildKoreksiData(state)));
  const issues = guardNegosiasi(data, hasil);
  return `<div class="card no-print ka-guard">
    <h3>Peringatan klarifikasi dan negosiasi</h3>
    ${issues.length ? issues.map((it) => `<div class="issue ${it.level}"><strong>${escapeHtml(it.title)}</strong><div>${escapeHtml(it.detail)}</div></div>`).join("") : `<div class="issue ok"><strong>Tidak ada peringatan negosiasi</strong></div>`}
  </div>`;
}

function applyNegosiasiPrintPage(state) {
  const cfg = (state && state.negosiasi) || {};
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

function negoPaperClass(state) {
  const cfg = state.negosiasi || {};
  const f4 = cfg.ukuranKertas === "F4" ? " paper-f4" : " paper-a4-doc";
  const land = cfg.orientasi === "landscape" ? " landscape" : "";
  return ("paper-ka" + f4 + land).trim();
}
