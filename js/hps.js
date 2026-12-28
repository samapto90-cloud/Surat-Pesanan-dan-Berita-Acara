function uangHps(nilai) {
  return "Rp" + formatAngkaId(nilai, true);
}

function jumlahHargaHps(vol, hs) {
  return Math.round((Number(vol) || 0) * (Number(hs) || 0));
}

function normalisasiLokasiHps(text) {
  return String(text || "").replace(/PROPINSI/gi, "PROVINSI").replace(/Propinsi/g, "Provinsi");
}

function hitungHariKerja(startStr, endStr, hariLiburNasional) {
  const start = parseDateSafe(startStr);
  const end = parseDateSafe(endStr);
  if (!start || !end || end < start) return 0;
  const libur = new Set((hariLiburNasional || []).map((row) => (row && row.tanggal) || row));
  let count = 0;
  const cursor = new Date(start.getTime());
  cursor.setDate(cursor.getDate() + 1);
  while (cursor <= end) {
    const iso = cursor.getFullYear() + "-" + String(cursor.getMonth() + 1).padStart(2, "0") + "-" + String(cursor.getDate()).padStart(2, "0");
    const day = cursor.getDay();
    if (day !== 0 && day !== 6 && !libur.has(iso)) count += 1;
    cursor.setDate(cursor.getDate() + 1);
  }
  return count;
}

function buildHpsData(state) {
  const koreksi = buildKoreksiData(state);
  const cfg = state.hps || defaultHpsConfig();
  const mode = cfg.modeDokumenHps === "BQ" ? "BQ" : "HPS";
  const items = (state.kontrak.items || []).map((it, idx) => ({
    id: it.id || ("it-" + idx),
    kode: it.kode || hurufItem(idx),
    jenisBaris: it.jenisBaris || "item",
    uraian: it.uraian || "",
    spesifikasiRingkas: it.spesifikasiRingkas || "",
    satuan: it.satuan || "",
    volHps: Number(it.volHps) || 0,
    hsHps: it.hargaHps === "" || it.hargaHps == null ? 0 : Number(it.hargaHps) || 0
  }));
  return {
    instansi: koreksi.instansi,
    ppk: koreksi.ppk,
    modeDokumenHps: mode,
    dokumen: {
      nomorHps: cfg.nomorHps || "",
      tanggalHps: cfg.tanggalHps || "2026-05-11",
      batasAkhirPemasukanPenawaran: cfg.batasAkhirPemasukanPenawaran || "2026-05-13",
      tampilkanCatatanKerahasiaan: mode === "HPS" && cfg.tampilkanCatatanKerahasiaan !== false,
      tampilkanInfoSisaPagu: mode === "HPS" && cfg.tampilkanInfoSisaPagu !== false,
      tampilkanLampiranSumberHps: mode === "HPS" && Boolean(cfg.tampilkanLampiranSumberHps),
      ukuranKertas: cfg.ukuranKertas === "F4" ? "F4" : "A4",
      fontCetak: cfg.fontCetak || "Times New Roman",
      opsiPajak: koreksi.dokumen.opsiPajak,
      tarifPpnPersen: koreksi.dokumen.tarifPpnPersen,
      metodePengadaan: koreksi.dokumen.metodePengadaan
    },
    paket: {
      kodeRup: String((state.anggaran && state.anggaran.kodeRup) || "").replace(/[\s\t]+/g, ""),
      kegiatan: koreksi.paket.kegiatan,
      subKegiatan: koreksi.paket.subKegiatan,
      kodeRekening: koreksi.paket.kodeRekening,
      namaPaket: koreksi.paket.namaPaket,
      objekPekerjaan: koreksi.paket.objekPekerjaan,
      tahunAnggaran: koreksi.paket.tahunAnggaran,
      sumberDana: koreksi.paket.sumberDana,
      lokasi: normalisasiLokasiHps(koreksi.paket.lokasi),
      nilaiPagu: koreksi.paket.nilaiPagu
    },
    items,
    sumberReferensiHps: mode === "BQ" ? [] : (Array.isArray(cfg.sumberReferensiHps) ? cfg.sumberReferensiHps : []),
    hariLiburNasional: koreksi.hariLiburNasional
  };
}

