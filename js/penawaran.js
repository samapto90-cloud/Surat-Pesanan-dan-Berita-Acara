function uangPenawaran(nilai) {
  return "Rp" + formatAngkaId(nilai, true);
}

function tinggiKopPenawaran(cfg) {
  const n = Number(cfg && cfg.tinggiRuangKopMm);
  if (!Number.isFinite(n)) return 40;
  return Math.max(0, Math.min(80, n));
}

function satuanMasaPenawaran(value) {
  return value === "HARI_KERJA" || value === "HK_KERJA" ? "HARI_KERJA" : "HARI_KALENDER";
}

function buildPenawaranData(state) {
  const koreksi = buildKoreksiData(state);
  const k = state.kontrak || {};
  const cfg = state.penawaran || defaultPenawaranConfig();
  const kop = cfg.kopPenyediaConfig || defaultPenawaranConfig().kopPenyediaConfig;
  const r = state.rekanan || {};
  const items = (k.items || []).map((it, idx) => ({
    id: it.id || ("it-" + idx),
    kode: it.kode || hurufItem(idx),
    jenisBaris: it.jenisBaris || "item",
    uraian: it.uraian || "",
    satuan: it.satuan || "",
    volPenawaran: Number(it.volPen) || 0,
    hsPenawaran: it.hargaPen === "" || it.hargaPen == null ? null : Number(it.hargaPen)
  }));
  return {
    opd: {
      namaOpd: koreksi.instansi.namaOpd,
      alamat: koreksi.instansi.alamat,
      kodePos: koreksi.instansi.kodePos,
      pemda: koreksi.instansi.pemda
    },
    pejabatPengadaan: koreksi.pejabatPengadaan,
    dokumen: {
      nomorPenawaran: (k.nomor && k.nomor.penawaran) || "",
      tanggalPenawaran: (k.tanggal && k.tanggal.penawaran) || "",
      lampiranPenawaran: cfg.lampiranPenawaran || "1 (satu) berkas",
      kotaPenawaran: cfg.kotaPenawaran || "Batam",
      masaBerlakuPenawaranHari: Number(cfg.masaBerlakuPenawaranHari) || 15,
      satuanMasaBerlakuPenawaran: satuanMasaPenawaran(cfg.satuanMasaBerlakuPenawaran),
      tampilkanAreaMeterai: cfg.tampilkanAreaMeterai !== false,
      cetakPanduanMeterai: Boolean(cfg.cetakPanduanMeterai),
      daftarLampiranPenawaran: Array.isArray(cfg.daftarLampiranPenawaran) ? cfg.daftarLampiranPenawaran.slice() : [],
      ukuranKertas: cfg.ukuranKertas === "F4" ? "F4" : "A4",
      fontCetak: cfg.fontCetak || "Times New Roman",
      nomorUndangan: (k.nomor && k.nomor.undangan) || "",
      tanggalUndangan: (k.tanggal && k.tanggal.undangan) || "",
      tanggalBaKoreksi: (k.tanggal && k.tanggal.koreksi) || "",
      dasarHukum: koreksi.dokumen.dasarHukum,
      opsiPajak: koreksi.dokumen.opsiPajak,
      tarifPpnPersen: koreksi.dokumen.tarifPpnPersen,
      masaPelaksanaanHari: Number(k.masaPelaksanaanHari) || 0,
      ujiMarginKop: Boolean(cfg.ujiMarginKop)
    },
    kopPenyediaConfig: {
      tinggiRuangKopMm: tinggiKopPenawaran(kop),
      ruangKopDiSemuaHalaman: kop.ruangKopDiSemuaHalaman !== false,
      tampilkanPanduanDiPreview: kop.tampilkanPanduanDiPreview !== false,
      labelPanduanPreview: kop.labelPanduanPreview || "Ruang Kop Surat Penyedia (Kosong saat dicetak)",
      gambarKopDataUrl: kop.gambarKopDataUrl || null,
      modeCetakKop: kop.modeCetakKop === "GAMBAR_UPLOAD" ? "GAMBAR_UPLOAD" : "KOSONG"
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
      lokasi: koreksi.paket.lokasi
    },
    penyedia: {
      nama: r.nama || "",
      direktur: r.direktur || "",
      jabatan: r.jabatan || "Direktur",
      statusPkp: r.statusPkp || ""
    },
    items,
    hariLiburNasional: koreksi.hariLiburNasional
  };
}

