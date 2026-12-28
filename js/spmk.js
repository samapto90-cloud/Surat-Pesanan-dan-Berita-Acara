function defaultSpmkConfig() {
  return {
    nomorSpmk: "046.1/SPMK/NT/SEKR-DISDIK/V/2026",
    tanggalSpmk: "2026-05-18",
    skPengangkatanPaAtauPpk: {
      jenisSk: "KEPUTUSAN_WALI_KOTA",
      nomorSk: "200/900.1.3.6/XII/2025",
      tanggalSk: "2025-12-12",
      jabatanDalamSk: "PA_MERANGKAP_PPK"
    },
    skPptk: { nomorSk: "" },
    batasMulaiKerjaHari: 1,
    modeRedaksiIsiSpmk: "PASCA_KONTRAK",
    tampilkanRincianItemDiKetentuan: true,
    jabatanDirekturPenyedia: "Direktur",
    ukuranKertas: "A4",
    fontCetak: "Times New Roman"
  };
}

function rapikanNomorSpmk(nomor) {
  return String(nomor || "").trim().replace(/\s*\/\s*/g, "/");
}

function saranNomorSpmk(nomor) {
  return rapikanNomorSpmk(nomor).replace(/\.I\//g, ".1/");
}

function labelJenisSk(jenis) {
  return jenis === "KEPUTUSAN_KEPALA_DINAS" ? "Keputusan Kepala Dinas" : "Keputusan Wali Kota";
}

function labelJabatanSk(jabatan) {
  return jabatan === "PPK" ? "Pejabat Pembuat Komitmen" : "Pengguna Anggaran merangkap Pejabat Pembuat Komitmen";
}

function bangunDataSpmk(state, hasilKontrak) {
  const kontrak = hitungKontrakState(state);
  const dataKontrak = kontrak.data;
  const hasil = hasilKontrak || kontrak.hasil;
  const cfg = state.spmk || defaultSpmkConfig();
  const jenis = dataKontrak.dokumen.jenisKontrak === "SP" ? "SP" : "SPK";
  const nomorKontrak = jenis === "SP" ? dataKontrak.dokumen.nomorKontrakSp : dataKontrak.dokumen.nomorKontrakSpk;
  return {
    instansi: dataKontrak.instansi,
    ppk: dataKontrak.ppk,
    penyedia: {
      nama: dataKontrak.penyedia.nama,
      direktur: dataKontrak.penyedia.direktur,
      jabatanPenandatangan: cfg.jabatanDirekturPenyedia || dataKontrak.penyedia.jabatan || "Direktur",
      alamat: dataKontrak.penyedia.alamat,
      npwp: dataKontrak.penyedia.npwp
    },
    paket: dataKontrak.paket,
    items: hasil.rows || [],
    dokumen: {
      nomorSpmk: rapikanNomorSpmk(cfg.nomorSpmk || (state.kontrak && state.kontrak.nomor && state.kontrak.nomor.spmk) || ""),
      tanggalSpmk: cfg.tanggalSpmk || "2026-05-18",
      skPengangkatanPaAtauPpk: cfg.skPengangkatanPaAtauPpk || defaultSpmkConfig().skPengangkatanPaAtauPpk,
      skPptk: cfg.skPptk || { nomorSk: "" },
      batasMulaiKerjaHari: Number(cfg.batasMulaiKerjaHari) || 1,
      modeRedaksiIsiSpmk: cfg.modeRedaksiIsiSpmk === "MENUNGGU_TTD_KONTRAK" ? "MENUNGGU_TTD_KONTRAK" : "PASCA_KONTRAK",
      tampilkanRincianItemDiKetentuan: cfg.tampilkanRincianItemDiKetentuan !== false,
      ukuranKertas: cfg.ukuranKertas === "F4" ? "F4" : "A4",
      fontCetak: cfg.fontCetak || "Times New Roman",
      jenisKontrak: jenis,
      labelKontrak: jenis === "SP" ? "Surat Pesanan (SP)" : "Surat Perintah Kerja (SPK)",
      nomorKontrak,
      tanggalKontrak: dataKontrak.dokumen.tanggalKontrak,
      tahunAnggaran: dataKontrak.paket.tahunAnggaran
    },
    hasilKontrak: hasil,
    hariLiburNasional: dataKontrak.hariLiburNasional
  };
}

function sinkronkanSpmk(state) {
  if (!state.spmk || !state.kontrak) return;
  if (!state.kontrak.nomor) state.kontrak.nomor = {};
  if (!state.kontrak.tanggal) state.kontrak.tanggal = {};
  if (state.kontrak.nomor.spmk) state.spmk.nomorSpmk = rapikanNomorSpmk(state.kontrak.nomor.spmk);
  else state.spmk.nomorSpmk = rapikanNomorSpmk(state.spmk.nomorSpmk);
  if (state.spmk.nomorSpmk) state.kontrak.nomor.spmk = state.spmk.nomorSpmk;
  if (state.kontrak.tanggal.spmk) state.spmk.tanggalSpmk = state.kontrak.tanggal.spmk;
  else if (state.spmk.tanggalSpmk) state.kontrak.tanggal.spmk = state.spmk.tanggalSpmk;
  if (state.rekanan && state.rekanan.jabatan) state.spmk.jabatanDirekturPenyedia = state.rekanan.jabatan;
}

function guardSpmk(state) {
  const data = bangunDataSpmk(state);
  const html = renderSpmk(state);
  const issues = [];
  const paketKebersihan = /kebersihan/i.test(data.paket.namaPaket || "") || /kebersihan/i.test(data.paket.objekPekerjaan || "");
  const lama = [
    ["Kebersihan", !paketKebersihan && /Kebersihan/.test(html)],
    ["pemborong", /pemborong/i.test(html)],
    ["Walikota", /Walikota/.test(html)],
    ["Enambelas", /Enambelas/.test(html)],
    ["dumulai", /dumulai/i.test(html)],
    ["di angkat", /di angkat/i.test(html)],
    ["di perintahkan", /di perintahkan/i.test(html)],
    ["dilapangan", /dilapangan/i.test(html)]
  ];
  lama.forEach((row) => {
    if (row[1]) issues.push({ level: "error", title: "Sisa teks template lama", detail: "Ditemukan \"" + row[0] + "\" pada SPMK." + (row[0] === "Walikota" ? " Gunakan Wali Kota." : "") });
  });
  const tahunTtd = (html.match(/TAHUN ANGGARAN\s+(\d{4})/) || [])[1];
  if (tahunTtd && String(tahunTtd) !== String(data.dokumen.tahunAnggaran)) {
    issues.push({ level: "error", title: "Tahun anggaran tanda tangan tidak sesuai", detail: "Tanda tangan memuat " + tahunTtd + ", sedangkan tahun anggaran " + data.dokumen.tahunAnggaran + "." });
  }
  if (/\.I\//.test(data.dokumen.nomorSpmk)) {
    issues.push({ level: "warn", title: "Nomor SPMK memakai angka Romawi", detail: data.dokumen.nomorSpmk + " sebaiknya " + saranNomorSpmk(data.dokumen.nomorSpmk) });
  }
  const dasarSpk = data.dokumen.jenisKontrak === "SP" && /Surat Perintah Kerja|\/SPK\//.test(html);
  const dasarSp = data.dokumen.jenisKontrak === "SPK" && /Surat Pesanan \(SP\)|\/SP\/EP\//.test(html);
  if (dasarSpk || dasarSp || (data.dokumen.nomorKontrak && !html.includes(data.dokumen.nomorKontrak))) {
    issues.push({ level: "error", title: "Dasar kontrak tidak seragam", detail: "Label dan nomor " + data.dokumen.labelKontrak + " harus dipakai bersama, tanpa mencampur SPK dan SP." });
  }
  const spmkD = parseDateSafe(data.dokumen.tanggalSpmk);
  const kontrakD = parseDateSafe(data.dokumen.tanggalKontrak);
  const mulaiD = parseDateSafe(data.paket.tanggalMulaiKontrak);
  if (data.dokumen.modeRedaksiIsiSpmk === "MENUNGGU_TTD_KONTRAK" && spmkD && kontrakD && spmkD >= kontrakD) {
    issues.push({ level: "warn", title: "Redaksi menunggu tanda tangan kontrak", detail: "Tanggal SPMK tidak mendahului tanggal kontrak. Ganti ke PASCA_KONTRAK." });
  }
  const nip = String(data.ppk.nip || "").trim();
  const nipDocs = [];
  if (typeof renderHps === "function") nipDocs.push(renderHps(state));
  if (typeof renderSppbj === "function") nipDocs.push(renderSppbj(state));
  if (typeof renderKontrakCetak === "function") nipDocs.push(renderKontrakCetak(state));
  nipDocs.push(html);
  if (/19760820\s*200212\s*1\s*008/.test(nipDocs.join(" ")) || (nip && nipDocs.some((doc) => !String(doc).includes(nip)))) {
    issues.push({ level: "error", title: "NIP PPK tidak seragam", detail: "NIP PPK pada HPS, SPPBJ, SPK/SP, dan SPMK harus " + nip });
  }
  const direktur = String(data.penyedia.direktur || "").trim();
  if (!direktur || direktur === "0") {
    issues.push({ level: "error", title: "Nama direktur penyedia tidak sah", detail: "Nama direktur kosong atau tertulis 0." });
  }
  const skPpk = String((data.dokumen.skPengangkatanPaAtauPpk && data.dokumen.skPengangkatanPaAtauPpk.nomorSk) || "").trim();
  const skPptk = String((data.dokumen.skPptk && data.dokumen.skPptk.nomorSk) || "").trim();
  if (skPpk && skPptk && skPpk === skPptk) {
    issues.push({ level: "info", title: "Nomor SK PPK sama dengan SK PPTK", detail: "Periksa apakah SK Wali Kota dan SK Kepala Dinas memang bernomor sama." });
  }
  if (kontrakD && spmkD && kontrakD > spmkD) {
    issues.push({ level: "error", title: "SPMK mendahului kontrak", detail: formatTanggalIndo(data.dokumen.tanggalKontrak) + " setelah " + formatTanggalIndo(data.dokumen.tanggalSpmk) });
  }
  if (spmkD && mulaiD && spmkD > mulaiD) {
    issues.push({ level: "error", title: "SPMK setelah tanggal mulai kerja", detail: formatTanggalIndo(data.dokumen.tanggalSpmk) + " setelah " + formatTanggalIndo(data.paket.tanggalMulaiKontrak) });
  }
  if (typeof hariLiburAtauAkhirPekan === "function" && hariLiburAtauAkhirPekan(data.dokumen.tanggalSpmk, data.hariLiburNasional)) {
    issues.push({ level: "warn", title: "Tanggal SPMK jatuh pada hari libur atau akhir pekan", detail: hariIndo(data.dokumen.tanggalSpmk) + ", " + formatTanggalIndo(data.dokumen.tanggalSpmk) });
  }
  return issues;
}

function barisSpmk(label, value) {
  return `<div class="spmk-row"><div>${label}</div><div>:</div><div>${value}</div></div>`;
}

function renderSpmk(state) {
  const data = bangunDataSpmk(state);
  const hasil = data.hasilKontrak;
  const sk = data.dokumen.skPengangkatanPaAtauPpk;
  const kota = kotaDariPemda(data.instansi.pemda);
  const hariTeks = hasil.durasiInklusifHari + " (" + terbilangCore(hasil.durasiInklusifHari).toLowerCase() + ") hari kalender";
  const isi = data.dokumen.modeRedaksiIsiSpmk === "MENUNGGU_TTD_KONTRAK"
    ? "Penyedia diperintahkan segera memulai pekerjaan, sedangkan penandatanganan " + data.dokumen.labelKontrak + " masih menunggu."
    : "Penyedia diperintahkan segera memulai pekerjaan berdasarkan " + data.dokumen.labelKontrak + " yang telah ditandatangani.";
  const items = data.dokumen.tampilkanRincianItemDiKetentuan
    ? `<ul class="spmk-items">${data.items.map((row) => `<li>${escapeHtml(row.uraian)} — ${escapeHtml(String(row.volNegosiasi))} ${escapeHtml(row.satuan)}</li>`).join("")}</ul>`
    : "";
  return `<div class="spmk-doc" id="print-area-spmk" style="font-family:'${escapeHtml(data.dokumen.fontCetak)}', 'Times New Roman', serif">
    ${kopKoreksi(data)}
    <h3 class="ka-title">SURAT PERINTAH MULAI KERJA (SPMK)</h3>
    <p class="ka-nomor">Nomor: ${escapeHtml(data.dokumen.nomorSpmk)}</p>
    <div class="spmk-id">
      ${barisSpmk("Berasal dari", escapeHtml(labelJabatanSk(sk.jabatanDalamSk)) + " " + escapeHtml(data.instansi.namaOpd) + " Tahun Anggaran " + escapeHtml(data.dokumen.tahunAnggaran) + ", berdasarkan " + escapeHtml(labelJenisSk(sk.jenisSk)) + " Nomor " + escapeHtml(sk.nomorSk) + " tanggal " + escapeHtml(formatTanggalIndo(sk.tanggalSk)))}
      ${barisSpmk("Nama / NIP", escapeHtml(data.ppk.nama) + " / " + escapeHtml(data.ppk.nip))}
      ${barisSpmk("Diberikan kepada", escapeHtml(data.penyedia.nama) + "<br/>NPWP " + escapeHtml(data.penyedia.npwp || "-"))}
      ${barisSpmk("Diwakili oleh / Alamat", escapeHtml(data.penyedia.direktur) + ", " + escapeHtml(data.penyedia.jabatanPenandatangan) + "<br/>" + escapeHtml(data.penyedia.alamat))}
      ${barisSpmk("Untuk melaksanakan Pekerjaan", escapeHtml(data.paket.kodeRekening) + "<br/>" + escapeHtml(data.paket.namaPaket) + "<br/>" + escapeHtml(data.paket.objekPekerjaan) + "<br/>Kode RUP " + escapeHtml(data.paket.kodeRup || "-"))}
      ${barisSpmk("Dasar", escapeHtml(data.dokumen.labelKontrak) + " Nomor " + escapeHtml(data.dokumen.nomorKontrak) + " tanggal " + escapeHtml(formatTanggalIndo(data.dokumen.tanggalKontrak)))}
      ${barisSpmk("Isi Perintah", escapeHtml(isi))}
      ${barisSpmk("Nilai Pekerjaan", "<strong>Rp" + formatAngkaId(hasil.nilaiKontrakBruto, true) + "</strong><br/><em>" + escapeHtml(terbilangRupiah(hasil.nilaiKontrakBruto)) + "</em>")}
      ${barisSpmk("Waktu Pelaksanaan", escapeHtml(hariTeks) + "<br/>" + escapeHtml(formatTanggalIndo(data.paket.tanggalMulaiKontrak)) + " s.d. " + escapeHtml(formatTanggalIndo(data.paket.tanggalSelesaiKontrak)))}
    </div>
    <div class="spmk-ketentuan">
      <strong>Ketentuan</strong>
      <ol>
        <li>Pekerjaan dimulai pada ${escapeHtml(formatTanggalIndo(data.paket.tanggalMulaiKontrak))} dan paling lambat ${escapeHtml(String(data.dokumen.batasMulaiKerjaHari))} hari kalender setelah SPMK ini diterbitkan.</li>
        <li>Jenis dan lingkup pekerjaan adalah ${escapeHtml(data.paket.objekPekerjaan)}.${items}</li>
        <li>Penyedia wajib mematuhi spesifikasi teknis atau KAK, menyerahkan hasil pekerjaan melalui BAST, dan keterlambatan dikenakan denda 1/1000 = Rp${formatAngkaId(hasil.dendaPerHari, true)} per hari berdasarkan ${escapeHtml(data.dokumen.labelKontrak)}.</li>
        <li>Pelanggaran ketentuan ini dapat dikenai sanksi pencabutan SPMK atau pemutusan kontrak sesuai peraturan perundang-undangan.</li>
      </ol>
    </div>
    <p class="spmk-tutup">Demikian SPMK ini dibuat untuk dilaksanakan dengan penuh tanggung jawab.</p>
    <div class="spmk-ttd">
      <div>
        <div>DISETUJUI UNTUK DILAKSANAKAN</div>
        <div>${escapeHtml(data.penyedia.nama)}</div>
        <div class="spmk-space"></div>
        <div class="spmk-nama">${escapeHtml(data.penyedia.direktur)}</div>
        <div>${escapeHtml(data.penyedia.jabatanPenandatangan)}</div>
      </div>
      <div>
        <div>${escapeHtml(kota)}, ${escapeHtml(formatTanggalIndo(data.dokumen.tanggalSpmk))}</div>
        <div>PEJABAT PEMBUAT KOMITMEN</div>
        <div>${escapeHtml(data.instansi.namaOpd)}</div>
        <div>TAHUN ANGGARAN ${escapeHtml(data.dokumen.tahunAnggaran)}</div>
        <div class="spmk-space"></div>
        <div class="spmk-nama">${escapeHtml(data.ppk.nama)}</div>
        <div>NIP. ${escapeHtml(data.ppk.nip || "-")}</div>
      </div>
    </div>
  </div>`;
}

function renderSpmkToolbar(state) {
  const cfg = state.spmk || defaultSpmkConfig();
  const sk = cfg.skPengangkatanPaAtauPpk || defaultSpmkConfig().skPengangkatanPaAtauPpk;
  const roman = /\.I\//.test(cfg.nomorSpmk || "");
  return `<div class="card no-print ka-tools">
    <p class="muted">Nomor, tanggal, dan jabatan direktur mengikuti Input Paket.</p>
    <div class="grid grid-4">
      <div class="field"><label>Nomor SPMK</label><input value="${escapeHtml(cfg.nomorSpmk || "")}" readonly /></div>
      <div class="field"><label>Tanggal SPMK</label><input type="date" value="${escapeHtml(cfg.tanggalSpmk || "")}" readonly /></div>
      <div class="field"><label>Jenis SK</label><select data-path="spmk.skPengangkatanPaAtauPpk.jenisSk"><option value="KEPUTUSAN_WALI_KOTA" ${sk.jenisSk !== "KEPUTUSAN_KEPALA_DINAS" ? "selected" : ""}>Keputusan Wali Kota</option><option value="KEPUTUSAN_KEPALA_DINAS" ${sk.jenisSk === "KEPUTUSAN_KEPALA_DINAS" ? "selected" : ""}>Keputusan Kepala Dinas</option></select></div>
      <div class="field"><label>Nomor SK</label><input data-path="spmk.skPengangkatanPaAtauPpk.nomorSk" value="${escapeHtml(sk.nomorSk || "")}" /></div>
      <div class="field"><label>Tanggal SK</label><input data-path="spmk.skPengangkatanPaAtauPpk.tanggalSk" type="date" value="${escapeHtml(sk.tanggalSk || "")}" /></div>
      <div class="field"><label>Jabatan dalam SK</label><select data-path="spmk.skPengangkatanPaAtauPpk.jabatanDalamSk"><option value="PA_MERANGKAP_PPK" ${sk.jabatanDalamSk !== "PPK" ? "selected" : ""}>PA merangkap PPK</option><option value="PPK" ${sk.jabatanDalamSk === "PPK" ? "selected" : ""}>PPK</option></select></div>
      <div class="field"><label>Nomor SK PPTK</label><input data-path="spmk.skPptk.nomorSk" value="${escapeHtml((cfg.skPptk && cfg.skPptk.nomorSk) || "")}" /></div>
      <div class="field"><label>Batas mulai kerja (hari)</label><input data-path="spmk.batasMulaiKerjaHari" type="number" value="${escapeHtml(cfg.batasMulaiKerjaHari)}" /></div>
      <div class="field"><label>Redaksi isi</label><select data-path="spmk.modeRedaksiIsiSpmk"><option value="PASCA_KONTRAK" ${cfg.modeRedaksiIsiSpmk !== "MENUNGGU_TTD_KONTRAK" ? "selected" : ""}>Pasca kontrak</option><option value="MENUNGGU_TTD_KONTRAK" ${cfg.modeRedaksiIsiSpmk === "MENUNGGU_TTD_KONTRAK" ? "selected" : ""}>Menunggu tanda tangan kontrak</option></select></div>
      <div class="field"><label>Jabatan direktur</label><input value="${escapeHtml(cfg.jabatanDirekturPenyedia || "Direktur")}" readonly /></div>
      <div class="field"><label>Ukuran kertas</label><select data-path="spmk.ukuranKertas"><option value="A4" ${cfg.ukuranKertas !== "F4" ? "selected" : ""}>A4</option><option value="F4" ${cfg.ukuranKertas === "F4" ? "selected" : ""}>F4 / Folio</option></select></div>
    </div>
    <label class="check-line"><input type="checkbox" data-path="spmk.tampilkanRincianItemDiKetentuan" ${cfg.tampilkanRincianItemDiKetentuan !== false ? "checked" : ""}/> Tampilkan rincian item pada ketentuan</label>
    ${roman ? `<div class="row-actions"><button type="button" class="btn" id="btn-spmk-perbaiki-nomor">Perbaiki nomor SPMK ke ${escapeHtml(saranNomorSpmk(cfg.nomorSpmk))}</button></div>` : ""}
  </div>`;
}

function renderSpmkGuardPanel(state) {
  const issues = guardSpmk(state);
  return `<div class="card no-print ka-guard">
    <h3>Peringatan SPMK</h3>
    ${issues.length ? issues.map((it) => `<div class="issue ${it.level}"><strong>${escapeHtml(it.title)}</strong><div>${escapeHtml(it.detail)}</div></div>`).join("") : `<div class="issue ok"><strong>Tidak ada peringatan SPMK</strong></div>`}
  </div>`;
}

function applySpmkPrintPage(state) {
  const cfg = (state && state.spmk) || {};
  let tag = document.getElementById("print-page-style");
  if (!tag) {
    tag = document.createElement("style");
    tag.id = "print-page-style";
    document.head.appendChild(tag);
  }
  const pageSize = cfg.ukuranKertas === "F4" ? "215mm 330mm" : "A4 portrait";
  tag.textContent = `@media print { @page { size: ${pageSize}; margin: 1cm 1.1cm 1.1cm 1.3cm; } }`;
}

function spmkPaperClass(state) {
  const cfg = state.spmk || {};
  return ("paper-ka " + (cfg.ukuranKertas === "F4" ? "paper-f4" : "paper-a4-doc")).trim();
}