function hitungHps(data) {
  const tarif = Number(data.dokumen && data.dokumen.tarifPpnPersen) || 0;
  const ppnTerpisah = data.dokumen && data.dokumen.opsiPajak === "PPN_TERPISAH";
  const rows = (data.items || []).map((it) => {
    if (it.jenisBaris === "header" || it.jenisBaris === "HEADER") return { ...it, header: true, jumlahHps: 0 };
    const jumlahHps = jumlahHargaHps(it.volHps, it.hsHps);
    return { ...it, header: false, jumlahHps };
  });
  const itemRows = rows.filter((row) => !row.header);
  const subtotalHps = itemRows.reduce((sum, row) => sum + row.jumlahHps, 0);
  const ppnHps = ppnTerpisah ? Math.round(subtotalHps * tarif / 100) : 0;
  const totalHps = subtotalHps + ppnHps;
  const nilaiPagu = Number(data.paket && data.paket.nilaiPagu) || 0;
  const sisaPagu = nilaiPagu - totalHps;
  const persenDariPagu = nilaiPagu > 0 ? (totalHps / nilaiPagu) * 100 : 0;
  const hariKerjaKePemasukan = hitungHariKerja(
    data.dokumen && data.dokumen.tanggalHps,
    data.dokumen && data.dokumen.batasAkhirPemasukanPenawaran,
    data.hariLiburNasional
  );
  return {
    rows,
    subtotalHps,
    ppnHps,
    totalHps,
    ppnTerpisah,
    nilaiPagu,
    sisaPagu,
    persenDariPagu,
    hariKerjaKePemasukan,
    volHps: itemRows.map((row) => ({ id: row.id, kode: row.kode, volHps: row.volHps }))
  };
}

function catatanPajakHps(data) {
  const opsi = data.dokumen.opsiPajak;
  const batam = /batam/i.test(data.paket.lokasi || "") || /batam/i.test(data.instansi.pemda || "");
  const kpbpb = batam ? " Untuk Kota Batam, perhatikan pula ketentuan pajak setempat dan KPBPB." : "";
  if (opsi === "PPN_TERPISAH") return "Harga satuan belum termasuk PPN. PPN dihitung terpisah sebesar " + data.dokumen.tarifPpnPersen + "%." + kpbpb;
  if (opsi === "SUDAH_TERMASUK_PPN") return "Harga satuan sudah termasuk PPN." + kpbpb;
  return "Penyedia atau perhitungan HPS berstatus Non-PKP, sehingga PPN tidak ditambahkan." + kpbpb;
}

