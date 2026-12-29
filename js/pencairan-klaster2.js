const KLASTER2_DOC_IDS = ["ppbj", "lamp_ppbj", "bapp", "bast", "lamp_bast", "ba_peny", "lamp_ba_peny"];
const BULAN_ROMAWI = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

function labelKontrak(c) {
  return c && c.jenisKontrak === "SP" ? "Surat Pesanan (SP)" : "Surat Perintah Kerja (SPK)";
}

function kodeKontrak(c) {
  return c && c.jenisKontrak === "SP" ? "SP" : "SPK";
}

function defaultSkPptk() {
  return {
    jenisSk: "KEPUTUSAN_KEPALA_DINAS",
    nomorSk: "200/900.1.3.6/XII/2025",
    tanggalSk: "2025-12-12",
    tentang: "Pejabat Penatausahaan Keuangan (PPK-SKPD), Pejabat Penatausahaan Unit SKPD (PPK Unit SKPD), Pejabat Pelaksana Teknis Kegiatan (PPTK) dan Pembantu Bendahara Pengeluaran Pada Dinas Pendidikan Kota Batam"
  };
}

function defaultSkPaAtauKpa() {
  return {
    jenisSk: "KEPUTUSAN_WALI_KOTA",
    nomorSk: "200/900.1.3.6/XII/2025",
    tanggalSk: "2025-12-12",
    tentang: "Pengguna Anggaran dan Pejabat Pembuat Komitmen pada Dinas Pendidikan Kota Batam"
  };
}

function labelJenisSkKlaster2(jenis) {
  return jenis === "KEPUTUSAN_WALI_KOTA" ? "Keputusan Wali Kota Batam" : "Keputusan Kepala Dinas Pendidikan Kota Batam";
}

function hasilPemeriksaanLabel(kode) {
  if (kode === "PERLU_PERBAIKAN") return "Perlu Perbaikan";
  if (kode === "TIDAK_SESUAI") return "Tidak Sesuai";
  return "Baik / Sesuai";
}

function namaSama(a, b) {
  return String(a || "").replace(/\s+/g, " ").trim().toLowerCase() === String(b || "").replace(/\s+/g, " ").trim().toLowerCase();
}

function ppkPenyerah(contract) {
  const p = (contract && contract.pejabat) || {};
  if (contract && contract.tampilkanPpkTerpisahBaPeny && String(p.ppkMenyerahkanNama || "").trim()) {
    return { nama: String(p.ppkMenyerahkanNama).trim(), nip: p.ppkMenyerahkanNip || "" };
  }
  return { nama: p.ppkNama || "", nip: p.ppkNip || "" };
}

function uangSen(n) {
  return "Rp" + formatAngkaId(n, true);
}

function totalBarisItem(it) {
  return Math.round((Number(it.vol) || 0) * (Number(it.hargaSatuan) || 0)) + (Number(it.ongkosKirim) || 0);
}

function grandTotalItems(contract) {
  const items = (contract && contract.items) || [];
  if (!items.length) return Number(contract && contract.nilaiKontrak) || 0;
  return items.reduce((sum, it) => sum + totalBarisItem(it), 0);
}

function kopKlaster2(state) {
  const opd = (state && state.opd) || {};
  const logo = opd.logoDataUrl
    ? `<img src="${opd.logoDataUrl}" alt="Logo ${escapeHtml(opd.pemda || "Pemerintah Kota Batam")}" />`
    : `<img src="assets/logo-pemkot-batam.png?v=20261227k2" alt="Logo ${escapeHtml(opd.pemda || "Pemerintah Kota Batam")}" />`;
  return `<div class="ka-kop">
    <div class="ka-logo">${logo}</div>
    <div class="ka-kop-text">
      <div class="ka-pemda">${escapeHtml(opd.pemda || "PEMERINTAH KOTA BATAM")}</div>
      <div class="ka-opd">${escapeHtml(opd.namaOpd || "DINAS PENDIDIKAN")}</div>
      <div class="ka-alamat">${escapeHtml(opd.alamat || "")}${opd.kodePos ? ", Kode Pos " + escapeHtml(opd.kodePos) : ""}</div>
      <div class="ka-alamat">Telepon: ${escapeHtml(opd.telepon || "-")} &nbsp; Faksimile: ${escapeHtml(opd.faksimile || "-")}</div>
      <div class="ka-alamat">Laman: ${escapeHtml(opd.laman || opd.website || "-")} &nbsp; Pos-el: ${escapeHtml(opd.email || "-")}</div>
    </div>
  </div>`;
}

function barisMetaK2(label, value) {
  return `<div class="k2-meta"><div>${label}</div><div>:</div><div>${value}</div></div>`;
}