function hitungRabPenawaran(data) {
  const tarif = Number(data.dokumen.tarifPpnPersen) || 0;
  const ppnTerpisah = data.dokumen.opsiPajak === "PPN_TERPISAH";
  const rows = (data.items || []).map((it) => {
    if (it.jenisBaris === "header" || it.jenisBaris === "HEADER") return { ...it, header: true, jumlahPenawaran: 0 };
    const hs = it.hsPenawaran == null || it.hsPenawaran === "" ? null : Number(it.hsPenawaran);
    const jumlahPenawaran = Math.round((Number(it.volPenawaran) || 0) * (hs == null || !Number.isFinite(hs) ? 0 : hs));
    return { ...it, header: false, hsPenawaran: hs, jumlahPenawaran };
  });
  const itemRows = rows.filter((row) => !row.header);
  const subtotalPenawaran = itemRows.reduce((sum, row) => sum + row.jumlahPenawaran, 0);
  const ppnPenawaran = ppnTerpisah ? Math.round(subtotalPenawaran * tarif / 100) : 0;
  const totalPenawaran = subtotalPenawaran + ppnPenawaran;
  return {
    rows,
    subtotalPenawaran,
    ppnPenawaran,
    totalPenawaran,
    ppnTerpisah,
    itemKosong: itemRows.filter((row) => row.hsPenawaran == null || row.hsPenawaran <= 0)
  };
}

function sinkronPenawaranKeModulLain(state) {
  if (!state.penawaran || !state.koreksi) return;
  const hasil = hitungRabPenawaran(buildPenawaranData(state));
  const tertulis = state.koreksi.totalPenawaranTertulis;
  const sebelumnya = state.penawaran.totalTersinkron;
  if (tertulis == null || tertulis === "" || Number(tertulis) === Number(sebelumnya) || sebelumnya == null) {
    if (sebelumnya == null && tertulis != null && tertulis !== "" && Number(tertulis) !== hasil.totalPenawaran) {
      state.penawaran.totalTersinkron = hasil.totalPenawaran;
    } else {
      state.koreksi.totalPenawaranTertulis = hasil.totalPenawaran;
      state.penawaran.totalTersinkron = hasil.totalPenawaran;
    }
  }
  if (state.evaluasiBa) {
    state.evaluasiBa.masaBerlakuPenawaranHari = Number(state.penawaran.masaBerlakuPenawaranHari) || 15;
    state.evaluasiBa.satuanMasaBerlakuPenawaran = satuanMasaPenawaran(state.penawaran.satuanMasaBerlakuPenawaran) === "HARI_KERJA" ? "HK_KERJA" : "HK_KALENDER";
  }
}