function guardHps(state) {
  const data = buildHpsData(state);
  const hasil = hitungHps(data);
  const issues = [];
  const tgl = data.dokumen.tanggalHps;
  const batas = data.dokumen.batasAkhirPemasukanPenawaran;
  const tglDate = parseDateSafe(tgl);
  const batasDate = parseDateSafe(batas);
  if ((tglDate && batasDate && tglDate > batasDate) || hasil.hariKerjaKePemasukan > 28) {
    issues.push({ level: "error", title: "Penetapan HPS melewati batas 28 hari kerja", detail: "Penetapan HPS wajib paling lama 28 hari kerja sebelum batas akhir pemasukan penawaran" });
  }
  if (tglDate && (tglDate.getDay() === 0 || tglDate.getDay() === 6)) {
    issues.push({ level: "warn", title: "Tanggal HPS jatuh pada akhir pekan", detail: `${hariIndo(tgl)}, ${formatTanggalIndo(tgl)}` });
  }
  const libur = (data.hariLiburNasional || []).find((row) => row.tanggal === tgl);
  if (libur) issues.push({ level: "warn", title: "Tanggal HPS jatuh pada hari libur nasional", detail: `${formatTanggalIndo(tgl)} — ${libur.nama || "Libur nasional"}` });
  if (hasil.totalHps > hasil.nilaiPagu) {
    issues.push({ level: "error", title: "Total HPS melebihi pagu anggaran", detail: `${uangHps(hasil.totalHps)} > ${uangHps(hasil.nilaiPagu)}` });
  }
  hasil.rows.filter((row) => !row.header).forEach((row) => {
    if ((Number(row.volHps) || 0) <= 0) issues.push({ level: "warn", title: "Volume HPS kosong", detail: `${row.kode} ${row.uraian}` });
    if (data.modeDokumenHps === "HPS" && (Number(row.hsHps) || 0) <= 0) issues.push({ level: "warn", title: "Harga satuan HPS kosong", detail: `${row.kode} ${row.uraian}` });
  });
  if (data.modeDokumenHps === "HPS" && !(state.hps && state.hps.sumberReferensiHps && state.hps.sumberReferensiHps.length)) {
    issues.push({ level: "warn", title: "Kertas kerja sumber HPS belum diisi", detail: "Disarankan melampirkan dokumentasi sumber survei harga pasar/pembanding dalam kertas kerja arsip PPK" });
  }
  if (data.modeDokumenHps === "BQ") {
    const html = renderHps(state);
    const area = html;
    const bocor = hasil.rows.filter((row) => !row.header).some((row) => {
      const hargaBocor = Number(row.hsHps) > 0 && (typeof teksMemuatAngkaUtuh === "function" ? teksMemuatAngkaUtuh(area, row.hsHps, true) || teksMemuatAngkaUtuh(area, row.hsHps, false) : area.includes(formatAngkaId(row.hsHps, true)));
      const jumlahBocor = row.jumlahHps > 0 && (typeof teksMemuatAngkaUtuh === "function" ? teksMemuatAngkaUtuh(area, row.jumlahHps, true) || teksMemuatAngkaUtuh(area, row.jumlahHps, false) : area.includes(formatAngkaId(row.jumlahHps, true)));
      return hargaBocor || jumlahBocor;
    });
    const totalBocor = (typeof teksMemuatAngkaUtuh === "function"
      ? teksMemuatAngkaUtuh(area, hasil.totalHps, true) || teksMemuatAngkaUtuh(area, hasil.totalHps, false) || (hasil.sisaPagu > 0 && (teksMemuatAngkaUtuh(area, hasil.sisaPagu, true) || teksMemuatAngkaUtuh(area, hasil.sisaPagu, false)))
      : area.includes(formatAngkaId(hasil.totalHps, true)) || area.includes(formatAngkaId(hasil.sisaPagu, true))) || /Nol Rupiah/.test(area);
    const sumberBocor = (state.hps && state.hps.sumberReferensiHps || []).some((row) => row.namaSumber && area.includes(row.namaSumber));
    if (bocor || totalBocor || sumberBocor || area.includes("Kertas Kerja Referensi")) {
      issues.push({ level: "error", title: "Mode BQ membocorkan harga HPS", detail: "Daftar kuantitas kosong tidak boleh memuat harga satuan, jumlah, total HPS, sisa pagu, atau kertas kerja referensi." });
    }
  }
  const lokasi = String((state.kontrak && state.kontrak.lokasi) || "");
  if (/PROPINSI/i.test(lokasi)) issues.push({ level: "warn", title: "Ejaan lokasi perlu diseragamkan", detail: "Teks PROPINSI akan dicetak sebagai PROVINSI." });
  if (data.modeDokumenHps === "HPS" && terbilangRupiah(hasil.totalHps).includes("Enambelas")) {
    issues.push({ level: "error", title: "Terbilang belum sesuai EYD", detail: terbilangRupiah(hasil.totalHps) });
  }
  const nipMaster = String((state.pejabat && state.pejabat.ppk && state.pejabat.ppk.nip) || "").replace(/\D/g, "");
  const nipCetak = String(data.ppk.nip || "").replace(/\D/g, "");
  if (!nipMaster) issues.push({ level: "warn", title: "NIP PPK belum diisi", detail: "Lengkapi NIP PPK agar konsisten di seluruh dokumen." });
  else if (nipCetak && nipCetak !== nipMaster) issues.push({ level: "error", title: "NIP PPK tidak konsisten", detail: `Dokumen HPS memakai ${data.ppk.nip}, master PPK ${state.pejabat.ppk.nip}.` });
  return issues;
}

