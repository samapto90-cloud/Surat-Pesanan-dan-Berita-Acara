let state = getDefaultState();
let confirmCb = null;
let dpaUrl = "";
let dpaReady = false;
let auth = emptyAuth();
let session = null;

const titles = {
  dashboard: ["Dashboard", "Ringkasan paket, kontrak, dan pembayaran"],
  dpa: ["Rujukan DPA", "Unggah dokumen anggaran untuk dicek saat menyusun SP dan BA"],
  master: ["Master Data", "OPD, pejabat, penyedia, dan anggaran"],
  input: ["Input Paket", "Satu sumber data untuk Surat Pesanan dan BA"],
  kontrak: ["Dokumen Kontrak", "Pilih nomor kontrak, lalu buka HPS dan berita acara"],
  pencairan: ["Pencairan & Pembayaran", "Register pembayaran internal dan eksternal"],
  jejak: ["Jejak aktivitas", "Catatan siapa mengerjakan apa pada tahun anggaran ini"],
  pengguna: ["Pengguna & peran", "Kelola akun, peran, dan tahun anggaran"]
};

function toast(msg) {
  const el = document.getElementById("toast");
  el.hidden = false;
  el.textContent = msg;
  setTimeout(() => { el.hidden = true; }, 2400);
}

function persist() { saveState(state); }

function currentYear() {
  return (session && session.year) || state.opd.tahunAnggaran || "2026";
}

function noteActivity(action, detail) {
  if (!session) return;
  logActivity(auth, session, action, detail);
  auth = loadAuth();
}

function koreksiPaperClass(state) {
  const cfg = state.koreksi || {};
  const f4 = cfg.ukuranKertas === "F4" ? " paper-f4" : " paper-a4-doc";
  const land = cfg.orientasi === "landscape" ? " landscape" : "";
  return ("paper-ka" + f4 + land).trim();
}

function field(path, label, value, type = "text") {
  return `<div class="field"><label>${label}</label><input data-path="${path}" type="${type}" value="${escapeHtml(value)}" /></div>`;
}

function applyRoleChrome() {
  document.querySelectorAll("[data-nav]").forEach((btn) => {
    btn.hidden = !canOpenPage(auth, session, btn.dataset.nav);
  });
  document.getElementById("user-name").textContent = session ? session.nama : "-";
  document.getElementById("user-role").textContent = session ? roleLabel(auth, session.roleId) : "-";
  const yearSwitch = document.getElementById("year-switch");
  yearSwitch.innerHTML = auth.years.map((y) => `<option value="${escapeHtml(y)}" ${session && session.year === y ? "selected" : ""}>${escapeHtml(y)}</option>`).join("");
  const resetBtn = document.getElementById("btn-reset");
  resetBtn.hidden = !(session && session.roleId === "admin");
}

function navigate(page) {
  if (!session) return;
  if (!titles[page] || !canOpenPage(auth, session, page)) page = canOpenPage(auth, session, "dashboard") ? "dashboard" : (findRole(auth, session.roleId).pages[0] || "dashboard");
  state.ui.page = page;
  persist();
  applyRoleChrome();
  document.querySelectorAll("[data-nav]").forEach((btn) => btn.classList.toggle("active", btn.dataset.nav === page));
  document.getElementById("page-title").textContent = titles[page][0];
  document.getElementById("page-sub").textContent = titles[page][1];
  document.getElementById("mode-badge").textContent = state.kontrak.mode;
  document.getElementById("pkg-title").textContent = state.kontrak.namaPaket || "Paket belum diisi";
  document.getElementById("ta-label").textContent = state.opd.tahunAnggaran;
  const issues = runGuardrails(state);
  const err = issues.filter((i) => i.level === "error").length;
  document.getElementById("guard-count").textContent = err || issues.length || "OK";
  document.getElementById("btn-save").hidden = !canEditPage(auth, session, page);
  const view = document.getElementById("view");
  view.classList.toggle("readonly", !canEditPage(auth, session, page));
  if (page === "dashboard") view.innerHTML = renderDashboard();
  if (page === "dpa") view.innerHTML = renderDpaPage();
  if (page === "master") view.innerHTML = renderMaster();
  if (page === "input") view.innerHTML = renderInput();
  if (page === "kontrak") {
    view.innerHTML = renderKontrakPage();
    document.getElementById("page-sub").textContent = state.ui.kontrakPicked
      ? "HPS dan berita acara untuk " + (state.kontrak.nomor.spk || "kontrak terpilih")
      : "Pilih nomor dokumen kontrak terlebih dahulu";
  }
  if (page === "pencairan") {
    view.innerHTML = renderPencairanPembayaranPage(state);
    if (state.ui.cairDetailId && state.ui.cairDetailTab === "cetak") {
      if (typeof applyTahap2bPrintPage === "function") applyTahap2bPrintPage(state);
      else if (typeof applyKlaster2PrintPage === "function") applyKlaster2PrintPage(state);
    }
    document.getElementById("page-sub").textContent = state.ui.cairDetailId
      ? "Detail pencairan dan dokumen cetak"
      : "Riwayat pembayaran, kontrak siap cair, dan kartu kendali pagu";
  }
  if (page === "jejak") view.innerHTML = renderActivityPage();
  if (page === "pengguna") view.innerHTML = renderUsersPage();
}

function renderDashboard() {
  const tot = calcTotals(state);
  const issues = runGuardrails(state);
  const pct = tot.totalKontrak ? Math.min(100, Math.round((tot.totalPencairan / tot.totalKontrak) * 100)) : 0;
  return `<div class="grid">
    <div class="hero">
      <div>
        <div class="muted" style="color:#d4a63e">${escapeHtml(state.opd.pemda)} · ${escapeHtml(state.opd.namaOpd)}</div>
        <h2>${escapeHtml(state.kontrak.namaPaket)}</h2>
        <p>Mode ${escapeHtml(state.kontrak.mode)} · RUP ${escapeHtml(state.anggaran.kodeRup)} · TA ${escapeHtml(state.opd.tahunAnggaran)}${session ? " · " + escapeHtml(session.nama) + " (" + escapeHtml(roleLabel(auth, session.roleId)) + ")" : ""}</p>
      </div>
      <div class="row-actions">
        <button class="btn" data-nav="dpa">Rujukan DPA</button>
        <button class="btn" data-nav="kontrak">Dokumen kontrak</button>
        <button class="btn" data-nav="pencairan">Pencairan & Pembayaran</button>
      </div>
    </div>
    <div class="grid grid-4">
      <div class="card"><div class="muted">Pagu DPA</div><div class="kpi">${formatRupiah(state.anggaran.pagu)}</div><div class="muted">${hasDpaFile(state) ? "Rujukan: " + escapeHtml(state.dpa.fileName) : "DPA belum diunggah"}</div></div>
      <div class="card"><div class="muted">Nilai kontrak</div><div class="kpi">${formatRupiah(tot.totalKontrak)}</div></div>
      <div class="card"><div class="muted">Realisasi pencairan</div><div class="kpi">${formatRupiah(tot.totalPencairan)}</div><div class="muted">${pct}% · ${state.pencairan.length} termin</div></div>
      <div class="card"><div class="muted">Sisa kontrak</div><div class="kpi">${formatRupiah(tot.sisaKontrak)}</div><div class="muted">${issues.length ? issues.length + " catatan konsistensi" : "Siap cetak"}</div></div>
    </div>
    <div class="card">
      <h3>Item pekerjaan</h3>
      <table class="data"><thead><tr><th>Uraian</th><th>Vol</th><th class="right">HPS</th><th class="right">Negosiasi + ongkir</th></tr></thead>
      <tbody>${state.kontrak.items.map((it) => `<tr><td>${escapeHtml(it.uraian)}</td><td>${it.volNego} ${escapeHtml(it.satuan)}</td><td class="right">${formatRupiah(lineTotal(it, "volHps", "hargaHps"))}</td><td class="right">${formatRupiah(lineTotal(it, "volNego", "hargaNego"))}</td></tr>`).join("")}</tbody></table>
    </div>
  </div>`;
}

function renderDpaPreview() {
  if (!hasDpaFile(state)) {
    return `<div class="dpa-preview"><div class="dpa-empty">Belum ada berkas DPA. Unggah PDF atau gambar agar dapat dibuka sebagai rujukan saat mengisi pagu, kegiatan, dan kode rekening.</div></div>`;
  }
  if (!dpaUrl) {
    return `<div class="dpa-preview"><div class="dpa-empty">${dpaReady ? "Berkas DPA tidak ditemukan di peramban ini. Unggah ulang dokumennya." : "Memuat rujukan DPA..."}</div></div>`;
  }
  const isImage = String(state.dpa.mimeType || "").startsWith("image/");
  const media = isImage
    ? `<img src="${dpaUrl}" alt="Rujukan DPA ${escapeHtml(state.dpa.fileName)}" />`
    : `<iframe src="${dpaUrl}" title="Rujukan DPA ${escapeHtml(state.dpa.fileName)}"></iframe>`;
  return `<div class="dpa-preview">${media}</div>`;
}

function renderDpaPage() {
  const a = state.anggaran;
  const uploaded = hasDpaFile(state);
  return `<div class="dpa-layout">
    <div class="grid">
      <div class="card">
        <h3>Unggah DPA</h3>
        <div class="dropzone" id="dpa-drop">
          <strong>Letakkan berkas DPA di sini</strong>
          <p class="muted">PDF, JPG, PNG, atau WEBP. Maksimal 20 MB. Berkas hanya tersimpan di peramban ini.</p>
          <div class="row-actions" style="justify-content:center;margin-top:12px">
            <label class="btn btn-primary" for="dpa-file">Pilih berkas DPA</label>
            <input id="dpa-file" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp" hidden />
          </div>
        </div>
        ${uploaded ? `<div class="dpa-meta">
          <div><strong>${escapeHtml(state.dpa.fileName)}</strong></div>
          <div class="muted">${escapeHtml(formatFileSize(state.dpa.size))} · ${escapeHtml(state.dpa.mimeType || "berkas")} · ${escapeHtml(state.dpa.uploadedAt || "-")}</div>
        </div>
        <div class="row-actions">
          <button type="button" class="btn" id="btn-dpa-open" ${dpaUrl ? "" : "disabled"}>Buka di tab baru</button>
          <button type="button" class="btn btn-danger" id="btn-dpa-remove">Hapus DPA</button>
        </div>` : `<p class="muted" style="margin-top:12px">Belum ada DPA rujukan.</p>`}
      </div>
      <div class="card">
        <h3>Nilai yang dicek ke DPA</h3>
        <ul class="ref-list">
          <li>Sumber dana: ${escapeHtml(a.sumberDana)}</li>
          <li>Kegiatan: ${escapeHtml(a.kegiatan)}</li>
          <li>Sub kegiatan: ${escapeHtml(a.subKegiatan)}</li>
          <li>Kode rekening: ${escapeHtml(a.kodeRekening)}</li>
          <li>Uraian belanja: ${escapeHtml(a.uraianBelanja)}</li>
          <li>Pagu DPA: ${formatRupiah(a.pagu)}</li>
          <li>Kode RUP: ${escapeHtml(a.kodeRup)}</li>
        </ul>
        <div class="row-actions" style="margin-top:12px"><button type="button" class="btn" data-nav="master">Ubah data anggaran</button></div>
      </div>
      <div class="card">
        <h3>Catatan rujukan</h3>
        <div class="field"><label>Catatan dari DPA</label><textarea data-path="dpa.catatan" rows="5" placeholder="Contoh: pagu sub kegiatan, kode rekening, atau halaman DPA">${escapeHtml(state.dpa.catatan)}</textarea></div>
      </div>
    </div>
    ${renderDpaPreview()}
  </div>`;
}