function ttdK2(kiri, kanan) {
  const blok = (pihak) => `<td data-id-peran="${escapeHtml(pihak.peran || "")}" data-ttd-nama="${escapeHtml(pihak.nama || "")}">
    <div>${pihak.atas || ""}</div>
    <div>${escapeHtml(pihak.jabatan || "")}</div>
    <div>${escapeHtml(pihak.unit || "")}</div>
    <div class="k2-space"></div>
    <div class="k2-nama">${escapeHtml(pihak.nama || "")}</div>
    <div>${escapeHtml(pihak.bawah || "")}</div>
  </td>`;
  return `<table class="k2-sign"><tr>${blok(kiri)}${blok(kanan)}</tr></table>`;
}

function ttdPpkTengah(p) {
  return `<div class="k2-ttd-tengah" data-id-peran="ppk" data-ttd-nama="${escapeHtml(p.ppkNama || "")}">
    <div>Mengetahui / Menyetujui</div>
    <div>Pejabat Pembuat Komitmen</div>
    <div class="k2-space"></div>
    <div class="k2-nama">${escapeHtml(p.ppkNama || "")}</div>
    <div>${escapeHtml(nipTeks(p.ppkNip))}</div>
  </div>`;
}

function kepalaLampiranK2(judul, nomor, tanggal) {
  return `<h3 class="ka-title">${judul}</h3>
    <p class="ka-nomor">Nomor: ${nomor}<br/>Tanggal: ${tanggal}</p>`;
}

function lampiranK2Html(docId, kepala, isi, ttd) {
  return `<div class="k2-doc k2-lampiran" id="print-area-${docId}" data-print-doc="${docId}">
    <table class="k2-lamp-sheet">
      <thead><tr><td>${kepala}</td></tr></thead>
      <tbody>
        <tr><td>${isi}</td></tr>
        <tr class="k2-lamp-close"><td>${ttd}</td></tr>
      </tbody>
    </table>
  </div>`;
}

function ttdPemeriksa(contract) {
  const p = contract.pejabat || {};
  const s = contract.penyedia || {};
  return `<div class="k2-pemeriksa">
    <div class="k2-pemeriksa-title">Yang melakukan Pemeriksaan</div>
    <table class="k2-sign"><tr>
      <td data-id-peran="pptk" data-ttd-nama="${escapeHtml(p.pptkNama || "")}">
        <div>1. Pejabat Pelaksana Teknis Kegiatan (PPTK)</div>
        <div class="k2-space"></div>
        <div class="k2-nama">${escapeHtml(p.pptkNama || "")}</div>
        <div>${escapeHtml(nipTeks(p.pptkNip))}</div>
      </td>
      <td data-id-peran="direktur" data-ttd-nama="${escapeHtml(s.direktur || "")}">
        <div>2. Penyedia Jasa ${escapeHtml(s.nama || "")}</div>
        <div class="k2-space"></div>
        <div class="k2-nama">${escapeHtml(s.direktur || "")}</div>
        <div>${escapeHtml(s.jabatan || "Direktur")}</div>
      </td>
    </tr></table>
    ${ttdPpkTengah(p)}
  </div>`;
}

function itemAtauRingkas(contract) {
  const items = contract.items || [];
  if (items.length) return { items, ringkas: false };
  return {
    ringkas: true,
    items: [{
      id: "ringkas-paket",
      uraian: contract.namaPaket || "Paket belum diisi",
      spesifikasiTeknis: contract.namaPaket || "",
      vol: 1,
      satuan: "Paket",
      hargaSatuan: Number(contract.nilaiKontrak) || 0,
      ongkosKirim: 0,
      hasilPemeriksaan: "BAIK_SESUAI",
      catatanPemeriksaan: ""
    }]
  };
}

function bannerItemKosong(contract) {
  if ((contract.items || []).length) return "";
  if (contract.sourceType === "INTERNAL") return "";
  return `<div class="print-hidden no-print issue warn"><strong>Item Mode B belum dilengkapi</strong><div>Lampiran menampilkan satu baris ringkasan paket. Lengkapi item agar rincian pemeriksaan dan harga tercetak utuh.</div></div>`;
}