function barisIdentitasHps(label, value) {
  return `<div class="ka-meta"><div>${label}</div><div>:</div><div>${value}</div></div>`;
}

function renderHps(state) {
  const data = buildHpsData(state);
  const hasil = hitungHps(data);
  const bq = data.modeDokumenHps === "BQ";
  const kota = kotaDariPemda(data.instansi.pemda);
  const judul = bq ? "DAFTAR KUANTITAS DAN HARGA (BILL OF QUANTITY / BQ)" : "HARGA PERKIRAAN SENDIRI (HPS)";
  const sub = bq
    ? "(Diisi oleh Calon Penyedia — Lampiran Undangan Pengadaan Langsung)"
    : (data.dokumen.tampilkanCatatanKerahasiaan ? "(Rincian Harga Satuan Bersifat Rahasia — Arsip Internal PPK / Pejabat Pengadaan)" : "");
  const rows = hasil.rows.map((row) => {
    if (row.header) return `<tr class="ka-headrow"><td class="c">${escapeHtml(row.kode)}</td><td colspan="5"><strong>${escapeHtml(row.uraian)}</strong></td></tr>`;
    const spek = row.spesifikasiRingkas ? `<div class="hps-spek">${escapeHtml(row.spesifikasiRingkas)}</div>` : "";
    const hs = bq ? "" : formatAngkaId(row.hsHps, true);
    const jumlah = bq ? "" : formatAngkaId(row.jumlahHps, true);
    return `<tr>
      <td class="c">${escapeHtml(row.kode)}</td>
      <td>${escapeHtml(row.uraian)}${spek}</td>
      <td class="c">${escapeHtml(String(row.volHps))}</td>
      <td class="c">${escapeHtml(row.satuan)}</td>
      <td class="r">${hs}</td>
      <td class="r">${jumlah}</td>
    </tr>`;
  }).join("");
  const ppnRow = !bq && hasil.ppnTerpisah
    ? `<tr><td colspan="5" class="r">PPN ${escapeHtml(String(data.dokumen.tarifPpnPersen))}%</td><td class="r">${formatAngkaId(hasil.ppnHps, true)}</td></tr>`
    : "";
  const totalRows = bq
    ? `<tr><td colspan="5" class="r"><strong>Jumlah Total</strong></td><td class="r"></td></tr>
       <tr><td colspan="6"><strong>Terbilang:</strong></td></tr>`
    : `<tr><td colspan="5" class="r"><strong>Subtotal</strong></td><td class="r"><strong>${formatAngkaId(hasil.subtotalHps, true)}</strong></td></tr>
       ${ppnRow}
       <tr><td colspan="5" class="r"><strong>Jumlah Total</strong></td><td class="r"><strong>${formatAngkaId(hasil.totalHps, true)}</strong></td></tr>
       <tr><td colspan="6"><strong>Terbilang:</strong> ${escapeHtml(terbilangRupiah(hasil.totalHps))}</td></tr>`;
  const sisa = !bq && data.dokumen.tampilkanInfoSisaPagu
    ? `${barisIdentitasHps("Nilai Total HPS", `<strong>${uangHps(hasil.totalHps)}</strong><br/><em>${escapeHtml(terbilangRupiah(hasil.totalHps))}</em>`)}
       ${barisIdentitasHps("Sisa Pagu Anggaran", `${uangHps(hasil.sisaPagu)} (${formatPersenId(hasil.persenDariPagu)}% dari pagu)`)}`
    : "";
  const catatan = bq
    ? `<div class="hps-catatan"><strong>Tata cara pengisian</strong><ol>
        <li>Harga satuan diisi dalam angka bulat sesuai ketentuan pajak yang berlaku.</li>
        <li>Volume atau kuantitas pada daftar ini tidak boleh diubah.</li>
        <li>Jumlah harga adalah hasil perkalian volume dan harga satuan yang diisikan calon penyedia.</li>
      </ol></div>`
    : `<div class="hps-catatan"><strong>Catatan penetapan dan kerahasiaan</strong><ol>
        <li>${escapeHtml(catatanPajakHps(data))}</li>
        <li>HPS disusun berdasarkan survei harga, pembanding, atau analisis biaya yang disimpan sebagai kertas kerja PPK.</li>
        <li>Total HPS dapat dibuka sesuai kebutuhan pengadaan, sedangkan rincian harga satuan bersifat rahasia sesuai Perpres Nomor 16 Tahun 2018 beserta perubahannya, termasuk Perpres Nomor 12 Tahun 2021.</li>
        <li>Penetapan HPS dilakukan paling lama 28 hari kerja sebelum batas akhir pemasukan penawaran.</li>
      </ol></div>`;
  const sumber = !bq && data.dokumen.tampilkanLampiranSumberHps
    ? `<section class="hps-sumber">
        <h3 class="ka-title">KERTAS KERJA REFERENSI PENYUSUNAN HPS</h3>
        <table class="ka-table">
          <thead><tr><th>No</th><th>Jenis Sumber</th><th>Nama Sumber</th><th>Tanggal Survei</th><th>Kontak / Tautan</th><th>Catatan</th></tr></thead>
          <tbody>${(data.sumberReferensiHps.length ? data.sumberReferensiHps : [{ jenisSumber: "-", namaSumber: "-", tanggalSurvei: "", kontakAtauTautan: "", catatan: "Belum ada sumber referensi." }]).map((row, idx) => `<tr>
            <td class="c">${idx + 1}</td>
            <td>${escapeHtml(row.jenisSumber || "")}</td>
            <td>${escapeHtml(row.namaSumber || "")}</td>
            <td class="c">${escapeHtml(row.tanggalSurvei ? formatTanggalIndo(row.tanggalSurvei) : "-")}</td>
            <td>${escapeHtml(row.kontakAtauTautan || "")}</td>
            <td>${escapeHtml(row.catatan || "")}</td>
          </tr>`).join("")}</tbody>
        </table>
      </section>`
    : "";
  return `<div class="hps-doc" id="print-area-hps" style="font-family:'${escapeHtml(data.dokumen.fontCetak)}', 'Times New Roman', serif">
    ${kopKoreksi(data)}
    <h3 class="ka-title">${judul}</h3>
    ${sub ? `<p class="hps-sub">${escapeHtml(sub)}</p>` : ""}
    ${data.dokumen.nomorHps ? `<p class="ka-nomor">Nomor: ${escapeHtml(data.dokumen.nomorHps)}</p>` : ""}
    <div class="ka-id">
      ${barisIdentitasHps("Kode RUP", escapeHtml(data.paket.kodeRup || "-"))}
      ${barisIdentitasHps("Kegiatan", escapeHtml(data.paket.kegiatan))}
      ${barisIdentitasHps("Sub Kegiatan", escapeHtml(data.paket.subKegiatan))}
      ${barisIdentitasHps("Kode Rekening / Pekerjaan", escapeHtml(data.paket.kodeRekening) + " / " + escapeHtml(data.paket.namaPaket))}
      ${barisIdentitasHps("Uraian Paket / Objek", escapeHtml(data.paket.objekPekerjaan))}
      ${barisIdentitasHps("Metode Pengadaan", escapeHtml(data.dokumen.metodePengadaan))}
      ${barisIdentitasHps("Tahun Anggaran / Sumber Dana", escapeHtml(data.paket.tahunAnggaran) + " / " + escapeHtml(data.paket.sumberDana))}
      ${barisIdentitasHps("Provinsi / Lokasi", escapeHtml(data.paket.lokasi))}
      ${barisIdentitasHps("Nilai Pagu Anggaran", `${uangHps(data.paket.nilaiPagu)}<br/><em>${escapeHtml(terbilangRupiah(data.paket.nilaiPagu))}</em>`)}
      ${sisa}
    </div>
    <table class="ka-table hps-table ka-table-rapat">
      <colgroup>
        <col style="width:6%" /><col style="width:46%" /><col style="width:12%" /><col style="width:10%" /><col style="width:13%" /><col style="width:13%" />
      </colgroup>
      <thead><tr><th>No</th><th>Uraian Pekerjaan</th><th>Vol / Kuantitas</th><th>Satuan</th><th>Harga Satuan (Rp)</th><th>Jumlah Harga (Rp)</th></tr></thead>
      <tbody>
        ${rows}
        ${bq ? "" : ""}
        ${totalRows}
      </tbody>
    </table>
    ${catatan}
    <div class="hps-ttd">
      <div>${escapeHtml(kota)}, ${escapeHtml(formatTanggalIndo(data.dokumen.tanggalHps))}</div>
      <div>Pejabat Pembuat Komitmen</div>
      <div>${escapeHtml(data.instansi.namaOpd)}</div>
      <div class="hps-ttd-space"></div>
      <div class="hps-nama">${escapeHtml(String(data.ppk.nama || "").toUpperCase())}</div>
      <div>NIP. ${escapeHtml(data.ppk.nip || "-")}</div>
    </div>
    ${sumber}
  </div>`;
}