function renderMaster() {
  const pejabat = Object.entries(state.pejabat).map(([key, p]) => `<div class="card">
    <h3>${escapeHtml(p.jabatan)}</h3>
    ${field("pejabat." + key + ".jabatan", "Jabatan", p.jabatan)}
    ${field("pejabat." + key + ".nama", "Nama", p.nama)}
    ${field("pejabat." + key + ".nip", "NIP", p.nip)}
    ${["pa", "ppk", "kpa", "kabid"].includes(key) ? field("pejabat." + key + ".jabatanResmi", "Jabatan resmi", p.jabatanResmi || p.jabatan) + field("pejabat." + key + ".unitKerja", "Unit kerja", p.unitKerja || "") + field("pejabat." + key + ".alamatUnit", "Alamat unit", p.alamatUnit || "") : ""}
    ${key === "pp" ? field("pejabat.pp.skNomor", "Nomor SK", p.skNomor || "") : ""}
  </div>`).join("");
  return `<div class="grid">
    <div class="card"><h3>Identitas OPD</h3><div class="grid grid-3">
      ${field("opd.pemda", "Pemerintah daerah", state.opd.pemda)}
      ${field("opd.namaOpd", "Nama OPD", state.opd.namaOpd)}
      ${field("opd.tahunAnggaran", "Tahun anggaran", state.opd.tahunAnggaran)}
      ${field("opd.alamat", "Alamat", state.opd.alamat)}
      ${field("opd.kodePos", "Kode pos", state.opd.kodePos)}
      ${field("opd.telepon", "Telepon", state.opd.telepon)}
      ${field("opd.faksimile", "Faksimile", state.opd.faksimile)}
      ${field("opd.website", "Website", state.opd.website)}
      ${field("opd.laman", "Laman", state.opd.laman || state.opd.website)}
      ${field("opd.email", "Email", state.opd.email)}
    </div>
    <div class="field"><label>Logo Pemkot (opsional)</label><input id="logo-file" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" /></div>
    ${state.opd.logoDataUrl ? `<div class="row-actions"><img src="${state.opd.logoDataUrl}" alt="Logo terunggah" style="height:56px" /><button type="button" class="btn btn-small" id="btn-logo-remove">Hapus logo</button></div>` : `<p class="muted">Jika logo belum diunggah, kop memakai lambang dari kop dinas.</p>`}
    </div>
    <div class="grid grid-2">${pejabat}</div>
    <div class="grid grid-2">
      <div class="card"><h3>Penyedia</h3>
        ${field("rekanan.nama", "Nama perusahaan", state.rekanan.nama)}
        ${field("rekanan.direktur", "Direktur", state.rekanan.direktur)}
        ${field("rekanan.jabatan", "Jabatan", state.rekanan.jabatan)}
        ${field("rekanan.alamat", "Alamat", state.rekanan.alamat)}
        ${field("rekanan.npwp", "NPWP", state.rekanan.npwp)}
        <div class="field"><label>Status PKP</label><select data-path="rekanan.statusPkp"><option value="" ${!state.rekanan.statusPkp ? "selected" : ""}>Belum dipilih</option><option value="NON_PKP" ${state.rekanan.statusPkp === "NON_PKP" ? "selected" : ""}>Non-PKP</option><option value="PKP" ${state.rekanan.statusPkp === "PKP" ? "selected" : ""}>PKP</option></select></div>
        ${field("rekanan.bank", "Bank", state.rekanan.bank)}
        ${field("rekanan.noRek", "Nomor rekening", state.rekanan.noRek)}
      </div>
      <div class="card"><h3>Anggaran / DPA</h3>
        <p class="muted">${hasDpaFile(state) ? "Rujukan terunggah: " + escapeHtml(state.dpa.fileName) : "Belum ada berkas DPA rujukan."}</p>
        <div class="row-actions" style="margin-bottom:12px"><button type="button" class="btn" data-nav="dpa">${hasDpaFile(state) ? "Buka rujukan DPA" : "Unggah DPA"}</button></div>
        ${field("anggaran.sumberDana", "Sumber dana", state.anggaran.sumberDana)}
        ${field("anggaran.kegiatan", "Kegiatan", state.anggaran.kegiatan)}
        ${field("anggaran.subKegiatan", "Sub kegiatan", state.anggaran.subKegiatan)}
        ${field("anggaran.kodeRekening", "Kode rekening", state.anggaran.kodeRekening)}
        ${field("anggaran.uraianBelanja", "Uraian belanja", state.anggaran.uraianBelanja)}
        ${field("anggaran.pagu", "Pagu DPA", state.anggaran.pagu, "number")}
        ${field("anggaran.kodeRup", "Kode RUP", state.anggaran.kodeRup)}
        ${field("anggaran.noSk", "Nomor SK", state.anggaran.noSk)}
        ${field("anggaran.tglSk", "Tanggal SK", state.anggaran.tglSk, "date")}
      </div>
    </div>
  </div>`;
}