function guardPenawaran(state) {
  const data = buildPenawaranData(state);
  const hasil = hitungRabPenawaran(data);
  const hps = hitungKoreksiAritmatik(buildKoreksiData(state)).totalHps;
  const issues = [];
  const tgl = data.dokumen.tanggalPenawaran;
  const d = parseDateSafe(tgl);
  if (d && (d.getDay() === 0 || d.getDay() === 6)) {
    issues.push({ level: "error", title: "Tanggal penawaran jatuh pada akhir pekan", detail: `${hariIndo(tgl)}, ${formatTanggalIndo(tgl)}` });
  }
  const libur = (data.hariLiburNasional || []).find((row) => row.tanggal === tgl);
  if (libur) issues.push({ level: "error", title: "Tanggal penawaran jatuh pada hari libur nasional", detail: `${formatTanggalIndo(tgl)} — ${libur.nama || "Libur nasional"}` });
  const undD = parseDateSafe(data.dokumen.tanggalUndangan);
  const penD = parseDateSafe(tgl);
  const korD = parseDateSafe(data.dokumen.tanggalBaKoreksi);
  if (undD && penD && undD > penD) issues.push({ level: "error", title: "Tanggal penawaran mendahului undangan", detail: `${formatTanggalIndo(data.dokumen.tanggalUndangan)} setelah ${formatTanggalIndo(tgl)}` });
  if (penD && korD && penD > korD) issues.push({ level: "error", title: "Tanggal koreksi mendahului penawaran", detail: `${formatTanggalIndo(tgl)} setelah ${formatTanggalIndo(data.dokumen.tanggalBaKoreksi)}` });
  if (hasil.totalPenawaran > hps) issues.push({ level: "warn", title: "Total penawaran melebihi HPS", detail: `${uangPenawaran(hasil.totalPenawaran)} > ${uangPenawaran(hps)}. Berisiko gugur pada evaluasi harga.` });
  if (hasil.itemKosong.length) issues.push({ level: "warn", title: "Ada harga satuan penawaran kosong", detail: hasil.itemKosong.map((row) => row.kode + " " + row.uraian).join("; ") });
  const tinggi = data.kopPenyediaConfig.tinggiRuangKopMm;
  if (data.kopPenyediaConfig.modeCetakKop === "KOSONG" && tinggi < 20) {
    issues.push({ level: "warn", title: "Ruang kop terlalu sempit", detail: "Hati-hati: ruang terlalu sempit, berisiko menabrak kop cetak penyedia" });
  }
  if (tinggi > 60) issues.push({ level: "warn", title: "Ruang kop sangat tinggi", detail: "Ruang kop sangat tinggi, cek apakah surat masih muat rapi 1 halaman" });
  if (!String(data.dokumen.nomorPenawaran || "").trim()) issues.push({ level: "warn", title: "Nomor penawaran masih kosong", detail: "Isi nomor surat penawaran penyedia." });
  else if (/0012\/PNW\/SIBH\/V\/2026/.test(data.dokumen.nomorPenawaran)) issues.push({ level: "warn", title: "Nomor penawaran masih nomor contoh", detail: "Nomor 0012/PNW/SIBH/V/2026 perlu dicek penyedia sebelum dicetak." });
  const html = renderPenawaran(state);
  const header = html.split("Kepada Yth.")[0] || "";
  if (/PEMERINTAH KOTA|DINAS PENDIDIKAN|ka-kop|kop-disdik|logo-pemkot/i.test(header)) {
    issues.push({ level: "error", title: "Kop instansi bocor di surat penawaran", detail: "Surat penawaran tidak boleh memuat kop Pemkot atau Dinas Pendidikan." });
  }
  const pkp = data.penyedia.statusPkp;
  if (data.dokumen.opsiPajak === "PPN_TERPISAH" && pkp !== "PKP") {
    issues.push({ level: "warn", title: "Status pajak perlu diselaraskan", detail: "Opsi PPN terpisah dipakai, tetapi status penyedia belum PKP." });
  }
  if (data.dokumen.opsiPajak !== "PPN_TERPISAH" && pkp === "PKP") {
    issues.push({ level: "warn", title: "Status pajak perlu diselaraskan", detail: "Penyedia berstatus PKP, tetapi baris PPN terpisah tidak ditampilkan." });
  }
  if (!pkp) issues.push({ level: "warn", title: "Status PKP penyedia belum dipilih", detail: "Pastikan status PKP atau Non-PKP selaras dengan baris PPN pada RAB." });
  return issues;
}

function ruangKopPenyedia(config, ujiMargin) {
  const tinggi = tinggiKopPenawaran(config);
  const gambar = config.modeCetakKop === "GAMBAR_UPLOAD" && config.gambarKopDataUrl
    ? `<img class="gambar-kop-penyedia" src="${config.gambarKopDataUrl}" alt="" />`
    : "";
  const panduan = config.tampilkanPanduanDiPreview && !gambar
    ? `<div class="panduan-kop">${escapeHtml(config.labelPanduanPreview || "Ruang Kop Surat Penyedia (Kosong saat dicetak)")}</div>`
    : "";
  return `<div class="ruang-kop-penyedia${ujiMargin ? " uji-margin" : ""}" style="--tinggi-kop-penyedia:${tinggi}mm">${gambar}${panduan}</div>`;
}

