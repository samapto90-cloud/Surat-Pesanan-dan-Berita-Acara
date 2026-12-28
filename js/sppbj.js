function rapikanTeksSppbj(value) {
  return String(value || "")
    .replace(/Harga Publish/gi, "")
    .replace(/Negoisasi/gi, "Negosiasi")
    .replace(/Pekerjaaan/gi, "Pekerjaan")
    .replace(/Surat Perjanjian Kerja/gi, "Surat Perintah Kerja (SPK)")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function kodeRupBersih(value) {
  return String(value || "").replace(/[\s\t]+/g, "");
}

function kotaPenyedia(alamat, pemda) {
  const match = String(alamat || "").match(/Kota\s+([A-Za-zÀ-ÿ]+)/i);
  if (match) return match[1].replace(/\b\w/g, (ch) => ch.toUpperCase());
  return kotaDariPemda(pemda);
}

function nipAngka(value) {
  return String(value || "").replace(/\s+/g, "");
}

function nipDariDokumen(html) {
  const found = [];
  const re = /NIP\.\s*([0-9][0-9 ]{8,})/g;
  let match;
  while ((match = re.exec(String(html || "")))) found.push(nipAngka(match[1]));
  return found;
}

function buildSppbjData(state) {
  const koreksi = buildKoreksiData(state);
  const k = state.kontrak || {};
  const cfg = state.sppbj || defaultSppbjConfig();
  const r = state.rekanan || {};
  return {
    instansi: koreksi.instansi,
    nilaiPagu: Number(koreksi.paket.nilaiPagu) || 0,
    ppk: koreksi.ppk,
    dokumen: {
      nomorSppbj: (k.nomor && k.nomor.sppbj) || "",
      tanggalSppbj: (k.tanggal && k.tanggal.sppbj) || "",
      lampiranSppbj: cfg.lampiranSppbj || "1 (satu) berkas",
      nomorBahp: cfg.nomorBahp || "",
      tanggalBahp: cfg.tanggalBahp || "",
      batasTtdSpk: cfg.batasTtdSpk || "",
      tempatTtdSpk: cfg.tempatTtdSpk || "",
      jabatanPenandatanganSppbj: cfg.jabatanPenandatanganSppbj === "PA_MERANGKAP_PPK" ? "PA_MERANGKAP_PPK" : "PPK",
      wajibJaminanPelaksanaan: Boolean(cfg.wajibJaminanPelaksanaan),
      persenJaminanPelaksanaan: Number(cfg.persenJaminanPelaksanaan) || 0,
      masaBerlakuJaminanHari: cfg.masaBerlakuJaminanHari === "" || cfg.masaBerlakuJaminanHari == null ? "" : Number(cfg.masaBerlakuJaminanHari) || "",
      jaminanDari80PersenHps: Boolean(cfg.jaminanDari80PersenHps),
      dasarHukumSppbj: cfg.dasarHukumSppbj || "",
      tembusanSppbj: Array.isArray(cfg.tembusanSppbj) ? cfg.tembusanSppbj.slice() : [],
      ukuranKertas: cfg.ukuranKertas === "F4" ? "F4" : "A4",
      fontCetak: cfg.fontCetak || "Times New Roman",
      nomorPenawaran: (k.nomor && k.nomor.penawaran) || "",
      tanggalPenawaran: (k.tanggal && k.tanggal.penawaran) || "",
      nomorBaKoreksi: (k.nomor && k.nomor.koreksi) || "",
      tanggalBaKoreksi: (k.tanggal && k.tanggal.koreksi) || "",
      nomorBaEvaluasi: (k.nomor && k.nomor.evaluasi) || "",
      tanggalBaEvaluasi: (k.tanggal && k.tanggal.evaluasi) || "",
      nomorBaNegosiasi: (k.nomor && k.nomor.negosiasi) || "",
      tanggalBaNegosiasi: (k.tanggal && k.tanggal.negosiasi) || "",
      nomorSpk: (k.nomor && k.nomor.spk) || "",
      tanggalSpk: (k.tanggal && k.tanggal.spk) || "",
      mode: k.mode || "SPK"
    },
    paket: {
      kodeRup: kodeRupBersih(state.anggaran && state.anggaran.kodeRup),
      kegiatan: koreksi.paket.kegiatan,
      subKegiatan: koreksi.paket.subKegiatan,
      kodeRekening: koreksi.paket.kodeRekening,
      namaPaket: koreksi.paket.namaPaket,
      objekPekerjaan: koreksi.paket.objekPekerjaan,
      metodePengadaan: koreksi.dokumen.metodePengadaan,
      tahunAnggaran: koreksi.paket.tahunAnggaran,
      sumberDana: koreksi.paket.sumberDana,
      lokasi: koreksi.paket.lokasi,
      masaPelaksanaanHari: Number(k.masaPelaksanaanHari) || 0
    },
    penyedia: {
      nama: r.nama || "",
      alamat: r.alamat || "",
      npwp: r.npwp || "",
      jabatan: r.jabatan || "Direktur",
      kota: kotaPenyedia(r.alamat, koreksi.instansi.pemda)
    },
    hariLiburNasional: koreksi.hariLiburNasional
  };
}

function bangunDataSppbj(data, hasilKoreksi, hasilEvaluasi, hasilNegosiasi) {
  const nilaiPagu = Number(data.nilaiPagu) || 0;
  const nilaiHps = hasilKoreksi ? Number(hasilKoreksi.totalHps) || 0 : 0;
  const nilaiPenawaranTerkoreksi = hasilKoreksi ? Number(hasilKoreksi.totalKoreksi) || 0 : 0;
  const nilaiPenunjukan = hasilNegosiasi ? Number(hasilNegosiasi.totalNegosiasi) || 0 : 0;
  const efisiensiDariHps = nilaiHps - nilaiPenunjukan;
  const rasioTerhadapHps = nilaiHps > 0 ? (nilaiPenunjukan / nilaiHps) * 100 : 0;
  const persenEfisiensi = nilaiHps > 0 ? (efisiensiDariHps / nilaiHps) * 100 : 0;
  const wajib = Boolean(data.dokumen && data.dokumen.wajibJaminanPelaksanaan);
  const persen = Number(data.dokumen && data.dokumen.persenJaminanPelaksanaan) || 0;
  const pakai80 = Boolean(data.dokumen && data.dokumen.jaminanDari80PersenHps);
  const dasarJaminan = pakai80 && nilaiHps > 0 && nilaiPenunjukan < nilaiHps * 0.8 ? Math.round(nilaiHps * 0.8) : nilaiPenunjukan;
  const nilaiJaminanPelaksanaan = wajib ? Math.round((dasarJaminan * persen) / 100) : 0;
  const tembusanTampil = (data.dokumen.tembusanSppbj || []).filter((item) => {
    if (data.dokumen.jabatanPenandatanganSppbj !== "PA_MERANGKAP_PPK") return true;
    return !/pengguna anggaran/i.test(item);
  });
  return {
    nilaiPagu,
    nilaiHps,
    nilaiPenawaranTerkoreksi,
    nilaiPenunjukan,
    efisiensiDariHps,
    rasioTerhadapHps,
    persenEfisiensi,
    nilaiJaminanPelaksanaan,
    dasarJaminan,
    jaminanTeks: wajib ? ("Rp" + formatAngkaId(nilaiJaminanPelaksanaan, true)) : "tidak dipersyaratkan",
    nomorSppbj: data.dokumen.nomorSppbj,
    tanggalSppbj: data.dokumen.tanggalSppbj,
    kesimpulanEvaluasi: hasilEvaluasi ? hasilEvaluasi.kesimpulanAkhir : "",
    statusNegosiasi: hasilNegosiasi ? hasilNegosiasi.status : "",
    layakTerbit: (!hasilEvaluasi || hasilEvaluasi.kesimpulanAkhir === "LULUS") && (!hasilNegosiasi || hasilNegosiasi.status === "SEPAKAT"),
    tembusanTampil
  };
}

function hasilHuluSppbj(state) {
  const koreksi = hitungKoreksiAritmatik(buildKoreksiData(state));
  if (!state.kontrak || state.kontrak.mode !== "SPK") {
    const tot = calcTotals(state);
    return {
      koreksi: { totalHps: tot.hps, totalKoreksi: tot.penawaran },
      evaluasi: { kesimpulanAkhir: "LULUS" },
      negosiasi: { totalNegosiasi: tot.totalKontrak, status: "SEPAKAT" }
    };
  }
  const evaluasi = hitungEvaluasi(buildEvaluasiData(state), koreksi);
  const negoData = buildNegosiasiData(state);
  const negosiasi = hitungNegosiasi(negoData, koreksi);
  return { koreksi, evaluasi, negosiasi };
}

function hitungSppbjState(state) {
  const data = buildSppbjData(state);
  const hulu = hasilHuluSppbj(state);
  return { data, hasil: bangunDataSppbj(data, hulu.koreksi, hulu.evaluasi, hulu.negosiasi), hulu };
}

function cekHariKerja(issues, tanggal, label, libur) {
  const d = parseDateSafe(tanggal);
  if (!d) return;
  if (d.getDay() === 0 || d.getDay() === 6) {
    issues.push({ level: "error", title: label + " jatuh pada akhir pekan", detail: `${hariIndo(tanggal)}, ${formatTanggalIndo(tanggal)}` });
  }
  const row = (libur || []).find((item) => item.tanggal === tanggal);
  if (row) issues.push({ level: "error", title: label + " jatuh pada hari libur nasional", detail: `${formatTanggalIndo(tanggal)} — ${row.nama || "Libur nasional"}` });
}

function guardSppbj(state) {
  const packed = hitungSppbjState(state);
  const data = packed.data;
  const hasil = packed.hasil;
  const issues = [];
  if (data.dokumen.mode === "SPK" && packed.hulu.evaluasi.kesimpulanAkhir !== "LULUS") {
    issues.push({ level: "error", title: "SPPBJ belum boleh diterbitkan", detail: "Penyedia belum lulus evaluasi penawaran." });
  }
  if (data.dokumen.mode === "SPK" && packed.hulu.negosiasi.status !== "SEPAKAT") {
    issues.push({ level: "error", title: "SPPBJ belum boleh diterbitkan", detail: "Negosiasi belum berstatus SEPAKAT." });
  }
  const nipPpk = nipAngka(data.ppk.nip);
  const docs = [
    ["HPS", renderKontrakDoc(state, "hps")],
    ["SPPBJ", renderSppbj(state)],
    [data.dokumen.mode === "SP" ? "SP" : "SPK", renderKontrakDoc(state, "sp")],
    ["SPMK", renderKontrakDoc(state, "spmk")]
  ];
  docs.forEach(([label, html]) => {
    nipDariDokumen(html).forEach((nip) => {
      if (nipPpk && nip && nip !== nipPpk) {
        issues.push({ level: "error", title: "NIP PPK tidak konsisten", detail: `${label} memakai NIP ${nip}, sedangkan master PPK ${data.ppk.nip}.` });
      }
    });
  });
  cekHariKerja(issues, data.dokumen.tanggalBahp, "Tanggal BAHP", data.hariLiburNasional);
  cekHariKerja(issues, data.dokumen.tanggalSppbj, "Tanggal SPPBJ", data.hariLiburNasional);
  const negoD = parseDateSafe(data.dokumen.tanggalBaNegosiasi);
  const bahpD = parseDateSafe(data.dokumen.tanggalBahp);
  const sppbjD = parseDateSafe(data.dokumen.tanggalSppbj);
  const batasD = parseDateSafe(data.dokumen.batasTtdSpk);
  if (data.dokumen.mode === "SPK" && negoD && bahpD && negoD > bahpD) issues.push({ level: "error", title: "Tanggal BAHP mendahului negosiasi", detail: `${formatTanggalIndo(data.dokumen.tanggalBaNegosiasi)} setelah ${formatTanggalIndo(data.dokumen.tanggalBahp)}` });
  if (bahpD && sppbjD && bahpD > sppbjD) issues.push({ level: "error", title: "Tanggal SPPBJ mendahului BAHP", detail: `${formatTanggalIndo(data.dokumen.tanggalBahp)} setelah ${formatTanggalIndo(data.dokumen.tanggalSppbj)}` });
  if (sppbjD && batasD && sppbjD > batasD) issues.push({ level: "error", title: "Batas tanda tangan SPK mendahului SPPBJ", detail: `${formatTanggalIndo(data.dokumen.tanggalSppbj)} setelah ${formatTanggalIndo(data.dokumen.batasTtdSpk)}` });
  if (data.dokumen.tanggalSppbj && data.dokumen.tanggalSppbj === data.dokumen.tanggalSpk) {
    issues.push({ level: "warn", title: "SPPBJ dan SPK bertanggal sama", detail: "Saran tata naskah: SPPBJ idealnya terbit minimal 1 hari kerja sebelum tanggal penandatanganan SPK." });
  }
  if (!String(data.dokumen.nomorBahp || "").trim()) {
    issues.push({ level: "warn", title: "Nomor BAHP masih kosong", detail: "Isi nomor Berita Acara Hasil Pengadaan Langsung bila register sudah terbit." });
  }
  const blob = [
    data.dokumen.nomorSppbj, data.dokumen.lampiranSppbj, data.dokumen.dasarHukumSppbj, data.dokumen.tempatTtdSpk,
    data.paket.namaPaket, data.paket.objekPekerjaan, ...(data.dokumen.tembusanSppbj || [])
  ].join(" ");
  if (/Harga Publish/i.test(blob)) issues.push({ level: "warn", title: "Label Harga Publish tidak dipakai", detail: "Nilai pada SPPBJ memakai harga hasil negosiasi, bukan Harga Publish." });
  if (/Negoisasi/i.test(blob)) issues.push({ level: "warn", title: "Ejaan Negosiasi perlu diperbaiki", detail: "Tulisan Negoisasi dinormalkan menjadi Negosiasi." });
  if (/Pekerjaaan/i.test(blob)) issues.push({ level: "warn", title: "Ejaan Pekerjaan perlu diperbaiki", detail: "Tulisan Pekerjaaan dinormalkan menjadi Pekerjaan." });
  if (/Surat Perjanjian Kerja/i.test(blob)) issues.push({ level: "warn", title: "Istilah kontrak perlu diseragamkan", detail: "Gunakan Surat Perintah Kerja (SPK), bukan Surat Perjanjian Kerja." });
  if (hasil.nilaiPenunjukan > hasil.nilaiHps) issues.push({ level: "error", title: "Nilai penunjukan melebihi HPS", detail: `${formatRupiah(hasil.nilaiPenunjukan)} > ${formatRupiah(hasil.nilaiHps)}` });
  if (hasil.nilaiPenunjukan > hasil.nilaiPagu) issues.push({ level: "error", title: "Nilai penunjukan melebihi pagu", detail: `${formatRupiah(hasil.nilaiPenunjukan)} > ${formatRupiah(hasil.nilaiPagu)}` });
  if (data.dokumen.jabatanPenandatanganSppbj === "PA_MERANGKAP_PPK" && (data.dokumen.tembusanSppbj || []).some((item) => /pengguna anggaran/i.test(item))) {
    issues.push({ level: "warn", title: "Tembusan Pengguna Anggaran tidak diperlukan", detail: "Penandatangan merangkap Pengguna Anggaran, jadi tembusan Pengguna Anggaran disembunyikan dari surat." });
  }
  return issues;
}

function sppbjTidakLayak(state) {
  if (!state || !state.kontrak || state.kontrak.mode !== "SPK") return false;
  const packed = hitungSppbjState(state);
  return packed.hulu.evaluasi.kesimpulanAkhir !== "LULUS" || packed.hulu.negosiasi.status !== "SEPAKAT";
}

function barisSppbj(label, value) {
  return `<tr><td>${label}</td><td>${value}</td></tr>`;
}

function uangSppbj(nilai) {
  return "Rp" + formatAngkaId(nilai, true);
}

function nilaiDanTerbilang(nilai) {
  return `<strong>${uangSppbj(nilai)}</strong><br/><em>${escapeHtml(terbilangRupiah(nilai))}</em>`;
}

function renderSppbj(state) {
  const packed = hitungSppbjState(state);
  const data = packed.data;
  const hasil = packed.hasil;
  const kota = kotaDariPemda(data.instansi.pemda);
  const masa = data.paket.masaPelaksanaanHari;
  const jabatanTtd = data.dokumen.jabatanPenandatanganSppbj === "PA_MERANGKAP_PPK"
    ? "Pengguna Anggaran / Pejabat Pembuat Komitmen"
    : "Pejabat Pembuat Komitmen";
  const jaminanKalimat = data.dokumen.wajibJaminanPelaksanaan
    ? `Menyerahkan Jaminan Pelaksanaan sebesar ${escapeHtml(hasil.jaminanTeks)} (${escapeHtml(terbilangRupiah(hasil.nilaiJaminanPelaksanaan))})${data.dokumen.masaBerlakuJaminanHari ? ", berlaku " + escapeHtml(String(data.dokumen.masaBerlakuJaminanHari)) + " hari" : ""}`
    : "Jaminan Pelaksanaan tidak dipersyaratkan";
  const bahp = data.dokumen.nomorBahp
    ? `Berita Acara Hasil Pengadaan Langsung Nomor ${escapeHtml(data.dokumen.nomorBahp)} tanggal ${escapeHtml(formatTanggalIndo(data.dokumen.tanggalBahp))}`
    : `Berita Acara Hasil Pengadaan Langsung tanggal ${escapeHtml(formatTanggalIndo(data.dokumen.tanggalBahp))}`;
  const rujukan = data.dokumen.mode === "SPK"
    ? `surat penawaran Nomor ${escapeHtml(data.dokumen.nomorPenawaran)} tanggal ${escapeHtml(formatTanggalIndo(data.dokumen.tanggalPenawaran))}, Berita Acara Koreksi Aritmatik Nomor ${escapeHtml(data.dokumen.nomorBaKoreksi)} tanggal ${escapeHtml(formatTanggalIndo(data.dokumen.tanggalBaKoreksi))}, Berita Acara Evaluasi Penawaran Nomor ${escapeHtml(data.dokumen.nomorBaEvaluasi)} tanggal ${escapeHtml(formatTanggalIndo(data.dokumen.tanggalBaEvaluasi))}, Berita Acara Klarifikasi dan Negosiasi Nomor ${escapeHtml(data.dokumen.nomorBaNegosiasi)} tanggal ${escapeHtml(formatTanggalIndo(data.dokumen.tanggalBaNegosiasi))}, dan ${bahp}`
    : `surat penawaran Nomor ${escapeHtml(data.dokumen.nomorPenawaran || "-")} tanggal ${escapeHtml(formatTanggalIndo(data.dokumen.tanggalPenawaran))}`;
  const tembusan = hasil.tembusanTampil.map((item, idx) => `<li>${escapeHtml(rapikanTeksSppbj(item))}</li>`).join("");
  return `<div class="ka-doc sppbj-doc" id="print-area-sppbj" style="font-family:'${escapeHtml(data.dokumen.fontCetak)}', 'Times New Roman', serif">
    ${kopKoreksi(data)}
    <div class="sppbj-head">
      <div class="sppbj-meta">
        <div>Nomor</div><div>:</div><div>${escapeHtml(data.dokumen.nomorSppbj || "-")}</div>
        <div>Lampiran</div><div>:</div><div>${escapeHtml(data.dokumen.lampiranSppbj || "-")}</div>
        <div>Perihal</div><div>:</div><div>Penunjukan Penyedia Barang/Jasa</div>
      </div>
      <div class="sppbj-date">${escapeHtml(kota)}, ${escapeHtml(formatTanggalIndo(data.dokumen.tanggalSppbj))}</div>
    </div>
    <p class="ka-p">Kepada Yth.<br/>${escapeHtml(data.penyedia.jabatan)} ${escapeHtml(data.penyedia.nama)}<br/>${escapeHtml(data.penyedia.alamat)}<br/>di —<br/>Kota ${escapeHtml(data.penyedia.kota)}</p>
    <p class="ka-p">Dengan hormat,</p>
    <p class="ka-p">Berdasarkan ${rujukan}, dengan ini kami menunjuk Saudara sebagai penyedia untuk paket pekerjaan berikut.</p>
    <table class="sppbj-table">
      ${barisSppbj("Kode RUP", escapeHtml(data.paket.kodeRup || "-"))}
      ${barisSppbj("Kegiatan", escapeHtml(rapikanTeksSppbj(data.paket.kegiatan)))}
      ${barisSppbj("Sub Kegiatan", escapeHtml(rapikanTeksSppbj(data.paket.subKegiatan)))}
      ${barisSppbj("Kode Rekening / Pekerjaan", escapeHtml(data.paket.kodeRekening) + " / " + escapeHtml(rapikanTeksSppbj(data.paket.namaPaket)))}
      ${barisSppbj("Uraian Paket", escapeHtml(rapikanTeksSppbj(data.paket.objekPekerjaan)))}
      ${barisSppbj("Metode Pengadaan", escapeHtml(data.paket.metodePengadaan))}
      ${barisSppbj("Tahun Anggaran / Sumber Dana", escapeHtml(data.paket.tahunAnggaran) + " / " + escapeHtml(data.paket.sumberDana))}
      ${barisSppbj("Lokasi", escapeHtml(data.paket.lokasi))}
      ${barisSppbj("Jangka Waktu Pelaksanaan", escapeHtml(String(masa)) + " hari kalender (" + escapeHtml(terbilangCore(masa)) + " hari kalender)")}
      ${barisSppbj("Nilai Pagu Anggaran", nilaiDanTerbilang(hasil.nilaiPagu))}
      ${barisSppbj("Nilai Total HPS", nilaiDanTerbilang(hasil.nilaiHps))}
      ${barisSppbj("Harga Penawaran Terkoreksi", nilaiDanTerbilang(hasil.nilaiPenawaranTerkoreksi))}
      ${barisSppbj("Harga Hasil Negosiasi (Nilai Penunjukan)", nilaiDanTerbilang(hasil.nilaiPenunjukan))}
    </table>
    <p class="ka-p">Dengan ini ${escapeHtml(data.penyedia.nama)}, NPWP ${escapeHtml(data.penyedia.npwp || "-")}, ditunjuk sebagai penyedia dengan nilai penunjukan ${uangSppbj(hasil.nilaiPenunjukan)} (${escapeHtml(terbilangRupiah(hasil.nilaiPenunjukan))}), yaitu ${formatPersenId(hasil.rasioTerhadapHps)}% dari HPS, dengan efisiensi ${uangSppbj(hasil.efisiensiDariHps)} atau ${formatPersenId(hasil.persenEfisiensi)}%.</p>
    <p class="ka-p">Selanjutnya Saudara diminta untuk:</p>
    <ol class="sppbj-ol">
      <li>Menandatangani Surat Perintah Kerja (SPK) paling lambat ${escapeHtml(formatTanggalIndo(data.dokumen.batasTtdSpk))} di ${escapeHtml(data.dokumen.tempatTtdSpk)}.</li>
      <li>${jaminanKalimat}.</li>
      <li>Memenuhi kewajiban perpajakan serta spesifikasi teknis dan Kerangka Acuan Kerja.</li>
      <li>Menerima sanksi sesuai ${escapeHtml(rapikanTeksSppbj(data.dokumen.dasarHukumSppbj))} apabila tidak memenuhi ketentuan penunjukan ini.</li>
    </ol>
    <div class="sppbj-close">
      <p class="ka-p">Demikian surat penunjukan ini dibuat untuk dilaksanakan sebagaimana mestinya.</p>
      <div class="sppbj-signrow">
        <div class="sppbj-tembusan">
          <div>Tembusan disampaikan kepada Yth.:</div>
          <ol>${tembusan || "<li>-</li>"}</ol>
        </div>
        <div class="ka-ttd">
          <div class="ka-ttd-col">
            <div>${escapeHtml(jabatanTtd)}</div>
            <div>${escapeHtml(data.instansi.namaOpd)}</div>
            <div>Tahun Anggaran ${escapeHtml(data.paket.tahunAnggaran)}</div>
            <div class="ka-ttd-space"></div>
            <div class="ka-ttd-nama">${escapeHtml(data.ppk.nama)}</div>
            <div>NIP. ${escapeHtml(data.ppk.nip || "-")}</div>
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

function renderSppbjToolbar(state) {
  const cfg = state.sppbj || defaultSppbjConfig();
  const blocked = sppbjTidakLayak(state);
  const bahpIkutPaket = typeof paketProsesNonTender === "function" && paketProsesNonTender(state.kontrak);
  const tembusan = (cfg.tembusanSppbj || []).map((item, idx) => `<div class="grid grid-2"><input data-path="sppbj.tembusanSppbj.${idx}" value="${escapeHtml(item)}" /><button type="button" class="btn" data-sppbj-hapus="${idx}">Hapus</button></div>`).join("");
  return `<div class="card no-print ka-tools">
    <p class="muted">${bahpIkutPaket ? "Nomor dan tanggal SPPBJ serta tanggal BAHP mengikuti Input Paket." : "Nomor dan tanggal SPPBJ mengikuti Input Paket."}</p>
    <div class="grid grid-4">
      <div class="field"><label>Nomor SPPBJ</label><input value="${escapeHtml(state.kontrak.nomor.sppbj || "")}" readonly /></div>
      <div class="field"><label>Tanggal SPPBJ</label><input type="date" value="${escapeHtml(state.kontrak.tanggal.sppbj || "")}" readonly /></div>
      <div class="field"><label>Lampiran</label><input data-path="sppbj.lampiranSppbj" value="${escapeHtml(cfg.lampiranSppbj || "")}" /></div>
      <div class="field"><label>Nomor BAHP</label><input data-path="sppbj.nomorBahp" value="${escapeHtml(cfg.nomorBahp || "")}" /></div>
      <div class="field"><label>Tanggal BAHP</label><input ${bahpIkutPaket ? "" : `data-path="sppbj.tanggalBahp"`} type="date" value="${escapeHtml(cfg.tanggalBahp || "")}" ${bahpIkutPaket ? "readonly" : ""} /></div>
      <div class="field"><label>Batas tanda tangan SPK</label><input data-path="sppbj.batasTtdSpk" type="date" value="${escapeHtml(cfg.batasTtdSpk || "")}" /></div>
      <div class="field"><label>Tempat tanda tangan SPK</label><input data-path="sppbj.tempatTtdSpk" value="${escapeHtml(cfg.tempatTtdSpk || "")}" /></div>
      <div class="field"><label>Penandatangan</label><select data-path="sppbj.jabatanPenandatanganSppbj"><option value="PPK" ${cfg.jabatanPenandatanganSppbj !== "PA_MERANGKAP_PPK" ? "selected" : ""}>PPK</option><option value="PA_MERANGKAP_PPK" ${cfg.jabatanPenandatanganSppbj === "PA_MERANGKAP_PPK" ? "selected" : ""}>PA merangkap PPK</option></select></div>
      <div class="field"><label>Persen jaminan</label><input data-path="sppbj.persenJaminanPelaksanaan" type="number" value="${escapeHtml(cfg.persenJaminanPelaksanaan)}" /></div>
      <div class="field"><label>Masa berlaku jaminan (hari)</label><input data-path="sppbj.masaBerlakuJaminanHari" type="number" value="${cfg.masaBerlakuJaminanHari === "" || cfg.masaBerlakuJaminanHari == null ? "" : escapeHtml(cfg.masaBerlakuJaminanHari)}" /></div>
      <div class="field"><label>Ukuran kertas</label><select data-path="sppbj.ukuranKertas"><option value="A4" ${cfg.ukuranKertas !== "F4" ? "selected" : ""}>A4</option><option value="F4" ${cfg.ukuranKertas === "F4" ? "selected" : ""}>F4 / Folio</option></select></div>
      <div class="field"><label>Font cetak</label><select data-path="sppbj.fontCetak">${["Times New Roman","Arial","Bookman Old Style"].map((f) => `<option ${cfg.fontCetak === f ? "selected" : ""}>${f}</option>`).join("")}</select></div>
    </div>
    <div class="field"><label>Dasar hukum</label><textarea data-path="sppbj.dasarHukumSppbj" rows="3">${escapeHtml(cfg.dasarHukumSppbj || "")}</textarea></div>
    <label class="check-line"><input type="checkbox" data-path="sppbj.wajibJaminanPelaksanaan" ${cfg.wajibJaminanPelaksanaan ? "checked" : ""}/> Wajib jaminan pelaksanaan</label>
    <label class="check-line"><input type="checkbox" data-path="sppbj.jaminanDari80PersenHps" ${cfg.jaminanDari80PersenHps ? "checked" : ""}/> Jika harga di bawah 80% HPS, hitung jaminan dari 80% HPS</label>
    <h3>Tembusan</h3>
    ${tembusan}
    <button type="button" class="btn" id="btn-sppbj-tembusan">Tambah tembusan</button>
    ${blocked ? `<div class="issue error"><strong>SPPBJ tidak dapat dicetak</strong><div>Penyedia harus lulus evaluasi dan sepakat negosiasi.</div></div>` : ""}
  </div>`;
}

function renderSppbjGuardPanel(state) {
  const issues = guardSppbj(state);
  return `<div class="card no-print ka-guard">
    <h3>Peringatan SPPBJ</h3>
    ${issues.length ? issues.map((it) => `<div class="issue ${it.level}"><strong>${escapeHtml(it.title)}</strong><div>${escapeHtml(it.detail)}</div></div>`).join("") : `<div class="issue ok"><strong>Tidak ada peringatan SPPBJ</strong></div>`}
  </div>`;
}

function applySppbjPrintPage(state) {
  const cfg = (state && state.sppbj) || {};
  let tag = document.getElementById("print-page-style");
  if (!tag) {
    tag = document.createElement("style");
    tag.id = "print-page-style";
    document.head.appendChild(tag);
  }
  const pageSize = cfg.ukuranKertas === "F4" ? "215mm 330mm" : "A4 portrait";
  tag.textContent = `@media print { @page { size: ${pageSize}; margin: 1.1cm 1.3cm 1.2cm 1.5cm; } }`;
}

function sppbjPaperClass(state) {
  const cfg = state.sppbj || {};
  return ("paper-ka " + (cfg.ukuranKertas === "F4" ? "paper-f4" : "paper-a4-doc")).trim();
}