function renderInput() {
  const k = state.kontrak;
  const tab = state.ui.inputTab;
  const tabs = [
    ["umum", "Mode & paket"],
    ["nomor", "Nomor & tanggal"],
    ["items", "Item pekerjaan"]
  ];
  if (k.mode === "SPK") tabs.push(["koreksi", "Koreksi aritmatik"], ["jadwal", "Jadwal & evaluasi"]);
  let body = "";
  if (tab === "umum") {
    body = `<div class="grid grid-2">
      <button class="btn ${k.mode === "SP" ? "btn-primary" : ""}" data-mode="SP">SP — Surat Pesanan</button>
      <button class="btn ${k.mode === "SPK" ? "btn-primary" : ""}" data-mode="SPK">SPK — Pengadaan Langsung</button>
    </div>
    <div class="grid grid-2" style="margin-top:12px">
      <div class="field"><label>Jenis pengadaan</label>
        <select data-path="kontrak.jenisPengadaan">
          ${["BARANG","JASA_LAINNYA","KONSTRUKSI","JASA_KONSULTANSI"].map((v) => `<option ${k.jenisPengadaan === v ? "selected" : ""}>${v}</option>`).join("")}
        </select>
      </div>
      <div class="field"><label>Jenis belanja</label>
        <select data-path="kontrak.jenisBelanja">
          <option value="BARANG_JASA" ${k.jenisBelanja === "BARANG_JASA" ? "selected" : ""}>Barang / Jasa</option>
          <option value="MODAL" ${k.jenisBelanja === "MODAL" ? "selected" : ""}>Modal</option>
        </select>
      </div>
      ${field("kontrak.namaPaket", "Nama paket", k.namaPaket)}
      ${field("kontrak.objekPekerjaan", "Objek pekerjaan", k.objekPekerjaan || k.namaPaket)}
      ${field("kontrak.lokasi", "Lokasi", k.lokasi)}
      ${field("kontrak.tkdnPersen", "TKDN (%)", k.tkdnPersen, "number")}
      ${field("kontrak.syaratKhususSp", "Syarat khusus SP", k.syaratKhususSp)}
    </div>
    <label><input type="checkbox" data-path="kontrak.ftzBatamNote" ${k.ftzBatamNote ? "checked" : ""}/> Sertakan klausul FTZ Batam</label>`;
  }
  if (tab === "nomor") {
    const pairs = k.mode === "SPK"
      ? [["undangan","Undangan"],["penawaran","Penawaran"],["koreksi","Koreksi"],["negosiasi","Negosiasi"],["sppbj","SPPBJ"],["spk", k.mode],["spmk","SPMK"],["tkdn","TKDN"]]
      : [["sppbj","SPPBJ"],["spk","SP"],["spmk","SPMK"],["tkdn","TKDN"]];
    body = pairs.map(([key, label]) => `<div class="grid grid-2">${field("kontrak.nomor." + key, "Nomor " + label, k.nomor[key])}${field("kontrak.tanggal." + key, "Tanggal " + label, k.tanggal[key], "date")}</div>`).join("")
      + `<div class="grid grid-2">${field("kontrak.tanggal.mulai", "Mulai pelaksanaan", k.tanggal.mulai, "date")}${field("kontrak.tanggal.selesai", "Selesai pelaksanaan", k.tanggal.selesai, "date")}</div>`;
  }
  if (tab === "items") {
    body = `<div class="row-actions" style="margin-bottom:10px"><button class="btn btn-primary" id="add-item">Tambah item</button><button type="button" class="btn" id="btn-salin-koreksi">Salin dari Harga Koreksi</button></div>` +
      k.items.map((it, idx) => `<div class="item-card">
        <div class="row-actions" style="justify-content:space-between"><strong>Item ${idx + 1}</strong><button class="btn btn-small" data-del-item="${idx}">Hapus</button></div>
        <div class="grid grid-4">
          <div class="field"><label>Kode</label><input data-item="${idx}" data-field="kode" value="${escapeHtml(it.kode || "")}" /></div>
          <div class="field"><label>Jenis baris</label><select data-item="${idx}" data-field="jenisBaris"><option value="item" ${it.jenisBaris !== "header" ? "selected" : ""}>Item</option><option value="header" ${it.jenisBaris === "header" ? "selected" : ""}>Judul kelompok</option></select></div>
          <div class="field"><label>Jenis item</label><select data-item="${idx}" data-field="jenisItem"><option value="HS" ${it.jenisItem !== "LS" ? "selected" : ""}>HS</option><option value="LS" ${it.jenisItem === "LS" ? "selected" : ""}>LS</option></select></div>
          <div class="field"><label>Satuan</label><input data-item="${idx}" data-field="satuan" value="${escapeHtml(it.satuan)}" /></div>
        </div>
        <div class="field"><label>Uraian</label><input data-item="${idx}" data-field="uraian" value="${escapeHtml(it.uraian)}" /></div>
        <div class="field"><label>Spesifikasi</label><textarea data-item="${idx}" data-field="spek">${escapeHtml(it.spek)}</textarea></div>
        <div class="grid grid-4">
          <div class="field"><label>Vol HPS</label><input type="number" data-item="${idx}" data-field="volHps" value="${it.volHps}" /></div>
          <div class="field"><label>Harga HPS</label><input type="number" data-item="${idx}" data-field="hargaHps" value="${it.hargaHps}" /></div>
          <div class="field"><label>Vol nego</label><input type="number" data-item="${idx}" data-field="volNego" value="${it.volNego}" /></div>
          <div class="field"><label>Harga negosiasi</label><input type="number" data-item="${idx}" data-field="hsNegosiasi" value="${it.hsNegosiasi == null ? it.hargaNego : it.hsNegosiasi}" /></div>
          <div class="field"><label>Vol penawaran</label><input type="number" data-item="${idx}" data-field="volPen" value="${it.volPen}" /></div>
          <div class="field"><label>Harga penawaran</label><input type="number" data-item="${idx}" data-field="hargaPen" value="${it.hargaPen == null ? "" : it.hargaPen}" /></div>
          <div class="field"><label>Jumlah tertulis penyedia</label><input type="number" data-item="${idx}" data-field="jumlahPenawaranTertulis" value="${it.jumlahPenawaranTertulis == null ? "" : it.jumlahPenawaranTertulis}" /></div>
          <div class="field"><label>Ongkir</label><input type="number" data-item="${idx}" data-field="ongkir" value="${it.ongkir}" /></div>
          <div class="field"><label>Hasil pemeriksaan</label>
            <select data-item="${idx}" data-field="hasil">
              ${["Baik/Cukup/Sesuai","Perlu Perbaikan","Tidak Sesuai"].map((v) => `<option ${it.hasil === v ? "selected" : ""}>${v}</option>`).join("")}
            </select>
          </div>
        </div>
      </div>`).join("");
  }
  if (tab === "koreksi") {
    const cfg = state.koreksi;
    body = `<div class="grid grid-2">
      ${field("koreksi.jamMulai", "Jam mulai", cfg.jamMulai)}
      ${field("koreksi.jamSelesai", "Jam selesai", cfg.jamSelesai)}
      ${field("koreksi.tempatPelaksanaan", "Tempat pelaksanaan", cfg.tempatPelaksanaan)}
      ${field("koreksi.metodePengadaan", "Metode pengadaan", cfg.metodePengadaan)}
      ${field("koreksi.totalPenawaranTertulis", "Total penawaran tertulis", cfg.totalPenawaranTertulis == null ? "" : cfg.totalPenawaranTertulis, "number")}
      ${field("koreksi.tarifPpnPersen", "Tarif PPN (%)", cfg.tarifPpnPersen, "number")}
    </div>
    <div class="field"><label>Dasar hukum (satu baris satu peraturan)</label><textarea data-koreksi-dasar rows="4">${escapeHtml((cfg.dasarHukum || []).join("\n"))}</textarea></div>
    <div class="field"><label>Hari libur nasional (tanggal|nama, satu baris satu hari)</label><textarea data-koreksi-libur rows="3">${escapeHtml((state.hariLiburNasional || []).map((row) => row.tanggal + "|" + (row.nama || "")).join("\n"))}</textarea></div>`;
  }
  if (tab === "jadwal") {
    body = k.jadwal.map((j, idx) => `<div class="grid grid-4 item-card">
      <div>${escapeHtml(j.tahap)}</div>
      <input type="date" data-jadwal="${idx}" data-field="mulai" value="${j.mulai}" />
      <input type="date" data-jadwal="${idx}" data-field="selesai" value="${j.selesai}" />
      <input data-jadwal="${idx}" data-field="jam" value="${escapeHtml(j.jam)}" />
    </div>`).join("") + ["adm","teknis","kualifikasi"].map((key) => `<div class="card"><h3>Evaluasi ${key}</h3>${k.evaluasi[key].map((row, idx) => `<div class="grid grid-3">
      <div>${escapeHtml(row.label)}</div>
      <select data-eval="${key}" data-idx="${idx}" data-field="status"><option ${row.status === "MS" ? "selected" : ""}>MS</option><option ${row.status === "TMS" ? "selected" : ""}>TMS</option></select>
      <input data-eval="${key}" data-idx="${idx}" data-field="ket" value="${escapeHtml(row.ket)}" />
    </div>`).join("")}</div>`).join("");
  }
  const paketPick = `<div class="card" style="margin-bottom:14px"><div class="field"><label>Nomor kontrak yang sedang diisi</label><select id="input-paket">${state.paketList.map((p) => `<option value="${escapeHtml(p.id)}" ${p.id === state.ui.selectedPaketId ? "selected" : ""}>${escapeHtml(paketLabel(p))} · ${escapeHtml(p.kontrak.namaPaket)}</option>`).join("")}</select></div></div>`;
  return `${paketPick}<div class="tabs">${tabs.map(([id, label]) => `<button class="btn ${tab === id ? "active" : ""}" data-tab="${id}">${label}</button>`).join("")}</div><div class="card">${body}</div>`;
}

function renderKontrakPicker() {
  const canEdit = canEditPage(auth, session, "kontrak") || canEditPage(auth, session, "input");
  return `<div class="card">
    <h3>Pilih nomor dokumen kontrak</h3>
    <p class="muted">HPS dan berita acara baru muncul setelah nomor kontrak dipilih.</p>
    <div class="contract-pick">
      ${state.paketList.map((paket) => `<button type="button" class="contract-card" data-pick-paket="${escapeHtml(paket.id)}">
        <strong>${escapeHtml(paketLabel(paket))}</strong>
        <span>${escapeHtml(paket.kontrak.namaPaket || "Paket belum diisi")}</span>
        <small>${escapeHtml(paket.kontrak.mode)} · ${formatTanggalIndo(paket.kontrak.tanggal.spk)}</small>
      </button>`).join("")}
    </div>
    ${canEdit ? `<div class="row-actions" style="margin-top:14px"><button type="button" class="btn btn-primary" id="btn-add-paket">Tambah nomor kontrak</button></div>` : ""}
  </div>`;
}

function renderKontrakPage() {
  if (!state.ui.kontrakPicked) return renderKontrakPicker();
  const docs = kontrakDocs(state);
  if (!docs.find((d) => d.id === state.ui.selectedDoc1)) state.ui.selectedDoc1 = docs[0].id;
  const active = docs.find((d) => d.id === state.ui.selectedDoc1);
  const koreksiOpen = active.id === "koreksi";
  const negoOpen = active.id === "negosiasi";
  const evaOpen = active.id === "eva";
  const sppbjOpen = active.id === "sppbj";
  const penawaranOpen = active.id === "penawaran";
  const hpsOpen = active.id === "hps";
  const undanganOpen = active.id === "undangan";
  const kontrakOpen = active.id === "sp";
  const spmkOpen = active.id === "spmk";
  const pdnOpen = active.id === "tkdn";
  const paperClass = koreksiOpen ? koreksiPaperClass(state) : negoOpen ? negoPaperClass(state) : evaOpen ? evaPaperClass(state) : sppbjOpen ? sppbjPaperClass(state) : penawaranOpen ? penawaranPaperClass(state) : hpsOpen ? hpsPaperClass(state) : undanganOpen ? undanganPaperClass(state) : kontrakOpen ? kontrakCetakPaperClass(state) : spmkOpen ? spmkPaperClass(state) : pdnOpen ? pdnPaperClass(state) : "";
  if (koreksiOpen) applyKoreksiPrintPage(state);
  if (negoOpen) applyNegosiasiPrintPage(state);
  if (evaOpen) applyEvaluasiPrintPage(state);
  if (sppbjOpen) applySppbjPrintPage(state);
  if (penawaranOpen) applyPenawaranPrintPage(state);
  if (hpsOpen) applyHpsPrintPage(state);
  if (undanganOpen) applyUndanganPrintPage(state);
  if (kontrakOpen) applyKontrakCetakPrintPage(state);
  if (spmkOpen) applySpmkPrintPage(state);
  if (pdnOpen) applyPdnPrintPage(state);
  const sppbjBlocked = sppbjOpen && sppbjTidakLayak(state);
  return `<div class="toolbar no-print" style="margin-bottom:12px">
      <div><strong>${escapeHtml(state.kontrak.nomor.spk || "Nomor kontrak")}</strong><div class="muted">${escapeHtml(state.kontrak.namaPaket)}</div></div>
      <div class="row-actions">
        <button type="button" class="btn" id="btn-change-paket">Ganti nomor kontrak</button>
        ${state.paketList.length > 1 && (canEditPage(auth, session, "kontrak") || canEditPage(auth, session, "input")) ? `<button type="button" class="btn btn-danger" id="btn-del-paket">Hapus kontrak ini</button>` : ""}
      </div>
    </div>
    <div class="doc-layout">
    <div class="card doc-list no-print">${docs.map((d) => `<button class="${d.id === active.id ? "active" : ""}" data-doc1="${d.id}">${escapeHtml(d.title)}</button>`).join("")}</div>
    <div>
      <div class="toolbar no-print"><strong>${escapeHtml(active.title)}</strong><button class="btn btn-primary" id="btn-cetak-doc" ${sppbjBlocked ? "disabled" : ""}>Cetak dokumen ini</button></div>
      ${koreksiOpen ? renderKoreksiToolbar(state) + renderKoreksiGuardPanel(state) : ""}
      ${negoOpen ? renderNegosiasiToolbar(state) + renderNegosiasiGuardPanel(state) : ""}
      ${evaOpen ? renderEvaluasiToolbar(state) + renderEvaluasiGuardPanel(state) : ""}
      ${sppbjOpen ? renderSppbjToolbar(state) + renderSppbjGuardPanel(state) : ""}
      ${penawaranOpen ? renderPenawaranToolbar(state) + renderPenawaranGuardPanel(state) : ""}
      ${hpsOpen ? renderHpsToolbar(state) + renderHpsGuardPanel(state) : ""}
      ${undanganOpen ? renderUndanganToolbar(state) + renderUndanganGuardPanel(state) : ""}
      ${kontrakOpen ? renderKontrakCetakToolbar(state) + renderKontrakCetakGuardPanel(state) : ""}
      ${spmkOpen ? renderSpmkToolbar(state) + renderSpmkGuardPanel(state) : ""}
      ${pdnOpen ? renderPdnToolbar(state) + renderPdnGuardPanel(state) : ""}
      <div class="paper-wrap"><div class="paper ${paperClass}">${renderKontrakDoc(state, active.id)}</div></div>
    </div>
  </div>`;
}