function ttdPenyedia(data) {
  const meterai = data.dokumen.tampilkanAreaMeterai
    ? `<div class="panduan-meterai${data.dokumen.cetakPanduanMeterai ? " cetak-meterai" : ""}">Stempel &amp; Meterai Rp10.000 — bila dipersyaratkan</div>`
    : "";
  return `<div class="penawaran-ttd">
    <div>${escapeHtml(data.dokumen.kotaPenawaran)}, ${escapeHtml(formatTanggalIndo(data.dokumen.tanggalPenawaran))}</div>
    <div class="penawaran-nama">${escapeHtml(String(data.penyedia.nama || "").toUpperCase())}</div>
    <div class="penawaran-ttd-space">${meterai}</div>
    <div class="penawaran-direktur">${escapeHtml(data.penyedia.direktur)}</div>
    <div>${escapeHtml(data.penyedia.jabatan)}</div>
  </div>`;
}

function catatanPajakPenawaran(opsi) {
  if (opsi === "PPN_TERPISAH") return "Harga belum termasuk PPN. PPN dihitung terpisah sesuai tarif yang berlaku.";
  if (opsi === "SUDAH_TERMASUK_PPN") return "Harga satuan sudah termasuk PPN.";
  return "Penyedia berstatus Non-PKP, sehingga harga tidak menambahkan PPN.";
}