function renderHpsToolbar(state) {
  const cfg = state.hps || defaultHpsConfig();
  const mode = cfg.modeDokumenHps === "BQ" ? "BQ" : "HPS";
  const sumber = (cfg.sumberReferensiHps || []).map((row, idx) => `<div class="item-card">
    <div class="grid grid-2">
      <div class="field"><label>Jenis sumber</label><select data-path="hps.sumberReferensiHps.${idx}.jenisSumber">${["SURVEI_PASAR","E_KATALOG","KONTRAK_SEJENIS","ANALISIS_BIAYA","REFERENSI_RESMI"].map((jenis) => `<option value="${jenis}" ${row.jenisSumber === jenis ? "selected" : ""}>${jenis}</option>`).join("")}</select></div>
      <div class="field"><label>Nama sumber</label><input data-path="hps.sumberReferensiHps.${idx}.namaSumber" value="${escapeHtml(row.namaSumber || "")}" /></div>
      <div class="field"><label>Tanggal survei</label><input data-path="hps.sumberReferensiHps.${idx}.tanggalSurvei" type="date" value="${escapeHtml(row.tanggalSurvei || "")}" /></div>
      <div class="field"><label>Kontak atau tautan</label><input data-path="hps.sumberReferensiHps.${idx}.kontakAtauTautan" value="${escapeHtml(row.kontakAtauTautan || "")}" /></div>
    </div>
    <div class="field"><label>Catatan</label><input data-path="hps.sumberReferensiHps.${idx}.catatan" value="${escapeHtml(row.catatan || "")}" /></div>
    <button type="button" class="btn" data-hps-hapus-sumber="${idx}">Hapus sumber</button>
  </div>`).join("");
  const spek = (state.kontrak.items || []).map((it, idx) => `<div class="field"><label>Spesifikasi ringkas ${escapeHtml(it.kode || String(idx + 1))}</label><input data-item="${idx}" data-field="spesifikasiRingkas" value="${escapeHtml(it.spesifikasiRingkas || "")}" /></div>`).join("");
  return `<div class="card no-print ka-tools">
    <div class="row-actions">
      <button type="button" class="btn ${mode === "HPS" ? "btn-primary" : ""}" data-hps-mode="HPS">Mode HPS</button>
      <button type="button" class="btn ${mode === "BQ" ? "btn-primary" : ""}" data-hps-mode="BQ">Mode BQ tanpa harga</button>
    </div>
    <div class="grid grid-4">
      <div class="field"><label>Nomor HPS</label><input data-path="hps.nomorHps" value="${escapeHtml(cfg.nomorHps || "")}" /></div>
      <div class="field"><label>Tanggal HPS</label><input data-path="hps.tanggalHps" type="date" value="${escapeHtml(cfg.tanggalHps || "")}" /></div>
      <div class="field"><label>Batas akhir pemasukan</label><input data-path="hps.batasAkhirPemasukanPenawaran" type="date" value="${escapeHtml(cfg.batasAkhirPemasukanPenawaran || "")}" /></div>
      <div class="field"><label>Ukuran kertas</label><select data-path="hps.ukuranKertas"><option value="A4" ${cfg.ukuranKertas !== "F4" ? "selected" : ""}>A4</option><option value="F4" ${cfg.ukuranKertas === "F4" ? "selected" : ""}>F4 / Folio</option></select></div>
      <div class="field"><label>Opsi pajak</label><select data-path="koreksi.opsiPajak"><option value="NON_PKP" ${state.koreksi.opsiPajak === "NON_PKP" ? "selected" : ""}>Non-PKP</option><option value="SUDAH_TERMASUK_PPN" ${state.koreksi.opsiPajak === "SUDAH_TERMASUK_PPN" ? "selected" : ""}>Sudah termasuk PPN</option><option value="PPN_TERPISAH" ${state.koreksi.opsiPajak === "PPN_TERPISAH" ? "selected" : ""}>PPN terpisah</option></select></div>
      <div class="field"><label>Tarif PPN (%)</label><input data-path="koreksi.tarifPpnPersen" type="number" value="${escapeHtml(state.koreksi.tarifPpnPersen)}" /></div>
      <div class="field"><label>Font cetak</label><select data-path="hps.fontCetak">${["Times New Roman","Arial","Bookman Old Style"].map((f) => `<option ${cfg.fontCetak === f ? "selected" : ""}>${f}</option>`).join("")}</select></div>
    </div>
    <label class="check-line"><input type="checkbox" data-path="hps.tampilkanCatatanKerahasiaan" ${mode === "HPS" && cfg.tampilkanCatatanKerahasiaan !== false ? "checked" : ""} ${mode === "BQ" ? "disabled" : ""}/> Tampilkan catatan kerahasiaan</label>
    <label class="check-line"><input type="checkbox" data-path="hps.tampilkanInfoSisaPagu" ${mode === "HPS" && cfg.tampilkanInfoSisaPagu !== false ? "checked" : ""} ${mode === "BQ" ? "disabled" : ""}/> Tampilkan total HPS dan sisa pagu</label>
    <label class="check-line"><input type="checkbox" data-path="hps.tampilkanLampiranSumberHps" ${mode === "HPS" && cfg.tampilkanLampiranSumberHps ? "checked" : ""} ${mode === "BQ" ? "disabled" : ""}/> Tampilkan kertas kerja sumber HPS</label>
    <h3>Spesifikasi ringkas item</h3>
    ${spek}
    <h3>Kertas kerja sumber referensi</h3>
    ${sumber || `<p class="muted">Belum ada sumber referensi. Isian ini hanya untuk arsip internal dan tidak ikut tercetak pada mode BQ.</p>`}
    <button type="button" class="btn" id="btn-hps-sumber">Tambah sumber referensi</button>
  </div>`;
}

function renderHpsGuardPanel(state) {
  const issues = guardHps(state);
  return htmlPanelPeringatan("Peringatan HPS", issues, "Tidak ada peringatan HPS", state);
}

function applyHpsPrintPage(state) {
  const cfg = (state && state.hps) || {};
  let tag = document.getElementById("print-page-style");
  if (!tag) {
    tag = document.createElement("style");
    tag.id = "print-page-style";
    document.head.appendChild(tag);
  }
  const pageSize = cfg.ukuranKertas === "F4" ? "215mm 330mm" : "A4 portrait";
  tag.textContent = `@media print { @page { size: ${pageSize}; margin: 1.2cm 1.4cm 1.5cm 1.6cm; } }`;
}

function hpsPaperClass(state) {
  const cfg = state.hps || {};
  return ("paper-ka " + (cfg.ukuranKertas === "F4" ? "paper-f4" : "paper-a4-doc")).trim();
}