function cocokCariBayar(teks, cari) {
  const q = String(cari || "").trim().toLowerCase();
  return !q || String(teks || "").toLowerCase().includes(q);
}

function renderPembayaranHub() {
  const filter = state.ui.pembayaranFilter || "semua";
  const cari = state.ui.pembayaranCari || "";
  const docs = pembayaranDocs().filter((doc) => (filter === "semua" || doc.kelompok === filter) && cocokCariBayar([doc.title, doc.ket, doc.cari, doc.id].join(" "), cari));
  const kontrakDocsBayar = docs.filter((doc) => doc.kelompok === "kontrak");
  const umumDocs = docs.filter((doc) => doc.kelompok === "umum");
  const kartu = (doc) => `<button type="button" class="bayar-card" data-bayar-doc="${escapeHtml(doc.id)}" data-bayar-kelompok="${escapeHtml(doc.kelompok)}">
    <span class="bayar-tag">${doc.kelompok === "kontrak" ? "Terkait kontrak" : "Tanpa kontrak"}</span>
    <strong>${escapeHtml(doc.title)}</strong>
    <span>${escapeHtml(doc.ket)}</span>
  </button>`;
  return `<div class="bayar-hub">
    <div class="card">
      <h3>Dokumen Pembayaran</h3>
      <p class="muted">Pilih dokumen yang terkait langsung dengan dokumen kontrak, atau dokumen pembayaran yang berdiri sendiri. Gunakan saringan agar daftar tetap ringkas.</p>
      <div class="bayar-filters">
        <div class="field"><label for="bayar-cari">Cari dokumen</label><input id="bayar-cari" data-bayar-cari value="${escapeHtml(cari)}" placeholder="Contoh: BPK, rekap, BAST" /></div>
        <div class="bayar-chips">
          <button type="button" class="btn ${filter === "semua" ? "active" : ""}" data-bayar-filter="semua">Semua</button>
          <button type="button" class="btn ${filter === "kontrak" ? "active" : ""}" data-bayar-filter="kontrak">Terkait kontrak</button>
          <button type="button" class="btn ${filter === "umum" ? "active" : ""}" data-bayar-filter="umum">Tanpa kontrak</button>
        </div>
      </div>
      <p class="muted" style="margin-top:10px">${docs.length} dokumen tampil</p>
    </div>
    ${kontrakDocsBayar.length ? `<div class="card bayar-group"><h3>Terkait dokumen kontrak</h3><p class="muted">Dokumen ini memakai nomor kontrak, paket, dan termin.</p><div class="bayar-grid">${kontrakDocsBayar.map(kartu).join("")}</div></div>` : ""}
    ${umumDocs.length ? `<div class="card bayar-group"><h3>Tanpa dokumen kontrak</h3><p class="muted">Dokumen ini bisa dibuka langsung untuk seluruh tahun anggaran.</p><div class="bayar-grid">${umumDocs.map(kartu).join("")}</div></div>` : ""}
    ${docs.length ? "" : `<div class="card"><p class="muted">Tidak ada dokumen yang cocok dengan saringan ini.</p></div>`}
  </div>`;
}

function renderPembayaranKontrakPicker() {
  const cari = state.ui.pembayaranCari || "";
  const paketTampil = state.paketList.filter((paket) => cocokCariBayar([paketLabel(paket), paket.kontrak.namaPaket, paket.kontrak.mode].join(" "), cari));
  const doc = pembayaranDocs().find((item) => item.id === state.ui.selectedDoc2);
  return `<div class="card">
    <div class="toolbar">
      <div><h3>Pilih nomor dokumen kontrak</h3><p class="muted">${escapeHtml((doc && doc.title) || "Dokumen pembayaran")} baru dibuka setelah nomor kontrak dipilih.</p></div>
      <button type="button" class="btn" id="btn-bayar-hub">Kembali ke daftar dokumen</button>
    </div>
    <div class="field"><label for="bayar-cari-kontrak">Cari nomor kontrak atau nama paket</label><input id="bayar-cari-kontrak" data-bayar-cari value="${escapeHtml(cari)}" placeholder="Nomor SPK, SP, atau nama paket" /></div>
    <div class="contract-pick">
      ${paketTampil.map((paket) => `<button type="button" class="contract-card" data-pick-bayar-paket="${escapeHtml(paket.id)}">
        <strong>${escapeHtml(paketLabel(paket))}</strong>
        <span>${escapeHtml(paket.kontrak.namaPaket || "Paket belum diisi")}</span>
        <small>${escapeHtml(paket.kontrak.mode)} · ${formatTanggalIndo(paket.kontrak.tanggal.spk)}</small>
      </button>`).join("")}
    </div>
    ${paketTampil.length ? "" : `<p class="muted">Tidak ada kontrak yang cocok.</p>`}
  </div>`;
}

function renderPembayaranUmumPage() {
  const docs = pembayaranDocs().filter((doc) => doc.kelompok === "umum");
  const active = docs.find((doc) => doc.id === state.ui.selectedDocUmum) || docs[0];
  return `<div class="toolbar no-print">
      <div><strong>${escapeHtml(active.title)}</strong><div class="muted">Tanpa dokumen kontrak</div></div>
      <div class="row-actions">
        <button type="button" class="btn" id="btn-bayar-hub">Kembali ke daftar dokumen</button>
        <button type="button" class="btn btn-primary" onclick="window.print()">Cetak dokumen ini</button>
      </div>
    </div>
    <div class="doc-layout">
      <div class="card doc-list no-print">${docs.map((doc) => `<button class="${doc.id === active.id ? "active" : ""}" data-bayar-umum="${doc.id}">${escapeHtml(doc.title)}</button>`).join("")}</div>
      <div class="paper-wrap"><div class="paper">${renderPembayaranUmumDoc(state, active.id)}</div></div>
    </div>`;
}

function renderPencairanPage() {
  if (state.ui.pembayaranView === "pilih_kontrak") return renderPembayaranKontrakPicker();
  if (state.ui.pembayaranView === "umum") return renderPembayaranUmumPage();
  if (state.ui.pembayaranView !== "kontrak" || !state.ui.pembayaranKontrakPicked) return renderPembayaranHub();
  const docs = pencairanDocs();
  const idx = Math.min(state.ui.selectedTerminIdx, state.pencairan.length - 1);
  state.ui.selectedTerminIdx = Math.max(0, idx);
  const term = state.pencairan[state.ui.selectedTerminIdx];
  const active = docs.find((d) => d.id === state.ui.selectedDoc2) || docs[0];
  const tax = calcTax(term, state);
  const termFields = [
    ["label","Label","text"],["bruto","Nilai bruto","number"],["noPpbj","No. PPBJ","text"],["tglPpbj","Tgl PPBJ","date"],
    ["noBapp","No. BAPP","text"],["tglBapp","Tgl BAPP","date"],["noBast","No. BAST","text"],["tglBast","Tgl BAST","date"],
    ["noBaPeny","No. BA Penyerahan","text"],["tglBaPeny","Tgl BA Penyerahan","date"],["noBaPemAdm","No. BA Adm","text"],["tglBaPemAdm","Tgl BA Adm","date"],
    ["noBaPemb","No. BA Pembayaran","text"],["tglBaPemb","Tgl BA Pembayaran","date"],["noBpk","No. BPK","text"],["tglBpk","Tgl BPK","date"]
  ];
  return `<div class="toolbar no-print" style="margin-bottom:12px">
      <div><strong>${escapeHtml(state.kontrak.nomor.spk || "Nomor kontrak")}</strong><div class="muted">${escapeHtml(state.kontrak.namaPaket)}</div></div>
      <div class="row-actions">
        <button type="button" class="btn" id="btn-bayar-hub">Kembali ke daftar dokumen</button>
        <button type="button" class="btn" id="btn-ganti-bayar-paket">Ganti nomor kontrak</button>
      </div>
    </div>
    <div class="card no-print" style="margin-bottom:16px">
    <div class="row-actions">${state.pencairan.map((tr, i) => `<button class="btn ${i === state.ui.selectedTerminIdx ? "btn-primary" : ""}" data-termin="${i}">${escapeHtml(tr.label)}</button>`).join("")}
      <button class="btn" id="add-termin">Tambah termin</button>
      <button class="btn" id="del-termin">Hapus termin</button>
    </div>
    <p class="muted">Nilai bersih: ${formatRupiah(tax.bersih)}</p>
    <div class="grid grid-4">${termFields.map(([key, label, type]) => `<div class="field"><label>${label}</label><input data-term="${key}" type="${type}" value="${escapeHtml(term[key])}" /></div>`).join("")}
      <div class="field"><label>PPN</label><select data-term="ppnMode"><option value="FTZ_0" ${term.ppnMode === "FTZ_0" ? "selected" : ""}>FTZ 0%</option><option value="PPN_11" ${term.ppnMode === "PPN_11" ? "selected" : ""}>PPN 11%</option><option value="PPN_12" ${term.ppnMode === "PPN_12" ? "selected" : ""}>PPN 12%</option></select></div>
      <div class="field"><label>PPh</label><select data-term="pphMode"><option value="PPH23" ${term.pphMode === "PPH23" ? "selected" : ""}>PPh 23</option><option value="UMKM_05" ${term.pphMode === "UMKM_05" ? "selected" : ""}>UMKM 0,5%</option><option value="PPH22" ${term.pphMode === "PPH22" ? "selected" : ""}>PPh 22</option><option value="PPH21" ${term.pphMode === "PPH21" ? "selected" : ""}>PPh 21</option><option value="NONE" ${term.pphMode === "NONE" ? "selected" : ""}>Tanpa PPh</option></select></div>
      <div class="field"><label>Status SIPD</label><select data-term="sipdStatus"><option value="BELUM_INPUT" ${term.sipdStatus === "BELUM_INPUT" ? "selected" : ""}>Belum diinput</option><option value="SUDAH_INPUT" ${term.sipdStatus === "SUDAH_INPUT" ? "selected" : ""}>Sudah diinput</option></select></div>
    </div>
    <h3>Checklist administratif</h3>
    ${term.checklistAdm.map((c, i) => `<div class="grid grid-3">
      <div>${escapeHtml(c.label)}</div>
      <select data-check="${i}" data-field="status"><option value="OK" ${c.status === "OK" ? "selected" : ""}>Lengkap</option><option value="NOK" ${c.status === "NOK" ? "selected" : ""}>Tidak lengkap</option><option value="NA" ${c.status === "NA" ? "selected" : ""}>Tidak perlu</option></select>
      <input data-check="${i}" data-field="ket" value="${escapeHtml(c.ket)}" />
    </div>`).join("")}
  </div>
  <div class="doc-layout">
    <div class="card doc-list no-print">${docs.map((d) => `<button class="${d.id === active.id ? "active" : ""}" data-doc2="${d.id}">${escapeHtml(d.title)}</button>`).join("")}</div>
    <div>
      <div class="toolbar no-print"><strong>${escapeHtml(active.title)}</strong><button class="btn btn-primary" onclick="window.print()">Cetak dokumen ini</button></div>
      <div class="paper-wrap"><div class="paper${active.id === "bpk" ? " paper-a4" : ""}">${renderPencairanDoc(state, active.id, term)}</div></div>
    </div>
  </div>`;
}