function renderPenawaran(state) {
  const data = buildPenawaranData(state);
  const hasil = hitungRabPenawaran(data);
  const kotaOpd = kotaDariPemda(data.opd.pemda);
  const masa = data.dokumen.masaBerlakuPenawaranHari + " hari " + (data.dokumen.satuanMasaBerlakuPenawaran === "HARI_KERJA" ? "kerja" : "kalender");
  const lampiran = data.dokumen.daftarLampiranPenawaran.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
  const dasar = (data.dokumen.dasarHukum || []).filter(Boolean).join("; ") || "ketentuan pengadaan barang/jasa yang berlaku";
  const kop1 = ruangKopPenyedia(data.kopPenyediaConfig, data.dokumen.ujiMarginKop);
  const kop2 = data.kopPenyediaConfig.ruangKopDiSemuaHalaman
    ? ruangKopPenyedia(data.kopPenyediaConfig, data.dokumen.ujiMarginKop)
    : `<div class="lampiran-tanpa-kop"></div>`;
  let nomorItem = 0;
  const rab = hasil.rows.map((row) => {
    if (row.header) return `<tr class="ka-headrow"><td class="c">${escapeHtml(row.kode)}</td><td colspan="5"><strong>${escapeHtml(row.uraian)}</strong></td></tr>`;
    nomorItem += 1;
    return `<tr>
      <td class="c">${escapeHtml(row.kode || String(nomorItem))}</td>
      <td>${escapeHtml(row.uraian)}</td>
      <td class="c">${escapeHtml(String(row.volPenawaran))}</td>
      <td class="c">${escapeHtml(row.satuan)}</td>
      <td class="r">${row.hsPenawaran == null ? "-" : formatAngkaId(row.hsPenawaran, true)}</td>
      <td class="r">${formatAngkaId(row.jumlahPenawaran, true)}</td>
    </tr>`;
  }).join("");
  const ppnRow = hasil.ppnTerpisah
    ? `<tr><td colspan="5" class="r">PPN ${escapeHtml(String(data.dokumen.tarifPpnPersen))}%</td><td class="r">${formatAngkaId(hasil.ppnPenawaran, true)}</td></tr>`
    : "";
  return `<div class="penawaran-doc" id="print-area-penawaran" style="font-family:'${escapeHtml(data.dokumen.fontCetak)}', 'Times New Roman', serif; --tinggi-kop-penyedia:${data.kopPenyediaConfig.tinggiRuangKopMm}mm">
    <section class="penawaran-halaman">
      ${kop1}
      <div class="sppbj-head">
        <div class="sppbj-meta">
          <div>Nomor</div><div>:</div><div>${escapeHtml(data.dokumen.nomorPenawaran || "-")}</div>
          <div>Lampiran</div><div>:</div><div>${escapeHtml(data.dokumen.lampiranPenawaran)}</div>
          <div>Perihal</div><div>:</div><div>Penawaran Harga</div>
        </div>
        <div class="sppbj-date">${escapeHtml(data.dokumen.kotaPenawaran)}, ${escapeHtml(formatTanggalIndo(data.dokumen.tanggalPenawaran))}</div>
      </div>
      <p class="ka-p">Kepada Yth.<br/>${escapeHtml(data.pejabatPengadaan.jabatan || "Pejabat Pengadaan Barang/Jasa")}<br/>${escapeHtml(data.opd.namaOpd)}<br/>${escapeHtml(data.opd.alamat)}<br/>di — Kota ${escapeHtml(kotaOpd)}${data.opd.kodePos ? " (" + escapeHtml(data.opd.kodePos) + ")" : ""}</p>
      <p class="ka-p">Dengan hormat,</p>
      <p class="ka-p">Menindaklanjuti undangan Nomor ${escapeHtml(data.dokumen.nomorUndangan)} tanggal ${escapeHtml(formatTanggalIndo(data.dokumen.tanggalUndangan))}, bersama ini kami sampaikan penawaran harga untuk paket pekerjaan berikut.</p>
      <table class="sppbj-table">
        <tr><td>Kode RUP</td><td>${escapeHtml(data.paket.kodeRup || "-")}</td></tr>
        <tr><td>Kegiatan</td><td>${escapeHtml(data.paket.kegiatan)}</td></tr>
        <tr><td>Sub Kegiatan</td><td>${escapeHtml(data.paket.subKegiatan)}</td></tr>
        <tr><td>Kode Rekening / Pekerjaan</td><td>${escapeHtml(data.paket.kodeRekening)} / ${escapeHtml(data.paket.namaPaket)}</td></tr>
        <tr><td>Nama Paket / Objek</td><td>${escapeHtml(data.paket.objekPekerjaan)}</td></tr>
        <tr><td>Tahun Anggaran / Sumber Dana</td><td>${escapeHtml(data.paket.tahunAnggaran)} / ${escapeHtml(data.paket.sumberDana)}</td></tr>
        <tr><td>Lokasi</td><td>${escapeHtml(data.paket.lokasi)}</td></tr>
        <tr><td>Nilai Penawaran</td><td><strong>${uangPenawaran(hasil.totalPenawaran)}</strong><br/><em>${escapeHtml(terbilangRupiah(hasil.totalPenawaran))}</em></td></tr>
      </table>
      <p class="ka-p">Penawaran ini kami sampaikan dengan ketentuan:</p>
      <ol class="sppbj-ol">
        <li>Masa berlaku penawaran ${escapeHtml(masa)} sejak tanggal surat ini.</li>
        <li>Jangka waktu pelaksanaan ${escapeHtml(String(data.dokumen.masaPelaksanaanHari))} hari kalender (${escapeHtml(terbilangCore(data.dokumen.masaPelaksanaanHari))} hari kalender).</li>
        <li>Pelaksanaan pekerjaan mematuhi ${escapeHtml(dasar)}.</li>
        <li>Data yang kami sampaikan adalah benar, dan kami bersedia menerima sanksi apabila pernyataan ini tidak benar.</li>
      </ol>
      <p class="ka-p">Lampiran surat ini:</p>
      <ol class="sppbj-ol">${lampiran}</ol>
      <div class="penawaran-close">
        <p class="ka-p">Demikian surat penawaran ini kami sampaikan untuk dapat dipergunakan sebagaimana mestinya.</p>
        ${ttdPenyedia(data)}
      </div>
    </section>
    <section class="penawaran-halaman penawaran-lampiran">
      ${kop2}
      <h3 class="penawaran-judul">LAMPIRAN SURAT PENAWARAN — DAFTAR KUANTITAS DAN HARGA (RAB)</h3>
      <p class="penawaran-sub">Nomor Surat Penawaran: ${escapeHtml(data.dokumen.nomorPenawaran || "-")}<br/>Tanggal: ${escapeHtml(formatTanggalIndo(data.dokumen.tanggalPenawaran))}</p>
      <table class="sppbj-table">
        <tr><td>Kegiatan</td><td>${escapeHtml(data.paket.kegiatan)}</td></tr>
        <tr><td>Sub Kegiatan</td><td>${escapeHtml(data.paket.subKegiatan)}</td></tr>
        <tr><td>Kode Rekening / Pekerjaan</td><td>${escapeHtml(data.paket.kodeRekening)} / ${escapeHtml(data.paket.namaPaket)}</td></tr>
        <tr><td>Uraian Paket</td><td>${escapeHtml(data.paket.objekPekerjaan)}</td></tr>
        <tr><td>Tahun Anggaran / Lokasi</td><td>${escapeHtml(data.paket.tahunAnggaran)} / ${escapeHtml(data.paket.lokasi)}</td></tr>
      </table>
      <table class="ka-table ka-table-rapat">
        <colgroup>
          <col style="width:6%" /><col style="width:46%" /><col style="width:8%" /><col style="width:10%" /><col style="width:15%" /><col style="width:15%" />
        </colgroup>
        <thead><tr><th>No</th><th>Uraian Pekerjaan</th><th>Vol</th><th>Satuan</th><th>Harga Satuan (Rp)</th><th>Jumlah Harga (Rp)</th></tr></thead>
        <tbody>
          ${rab}
          <tr><td colspan="5" class="r"><strong>Subtotal</strong></td><td class="r"><strong>${formatAngkaId(hasil.subtotalPenawaran, true)}</strong></td></tr>
          ${ppnRow}
          <tr><td colspan="5" class="r"><strong>Jumlah Total</strong></td><td class="r"><strong>${formatAngkaId(hasil.totalPenawaran, true)}</strong></td></tr>
          <tr><td colspan="6"><strong>Terbilang:</strong> ${escapeHtml(terbilangRupiah(hasil.totalPenawaran))}</td></tr>
        </tbody>
      </table>
      <p class="ka-note">${escapeHtml(catatanPajakPenawaran(data.dokumen.opsiPajak))}</p>
      <div class="penawaran-close">${ttdPenyedia(data)}</div>
    </section>
  </div>`;
}

