function rupiahInt(n) {
  return Math.round(Number(n) || 0);
}

function angkaAtauNull(value) {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function isHeaderItem(it) {
  return it && (it.jenisBaris === "header" || it.jenisBaris === "HEADER");
}

function buildKoreksiData(state) {
  const k = state.kontrak || {};
  const cfg = state.koreksi || defaultKoreksiConfig();
  const opd = state.opd || {};
  const pp = (state.pejabat && state.pejabat.pp) || {};
  const ppk = (state.pejabat && state.pejabat.ppk) || {};
  const r = state.rekanan || {};
  const a = state.anggaran || {};
  const items = (k.items || []).map((it, idx) => ({
    id: it.id || ("it-" + idx),
    kode: it.kode || hurufItem(idx),
    jenisBaris: it.jenisBaris || "item",
    jenisItem: it.jenisItem || "HS",
    uraian: it.uraian || "",
    satuan: it.satuan || "",
    volHps: Number(it.volHps) || 0,
    hsHps: Number(it.hargaHps) || 0,
    volPenawaran: Number(it.volPen) || 0,
    hsPenawaran: angkaAtauNull(it.hargaPen),
    jumlahPenawaranTertulis: angkaAtauNull(it.jumlahPenawaranTertulis)
  }));
  return {
    instansi: {
      pemda: opd.pemda || "",
      namaOpd: opd.namaOpd || "",
      alamat: opd.alamat || "",
      kodePos: opd.kodePos || "",
      telepon: opd.telepon || "",
      faksimile: opd.faksimile || "",
      laman: opd.laman || opd.website || "",
      email: opd.email || "",
      logoDataUrl: opd.logoDataUrl || ""
    },
    dokumen: {
      nomorBa: (k.nomor && k.nomor.koreksi) || "",
      tanggalBa: (k.tanggal && k.tanggal.koreksi) || "",
      jamMulai: cfg.jamMulai || "09.30",
      jamSelesai: cfg.jamSelesai || "selesai",
      tempatPelaksanaan: cfg.tempatPelaksanaan || "",
      dasarHukum: Array.isArray(cfg.dasarHukum) ? cfg.dasarHukum.filter(Boolean) : [],
      jenisKontrak: cfg.jenisKontrak || "HARGA_SATUAN",
      metodePengadaan: cfg.metodePengadaan || "Pengadaan Langsung (Non-Tender)",
      opsiPajak: cfg.opsiPajak || "NON_PKP",
      tarifPpnPersen: Number(cfg.tarifPpnPersen) || 11,
      tampilkanTtdPenyedia: Boolean(cfg.tampilkanTtdPenyedia),
      ukuranKertas: cfg.ukuranKertas === "F4" ? "F4" : "A4",
      orientasi: cfg.orientasi === "landscape" ? "landscape" : "portrait",
      fontCetak: cfg.fontCetak || "Times New Roman",
      tampilkanSen: Boolean(cfg.tampilkanSen),
      modeTabel: (state.ui && state.ui.koreksiMode) === "lengkap" ? "lengkap" : "ringkas"
    },
    pejabatPengadaan: { nama: pp.nama || "", nip: pp.nip || "", jabatan: pp.jabatan || "Pejabat Pengadaan Barang/Jasa", skNomor: pp.skNomor || "" },
    ppk: { nama: ppk.nama || "", nip: ppk.nip || "", jabatan: ppk.jabatan || "Pejabat Pembuat Komitmen" },
    paket: {
      kegiatan: a.kegiatan || "",
      subKegiatan: a.subKegiatan || "",
      kodeRekening: typeof labelRekeningAnggaran === "function" ? labelRekeningAnggaran(a) : (a.kodeRekening || ""),
      uraianRekening: typeof daftarGabunganAnggaran === "function" && daftarGabunganAnggaran(a).length
        ? daftarGabunganAnggaran(a).map((row) => [row.kodeRekening, row.uraianBelanja].filter(Boolean).join(" ")).join("; ")
        : (a.uraianBelanja || ""),
      namaPaket: k.namaPaket || "",
      objekPekerjaan: k.objekPekerjaan || k.namaPaket || "",
      tahunAnggaran: opd.tahunAnggaran || "",
      sumberDana: a.sumberDana || "",
      lokasi: k.lokasi || "",
      nilaiPagu: Number(a.pagu) || 0,
      nomorUndangan: (k.nomor && k.nomor.undangan) || "",
      tanggalUndangan: (k.tanggal && k.tanggal.undangan) || "",
      penyedia: {
        nama: r.nama || "",
        alamat: r.alamat || "",
        npwp: r.npwp || "",
        direktur: r.direktur || "",
        jabatanPenandatangan: r.jabatan || "Direktur",
        statusPkp: r.statusPkp || ""
      },
      nomorPenawaran: (k.nomor && k.nomor.penawaran) || "",
      tanggalPenawaran: (k.tanggal && k.tanggal.penawaran) || "",
      totalPenawaranTertulis: angkaAtauNull(cfg.totalPenawaranTertulis),
      tanggalNegosiasi: (k.tanggal && k.tanggal.negosiasi) || "",
      tanggalSpk: (k.tanggal && k.tanggal.spk) || ""
    },
    items,
    hariLiburNasional: Array.isArray(state.hariLiburNasional) ? state.hariLiburNasional : []
  };
}

function hitungKoreksiAritmatik(data) {
  const tarif = Number(data.dokumen.tarifPpnPersen) || 0;
  const ppnTerpisah = data.dokumen.opsiPajak === "PPN_TERPISAH";
  const rows = (data.items || []).map((it) => {
    if (isHeaderItem(it)) {
      return { ...it, header: true, flags: [], keterangan: [] };
    }
    const hsPen = it.hsPenawaran;
    const hsKoreksi = hsPen == null ? 0 : hsPen;
    const volKoreksi = Number(it.volHps) || 0;
    const jumlahHps = typeof jumlahHargaHps === "function" ? jumlahHargaHps(it.volHps, it.hsHps) : rupiahInt((Number(it.volHps) || 0) * (Number(it.hsHps) || 0));
    const jumlahPenawaranHitung = rupiahInt((Number(it.volPenawaran) || 0) * (hsPen == null ? 0 : hsPen));
    const jumlahPenawaranTampil = it.jumlahPenawaranTertulis == null ? jumlahPenawaranHitung : rupiahInt(it.jumlahPenawaranTertulis);
    const jumlahKoreksi = rupiahInt(volKoreksi * hsKoreksi);
    const selisihKoreksi = jumlahKoreksi - jumlahPenawaranTampil;
    const rasioTerhadapHps = (Number(it.hsHps) || 0) > 0 ? ((hsPen == null ? 0 : hsPen) / Number(it.hsHps)) * 100 : null;
    const flags = [];
    const keterangan = [];
    if (hsPen == null || hsPen <= 0) {
      flags.push("TANPA_HARGA");
      keterangan.push("Dilakukan klarifikasi; pekerjaan dianggap termasuk dalam harga satuan lain dan tetap wajib dilaksanakan.");
    }
    if (rasioTerhadapHps != null && rasioTerhadapHps > 110) {
      flags.push("TIMPANG");
      keterangan.push("Harga Satuan Timpang > 110% HPS — wajib klarifikasi");
    }
    if ((Number(it.volPenawaran) || 0) !== (Number(it.volHps) || 0)) flags.push("VOLUME_BEDA");
    if (jumlahPenawaranTampil !== jumlahPenawaranHitung) flags.push("SALAH_KALI");
    return {
      ...it,
      header: false,
      volKoreksi,
      hsKoreksi,
      jumlahHps,
      jumlahPenawaranHitung,
      jumlahPenawaranTampil,
      jumlahKoreksi,
      selisihKoreksi,
      rasioTerhadapHps,
      flags,
      keterangan
    };
  });
  const itemRows = rows.filter((row) => !row.header);
  let subtotalHps = itemRows.reduce((sum, row) => sum + row.jumlahHps, 0);
  const subtotalPenawaran = itemRows.reduce((sum, row) => sum + row.jumlahPenawaranTampil, 0);
  const subtotalKoreksi = itemRows.reduce((sum, row) => sum + row.jumlahKoreksi, 0);
  let ppnHps = ppnTerpisah ? rupiahInt(subtotalHps * tarif / 100) : 0;
  const ppnPenawaran = ppnTerpisah ? rupiahInt(subtotalPenawaran * tarif / 100) : 0;
  const ppnKoreksi = ppnTerpisah ? rupiahInt(subtotalKoreksi * tarif / 100) : 0;
  let totalHps = subtotalHps + ppnHps;
  if (typeof hitungHps === "function") {
    const resmi = hitungHps({
      items: data.items,
      dokumen: { opsiPajak: data.dokumen.opsiPajak, tarifPpnPersen: data.dokumen.tarifPpnPersen, tanggalHps: "", batasAkhirPemasukanPenawaran: "" },
      paket: { nilaiPagu: data.paket.nilaiPagu },
      hariLiburNasional: data.hariLiburNasional
    });
    subtotalHps = resmi.subtotalHps;
    ppnHps = resmi.ppnHps;
    totalHps = resmi.totalHps;
  }
  const totalPenawaranHitung = subtotalPenawaran + ppnPenawaran;
  const tertulis = data.paket.totalPenawaranTertulis;
  const totalPenawaranTertulis = tertulis == null ? totalPenawaranHitung : rupiahInt(tertulis);
  const totalKoreksi = subtotalKoreksi + ppnKoreksi;
  const selisihKoreksi = totalKoreksi - totalPenawaranHitung;
  const selisihTerhadapPenawaranAwal = totalKoreksi - totalPenawaranTertulis;
  const selisihTerhadapHps = totalHps - totalKoreksi;
  const persentaseDariHps = totalHps > 0 ? (totalKoreksi / totalHps) * 100 : 0;
  const persentaseHemat = totalHps > 0 ? ((totalHps - totalKoreksi) / totalHps) * 100 : 0;
  const gugur = totalKoreksi > totalHps;
  return {
    rows,
    subtotalHps,
    subtotalPenawaran,
    subtotalKoreksi,
    ppnHps,
    ppnPenawaran,
    ppnKoreksi,
    totalHps,
    totalPenawaran: totalPenawaranHitung,
    totalPenawaranTertulis,
    totalKoreksi,
    selisihKoreksi,
    selisihTerhadapPenawaranAwal,
    selisihTerhadapHps,
    persentaseDariHps,
    persentaseHemat,
    status: gugur ? "GUGUR" : "MEMENUHI_SYARAT",
    statusText: gugur
      ? "Total harga penawaran terkoreksi melebihi nilai total HPS"
      : "Berada di bawah/sama dengan HPS dan memenuhi syarat untuk dilanjutkan ke tahap evaluasi berikutnya serta klarifikasi dan negosiasi teknis/harga",
    volumeDisesuaikan: itemRows.some((row) => row.flags.includes("VOLUME_BEDA")),
    adaSalahAritmatik: itemRows.some((row) => row.flags.includes("SALAH_KALI")) || selisihTerhadapPenawaranAwal !== 0 || totalPenawaranHitung !== totalPenawaranTertulis,
    itemTimpang: itemRows.filter((row) => row.flags.includes("TIMPANG")),
    itemTanpaHarga: itemRows.filter((row) => row.flags.includes("TANPA_HARGA")),
    ppnTerpisah
  };
}

function uangKa(n, sen) {
  return formatAngkaId(n, sen);
}

function labelJenisKontrak(jenis) {
  if (jenis === "LUMSUM") return "Lumsum";
  if (jenis === "GABUNGAN") return "Gabungan";
  return "Harga Satuan";
}

function catatanPajak(data) {
  const opsi = data.dokumen.opsiPajak;
  const tarif = formatPersenId(data.dokumen.tarifPpnPersen, 0);
  if (opsi === "PPN_TERPISAH") return `Harga belum termasuk PPN. PPN ${tarif}% dihitung terpisah dari subtotal.`;
  if (opsi === "SUDAH_TERMASUK_PPN") return `Harga sudah termasuk PPN ${tarif}%. Tidak ditambahkan baris PPN terpisah.`;
  return "Penyedia berstatus Non-PKP. Harga tidak dikenakan PPN terpisah.";
}

function catatanJenisKontrak(data) {
  if (data.dokumen.jenisKontrak === "LUMSUM") {
    return "Untuk Kontrak Lumsum, nilai total yang mengikat adalah nilai yang tercantum pada Surat Penawaran dan tidak diubah oleh koreksi perkalian. Tabel koreksi ditampilkan sebagai alat kendali.";
  }
  if (data.dokumen.jenisKontrak === "GABUNGAN") {
    return "Untuk Kontrak Gabungan, baris berjenis Harga Satuan (HS) memakai nilai hasil koreksi aritmatik, sedangkan baris berjenis Lumsum (LS) tetap mengacu pada nilai yang tercantum pada Surat Penawaran.";
  }
  return "Untuk Kontrak Harga Satuan, nilai total hasil koreksi aritmatik menjadi nilai acuan evaluasi dan negosiasi.";
}

function kesimpulanKoreksi(data, hasil) {
  const vol = hasil.volumeDisesuaikan
    ? "Volume/kuantitas penawaran tidak seluruhnya sama dengan HPS, sehingga volume dikoreksi agar sama dengan Dokumen Pengadaan/HPS."
    : "Volume/kuantitas penawaran sesuai dengan HPS.";
  const bedaTertulis = hasil.totalPenawaran !== hasil.totalPenawaranTertulis;
  const arit = (hasil.adaSalahAritmatik || bedaTertulis)
    ? `Terdapat ketidaksesuaian aritmatik. Jumlah rincian penawaran ${uangKa(hasil.totalPenawaran, data.dokumen.tampilkanSen)}, harga penawaran tercantum ${uangKa(hasil.totalPenawaranTertulis, data.dokumen.tampilkanSen)}, dan harga terkoreksi ${uangKa(hasil.totalKoreksi, data.dokumen.tampilkanSen)}.`
    : "Tidak ditemukan kesalahan perkalian atau penjumlahan pada harga penawaran.";
  const syarat = hasil.status === "GUGUR"
    ? `Hasil koreksi dinyatakan GUGUR karena ${hasil.statusText}.`
    : `Hasil koreksi dinyatakan MEMENUHI SYARAT. ${hasil.statusText}.`;
  const khusus = [];
  if (hasil.itemTimpang.length) {
    khusus.push("Item harga satuan timpang lebih dari 110% HPS: " + hasil.itemTimpang.map((row) => row.kode + " " + row.uraian).join("; ") + ".");
  }
  if (hasil.itemTanpaHarga.length) {
    khusus.push("Item tanpa harga: " + hasil.itemTanpaHarga.map((row) => row.kode + " " + row.uraian).join("; ") + ". Dilakukan klarifikasi; pekerjaan dianggap termasuk dalam harga satuan lain dan tetap wajib dilaksanakan.");
  }
  if (!khusus.length) khusus.push("Tidak terdapat item tanpa harga maupun harga satuan timpang lebih dari 110% HPS.");
  return [vol, arit, syarat, khusus.join(" ")];
}

function guardKoreksiAritmatik(data, hasil) {
  const issues = [];
  const tgl = data.dokumen.tanggalBa;
  const d = parseDateSafe(tgl);
  if (d && (d.getDay() === 0 || d.getDay() === 6)) {
    issues.push({ level: "error", title: "Tanggal BA jatuh pada akhir pekan", detail: `${hariIndo(tgl)}, ${formatTanggalIndo(tgl)}` });
  }
  const libur = (data.hariLiburNasional || []).find((row) => row.tanggal === tgl);
  if (libur) {
    issues.push({ level: "error", title: "Tanggal BA jatuh pada hari libur nasional", detail: `${formatTanggalIndo(tgl)} — ${libur.nama || "Libur nasional"}` });
  }
  const urutan = [
    ["Undangan", data.paket.tanggalUndangan],
    ["Penawaran", data.paket.tanggalPenawaran],
    ["Berita Acara", data.dokumen.tanggalBa],
    ["Negosiasi", data.paket.tanggalNegosiasi],
    ["SPK", data.paket.tanggalSpk]
  ].filter((row) => row[1]);
  for (let i = 0; i < urutan.length - 1; i++) {
    const a = parseDateSafe(urutan[i][1]);
    const b = parseDateSafe(urutan[i + 1][1]);
    if (a && b && a > b) issues.push({ level: "error", title: "Urutan tanggal terbalik", detail: `${urutan[i][0]} setelah ${urutan[i + 1][0]}` });
  }
  if (hasil.totalHps > data.paket.nilaiPagu) {
    issues.push({ level: "error", title: "Total HPS melebihi pagu", detail: `${formatRupiah(hasil.totalHps)} > ${formatRupiah(data.paket.nilaiPagu)}` });
  }
  if (hasil.totalKoreksi > data.paket.nilaiPagu) {
    issues.push({ level: "error", title: "Total koreksi melebihi pagu", detail: `${formatRupiah(hasil.totalKoreksi)} > ${formatRupiah(data.paket.nilaiPagu)}` });
  }
  hasil.rows.filter((row) => !row.header).forEach((row) => {
    if (row.flags.includes("VOLUME_BEDA")) issues.push({ level: "warn", title: `Volume item ${row.kode} berbeda dari HPS`, detail: `Penawaran ${row.volPenawaran} ${row.satuan}, HPS ${row.volHps} ${row.satuan}. Volume koreksi dikembalikan ke HPS.` });
    if (row.flags.includes("TANPA_HARGA")) issues.push({ level: "warn", title: `Item ${row.kode} tanpa harga`, detail: row.keterangan[0] });
    if (row.flags.includes("TIMPANG")) issues.push({ level: "error", title: `Item ${row.kode} harga satuan timpang`, detail: row.keterangan.find((t) => t.includes("Timpang")) || "Harga Satuan Timpang > 110% HPS — wajib klarifikasi" });
  });
  if (hasil.totalPenawaran !== hasil.totalPenawaranTertulis) {
    issues.push({ level: "warn", title: "Jumlah rincian penawaran berbeda dari harga tercantum", detail: `Rincian ${formatRupiah(hasil.totalPenawaran)}, tertulis pada surat penawaran ${formatRupiah(hasil.totalPenawaranTertulis)}.` });
  }
  if (hasil.totalKoreksi !== hasil.totalPenawaranTertulis) {
    issues.push({ level: "warn", title: "Ada selisih aritmatik terhadap penawaran", detail: `Tertulis ${formatRupiah(hasil.totalPenawaranTertulis)}, terkoreksi ${formatRupiah(hasil.totalKoreksi)}.` });
  }
  if (hasil.status === "GUGUR") {
    issues.push({ level: "error", title: "Penawaran terkoreksi melebihi HPS", detail: hasil.statusText });
  }
  const nomor = String(data.dokumen.nomorBa || "").trim();
  if (!nomor || /dummy|contoh|xxx/i.test(nomor)) {
    issues.push({ level: "warn", title: "Nomor BA masih kosong atau contoh", detail: nomor || "Isi nomor agenda berita acara." });
  }
  if (!data.paket.penyedia.statusPkp) {
    issues.push({ level: "warn", title: "Status PKP penyedia belum dipilih", detail: "Pilih Non-PKP atau PKP pada kartu penyedia di Master Data." });
  }
  const blob = JSON.stringify(data);
  if (/Tenaga Kebersihan/i.test(blob)) {
    issues.push({ level: "warn", title: "Masih ada teks contoh lama", detail: "Ganti sisa teks \"Tenaga Kebersihan\" agar sesuai paket." });
  }
  const tahun = String(data.paket.tahunAnggaran || "");
  if (tahun && data.dokumen.tanggalBa && !String(data.dokumen.tanggalBa).startsWith(tahun)) {
    issues.push({ level: "warn", title: "Tahun tanggal BA tidak cocok", detail: `Tanggal BA ${data.dokumen.tanggalBa} tidak berada pada tahun anggaran ${tahun}.` });
  }
  return issues;
}

function kopKoreksi(data) {
  const ins = data.instansi;
  const logo = ins.logoDataUrl
    ? `<img src="${ins.logoDataUrl}" alt="Logo ${escapeHtml(ins.pemda)}" />`
    : `<img src="assets/logo-pemkot-batam.png?v=20261226ka1" alt="Logo ${escapeHtml(ins.pemda)}" />`;
  return `<div class="ka-kop">
    <div class="ka-logo">${logo}</div>
    <div class="ka-kop-text">
      <div class="ka-pemda">${escapeHtml(ins.pemda)}</div>
      <div class="ka-opd">${escapeHtml(ins.namaOpd)}</div>
      <div class="ka-alamat">${escapeHtml(ins.alamat)}${ins.kodePos ? ", Kode Pos " + escapeHtml(ins.kodePos) : ""}</div>
      <div class="ka-alamat">Telepon: ${escapeHtml(ins.telepon || "-")} &nbsp; Faksimile: ${escapeHtml(ins.faksimile || "-")}</div>
      <div class="ka-alamat">Laman: ${escapeHtml(ins.laman || "-")} &nbsp; Pos-el: ${escapeHtml(ins.email || "-")}</div>
    </div>
  </div>`;
}

function barisData(label, value) {
  return `<div class="ka-meta"><div>${label}</div><div>:</div><div>${value}</div></div>`;
}

function renderTabelRingkas(data, hasil) {
  const sen = data.dokumen.tampilkanSen;
  const body = hasil.rows.map((row) => {
    if (row.header) return `<tr class="ka-headrow"><td>${escapeHtml(row.kode)}</td><td colspan="9"><strong>${escapeHtml(row.uraian)}</strong></td></tr>`;
    const timpang = row.flags.includes("TIMPANG") ? "Ya" : "Tidak";
    const note = row.keterangan.length ? `<div class="ka-flag">${escapeHtml(row.keterangan.join(" "))}</div>` : "";
    return `<tr>
      <td class="c">${escapeHtml(row.kode)}</td>
      <td>${escapeHtml(row.uraian)}${data.dokumen.jenisKontrak === "GABUNGAN" ? ` <em>(${escapeHtml(row.jenisItem || "HS")})</em>` : ""}${note}</td>
      <td class="c">${escapeHtml(String(row.volKoreksi))} ${escapeHtml(row.satuan)}</td>
      <td class="r">${uangKa(row.jumlahHps, sen)}</td>
      <td class="r">${uangKa(row.hsKoreksi, sen)}</td>
      <td class="r">${uangKa(row.jumlahPenawaranTampil, sen)}</td>
      <td class="r">${uangKa(row.jumlahKoreksi, sen)}</td>
      <td class="r">${uangKa(row.selisihKoreksi, sen)}</td>
      <td class="c ka-nowrap">${row.rasioTerhadapHps == null ? "-" : formatPersenId(row.rasioTerhadapHps)}</td>
      <td class="c ka-nowrap">${timpang}</td>
    </tr>`;
  }).join("");
  const extra = hasil.ppnTerpisah ? `
    <tr><td colspan="3" class="r"><strong>Subtotal</strong></td><td class="r">${uangKa(hasil.subtotalHps, sen)}</td><td class="c">—</td><td class="r">${uangKa(hasil.subtotalPenawaran, sen)}</td><td class="r">${uangKa(hasil.subtotalKoreksi, sen)}</td><td class="c">—</td><td class="c">—</td><td class="c">—</td></tr>
    <tr><td colspan="3" class="r"><strong>PPN ${formatPersenId(data.dokumen.tarifPpnPersen, 0)}%</strong></td><td class="r">${uangKa(hasil.ppnHps, sen)}</td><td class="c">—</td><td class="r">${uangKa(hasil.ppnPenawaran, sen)}</td><td class="r">${uangKa(hasil.ppnKoreksi, sen)}</td><td class="c">—</td><td class="c">—</td><td class="c">—</td></tr>` : "";
  return `<table class="ka-table ka-table-rapat">
    <colgroup>
      <col style="width:4%" /><col style="width:22%" /><col style="width:8%" /><col style="width:11%" /><col style="width:11%" />
      <col style="width:11%" /><col style="width:11%" /><col style="width:9%" /><col style="width:6%" /><col style="width:7%" />
    </colgroup>
    <thead><tr>
      <th>No</th><th>Uraian Pekerjaan</th><th>Vol/Sat</th><th>HPS<br/>Jumlah<br/>(Rp)</th><th>Penawaran<br/>Satuan<br/>(Rp)</th>
      <th>Penawaran<br/>Jumlah<br/>(Rp)</th><th>Koreksi<br/>Jumlah<br/>(Rp)</th><th>Selisih<br/>(Rp)</th><th>Rasio<br/>HPS<br/>(%)</th><th>Timpang<br/>&gt;110%</th>
    </tr></thead>
    <tbody>${body}${extra}
      <tr><td colspan="3" class="r"><strong>Jumlah Total</strong></td><td class="r"><strong>${uangKa(hasil.totalHps, sen)}</strong></td><td class="c">—</td><td class="r"><strong>${uangKa(hasil.totalPenawaran, sen)}</strong></td><td class="r"><strong>${uangKa(hasil.totalKoreksi, sen)}</strong></td><td class="r"><strong>${uangKa(hasil.selisihKoreksi, sen)}</strong></td><td class="c">—</td><td class="c">—</td></tr>
      <tr><td colspan="10"><strong>Terbilang koreksi:</strong> ${escapeHtml(terbilangRupiah(hasil.totalKoreksi))}</td></tr>
    </tbody>
  </table>`;
}

function renderTabelLengkap(data, hasil) {
  const sen = data.dokumen.tampilkanSen;
  const body = hasil.rows.map((row) => {
    if (row.header) return `<tr class="ka-headrow"><td>${escapeHtml(row.kode)}</td><td colspan="14"><strong>${escapeHtml(row.uraian)}</strong></td></tr>`;
    return `<tr>
      <td class="c">${escapeHtml(row.kode)}</td>
      <td>${escapeHtml(row.uraian)}${data.dokumen.jenisKontrak === "GABUNGAN" ? ` <em>(${escapeHtml(row.jenisItem || "HS")})</em>` : ""}${row.keterangan.length ? `<div class="ka-flag">${escapeHtml(row.keterangan.join(" "))}</div>` : ""}</td>
      <td class="c">${escapeHtml(row.satuan)}</td>
      <td class="c">${escapeHtml(String(row.volHps))}</td>
      <td class="r">${uangKa(row.hsHps, sen)}</td>
      <td class="r">${uangKa(row.jumlahHps, sen)}</td>
      <td class="c">${escapeHtml(String(row.volPenawaran))}</td>
      <td class="r">${uangKa(row.hsPenawaran == null ? 0 : row.hsPenawaran, sen)}</td>
      <td class="r">${uangKa(row.jumlahPenawaranTampil, sen)}</td>
      <td class="c">${escapeHtml(String(row.volKoreksi))}</td>
      <td class="r">${uangKa(row.hsKoreksi, sen)}</td>
      <td class="r">${uangKa(row.jumlahKoreksi, sen)}</td>
      <td class="r">${uangKa(row.selisihKoreksi, sen)}</td>
      <td class="c ka-nowrap">${row.rasioTerhadapHps == null ? "-" : formatPersenId(row.rasioTerhadapHps)}</td>
      <td class="c ka-nowrap">${row.flags.includes("TIMPANG") ? "Ya" : "Tidak"}</td>
    </tr>`;
  }).join("");
  const extra = hasil.ppnTerpisah ? `
    <tr><td colspan="5" class="r"><strong>Subtotal</strong></td><td class="r">${uangKa(hasil.subtotalHps, sen)}</td><td class="c">—</td><td class="c">—</td><td class="r">${uangKa(hasil.subtotalPenawaran, sen)}</td><td class="c">—</td><td class="c">—</td><td class="r">${uangKa(hasil.subtotalKoreksi, sen)}</td><td class="c">—</td><td class="c">—</td><td class="c">—</td></tr>
    <tr><td colspan="5" class="r"><strong>PPN ${formatPersenId(data.dokumen.tarifPpnPersen, 0)}%</strong></td><td class="r">${uangKa(hasil.ppnHps, sen)}</td><td class="c">—</td><td class="c">—</td><td class="r">${uangKa(hasil.ppnPenawaran, sen)}</td><td class="c">—</td><td class="c">—</td><td class="r">${uangKa(hasil.ppnKoreksi, sen)}</td><td class="c">—</td><td class="c">—</td><td class="c">—</td></tr>` : "";
  return `<table class="ka-table ka-table-full ka-table-rapat">
    <colgroup>
      <col style="width:4%" /><col style="width:15%" /><col style="width:5%" />
      <col style="width:4%" /><col style="width:7%" /><col style="width:8%" />
      <col style="width:4%" /><col style="width:7%" /><col style="width:8%" />
      <col style="width:4%" /><col style="width:7%" /><col style="width:8%" />
      <col style="width:7%" /><col style="width:5%" /><col style="width:7%" />
    </colgroup>
    <thead>
      <tr>
        <th rowspan="2">No</th><th rowspan="2">Uraian Pekerjaan</th><th rowspan="2">Sat</th>
        <th colspan="3">HPS</th><th colspan="3">Penawaran</th><th colspan="3">Koreksi Aritmatik</th>
        <th rowspan="2">Selisih (Rp)</th><th rowspan="2">Rasio (%)</th><th rowspan="2">Timpang</th>
      </tr>
      <tr>
        <th>Vol</th><th>HS (Rp)</th><th>Jumlah (Rp)</th>
        <th>Vol</th><th>HS (Rp)</th><th>Jumlah (Rp)</th>
        <th>Vol</th><th>HS (Rp)</th><th>Jumlah (Rp)</th>
      </tr>
    </thead>
    <tbody>${body}${extra}
      <tr><td colspan="5" class="r"><strong>Jumlah Total</strong></td><td class="r"><strong>${uangKa(hasil.totalHps, sen)}</strong></td><td class="c">—</td><td class="c">—</td><td class="r"><strong>${uangKa(hasil.totalPenawaran, sen)}</strong></td><td class="c">—</td><td class="c">—</td><td class="r"><strong>${uangKa(hasil.totalKoreksi, sen)}</strong></td><td class="r"><strong>${uangKa(hasil.selisihKoreksi, sen)}</strong></td><td class="c">—</td><td class="c">—</td></tr>
      <tr><td colspan="15"><strong>Terbilang koreksi:</strong> ${escapeHtml(terbilangRupiah(hasil.totalKoreksi))}</td></tr>
    </tbody>
  </table>`;
}

function renderKoreksiAritmatik(state) {
  const data = buildKoreksiData(state);
  const hasil = hitungKoreksiAritmatik(data);
  const sen = data.dokumen.tampilkanSen;
  const dasar = data.dokumen.dasarHukum.map((item, idx) => `${idx + 1}. ${escapeHtml(item)}`).join("<br/>");
  const kesimpulan = kesimpulanKoreksi(data, hasil);
  const kota = kotaDariPemda(data.instansi.pemda);
  const arahHps = hasil.selisihTerhadapHps >= 0 ? "di bawah HPS" : "di atas HPS";
  const ttdPenyedia = data.dokumen.tampilkanTtdPenyedia;
  const blokPp = `<div class="ka-ttd-col">
      <div>${escapeHtml(kota)}, ${escapeHtml(formatTanggalIndo(data.dokumen.tanggalBa))}</div>
      <div>Pejabat Pengadaan Barang/Jasa</div>
      <div class="ka-ttd-space"></div>
      <div class="ka-ttd-nama">${escapeHtml(data.pejabatPengadaan.nama)}</div>
      <div>NIP. ${escapeHtml(data.pejabatPengadaan.nip || "-")}</div>
    </div>`;
  const ttd = ttdPenyedia
    ? `<div class="ka-ttd ka-ttd-dua">
        <div class="ka-ttd-col">
          <div>Mengetahui / Menyetujui Hasil Koreksi</div>
          <div>${escapeHtml(data.paket.penyedia.nama)}</div>
          <div class="ka-ttd-space"></div>
          <div class="ka-ttd-nama">${escapeHtml(data.paket.penyedia.direktur)}</div>
          <div>${escapeHtml(data.paket.penyedia.jabatanPenandatangan)}</div>
        </div>
        ${blokPp}
      </div>`
    : `<div class="ka-ttd">${blokPp}</div>`;
  return `<div class="ka-doc" id="print-area" style="font-family:'${escapeHtml(data.dokumen.fontCetak)}', 'Times New Roman', serif">
    ${kopKoreksi(data)}
    <h3 class="ka-title">BERITA ACARA KOREKSI ARITMATIK</h3>
    <p class="ka-nomor">Nomor: ${escapeHtml(data.dokumen.nomorBa || "-")}</p>
    <p class="ka-p">Pada hari ini, <strong>${escapeHtml(kalimatKomparisiTanggal(data.dokumen.tanggalBa))}</strong>, pukul ${escapeHtml(data.dokumen.jamMulai)} WIB sampai dengan ${escapeHtml(data.dokumen.jamSelesai)}, bertempat di ${escapeHtml(data.dokumen.tempatPelaksanaan)}, saya yang bertanda tangan di bawah ini:</p>
    <div class="ka-id">
      ${barisData("Nama", escapeHtml(data.pejabatPengadaan.nama))}
      ${barisData("NIP", escapeHtml(data.pejabatPengadaan.nip || "-"))}
      ${barisData("Jabatan", escapeHtml(data.pejabatPengadaan.jabatan))}
      ${data.pejabatPengadaan.skNomor ? barisData("SK", escapeHtml(data.pejabatPengadaan.skNomor)) : ""}
    </div>
    <p class="ka-p">Berdasarkan:</p>
    <p class="ka-p">${dasar || "-"}</p>
    <p class="ka-p">telah melaksanakan Koreksi Aritmatik atas Dokumen Penawaran Harga pada ${escapeHtml(data.dokumen.metodePengadaan)} untuk paket pekerjaan sebagaimana tercantum di bawah ini.</p>
    <h4 class="ka-bab">I. DATA PAKET PEKERJAAN DAN PENYEDIA</h4>
    ${barisData("Kegiatan", escapeHtml(data.paket.kegiatan))}
    ${barisData("Sub Kegiatan", escapeHtml(data.paket.subKegiatan))}
    ${barisData("Kode Rekening / Pekerjaan", escapeHtml(data.paket.kodeRekening) + " / " + escapeHtml(data.paket.namaPaket))}
    ${barisData("Uraian Paket Pekerjaan", escapeHtml(data.paket.objekPekerjaan) + "<br/>" + escapeHtml(data.paket.uraianRekening))}
    ${barisData("Metode Pengadaan", escapeHtml(data.dokumen.metodePengadaan))}
    ${barisData("Jenis Kontrak", escapeHtml(labelJenisKontrak(data.dokumen.jenisKontrak)))}
    ${barisData("Tahun Anggaran / Sumber Dana", escapeHtml(data.paket.tahunAnggaran) + " / " + escapeHtml(data.paket.sumberDana))}
    ${barisData("Lokasi Pekerjaan", escapeHtml(data.paket.lokasi))}
    ${barisData("PPK", escapeHtml(data.ppk.nama) + " · NIP. " + escapeHtml(data.ppk.nip || "-"))}
    ${barisData("Nilai Pagu Anggaran", formatRupiah(data.paket.nilaiPagu) + "<br/><em>" + escapeHtml(terbilangRupiah(data.paket.nilaiPagu)) + "</em>")}
    ${barisData("Nilai Total HPS", formatRupiah(hasil.totalHps) + "<br/><em>" + escapeHtml(terbilangRupiah(hasil.totalHps)) + "</em>")}
    ${barisData("Nomor & Tanggal Undangan", escapeHtml(data.paket.nomorUndangan) + " · " + escapeHtml(formatTanggalIndo(data.paket.tanggalUndangan)))}
    ${barisData("Nama Penyedia", escapeHtml(data.paket.penyedia.nama))}
    ${barisData("Alamat Penyedia", escapeHtml(data.paket.penyedia.alamat))}
    ${barisData("NPWP", escapeHtml(data.paket.penyedia.npwp || "-"))}
    ${barisData("Penandatangan Penyedia", escapeHtml(data.paket.penyedia.direktur) + " · " + escapeHtml(data.paket.penyedia.jabatanPenandatangan))}
    ${barisData("Nomor & Tanggal Surat Penawaran", escapeHtml(data.paket.nomorPenawaran) + " · " + escapeHtml(formatTanggalIndo(data.paket.tanggalPenawaran)))}
    ${barisData("Harga Penawaran Awal", formatRupiah(hasil.totalPenawaranTertulis) + "<br/><em>" + escapeHtml(terbilangRupiah(hasil.totalPenawaranTertulis)) + "</em>")}
    <h4 class="ka-bab">II. KETENTUAN PELAKSANAAN KOREKSI ARITMATIK</h4>
    <ol class="ka-ol">
      <li>Volume/kuantitas penawaran disesuaikan dengan volume pada Dokumen Pengadaan/HPS.</li>
      <li>Harga satuan penawaran tidak diubah.</li>
      <li>Koreksi dilakukan terhadap kesalahan perkalian volume dengan harga satuan dan kesalahan penjumlahan.</li>
      <li>Item yang tidak mencantumkan harga satuan dilakukan klarifikasi; pekerjaan dianggap termasuk dalam harga satuan lain dan tetap wajib dilaksanakan.</li>
      <li>Kewajaran harga dievaluasi terhadap HPS.</li>
      <li>Harga satuan yang lebih dari 110% harga satuan HPS diidentifikasi sebagai harga satuan timpang dan wajib diklarifikasi.</li>
    </ol>
    <p class="ka-p">${escapeHtml(catatanJenisKontrak(data))}</p>
    <h4 class="ka-bab">III. HASIL KOREKSI ARITMATIK RINCIAN HARGA PENAWARAN</h4>
    ${data.dokumen.modeTabel === "lengkap" ? renderTabelLengkap(data, hasil) : renderTabelRingkas(data, hasil)}
    <p class="ka-note">${escapeHtml(catatanPajak(data))}</p>
    <h4 class="ka-bab">IV. REKAPITULASI DAN KESIMPULAN</h4>
    <div class="ka-close">
      <table class="ka-table">
        <thead><tr><th>Uraian</th><th>Nilai (Rp)</th><th>Terbilang</th></tr></thead>
        <tbody>
          <tr><td>Nilai Total HPS</td><td class="r">${uangKa(hasil.totalHps, sen)}</td><td>${escapeHtml(terbilangRupiah(hasil.totalHps))}</td></tr>
          <tr><td>Harga Penawaran Tercantum</td><td class="r">${uangKa(hasil.totalPenawaranTertulis, sen)}</td><td>${escapeHtml(terbilangRupiah(hasil.totalPenawaranTertulis))}</td></tr>
          <tr><td>Harga Penawaran Terkoreksi</td><td class="r">${uangKa(hasil.totalKoreksi, sen)}</td><td>${escapeHtml(terbilangRupiah(hasil.totalKoreksi))}</td></tr>
          <tr><td>Selisih terhadap Penawaran Awal</td><td class="r">${uangKa(hasil.selisihTerhadapPenawaranAwal, sen)}</td><td>${escapeHtml(terbilangRupiah(Math.abs(hasil.selisihTerhadapPenawaranAwal)))}${hasil.selisihTerhadapPenawaranAwal < 0 ? " (penurunan)" : hasil.selisihTerhadapPenawaranAwal > 0 ? " (kenaikan)" : ""}</td></tr>
          <tr><td>Selisih terhadap HPS</td><td class="r">${uangKa(Math.abs(hasil.selisihTerhadapHps), sen)}</td><td>${escapeHtml(terbilangRupiah(Math.abs(hasil.selisihTerhadapHps)))} (${arahHps}; ${formatPersenId(hasil.persentaseDariHps)}% dari HPS)</td></tr>
        </tbody>
      </table>
      <ol class="ka-ol">${kesimpulan.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ol>
      <h4 class="ka-bab">V. PENUTUP</h4>
      <p class="ka-p">Demikian Berita Acara Koreksi Aritmatik ini dibuat dengan sebenarnya dalam rangkap secukupnya untuk dipergunakan sebagaimana mestinya dan menjadi bagian dari dokumen pertanggungjawaban Pengadaan Barang/Jasa.</p>
      ${ttd}
    </div>
  </div>`;
}

function renderKoreksiToolbar(state) {
  const cfg = state.koreksi || defaultKoreksiConfig();
  const mode = (state.ui && state.ui.koreksiMode) || "ringkas";
  return `<div class="card no-print ka-tools">
    <div class="grid grid-4">
      <div class="field"><label>Mode tabel</label><select data-ui="koreksiMode"><option value="ringkas" ${mode === "ringkas" ? "selected" : ""}>Ringkas (portrait)</option><option value="lengkap" ${mode === "lengkap" ? "selected" : ""}>Lengkap (landscape)</option></select></div>
      <div class="field"><label>Ukuran kertas</label><select data-path="koreksi.ukuranKertas"><option value="A4" ${cfg.ukuranKertas === "A4" ? "selected" : ""}>A4</option><option value="F4" ${cfg.ukuranKertas === "F4" ? "selected" : ""}>F4 / Folio</option></select></div>
      <div class="field"><label>Orientasi</label><select data-path="koreksi.orientasi"><option value="portrait" ${cfg.orientasi !== "landscape" ? "selected" : ""}>Portrait</option><option value="landscape" ${cfg.orientasi === "landscape" ? "selected" : ""}>Landscape</option></select></div>
      <div class="field"><label>Font cetak</label><select data-path="koreksi.fontCetak">${["Times New Roman","Arial","Bookman Old Style"].map((f) => `<option ${cfg.fontCetak === f ? "selected" : ""}>${f}</option>`).join("")}</select></div>
      <div class="field"><label>Jenis kontrak</label><select data-path="koreksi.jenisKontrak"><option value="HARGA_SATUAN" ${cfg.jenisKontrak === "HARGA_SATUAN" ? "selected" : ""}>Harga Satuan</option><option value="LUMSUM" ${cfg.jenisKontrak === "LUMSUM" ? "selected" : ""}>Lumsum</option><option value="GABUNGAN" ${cfg.jenisKontrak === "GABUNGAN" ? "selected" : ""}>Gabungan</option></select></div>
      <div class="field"><label>Opsi pajak</label><select data-path="koreksi.opsiPajak"><option value="NON_PKP" ${cfg.opsiPajak === "NON_PKP" ? "selected" : ""}>Non-PKP</option><option value="SUDAH_TERMASUK_PPN" ${cfg.opsiPajak === "SUDAH_TERMASUK_PPN" ? "selected" : ""}>Sudah termasuk PPN</option><option value="PPN_TERPISAH" ${cfg.opsiPajak === "PPN_TERPISAH" ? "selected" : ""}>PPN terpisah</option></select></div>
      <div class="field"><label>Tarif PPN (%)</label><input data-path="koreksi.tarifPpnPersen" type="number" value="${escapeHtml(cfg.tarifPpnPersen)}" /></div>
      <div class="field"><label>Total penawaran tertulis</label><input data-path="koreksi.totalPenawaranTertulis" type="number" value="${cfg.totalPenawaranTertulis == null ? "" : escapeHtml(cfg.totalPenawaranTertulis)}" /></div>
    </div>
    <label class="check-line"><input type="checkbox" data-path="koreksi.tampilkanTtdPenyedia" ${cfg.tampilkanTtdPenyedia ? "checked" : ""}/> Tampilkan tanda tangan penyedia</label>
    <label class="check-line"><input type="checkbox" data-path="koreksi.tampilkanSen" ${cfg.tampilkanSen ? "checked" : ""}/> Tampilkan sen pada angka</label>
  </div>`;
}

function renderKoreksiGuardPanel(state) {
  const data = buildKoreksiData(state);
  const hasil = hitungKoreksiAritmatik(data);
  const issues = guardKoreksiAritmatik(data, hasil);
  return `<div class="card no-print ka-guard">
    <h3>Peringatan koreksi aritmatik</h3>
    ${issues.length ? issues.map((it) => `<div class="issue ${it.level}"><strong>${escapeHtml(it.title)}</strong><div>${escapeHtml(it.detail)}</div></div>`).join("") : `<div class="issue ok"><strong>Tidak ada peringatan koreksi aritmatik</strong></div>`}
  </div>`;
}

function applyKoreksiPrintPage(state) {
  const cfg = (state && state.koreksi) || {};
  const size = cfg.ukuranKertas === "F4" ? "215mm 330mm" : "A4";
  const orient = cfg.orientasi === "landscape" ? "landscape" : "portrait";
  let tag = document.getElementById("print-page-style");
  if (!tag) {
    tag = document.createElement("style");
    tag.id = "print-page-style";
    document.head.appendChild(tag);
  }
  const pageSize = cfg.ukuranKertas === "F4" ? `${orient === "landscape" ? "330mm 215mm" : "215mm 330mm"}` : `A4 ${orient}`;
  tag.textContent = `@media print { @page { size: ${pageSize}; margin: 1.5cm 1.5cm 1.8cm 2cm; } }`;
  return size;
}