function renderActivityPage() {
  const rows = (auth.activity || []).filter((row) => !session || !row.year || row.year === session.year);
  return `<div class="card">
    <h3>Jejak tahun ${escapeHtml(session.year)}</h3>
    <p class="muted">Setiap masuk, simpan, unggah DPA, dan perubahan pengguna tercatat di sini.</p>
    ${rows.length ? rows.map((row) => `<div class="activity-item">
      <strong>${escapeHtml(row.action)}</strong>
      <div>${escapeHtml(row.detail)}</div>
      <div class="muted">${escapeHtml(row.at)} · ${escapeHtml(row.nama)} · ${escapeHtml(row.role)}</div>
    </div>`).join("") : `<p class="muted">Belum ada aktivitas pada tahun ini.</p>`}
  </div>`;
}

function renderUsersPage() {
  const roleOptions = auth.roles.map((r) => `<option value="${escapeHtml(r.id)}">${escapeHtml(r.label)}</option>`).join("");
  return `<div class="grid">
    <div class="card">
      <h3>Tambah pengguna</h3>
      <div class="grid grid-2">
        <div class="field"><label>Nama lengkap</label><input id="new-nama" /></div>
        <div class="field"><label>Nama pengguna</label><input id="new-username" /></div>
        <div class="field"><label>Kata sandi</label><input id="new-password" type="password" /></div>
        <div class="field"><label>Peran</label><select id="new-role">${roleOptions}</select></div>
      </div>
      <button type="button" class="btn btn-primary" id="btn-add-user">Simpan pengguna</button>
    </div>
    <div class="card">
      <h3>Daftar pengguna</h3>
      <table class="data"><thead><tr><th>Nama</th><th>Pengguna</th><th>Peran</th><th></th></tr></thead>
      <tbody>${auth.users.map((u) => `<tr>
        <td>${escapeHtml(u.nama)}</td>
        <td>${escapeHtml(u.username)}</td>
        <td><span class="role-badge">${escapeHtml(roleLabel(auth, u.roleId))}</span></td>
        <td><button type="button" class="btn btn-small btn-danger" data-del-user="${escapeHtml(u.id)}">Hapus</button></td>
      </tr>`).join("")}</tbody></table>
    </div>
    <div class="grid grid-2">
      <div class="card">
        <h3>Peran</h3>
        <p class="muted">Peran bawaan tidak dihapus. Peran tambahan bisa dihapus jika sudah tidak dipakai.</p>
        ${auth.roles.map((r) => `<div class="activity-item">
          <strong>${escapeHtml(r.label)}</strong>
          <div class="muted">${escapeHtml(r.desc)}</div>
          ${r.builtin ? `<div class="muted">Peran bawaan</div>` : `<button type="button" class="btn btn-small btn-danger" data-del-role="${escapeHtml(r.id)}">Hapus peran</button>`}
        </div>`).join("")}
        <h3 style="margin-top:16px">Tambah peran</h3>
        <div class="field"><label>Nama peran</label><input id="new-role-label" placeholder="Contoh: PPTK" /></div>
        <div class="field"><label>Keterangan untuk orang awam</label><input id="new-role-desc" placeholder="Apa yang boleh dikerjakan peran ini" /></div>
        <label class="check-line"><input type="checkbox" id="new-role-edit" checked /> Boleh mengubah data</label>
        <div class="check-grid">${MENU_OPTIONS.filter((m) => m[0] !== "pengguna").map(([id, label]) => `<label><input type="checkbox" data-new-role-page="${id}" ${id === "dashboard" || id === "jejak" ? "checked" : ""} /> ${label}</label>`).join("")}</div>
        <button type="button" class="btn btn-primary" id="btn-add-role" style="margin-top:12px">Simpan peran</button>
      </div>
      <div class="card">
        <h3>Tahun anggaran</h3>
        <p class="muted">Setiap tahun menyimpan paket, DPA, dan jejaknya sendiri.</p>
        ${auth.years.map((y) => `<div class="activity-item" style="display:flex;justify-content:space-between;gap:8px;align-items:center">
          <strong>${escapeHtml(y)}</strong>
          <button type="button" class="btn btn-small btn-danger" data-del-year="${escapeHtml(y)}">Hapus tahun</button>
        </div>`).join("")}
        <div class="field" style="margin-top:12px"><label>Tambah tahun</label><input id="new-year" type="number" placeholder="2027" /></div>
        <button type="button" class="btn btn-primary" id="btn-add-year">Simpan tahun</button>
      </div>
    </div>
  </div>`;
}

function renderGuard() {
  const issues = runGuardrails(state);
  const body = document.getElementById("guard-body");
  body.innerHTML = issues.length
    ? issues.map((it) => `<div class="issue ${it.level}"><strong>${escapeHtml(it.title)}</strong><div>${escapeHtml(it.detail)}</div></div>`).join("")
    : `<div class="issue ok"><strong>Semua validasi lolos</strong></div>`;
}