function tabelLampiranHarga(contract) {
  const pack = itemAtauRingkas(contract);
  const rows = pack.items.map((it, i) => `<tr>
    <td class="c">${i + 1}</td>
    <td>${escapeHtml(it.uraian || "")}</td>
    <td>${escapeHtml(it.spesifikasiTeknis || it.uraian || "")}</td>
    <td class="c">${escapeHtml(String(it.vol || 0))}</td>
    <td class="c">${escapeHtml(it.satuan || "")}</td>
    <td class="r">${uangSen(it.hargaSatuan)}</td>
    <td class="r">${uangSen(it.ongkosKirim || 0)}</td>
    <td class="r">${uangSen(totalBarisItem(it))}</td>
  </tr>`).join("");
  const total = pack.ringkas ? (Number(contract.nilaiKontrak) || 0) : grandTotalItems(contract);
  return `${bannerItemKosong(contract)}
    <table class="ka-table k2-table-8">
      <thead><tr>
        <th>No</th><th>Uraian Pekerjaan</th><th>Uraian Spesifikasi Teknis</th><th>Volume</th><th>Satuan</th>
        <th>Harga Satuan (Rp)</th><th>Ongkos Kirim (Rp)</th><th>Total Harga (Rp)</th>
      </tr></thead>
      <tbody>${rows}</tbody>
      <tfoot><tr><td colspan="7" class="r"><strong>Total</strong></td><td class="r"><strong>${uangSen(total)}</strong></td></tr></tfoot>
    </table>
    <p class="k2-terbilang"><strong>Terbilang:</strong> <em>${escapeHtml(terbilangRupiah(total))}</em></p>`;
}

function renderPpbj(state, contract, disb) {
  const meta = disb.dokumenMeta || {};
  const p = contract.pejabat || {};
  const s = contract.penyedia || {};
  const sk = contract.skPptk || defaultSkPptk();
  const tgl = formatTanggalHariIndo(meta.tanggalPpbj);
  return `${kopKlaster2(state)}<div class="k2-doc" id="print-area-ppbj" data-print-doc="ppbj">
    <h3 class="ka-title">BERITA ACARA PEMERIKSAAN PEKERJAAN</h3>
    <p class="ka-nomor">Nomor: ${escapeHtml(meta.nomorPpbj || "-")}</p>
    <p class="ka-p">${escapeHtml(tgl.tanggalPanjang)}, kami yang bertanda tangan di bawah ini, Pejabat Pelaksana Teknis Kegiatan, berdasarkan ${escapeHtml(labelJenisSkKlaster2(sk.jenisSk))} Nomor ${escapeHtml(sk.nomorSk || "-")} tanggal ${escapeHtml(formatTanggalIndo(sk.tanggalSk))} tentang ${escapeHtml(sk.tentang || "-")}, yaitu <span data-id-peran="pptk">${escapeHtml(p.pptkNama || "")}</span>, ${escapeHtml(nipTeks(p.pptkNip))}, telah melakukan pemeriksaan hasil pekerjaan dengan hasil pemeriksaan terlampir.</p>
    <table class="k2-id">
      <tr><td>Kegiatan</td><td>:</td><td>${escapeHtml(contract.kegiatan || "-")}</td></tr>
      <tr><td>Sub Kegiatan</td><td>:</td><td>${escapeHtml(contract.subKegiatan || "-")}</td></tr>
      <tr><td>Pekerjaan</td><td>:</td><td>${escapeHtml(contract.namaPaket || "-")}</td></tr>
      <tr><td>Sumber Dana</td><td>:</td><td>${escapeHtml(contract.sumberDana || "-")}</td></tr>
      <tr><td>Nama Perusahaan</td><td>:</td><td>${escapeHtml(s.nama || "-")}</td></tr>
      <tr><td>Alamat</td><td>:</td><td>${escapeHtml(s.alamat || "-")}</td></tr>
      <tr><td>Dasar ${escapeHtml(labelKontrak(contract))}</td><td>:</td><td>Nomor ${escapeHtml(contract.nomorKontrak || "-")} tanggal ${escapeHtml(formatTanggalIndo(contract.tanggalKontrak))}</td></tr>
      <tr><td>Lokasi pemeriksaan</td><td>:</td><td>${escapeHtml(meta.lokasiPemeriksaan || "Kota Batam")}</td></tr>
      <tr><td>Lokasi serah terima</td><td>:</td><td>${typeof htmlLokasiSerahTerimaCetak === "function" ? htmlLokasiSerahTerimaCetak(typeof daftarLokasiPencairan === "function" ? daftarLokasiPencairan(state, contract, disb) : meta.lokasiSerahTerimaList) : escapeHtml(meta.lokasiPemeriksaan || "Kota Batam")}</td></tr>
      <tr><td>Keterangan</td><td>:</td><td>dengan hasil pemeriksaan terlampir</td></tr>
    </table>
    <p class="ka-p">Demikian Berita Acara Pemeriksaan Pekerjaan ini dibuat dengan sebenarnya untuk dipergunakan sebagaimana mestinya.</p>
    ${ttdPemeriksa(contract)}
  </div>`;
}