function renderPenawaranToolbar(state) {
  const cfg = state.penawaran || defaultPenawaranConfig();
  const kop = cfg.kopPenyediaConfig || defaultPenawaranConfig().kopPenyediaConfig;
  const tinggi = tinggiKopPenawaran(kop);
  const marginAtas = 8;
  const lampiran = (cfg.daftarLampiranPenawaran || []).map((item, idx) => `<div class="grid grid-2"><input data-path="penawaran.daftarLampiranPenawaran.${idx}" value="${escapeHtml(item)}" /><button type="button" class="btn" data-penawaran-hapus="${idx}">Hapus</button></div>`).join("");
  return `<div class="card no-print ka-tools">
    <p class="muted">Nomor dan tanggal penawaran mengikuti Input Paket.</p>
    <div class="grid grid-4">
      <div class="field"><label>Nomor penawaran</label><input value="${escapeHtml(state.kontrak.nomor.penawaran || "")}" readonly /></div>
      <div class="field"><label>Tanggal penawaran</label><input type="date" value="${escapeHtml(state.kontrak.tanggal.penawaran || "")}" readonly /></div>
      <div class="field"><label>Lampiran</label><input data-path="penawaran.lampiranPenawaran" value="${escapeHtml(cfg.lampiranPenawaran || "")}" /></div>
      <div class="field"><label>Kota penawaran</label><input data-path="penawaran.kotaPenawaran" value="${escapeHtml(cfg.kotaPenawaran || "")}" /></div>
      <div class="field"><label>Masa berlaku (hari)</label><input data-path="penawaran.masaBerlakuPenawaranHari" type="number" value="${escapeHtml(cfg.masaBerlakuPenawaranHari)}" /></div>
      <div class="field"><label>Satuan masa berlaku</label><select data-path="penawaran.satuanMasaBerlakuPenawaran"><option value="HARI_KALENDER" ${satuanMasaPenawaran(cfg.satuanMasaBerlakuPenawaran) !== "HARI_KERJA" ? "selected" : ""}>Hari kalender</option><option value="HARI_KERJA" ${satuanMasaPenawaran(cfg.satuanMasaBerlakuPenawaran) === "HARI_KERJA" ? "selected" : ""}>Hari kerja</option></select></div>
      <div class="field"><label>Ukuran kertas</label><select data-path="penawaran.ukuranKertas"><option value="A4" ${cfg.ukuranKertas !== "F4" ? "selected" : ""}>A4</option><option value="F4" ${cfg.ukuranKertas === "F4" ? "selected" : ""}>F4 / Folio</option></select></div>
      <div class="field"><label>Font cetak</label><select data-path="penawaran.fontCetak">${["Times New Roman","Arial","Bookman Old Style"].map((f) => `<option ${cfg.fontCetak === f ? "selected" : ""}>${f}</option>`).join("")}</select></div>
    </div>
    <div class="field"><label>Tinggi ruang kop (mm)</label>
      <input data-path="penawaran.kopPenyediaConfig.tinggiRuangKopMm" type="number" min="0" max="80" value="${tinggi}" />
      <input data-path="penawaran.kopPenyediaConfig.tinggiRuangKopMm" type="range" min="0" max="80" value="${tinggi}" />
    </div>
    <div class="row-actions">
      <button type="button" class="btn" data-kop-preset="30">30 mm</button>
      <button type="button" class="btn" data-kop-preset="40">40 mm</button>
      <button type="button" class="btn" data-kop-preset="50">50 mm</button>
    </div>
    <p class="muted">Jarak dari tepi atas kertas ke awal teks: ${marginAtas + tinggi} mm (margin atas cetak ${marginAtas} mm + ruang kop ${tinggi} mm).</p>
    <label class="check-line"><input type="checkbox" data-path="penawaran.kopPenyediaConfig.ruangKopDiSemuaHalaman" ${kop.ruangKopDiSemuaHalaman !== false ? "checked" : ""}/> Terapkan ruang kop di halaman lampiran RAB</label>
    <label class="check-line"><input type="checkbox" data-path="penawaran.kopPenyediaConfig.tampilkanPanduanDiPreview" ${kop.tampilkanPanduanDiPreview !== false ? "checked" : ""}/> Tampilkan panduan ruang kop di layar</label>
    <div class="field"><label>Mode cetak kop</label><select data-path="penawaran.kopPenyediaConfig.modeCetakKop"><option value="KOSONG" ${kop.modeCetakKop !== "GAMBAR_UPLOAD" ? "selected" : ""}>Ruang kosong</option><option value="GAMBAR_UPLOAD" ${kop.modeCetakKop === "GAMBAR_UPLOAD" ? "selected" : ""}>Upload kop sendiri</option></select></div>
    <div class="field"><label>Unggah kop penyedia (PNG/JPG)</label><input id="kop-penyedia-file" type="file" accept="image/png,image/jpeg" /></div>
    <label class="check-line"><input type="checkbox" data-path="penawaran.tampilkanAreaMeterai" ${cfg.tampilkanAreaMeterai !== false ? "checked" : ""}/> Tampilkan panduan stempel dan meterai di layar</label>
    <label class="check-line"><input type="checkbox" data-path="penawaran.cetakPanduanMeterai" ${cfg.cetakPanduanMeterai ? "checked" : ""}/> Cetak garis bantu meterai</label>
    <label class="check-line"><input type="checkbox" data-path="penawaran.ujiMarginKop" ${cfg.ujiMarginKop ? "checked" : ""}/> Uji margin / garis batas cetak</label>
    <h3>Daftar lampiran</h3>
    ${lampiran}
    <button type="button" class="btn" id="btn-penawaran-lampiran">Tambah lampiran</button>
  </div>`;
}

function renderPenawaranGuardPanel(state) {
  const issues = guardPenawaran(state);
  return `<div class="card no-print ka-guard">
    <h3>Peringatan surat penawaran</h3>
    ${issues.length ? issues.map((it) => `<div class="issue ${it.level}"><strong>${escapeHtml(it.title)}</strong><div>${escapeHtml(it.detail)}</div></div>`).join("") : `<div class="issue ok"><strong>Tidak ada peringatan surat penawaran</strong></div>`}
  </div>`;
}

function applyPenawaranPrintPage(state) {
  const cfg = (state && state.penawaran) || {};
  let tag = document.getElementById("print-page-style");
  if (!tag) {
    tag = document.createElement("style");
    tag.id = "print-page-style";
    document.head.appendChild(tag);
  }
  const pageSize = cfg.ukuranKertas === "F4" ? "215mm 330mm" : "A4 portrait";
  tag.textContent = `@media print { @page { size: ${pageSize}; margin: 0.8cm 1.5cm 1.8cm 2cm; } }`;
}

function penawaranPaperClass(state) {
  const cfg = state.penawaran || {};
  return ("paper-ka " + (cfg.ukuranKertas === "F4" ? "paper-f4" : "paper-a4-doc")).trim();
}