document.addEventListener("click", (e) => {
  if (state.ui.page === "pencairan" || e.target.closest("#cair-modal") || e.target.closest("[data-cair-add]")) {
    const handled = handlePencairanClick(e, state);
    if (handled) {
      if (e.target.closest("[data-cair-print]")) return;
      if (handled === "print-bundle") {
        persist();
        navigate("pencairan");
        if (typeof applyTahap2bPrintPage === "function") applyTahap2bPrintPage(state);
        window.print();
        return;
      }
      if (handled === "saved") {
        persist();
        noteActivity("Tambah pencairan", "Menyimpan transaksi pembayaran");
        toast("Pencairan disimpan.");
      } else {
        persist();
      }
      navigate("pencairan");
      return;
    }
  }
  const nav = e.target.closest("[data-nav]");
  if (nav) {
    if (nav.dataset.nav === "kontrak") state.ui.kontrakPicked = false;
    if (nav.dataset.nav === "pencairan") {
      state.ui.cairTab = "riwayat";
      state.ui.cairDetailId = "";
      pencairanDraft = null;
    }
    navigate(nav.dataset.nav);
  }
  if (e.target.dataset.tab) { state.ui.inputTab = e.target.dataset.tab; navigate("input"); }
  if (e.target.dataset.mode) {
    state.kontrak.mode = e.target.dataset.mode;
    if (state.kontrakCetak) state.kontrakCetak.jenisKontrak = e.target.dataset.mode === "SP" ? "SP" : "SPK";
    if (typeof sinkronkanKontrakAktif === "function") sinkronkanKontrakAktif(state);
    navigate("input");
  }
  if (e.target.id === "btn-spmk-perbaiki-nomor") {
    if (session && !canEditPage(auth, session, state.ui.page)) return;
    state.spmk.nomorSpmk = saranNomorSpmk(state.spmk.nomorSpmk);
    sinkronkanSpmk(state);
    persist();
    navigate("kontrak");
    toast("Nomor SPMK diperbaiki.");
    return;
  }
  if (e.target.dataset.jenisKontrak) {
    if (session && !canEditPage(auth, session, state.ui.page)) return;
    state.kontrakCetak.jenisKontrak = e.target.dataset.jenisKontrak === "SP" ? "SP" : "SPK";
    sinkronkanKontrakAktif(state);
    persist();
    navigate("kontrak");
    return;
  }
  if (e.target.dataset.doc1) {
    const nextDoc = e.target.dataset.doc1;
    if (nextDoc === "negosiasi" && evaluasiGugur(state)) {
      document.getElementById("confirm").hidden = false;
      document.getElementById("confirm-title").textContent = "Evaluasi dinyatakan GUGUR";
      document.getElementById("confirm-desc").textContent = "Penyedia tidak lulus evaluasi. Tetap buka BA Klarifikasi dan Negosiasi?";
      confirmCb = () => {
        state.ui.selectedDoc1 = "negosiasi";
        navigate("kontrak");
      };
      return;
    }
    state.ui.selectedDoc1 = nextDoc;
    navigate("kontrak");
  }
  const pickPaket = e.target.closest("[data-pick-paket]");
  if (pickPaket) {
    loadPaket(state, pickPaket.dataset.pickPaket);
    state.ui.kontrakPicked = true;
    state.ui.selectedDoc1 = kontrakDocs(state)[0].id;
    noteActivity("Pilih kontrak", state.kontrak.nomor.spk || state.kontrak.namaPaket);
    navigate("kontrak");
  }
  if (e.target.id === "btn-change-paket") {
    state.ui.kontrakPicked = false;
    navigate("kontrak");
  }
  if (e.target.id === "btn-add-paket") {
    const paket = createPaket(state);
    state.ui.kontrakPicked = false;
    noteActivity("Tambah kontrak", paketLabel(paket));
    navigate("input");
    toast("Nomor kontrak baru dibuat. Isi datanya di Input Paket.");
  }
  if (e.target.id === "btn-del-paket") {
    if (state.paketList.length <= 1) return toast("Minimal satu nomor kontrak.");
    document.getElementById("confirm").hidden = false;
    document.getElementById("confirm-title").textContent = "Hapus kontrak ini?";
    document.getElementById("confirm-desc").textContent = (state.kontrak.nomor.spk || "Kontrak ini") + " beserta berita acara pencairannya akan dihapus.";
    confirmCb = () => {
      const id = state.ui.selectedPaketId;
      state.paketList = state.paketList.filter((p) => p.id !== id);
      const next = state.paketList[0];
      state.ui.selectedPaketId = next.id;
      state.kontrak = next.kontrak;
      state.pencairan = next.pencairan;
      state.ui.kontrakPicked = false;
      noteActivity("Hapus kontrak", id);
      navigate("kontrak");
      toast("Kontrak dihapus.");
    };
  }
  const bayarFilter = e.target.closest("[data-bayar-filter]");
  if (bayarFilter) {
    state.ui.pembayaranFilter = bayarFilter.dataset.bayarFilter;
    navigate("pencairan");
    return;
  }
  const bayarDoc = e.target.closest("[data-bayar-doc]");
  if (bayarDoc) {
    if (bayarDoc.dataset.bayarKelompok === "umum") {
      state.ui.selectedDocUmum = bayarDoc.dataset.bayarDoc;
      state.ui.pembayaranView = "umum";
    } else {
      state.ui.selectedDoc2 = bayarDoc.dataset.bayarDoc;
      state.ui.pembayaranCari = "";
      state.ui.pembayaranView = state.ui.pembayaranKontrakPicked ? "kontrak" : "pilih_kontrak";
    }
    navigate("pencairan");
    return;
  }
  const pickBayar = e.target.closest("[data-pick-bayar-paket]");
  if (pickBayar) {
    loadPaket(state, pickBayar.dataset.pickBayarPaket);
    state.ui.pembayaranKontrakPicked = true;
    state.ui.pembayaranView = "kontrak";
    noteActivity("Pilih kontrak pembayaran", state.kontrak.nomor.spk || state.kontrak.namaPaket);
    navigate("pencairan");
    return;
  }
  if (e.target.id === "btn-bayar-hub") {
    state.ui.pembayaranView = "hub";
    state.ui.pembayaranCari = "";
    navigate("pencairan");
    return;
  }
  if (e.target.id === "btn-ganti-bayar-paket") {
    state.ui.pembayaranKontrakPicked = false;
    state.ui.pembayaranView = "pilih_kontrak";
    state.ui.pembayaranCari = "";
    navigate("pencairan");
    return;
  }
  if (e.target.dataset.bayarUmum) {
    state.ui.selectedDocUmum = e.target.dataset.bayarUmum;
    navigate("pencairan");
    return;
  }
  if (e.target.dataset.doc2) { state.ui.selectedDoc2 = e.target.dataset.doc2; navigate("pencairan"); }
  if (e.target.dataset.termin) { state.ui.selectedTerminIdx = Number(e.target.dataset.termin); navigate("pencairan"); }
  if (e.target.id === "add-item") {
    state.kontrak.items.push({ id: "it-" + Date.now(), kode: hurufItem(state.kontrak.items.length), jenisBaris: "item", jenisItem: "HS", uraian: "Item baru", spek: "", spesifikasiRingkas: "", satuan: "Unit", volHps: 1, hargaHps: 0, volPen: 1, hargaPen: 0, jumlahPenawaranTertulis: null, volNego: 1, hargaNego: 0, hsNegosiasi: 0, ongkir: 0, hasil: "Baik/Cukup/Sesuai" });
    navigate("input");
  }
  if (e.target.dataset.delItem) {
    if (state.kontrak.items.length <= 1) return toast("Minimal satu item.");
    state.kontrak.items.splice(Number(e.target.dataset.delItem), 1);
    navigate("input");
  }
  if (e.target.id === "add-termin") {
    const n = state.pencairan.length + 1;
    const tot = calcTotals(state);
    const term = defaultTermin(n, Math.max(0, tot.sisaKontrak));
    term.noPpbj = `00${n}/PPBJ/DISDIK/X/2026`;
    term.noBapp = `00${n}/BAPP/DISDIK/X/2026`;
    term.noBast = `00${n}/BAST/DISDIK/X/2026`;
    term.noBaPeny = `00${n}/BA.PENY/DISDIK/X/2026`;
    term.noBaPemAdm = `00${n}/PPAD/DISDIK/X/2026`;
    term.noBaPemb = `00${n}/BAPEMB/DISDIK/X/2026`;
    term.noBpk = `BPK/2026/X/00${n}`;
    state.pencairan.push(term);
    syncDpaChecklist(state);
    state.ui.selectedTerminIdx = state.pencairan.length - 1;
    navigate("pencairan");
  }
  if (e.target.id === "del-termin") {
    if (state.pencairan.length <= 1) return toast("Minimal satu termin.");
    state.pencairan.splice(state.ui.selectedTerminIdx, 1);
    state.ui.selectedTerminIdx = 0;
    navigate("pencairan");
  }
  if (e.target.id === "btn-save") { persist(); noteActivity("Simpan", "Menyimpan perubahan tahun " + currentYear()); toast("Perubahan disimpan di peramban."); }
  if (e.target.id === "btn-logout") {
    noteActivity("Keluar", "Keluar dari aplikasi");
    saveSession(null);
    session = null;
    location.reload();
  }
  if (e.target.id === "btn-add-user") addUserFromForm();
  if (e.target.id === "btn-add-role") addRoleFromForm();
  if (e.target.id === "btn-add-year") addYearFromForm();
  const delUser = e.target.closest("[data-del-user]");
  const delRole = e.target.closest("[data-del-role]");
  const delYear = e.target.closest("[data-del-year]");
  if (delUser) deleteUser(delUser.dataset.delUser);
  if (delRole) deleteRole(delRole.dataset.delRole);
  if (delYear) deleteYear(delYear.dataset.delYear);
  if (e.target.closest("#btn-guard")) { renderGuard(); document.getElementById("guard").hidden = false; }
  if (e.target.closest("[data-close-guard]")) document.getElementById("guard").hidden = true;
  if (e.target.id === "btn-reset") {
    document.getElementById("confirm").hidden = false;
    document.getElementById("confirm-title").textContent = "Reset data contoh?";
    document.getElementById("confirm-desc").textContent = "Semua perubahan lokal, termasuk berkas DPA rujukan, akan dikembalikan ke data contoh.";
    confirmCb = async () => {
      clearYearState(currentYear());
      try { await deleteDpaRecord(currentYear()); } catch (err) {}
      clearDpaUrl();
      state = ensureStateShape(getDefaultState());
      state.opd.tahunAnggaran = currentYear();
      state.ui.kontrakPicked = false;
      persist();
      noteActivity("Reset", "Mengembalikan data tahun " + currentYear() + " ke contoh");
      navigate("dashboard");
      toast("Data contoh dipulihkan.");
    };
  }
  if (e.target.id === "confirm-cancel") { document.getElementById("confirm").hidden = true; confirmCb = null; }
  if (e.target.id === "confirm-ok") { document.getElementById("confirm").hidden = true; if (confirmCb) confirmCb(); confirmCb = null; }
  if (e.target.id === "btn-dpa-open" && dpaUrl) window.open(dpaUrl, "_blank", "noopener");
  if (e.target.id === "btn-undangan-sinkron") {
    if (session && !canEditPage(auth, session, state.ui.page)) return;
    confirmCb = () => {
      sinkronkanTanggalUndangan(state);
      persist();
      navigate("kontrak");
      toast("Tanggal modul lain diselaraskan dari jadwal undangan.");
    };
    document.getElementById("confirm-title").textContent = "Sinkronkan tanggal";
    document.getElementById("confirm-desc").textContent = "Tanggal penawaran, koreksi, evaluasi, negosiasi, BAHP, dan SPK akan diisi dari jadwal pengadaan.";
    document.getElementById("confirm").hidden = false;
    return;
  }
  if (e.target.id === "btn-undangan-geser") {
    if (session && !canEditPage(auth, session, state.ui.page)) return;
    const preview = pratinjauGeserLibur(state);
    if (!preview.length) return toast("Tidak ada tahap yang jatuh pada hari libur.");
    confirmCb = () => {
      terapkanGeserLibur(state);
      persist();
      navigate("kontrak");
      toast("Tahap libur digeser ke hari kerja berikutnya.");
    };
    document.getElementById("confirm-title").textContent = "Geser tahap libur";
    document.getElementById("confirm-desc").textContent = preview.map((item) => item.namaTahap + ": " + item.dari + " menjadi " + item.ke).join(". ");
    document.getElementById("confirm").hidden = false;
    return;
  }
  if (e.target.dataset.hpsMode) {
    if (session && !canEditPage(auth, session, state.ui.page)) return;
    const mode = e.target.dataset.hpsMode === "BQ" ? "BQ" : "HPS";
    state.hps.modeDokumenHps = mode;
    state.hps.tampilkanCatatanKerahasiaan = mode === "HPS";
    state.hps.tampilkanInfoSisaPagu = mode === "HPS";
    if (mode === "BQ") state.hps.tampilkanLampiranSumberHps = false;
    persist();
    navigate("kontrak");
    return;
  }
  if (e.target.id === "btn-hps-sumber") {
    if (session && !canEditPage(auth, session, state.ui.page)) return;
    state.hps.sumberReferensiHps.push({ id: "src-" + Date.now(), jenisSumber: "SURVEI_PASAR", namaSumber: "", tanggalSurvei: "", kontakAtauTautan: "", catatan: "" });
    persist();
    navigate("kontrak");
    return;
  }
  if (e.target.dataset.hpsHapusSumber !== undefined) {
    if (session && !canEditPage(auth, session, state.ui.page)) return;
    state.hps.sumberReferensiHps.splice(Number(e.target.dataset.hpsHapusSumber), 1);
    persist();
    navigate("kontrak");
    return;
  }
  if (e.target.dataset.kopPreset) {
    if (session && !canEditPage(auth, session, state.ui.page)) return;
    state.penawaran.kopPenyediaConfig.tinggiRuangKopMm = Number(e.target.dataset.kopPreset) || 40;
    persist();
    navigate("kontrak");
    return;
  }
  if (e.target.id === "btn-penawaran-lampiran") {
    if (session && !canEditPage(auth, session, state.ui.page)) return;
    state.penawaran.daftarLampiranPenawaran.push("");
    persist();
    navigate("kontrak");
    return;
  }
  if (e.target.dataset.penawaranHapus !== undefined) {
    if (session && !canEditPage(auth, session, state.ui.page)) return;
    state.penawaran.daftarLampiranPenawaran.splice(Number(e.target.dataset.penawaranHapus), 1);
    persist();
    navigate("kontrak");
    return;
  }
  if (e.target.id === "btn-cetak-doc") {
    if (state.ui.selectedDoc1 === "sppbj" && sppbjTidakLayak(state)) return toast("SPPBJ tidak dapat dicetak sebelum penyedia lulus evaluasi dan sepakat negosiasi.");
    window.print();
    return;
  }
  if (e.target.id === "btn-sppbj-tembusan") {
    if (session && !canEditPage(auth, session, state.ui.page)) return;
    state.sppbj.tembusanSppbj.push("");
    persist();
    navigate("kontrak");
    return;
  }
  if (e.target.dataset.sppbjHapus !== undefined) {
    if (session && !canEditPage(auth, session, state.ui.page)) return;
    state.sppbj.tembusanSppbj.splice(Number(e.target.dataset.sppbjHapus), 1);
    persist();
    navigate("kontrak");
    return;
  }
  if (e.target.id === "btn-lanjut-nego") {
    if (evaluasiGugur(state)) {
      document.getElementById("confirm").hidden = false;
      document.getElementById("confirm-title").textContent = "Evaluasi dinyatakan GUGUR";
      document.getElementById("confirm-desc").textContent = "Penyedia tidak lulus evaluasi. Tetap buka BA Klarifikasi dan Negosiasi?";
      confirmCb = () => {
        state.ui.selectedDoc1 = "negosiasi";
        navigate("kontrak");
      };
      return;
    }
    state.ui.selectedDoc1 = "negosiasi";
    navigate("kontrak");
  }
  if (e.target.id === "btn-salin-koreksi") {
    salinHargaKoreksiKeNegosiasi(state);
    persist();
    navigate(state.ui.page);
    toast("Harga negosiasi disalin dari harga koreksi.");
  }
  if (e.target.id === "btn-logo-remove") {
    state.opd.logoDataUrl = "";
    persist();
    navigate("master");
  }
  if (e.target.id === "btn-dpa-remove") {
    document.getElementById("confirm").hidden = false;
    document.getElementById("confirm-title").textContent = "Hapus rujukan DPA?";
    document.getElementById("confirm-desc").textContent = "Berkas DPA akan dihapus dari peramban ini. Data pagu dan rekening tetap ada.";
    confirmCb = async () => { await removeDpaFile(); toast("Rujukan DPA dihapus."); };
  }
});