function renderLampPpbj(state, contract, disb) {
  const meta = disb.dokumenMeta || {};
  const pack = itemAtauRingkas(contract);
  const rows = pack.items.map((it, i) => `<tr>
    <td class="c">${i + 1}</td>
    <td>${escapeHtml(it.uraian || "")}</td>
    <td class="c">${escapeHtml(String(it.vol || 0))}</td>
    <td class="c">${escapeHtml(it.satuan || "")}</td>
    <td class="c" data-hasil-ppbj="${escapeHtml(it.hasilPemeriksaan || "BAIK_SESUAI")}">${escapeHtml(hasilPemeriksaanLabel(it.hasilPemeriksaan))}${it.catatanPemeriksaan ? "<br/>" + escapeHtml(it.catatanPemeriksaan) : ""}</td>
  </tr>`).join("");
  const isi = `${barisMetaK2("Kegiatan", escapeHtml(contract.kegiatan || "-"))}
    ${barisMetaK2("Sub Kegiatan", escapeHtml(contract.subKegiatan || "-"))}
    ${barisMetaK2("Pekerjaan", escapeHtml(contract.namaPaket || "-"))}
    ${barisMetaK2("Tahun Anggaran / Sumber Dana", escapeHtml(String(contract.tahunAnggaran || "")) + " / " + escapeHtml(contract.sumberDana || "-"))}
    ${barisMetaK2("Lokasi pemeriksaan", escapeHtml(meta.lokasiPemeriksaan || "Kota Batam"))}
    ${barisMetaK2("Lokasi serah terima", typeof htmlLokasiSerahTerimaCetak === "function" ? htmlLokasiSerahTerimaCetak(typeof daftarLokasiPencairan === "function" ? daftarLokasiPencairan(state, contract, disb) : meta.lokasiSerahTerimaList) : escapeHtml(meta.lokasiPemeriksaan || "Kota Batam"))}
    ${bannerItemKosong(contract)}
    <table class="ka-table">
      <thead><tr><th>No</th><th>Uraian Pekerjaan</th><th>Jumlah</th><th>Satuan</th><th>Hasil</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>`;
  return `${kopKlaster2(state)}${lampiranK2Html(
    "lamp_ppbj",
    `<h3 class="ka-title">LAMPIRAN BERITA ACARA PEMERIKSAAN PEKERJAAN</h3>
    ${barisMetaK2("Nomor", escapeHtml(meta.nomorPpbj || "-"))}
    ${barisMetaK2("Tanggal", escapeHtml(formatTanggalIndo(meta.tanggalPpbj)))}`,
    isi,
    ttdPemeriksa(contract)
  )}`;
}

function renderBapp(state, contract, disb) {
  const meta = disb.dokumenMeta || {};
  const p = contract.pejabat || {};
  const s = contract.penyedia || {};
  const tgl = formatTanggalHariIndo(meta.tanggalBapp);
  const persen = Number(meta.persentaseSelesai);
  const progres = persen === 100 || !Number.isFinite(persen)
    ? "telah menyelesaikan 100%"
    : ("telah mencapai progres " + persen + "%");
  const rangkap = Number(meta.jumlahRangkap) || 3;
  const opd = state.opd || {};
  return `${kopKlaster2(state)}<div class="k2-doc" id="print-area-bapp" data-print-doc="bapp">
    <h3 class="ka-title">BERITA ACARA PENYELESAIAN PEKERJAAN</h3>
    <p class="ka-nomor">Nomor: ${escapeHtml(meta.nomorBapp || "-")}</p>
    <p class="ka-p">${escapeHtml(tgl.tanggalPanjang)}, kami yang bertanda tangan di bawah ini:</p>
    <div class="k2-pihak">
      <p><strong>Pihak Pertama</strong></p>
      ${barisMetaK2("Nama", `<span data-id-peran="ppk">${escapeHtml(p.ppkNama || "")}</span>`)}
      ${barisMetaK2("Jabatan", "Pejabat Pembuat Komitmen")}
      ${barisMetaK2("NIP", escapeHtml(p.ppkNip || "-"))}
      ${barisMetaK2("Alamat", escapeHtml(opd.alamat || "-"))}
    </div>
    <div class="k2-pihak">
      <p><strong>Pihak Kedua</strong></p>
      ${barisMetaK2("Nama", `<span data-id-peran="direktur">${escapeHtml(s.direktur || "")}</span>`)}
      ${barisMetaK2("Jabatan", escapeHtml(s.jabatan || "Direktur"))}
      ${barisMetaK2("Perusahaan", escapeHtml(s.nama || "-"))}
      ${barisMetaK2("Alamat", escapeHtml(s.alamat || "-"))}
      ${barisMetaK2("Pekerjaan", escapeHtml(contract.namaPaket || "-"))}
    </div>
    <p class="ka-p">Pihak Kedua ${escapeHtml(progres)} pekerjaan ${escapeHtml(contract.namaPaket || "")} berdasarkan ${escapeHtml(labelKontrak(contract))} Nomor ${escapeHtml(contract.nomorKontrak || "-")} tanggal ${escapeHtml(formatTanggalIndo(contract.tanggalKontrak))}.</p>
    <p class="ka-p">Berita Acara Penyelesaian Pekerjaan ini dibuat dalam ${rangkap} (${escapeHtml(terbilangCore(rangkap).toLowerCase())}) rangkap asli, masing-masing bermeterai cukup dan mempunyai kekuatan hukum yang sama, untuk dipergunakan sebagaimana mestinya.</p>
    ${ttdK2(
      { atas: "Pihak Kedua", jabatan: s.nama || "", unit: "", nama: s.direktur || "", bawah: s.jabatan || "Direktur", peran: "direktur" },
      { atas: "Pihak Pertama", jabatan: "Pejabat Pembuat Komitmen", unit: "Tahun Anggaran " + (contract.tahunAnggaran || ""), nama: p.ppkNama || "", bawah: nipTeks(p.ppkNip), peran: "ppk" }
    )}
  </div>`;
}

function renderBast(state, contract, disb) {
  const meta = disb.dokumenMeta || {};
  const p = contract.pejabat || {};
  const s = contract.penyedia || {};
  const tgl = formatTanggalHariIndo(meta.tanggalBast);
  const rangkap = Number(meta.jumlahRangkap) || 3;
  const opd = state.opd || {};
  return `${kopKlaster2(state)}<div class="k2-doc" id="print-area-bast" data-print-doc="bast">
    <h3 class="ka-title">BERITA ACARA SERAH TERIMA PEKERJAAN</h3>
    <p class="ka-nomor">NOMOR: ${escapeHtml(meta.nomorBast || "-")}</p>
    <p class="ka-p">${escapeHtml(tgl.tanggalPanjang)}, kami yang bertanda tangan di bawah ini:</p>
    <div class="k2-pihak">
      <p><strong>Pihak Pertama (yang Menerima)</strong></p>
      ${barisMetaK2("Nama", `<span data-id-peran="ppk">${escapeHtml(p.ppkNama || "")}</span>`)}
      ${barisMetaK2("Jabatan", "Pejabat Pembuat Komitmen")}
      ${barisMetaK2("NIP", escapeHtml(p.ppkNip || "-"))}
      ${barisMetaK2("Alamat", escapeHtml(opd.alamat || "-"))}
    </div>
    <div class="k2-pihak">
      <p><strong>Pihak Kedua (yang Menyerahkan)</strong></p>
      ${barisMetaK2("Nama", `<span data-id-peran="direktur">${escapeHtml(s.direktur || "")}</span>`)}
      ${barisMetaK2("Jabatan", escapeHtml(s.jabatan || "Direktur"))}
      ${barisMetaK2("Perusahaan", escapeHtml(s.nama || "-"))}
      ${barisMetaK2("Alamat", escapeHtml(s.alamat || "-"))}
    </div>
    <p class="ka-p">Berdasarkan Berita Acara Pemeriksaan Pekerjaan Nomor <span data-nomor-ppbj>${escapeHtml(meta.nomorPpbj || "-")}</span> tanggal <span data-tanggal-ppbj>${escapeHtml(formatTanggalIndo(meta.tanggalPpbj))}</span>, kedua belah pihak menerangkan hal-hal sebagai berikut.</p>
    ${barisMetaK2("Kegiatan", escapeHtml(contract.kegiatan || "-"))}
    ${barisMetaK2("Sub Kegiatan", escapeHtml(contract.subKegiatan || "-"))}
    ${barisMetaK2("Pekerjaan", escapeHtml(contract.namaPaket || "-"))}
    ${barisMetaK2("Lokasi serah terima", typeof htmlLokasiSerahTerimaCetak === "function" ? htmlLokasiSerahTerimaCetak(typeof daftarLokasiPencairan === "function" ? daftarLokasiPencairan(state, contract, disb) : meta.lokasiSerahTerimaList) : escapeHtml(meta.lokasiPemeriksaan || "Kota Batam"))}
    <p class="k2-pasal"><strong>Pasal I</strong></p>
    <ol class="ka-ol">
      <li>Pihak Kedua menyerahkan hasil pekerjaan ${escapeHtml(contract.namaPaket || "")} sesuai ${escapeHtml(labelKontrak(contract))} Nomor ${escapeHtml(contract.nomorKontrak || "-")} tanggal ${escapeHtml(formatTanggalIndo(contract.tanggalKontrak))} kepada Pihak Pertama pada lokasi ${escapeHtml(typeof kalimatLokasiSerahTerima === "function" ? kalimatLokasiSerahTerima(typeof daftarLokasiPencairan === "function" ? daftarLokasiPencairan(state, contract, disb) : meta.lokasiSerahTerimaList) : (meta.lokasiPemeriksaan || "Kota Batam"))}.</li>
      <li>Pihak Pertama menerima hasil pekerjaan tersebut yang dibiayai dari ${escapeHtml(contract.sumberDana || "-")} dan dilaksanakan oleh ${escapeHtml(s.nama || "-")}.</li>
    </ol>
    <p class="ka-p">Berita Acara Serah Terima Pekerjaan ini dibuat dalam ${rangkap} (${escapeHtml(terbilangCore(rangkap).toLowerCase())}) rangkap asli untuk dipergunakan sebagaimana mestinya.</p>
    ${ttdK2(
      { atas: "Pihak Kedua", jabatan: "Yang Menyerahkan", unit: s.nama || "", nama: s.direktur || "", bawah: s.jabatan || "Direktur", peran: "direktur" },
      { atas: "Pihak Pertama", jabatan: "Yang Menerima", unit: "Pejabat Pembuat Komitmen", nama: p.ppkNama || "", bawah: nipTeks(p.ppkNip), peran: "ppk" }
    )}
  </div>`;
}