document.addEventListener("dragover", (e) => {
  const zone = e.target.closest("#dpa-drop");
  if (!zone) return;
  e.preventDefault();
  zone.classList.add("drag");
});

document.addEventListener("dragleave", (e) => {
  const zone = e.target.closest("#dpa-drop");
  if (zone) zone.classList.remove("drag");
});

document.addEventListener("drop", (e) => {
  const zone = e.target.closest("#dpa-drop");
  if (!zone) return;
  e.preventDefault();
  zone.classList.remove("drag");
  const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
  if (file && canEditPage(auth, session, "dpa")) handleDpaFile(file);
});

document.addEventListener("input", (e) => {
  const t = e.target;
  if (t && state.ui.page === "pencairan") {
    const handled = handlePencairanInput(e, state);
    if (handled) {
      persist();
      if (handled === "quiet") return;
      const caret = t.selectionStart;
      const selector = t.dataset.cairFilter ? `[data-cair-filter="${t.dataset.cairFilter}"]`
        : t.dataset.cairMeta ? `[data-cair-meta="${t.dataset.cairMeta}"]`
        : t.dataset.cairKontrak ? `[data-cair-kontrak="${t.dataset.cairKontrak}"]`
        : t.dataset.cairItem !== undefined ? `[data-cair-item="${t.dataset.cairItem}"][data-cair-item-field="${t.dataset.cairItemField}"]`
        : t.dataset.cairNilai ? `[data-cair-nilai="${t.dataset.cairNilai}"]`
        : t.dataset.cairPajakEdit ? `[data-cair-pajak-edit="${t.dataset.cairPajakEdit}"]`
        : "";
      navigate("pencairan");
      const again = selector ? document.querySelector(selector) : null;
      if (again && caret != null && again.setSelectionRange) {
        again.focus();
        again.setSelectionRange(caret, caret);
      }
      return;
    }
  }
  if (!t || t.dataset.bayarCari === undefined) return;
  state.ui.pembayaranCari = t.value;
  persist();
  const caret = t.selectionStart;
  const id = t.id;
  navigate("pencairan");
  const again = document.getElementById(id);
  if (again) {
    again.focus();
    if (caret != null) again.setSelectionRange(caret, caret);
  }
});

document.addEventListener("change", (e) => {
  const t = e.target;
  if (t && (state.ui.page === "pencairan" || t.closest("#cair-modal"))) {
    const handled = handlePencairanInput(e, state);
    if (handled) {
      persist();
      if (handled === "quiet") return;
      navigate("pencairan");
      return;
    }
  }
  if (t.id === "kop-penyedia-file") {
    const file = t.files && t.files[0];
    t.value = "";
    if (!file || !canEditPage(auth, session, "kontrak")) return;
    if (file.size > 1500000) return toast("Kop penyedia maksimal 1,5 MB.");
    const reader = new FileReader();
    reader.onload = () => {
      state.penawaran.kopPenyediaConfig.gambarKopDataUrl = String(reader.result || "");
      state.penawaran.kopPenyediaConfig.modeCetakKop = "GAMBAR_UPLOAD";
      persist();
      navigate("kontrak");
      toast("Kop penyedia disimpan.");
    };
    reader.readAsDataURL(file);
    return;
  }
  if (t.id === "logo-file") {
    const file = t.files && t.files[0];
    t.value = "";
    if (!file || !canEditPage(auth, session, "master")) return;
    if (file.size > 1500000) return toast("Logo maksimal 1,5 MB.");
    const reader = new FileReader();
    reader.onload = () => {
      state.opd.logoDataUrl = String(reader.result || "");
      persist();
      navigate("master");
      toast("Logo kop disimpan.");
    };
    reader.readAsDataURL(file);
    return;
  }
  if (t.dataset.eva) {
    if (session && !canEditPage(auth, session, state.ui.page)) return;
    const row = state.evaluasiBa[t.dataset.eva][Number(t.dataset.idx)];
    row[t.dataset.field] = t.value;
    persist();
    setTimeout(() => navigate(state.ui.page), 0);
    return;
  }
  if (t.dataset.path === "evaluasiBa.menggunakanSuratKuasa") {
    if (session && !canEditPage(auth, session, state.ui.page)) return;
    state.evaluasiBa.menggunakanSuratKuasa = t.checked;
    applySuratKuasaRule(state);
    persist();
    navigate("kontrak");
    return;
  }
  if (t.dataset.ui === "negoMode") {
    state.ui.negoMode = t.value === "lengkap" ? "lengkap" : "ringkas";
    if (state.ui.negoMode === "lengkap") state.negosiasi.orientasi = "landscape";
    if (state.ui.negoMode === "ringkas") state.negosiasi.orientasi = "portrait";
    persist();
    navigate("kontrak");
    return;
  }
  if (t.dataset.aspek !== undefined) {
    state.negosiasi.aspekKlarifikasiTeknis[Number(t.dataset.aspek)][t.dataset.field] = t.value;
    persist();
    setTimeout(() => navigate(state.ui.page), 0);
    return;
  }
  if (t.dataset.ui === "koreksiMode") {
    state.ui.koreksiMode = t.value === "lengkap" ? "lengkap" : "ringkas";
    if (state.ui.koreksiMode === "lengkap") state.koreksi.orientasi = "landscape";
    if (state.ui.koreksiMode === "ringkas") state.koreksi.orientasi = "portrait";
    persist();
    navigate("kontrak");
    return;
  }
  if (t.dataset.koreksiDasar !== undefined) {
    state.koreksi.dasarHukum = t.value.split("\n").map((line) => line.trim()).filter(Boolean);
    persist();
    return;
  }
  if (t.dataset.koreksiLibur !== undefined) {
    state.hariLiburNasional = t.value.split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
      const parts = line.split("|");
      return { tanggal: (parts[0] || "").trim(), nama: (parts[1] || "Libur nasional").trim() };
    });
    persist();
    return;
  }
  if (t.id === "dpa-file") {
    const file = t.files && t.files[0];
    t.value = "";
    if (file && canEditPage(auth, session, "dpa")) handleDpaFile(file);
    return;
  }
  if (t.id === "year-switch" && session) {
    switchYear(t.value);
    return;
  }
  if (t.id === "input-paket") {
    loadPaket(state, t.value);
    navigate("input");
    return;
  }
  if (session && !canEditPage(auth, session, state.ui.page) && t.id !== "year-switch") return;
  if (t.dataset.path) {
    let val = t.type === "checkbox" ? t.checked : t.value;
    if (t.type === "number") val = t.value === "" ? null : Number(t.value);
    setByPath(state, t.dataset.path, val);
    if (t.dataset.path === "evaluasiBa.masaBerlakuPenawaranHari") state.penawaran.masaBerlakuPenawaranHari = Number(val) || 15;
    if (t.dataset.path === "evaluasiBa.satuanMasaBerlakuPenawaran") state.penawaran.satuanMasaBerlakuPenawaran = val === "HK_KERJA" ? "HARI_KERJA" : "HARI_KALENDER";
    if (String(t.dataset.path || "").indexOf("penawaran.") === 0 || t.dataset.path === "kontrak.nomor.penawaran" || t.dataset.path === "kontrak.tanggal.penawaran") sinkronPenawaranKeModulLain(state);
    if (t.dataset.path === "kontrak.nomor.undangan") state.kontrak.nomor.undangan = rapikanNomorUndangan(state.kontrak.nomor.undangan);
    if (String(t.dataset.path || "").indexOf("undangan.jadwalPengadaan.") === 0) salinJadwalKeKontrak(state);
    if (String(t.dataset.path || "").indexOf("kontrakCetak.") === 0 && typeof sinkronkanKontrakAktif === "function") sinkronkanKontrakAktif(state);
    if (String(t.dataset.path || "").indexOf("spmk.") === 0 && typeof sinkronkanSpmk === "function") sinkronkanSpmk(state);
    if (String(t.dataset.path || "").indexOf("pdn.") === 0 && typeof sinkronkanPdn === "function") sinkronkanPdn(state);
    persist();
    setTimeout(() => navigate(state.ui.page), 0);
  }
  if (t.dataset.item) {
    const item = state.kontrak.items[Number(t.dataset.item)];
    if (t.dataset.field === "hargaPen" || t.dataset.field === "jumlahPenawaranTertulis") {
      item[t.dataset.field] = t.value === "" ? null : Number(t.value);
    } else if (t.dataset.field === "hsNegosiasi" || t.dataset.field === "hargaNego") {
      item.hsNegosiasi = t.value === "" ? 0 : Number(t.value) || 0;
      item.hargaNego = item.hsNegosiasi;
    } else {
      item[t.dataset.field] = t.type === "number" ? Number(t.value) : t.value;
    }
    if (t.dataset.field === "volHps") item.volNego = Number(item.volHps) || 0;
    if (t.dataset.field === "hargaPen" || t.dataset.field === "volPen") sinkronPenawaranKeModulLain(state);
    persist();
    setTimeout(() => navigate(state.ui.page), 0);
  }
  if (t.dataset.jadwal) {
    state.kontrak.jadwal[Number(t.dataset.jadwal)][t.dataset.field] = t.value;
    persist();
  }
  if (t.dataset.eval) {
    state.kontrak.evaluasi[t.dataset.eval][Number(t.dataset.idx)][t.dataset.field] = t.value;
    persist();
  }
  if (t.dataset.term) {
    const term = state.pencairan[state.ui.selectedTerminIdx];
    term[t.dataset.term] = t.type === "number" ? Number(t.value) : t.value;
    persist();
    setTimeout(() => navigate("pencairan"), 0);
  }
  if (t.dataset.check) {
    state.pencairan[state.ui.selectedTerminIdx].checklistAdm[Number(t.dataset.check)][t.dataset.field] = t.value;
    persist();
    setTimeout(() => navigate("pencairan"), 0);
  }
});