function renderLampBast(state, contract, disb) {
  const meta = disb.dokumenMeta || {};
  const p = contract.pejabat || {};
  const s = contract.penyedia || {};
  const opd = state.opd || {};
  return `${kopKlaster2(state)}${lampiranK2Html(
    "lamp_bast",
    kepalaLampiranK2("LAMPIRAN BERITA ACARA SERAH TERIMA PEKERJAAN", escapeHtml(meta.nomorBast || "-"), escapeHtml(formatTanggalIndo(meta.tanggalBast))),
    tabelLampiranHarga(contract),
    ttdK2(
      { atas: "Penyedia", jabatan: s.nama || "", unit: "", nama: s.direktur || "", bawah: s.jabatan || "Direktur", peran: "direktur" },
      { atas: "PPK", jabatan: opd.namaOpd || "DINAS PENDIDIKAN", unit: "", nama: p.ppkNama || "", bawah: nipTeks(p.ppkNip), peran: "ppk" }
    )
  )}`;
}

function renderBaPeny(state, contract, disb) {
  const meta = disb.dokumenMeta || {};
  const p = contract.pejabat || {};
  const penyerah = ppkPenyerah(contract);
  const tgl = formatTanggalHariIndo(meta.tanggalBaPeny);
  const opd = state.opd || {};
  const kode = kodeKontrak(contract);
  return `${kopKlaster2(state)}<div class="k2-doc" id="print-area-ba_peny" data-print-doc="ba_peny" data-cek-ba-peny="1">
    <h3 class="ka-title">BERITA ACARA PENYERAHAN PEKERJAAN</h3>
    <p class="ka-nomor">NOMOR: ${escapeHtml(meta.nomorBaPeny || "-")}</p>
    <p class="ka-p">${escapeHtml(tgl.tanggalPanjang)}, kami yang bertanda tangan di bawah ini:</p>
    <div class="k2-pihak">
      <p><strong>Pihak Pertama (PA / yang Menerima)</strong></p>
      ${barisMetaK2("Nama", `<span data-id-peran="pa">${escapeHtml(p.paNama || "")}</span>`)}
      ${barisMetaK2("Jabatan", escapeHtml(p.paJabatan || "Pengguna Anggaran (PA)"))}
      ${barisMetaK2("NIP", escapeHtml(p.paNip || "-"))}
      ${barisMetaK2("Alamat", escapeHtml(opd.alamat || "-"))}
    </div>
    <div class="k2-pihak">
      <p><strong>Pihak Kedua (PPK / yang Menyerahkan)</strong></p>
      ${barisMetaK2("Nama", `<span data-id-peran="ppk" data-pihak-kedua-badan>${escapeHtml(penyerah.nama)}</span>`)}
      ${barisMetaK2("Jabatan", "Pejabat Pembuat Komitmen")}
      ${barisMetaK2("NIP", escapeHtml(penyerah.nip || "-"))}
      ${barisMetaK2("Alamat", escapeHtml(opd.alamat || "-"))}
    </div>
    <table class="k2-id">
      <tr><td>Nomor ${escapeHtml(kode)}</td><td>:</td><td data-nomor-kontrak>${escapeHtml(contract.nomorKontrak || "-")}</td></tr>
      <tr><td>Tanggal ${escapeHtml(kode)}</td><td>:</td><td>${escapeHtml(formatTanggalIndo(contract.tanggalKontrak))}</td></tr>
      <tr><td>Nomor BAPP</td><td>:</td><td>${escapeHtml(meta.nomorBapp || "-")}</td></tr>
      <tr><td>Tanggal BAPP</td><td>:</td><td>${escapeHtml(formatTanggalIndo(meta.tanggalBapp))}</td></tr>
      <tr><td>Nomor BAST</td><td>:</td><td data-nomor-bast>${escapeHtml(meta.nomorBast || "-")}</td></tr>
      <tr><td>Tanggal BAST</td><td>:</td><td>${escapeHtml(formatTanggalIndo(meta.tanggalBast))}</td></tr>
      <tr><td>Pekerjaan</td><td>:</td><td>${escapeHtml(contract.namaPaket || "-")}</td></tr>
    </table>
    <p class="ka-p" data-kalimat-terima>Pihak Kedua menyerahkan Barang/Jasa dimaksud kepada Pihak Pertama, dan Pihak Pertama menyatakan menerima pekerjaan ini dari Pihak Kedua atas paket ${escapeHtml(contract.namaPaket || "")}.</p>
    <p class="ka-p">Berita Acara Penyerahan Pekerjaan ini dibuat untuk dipergunakan sebagaimana mestinya.</p>
    ${ttdK2(
      { atas: "Pihak Pertama", jabatan: p.paJabatan || "Pengguna Anggaran (PA)", unit: "TAHUN ANGGARAN " + (contract.tahunAnggaran || ""), nama: p.paNama || "", bawah: nipTeks(p.paNip), peran: "pa" },
      { atas: "Pihak Kedua", jabatan: "Pejabat Pembuat Komitmen", unit: "TAHUN ANGGARAN " + (contract.tahunAnggaran || ""), nama: penyerah.nama, bawah: nipTeks(penyerah.nip), peran: "ppk" }
    )}
  </div>`;
}

function renderLampBaPeny(state, contract, disb) {
  const meta = disb.dokumenMeta || {};
  const p = contract.pejabat || {};
  const penyerah = ppkPenyerah(contract);
  return `${kopKlaster2(state)}${lampiranK2Html(
    "lamp_ba_peny",
    kepalaLampiranK2("LAMPIRAN BERITA ACARA PENYERAHAN BARANG/JASA", escapeHtml(meta.nomorBaPeny || "-"), escapeHtml(formatTanggalIndo(meta.tanggalLampBaPeny || meta.tanggalBaPeny))),
    tabelLampiranHarga(contract),
    ttdK2(
      { atas: "YANG MENERIMA", jabatan: p.paJabatan || "Pengguna Anggaran (PA)", unit: "", nama: p.paNama || "", bawah: nipTeks(p.paNip), peran: "pa" },
      { atas: "YANG MENYERAHKAN", jabatan: "Pejabat Pembuat Komitmen", unit: "", nama: penyerah.nama, bawah: nipTeks(penyerah.nip), peran: "ppk" }
    )
  )}`;
}

function renderKlaster2(state, docId, contract, disb) {
  if (docId === "ppbj") return renderPpbj(state, contract, disb);
  if (docId === "lamp_ppbj") return renderLampPpbj(state, contract, disb);
  if (docId === "bapp") return renderBapp(state, contract, disb);
  if (docId === "bast") return renderBast(state, contract, disb);
  if (docId === "lamp_bast") return renderLampBast(state, contract, disb);
  if (docId === "ba_peny") return renderBaPeny(state, contract, disb);
  if (docId === "lamp_ba_peny") return renderLampBaPeny(state, contract, disb);
  return "";
}

function bulanRomawiDariNomor(nomor) {
  const m = String(nomor || "").toUpperCase().match(/\/([IVXLCDM]+)\/(\d{4})\s*$/);
  return m ? m[1] : "";
}

function paketMemuatKonsumsi(contract) {
  const teks = [contract.namaPaket].concat((contract.items || []).map((it) => (it.uraian || "") + " " + (it.spesifikasiTeknis || ""))).join(" ").toLowerCase();
  return /makan|minum|konsumsi/.test(teks);
}