function clearDpaUrl() {
  if (dpaUrl) URL.revokeObjectURL(dpaUrl);
  dpaUrl = "";
}

function setDpaUrl(blob) {
  clearDpaUrl();
  dpaUrl = URL.createObjectURL(blob);
}

async function restoreDpaFile() {
  dpaReady = false;
  try {
    const record = await loadDpaRecord(currentYear());
    if (record && record.blob) {
      state.dpa.fileName = record.fileName || state.dpa.fileName;
      state.dpa.mimeType = record.mimeType || record.blob.type || state.dpa.mimeType;
      state.dpa.size = record.size || record.blob.size || state.dpa.size;
      state.dpa.uploadedAt = record.uploadedAt || state.dpa.uploadedAt;
      setDpaUrl(record.blob);
      persist();
    } else if (hasDpaFile(state)) {
      state.dpa = { ...emptyDpa(), catatan: state.dpa.catatan || "" };
      persist();
    }
  } catch (err) {
    toast("Rujukan DPA tidak dapat dimuat dari peramban.");
  }
  dpaReady = true;
  syncDpaChecklist(state);
  persist();
}

async function handleDpaFile(file) {
  const problem = isAllowedDpaFile(file);
  if (problem) return toast(problem);
  const uploadedAt = new Date().toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }) + " WIB";
  const record = {
    blob: file,
    fileName: file.name,
    mimeType: file.type || (String(file.name).toLowerCase().endsWith(".pdf") ? "application/pdf" : "application/octet-stream"),
    size: file.size,
    uploadedAt
  };
  try {
    await saveDpaRecord(record, currentYear());
    state.dpa.fileName = record.fileName;
    state.dpa.mimeType = record.mimeType;
    state.dpa.size = record.size;
    state.dpa.uploadedAt = record.uploadedAt;
    setDpaUrl(file);
    syncDpaChecklist(state);
    persist();
    noteActivity("Unggah DPA", record.fileName);
    navigate("dpa");
    toast("DPA tersimpan sebagai rujukan.");
  } catch (err) {
    toast("DPA gagal disimpan di peramban.");
  }
}

async function removeDpaFile() {
  try { await deleteDpaRecord(currentYear()); } catch (err) {}
  clearDpaUrl();
  const catatan = state.dpa.catatan || "";
  state.dpa = { ...emptyDpa(), catatan };
  syncDpaChecklist(state);
  persist();
  noteActivity("Hapus DPA", "Menghapus rujukan DPA tahun " + currentYear());
  navigate("dpa");
}

function fillLoginYears() {
  const select = document.getElementById("login-year");
  select.innerHTML = auth.years.map((y) => `<option value="${escapeHtml(y)}">${escapeHtml(y)}</option>`).join("");
}

function showLogin() {
  document.getElementById("login-screen").hidden = false;
  document.getElementById("app-shell").hidden = true;
  fillLoginYears();
}

async function enterApp(nextSession, page) {
  session = nextSession;
  auth = loadAuth();
  setActiveYear(session.year);
  state = loadState(session.year);
  document.getElementById("login-screen").hidden = true;
  document.getElementById("app-shell").hidden = false;
  await restoreDpaFile();
  navigate(page || state.ui.page || "dashboard");
}

async function switchYear(year) {
  if (!session || !auth.years.includes(String(year))) return;
  persist();
  session.year = String(year);
  saveSession(session);
  noteActivity("Ganti tahun", "Membuka tahun anggaran " + year);
  await enterApp(session);
}

async function addUserFromForm() {
  const nama = document.getElementById("new-nama").value.trim();
  const username = document.getElementById("new-username").value.trim().toLowerCase();
  const password = document.getElementById("new-password").value;
  const roleId = document.getElementById("new-role").value;
  if (!nama || !username || !password) return toast("Lengkapi nama, pengguna, dan kata sandi.");
  if (findUser(auth, username)) return toast("Nama pengguna sudah dipakai.");
  if (!findRole(auth, roleId)) return toast("Peran tidak ditemukan.");
  const salt = randomSalt();
  auth.users.push({ id: "user-" + Date.now(), username, nama, roleId, salt, passwordHash: await hashPassword(password, salt), active: true });
  saveAuth(auth);
  noteActivity("Tambah pengguna", username + " sebagai " + roleLabel(auth, roleId));
  navigate("pengguna");
  toast("Pengguna disimpan.");
}

function deleteUser(id) {
  const user = auth.users.find((u) => u.id === id);
  if (!user) return;
  if (session && user.id === session.userId) return toast("Akun yang sedang dipakai tidak bisa dihapus.");
  const admins = auth.users.filter((u) => u.roleId === "admin");
  if (user.roleId === "admin" && admins.length <= 1) return toast("Admin terakhir tidak bisa dihapus.");
  document.getElementById("confirm").hidden = false;
  document.getElementById("confirm-title").textContent = "Hapus pengguna?";
  document.getElementById("confirm-desc").textContent = user.nama + " tidak bisa masuk lagi setelah dihapus.";
  confirmCb = () => {
    auth.users = auth.users.filter((u) => u.id !== id);
    saveAuth(auth);
    noteActivity("Hapus pengguna", user.username);
    navigate("pengguna");
    toast("Pengguna dihapus.");
  };
}

function addRoleFromForm() {
  const label = document.getElementById("new-role-label").value.trim();
  const desc = document.getElementById("new-role-desc").value.trim();
  const pages = Array.from(document.querySelectorAll("[data-new-role-page]:checked")).map((el) => el.dataset.newRolePage);
  if (!label) return toast("Isi nama peran.");
  if (!pages.length) return toast("Pilih minimal satu menu.");
  const id = "role-" + Date.now();
  auth.roles.push({ id, label, desc: desc || label, builtin: false, canEdit: document.getElementById("new-role-edit").checked, pages });
  saveAuth(auth);
  noteActivity("Tambah peran", label);
  navigate("pengguna");
  toast("Peran disimpan.");
}

function deleteRole(id) {
  const role = findRole(auth, id);
  if (!role || role.builtin) return toast("Peran bawaan tidak bisa dihapus.");
  if (auth.users.some((u) => u.roleId === id)) return toast("Masih ada pengguna dengan peran ini.");
  document.getElementById("confirm").hidden = false;
  document.getElementById("confirm-title").textContent = "Hapus peran?";
  document.getElementById("confirm-desc").textContent = role.label + " akan dihapus dari daftar peran.";
  confirmCb = () => {
    auth.roles = auth.roles.filter((r) => r.id !== id);
    saveAuth(auth);
    noteActivity("Hapus peran", role.label);
    navigate("pengguna");
    toast("Peran dihapus.");
  };
}

function addYearFromForm() {
  const year = String(document.getElementById("new-year").value || "").trim();
  if (!/^\d{4}$/.test(year)) return toast("Isi tahun 4 digit.");
  if (auth.years.includes(year)) return toast("Tahun itu sudah ada.");
  auth.years.push(year);
  auth.years.sort();
  saveAuth(auth);
  noteActivity("Tambah tahun", year);
  navigate("pengguna");
  toast("Tahun anggaran ditambahkan.");
}

function deleteYear(year) {
  if (auth.years.length <= 1) return toast("Minimal satu tahun anggaran.");
  if (session && session.year === year) return toast("Pindah dulu ke tahun lain sebelum menghapus tahun ini.");
  document.getElementById("confirm").hidden = false;
  document.getElementById("confirm-title").textContent = "Hapus tahun " + year + "?";
  document.getElementById("confirm-desc").textContent = "Data paket dan DPA tahun itu akan dihapus dari peramban ini.";
  confirmCb = async () => {
    auth.years = auth.years.filter((y) => y !== year);
    saveAuth(auth);
    clearYearState(year);
    try { await deleteDpaRecord(year); } catch (err) {}
    noteActivity("Hapus tahun", year);
    navigate("pengguna");
    toast("Tahun anggaran dihapus.");
  };
}

document.getElementById("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const error = document.getElementById("login-error");
  error.hidden = true;
  const result = await verifyLogin(
    document.getElementById("login-user").value,
    document.getElementById("login-pass").value,
    document.getElementById("login-year").value
  );
  if (!result.ok) {
    error.hidden = false;
    error.textContent = result.message;
    return;
  }
  auth = result.auth;
  await enterApp(result.session, "dashboard");
});

ensureAuthReady().then(async (readyAuth) => {
  auth = readyAuth;
  const existing = loadSession();
  if (existing && findUser(auth, existing.username) && auth.years.includes(existing.year)) {
    await enterApp(existing);
    return;
  }
  showLogin();
});