function guardKlaster2(state, contract, disb) {
  const issues = [];
  if (!contract || !disb) return issues;
  const meta = disb.dokumenMeta || {};
  const htmlGabung = KLASTER2_DOC_IDS.map((id) => renderKlaster2(state, id, contract, disb)).join("\n");
  const teks = htmlGabung.replace(/<[^>]+>/g, " ");
  if (/#REF!/i.test(teks) || /#NAME\?/i.test(teks)) {
    issues.push({ level: "error", title: "Teks rusak pada dokumen Klaster 2", detail: "Ditemukan #REF! atau #NAME?." });
  }
  if (/nasi kotak/i.test(teks) || /snack box/i.test(teks)) {
    issues.push({ level: "error", title: "Sisa template katering", detail: "Dokumen masih memuat Nasi Kotak atau Snack Box." });
  }
  if (/konsumsi/i.test(teks) && !paketMemuatKonsumsi(contract)) {
    issues.push({ level: "error", title: "Kata konsumsi tidak sesuai paket", detail: "Teks bebas memuat konsumsi, sementara uraian paket bukan makanan atau minuman." });
  }
  const htmlPeny = renderKlaster2(state, "ba_peny", contract, disb);
  if (/dari Pihak Pertama/i.test(htmlPeny)) {
    issues.push({ level: "error", title: "Kalimat penerimaan BA Penyerahan keliru", detail: "Kalimat menerima masih memakai dari Pihak Pertama." });
  }
  const box = document.createElement("div");
  box.innerHTML = htmlPeny;
  const badan = box.querySelector("[data-pihak-kedua-badan]");
  const ttdKanan = box.querySelector(".k2-sign td:last-child");
  const namaBadan = badan ? badan.textContent.trim() : "";
  const namaTtd = ttdKanan ? (ttdKanan.getAttribute("data-ttd-nama") || "").trim() : "";
  if (namaBadan && namaTtd && namaBadan !== namaTtd) {
    issues.push({ level: "error", title: "Pihak Kedua BA Penyerahan tidak tunggal", detail: namaBadan + " berbeda dari tanda tangan " + namaTtd });
  }
  const penyerah = ppkPenyerah(contract);
  if (namaSama(contract.pejabat && contract.pejabat.paNama, penyerah.nama)) {
    issues.push({ level: "warn", title: "PA merangkap PPK pada paket ini", detail: "PA merangkap PPK pada paket ini — pastikan penulisan penandatangan sesuai kebijakan audit instansi Anda" });
  }
  const tglPeny = parseDateSafe(meta.tanggalBaPeny);
  const romawi = bulanRomawiDariNomor(meta.nomorBaPeny);
  if (tglPeny && romawi && romawi !== BULAN_ROMAWI[tglPeny.getMonth() + 1]) {
    issues.push({ level: "warn", title: "Bulan Romawi BA Penyerahan tidak sesuai tanggal", detail: meta.nomorBaPeny + " tidak sesuai " + formatTanggalIndo(meta.tanggalBaPeny) });
  }
  if (contract.sourceType !== "INTERNAL" && !(contract.items || []).length) {
    issues.push({ level: "warn", title: "Item Mode B belum diisi", detail: "lamp_ppbj, lamp_bast, dan lamp_ba_peny menampilkan ringkasan paket." });
  }
  const urut = [
    ["tanggal kontrak", contract.tanggalKontrak],
    ["PPBJ", meta.tanggalPpbj],
    ["BAPP", meta.tanggalBapp],
    ["BAST", meta.tanggalBast],
    ["BA Penyerahan", meta.tanggalBaPeny]
  ];
  for (let i = 1; i < urut.length; i++) {
    const a = parseDateSafe(urut[i - 1][1]);
    const b = parseDateSafe(urut[i][1]);
    if (a && b && b < a) {
      issues.push({ level: "error", title: "Kronologi Klaster 2 tidak urut", detail: urut[i][0] + " mendahului " + urut[i - 1][0] });
    }
  }
  return issues;
}

function applyKlaster2PrintPage(state) {
  const f4 = state.ui && state.ui.cairUkuranKertas === "F4";
  const doc = (typeof PRINT_DOCUMENTS !== "undefined" ? PRINT_DOCUMENTS : []).find((item) => item.id === (state.ui && state.ui.cairDocId));
  const landscape = Boolean(doc && doc.orientasi === "landscape");
  let tag = document.getElementById("print-page-style");
  if (!tag) {
    tag = document.createElement("style");
    tag.id = "print-page-style";
    document.head.appendChild(tag);
  }
  const pageSize = landscape ? (f4 ? "330mm 215mm" : "A4 landscape") : (f4 ? "215mm 330mm" : "A4 portrait");
  tag.textContent = "@media print { @page { size: " + pageSize + "; margin: 10mm; } }";
}

function klaster2PaperClass(state) {
  const f4 = state.ui && state.ui.cairUkuranKertas === "F4" ? " paper-f4" : " paper-a4-doc";
  const doc = (typeof PRINT_DOCUMENTS !== "undefined" ? PRINT_DOCUMENTS : []).find((item) => item.id === (state.ui && state.ui.cairDocId));
  const land = doc && doc.orientasi === "landscape" ? " landscape" : "";
  return ("paper-ka" + f4 + land).trim();
}
