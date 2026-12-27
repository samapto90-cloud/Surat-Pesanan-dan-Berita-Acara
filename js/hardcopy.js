const HARDCOPY_STEPS = [
  ["DRAFT", "Draf"],
  ["MENUNGGU_TTD_HARDCOPY", "Menunggu TTD hard copy"],
  ["TTD_TERUPLOAD", "TTD terunggah"],
  ["INPUT_SIPD_RI", "Input SIPD-RI"],
  ["SUDAH_DIBAYAR", "Sudah dibayar"],
  ["DIARSIPKAN", "Diarsipkan"]
];

function hardcopyStatus(disb) {
  const raw = disb && disb.status;
  if (HARDCOPY_STEPS.some((s) => s[0] === raw)) return raw;
  if (raw === "SUDAH_DIBAYAR") return "SUDAH_DIBAYAR";
  if (raw === "SERAH_TERIMA" || raw === "VERIFIKASI_ADM" || raw === "PROSES_CAIR") return "MENUNGGU_TTD_HARDCOPY";
  return "DRAFT";
}

function renderHardcopyPanel(state, contract, disb, opsi) {
  const status = hardcopyStatus(disb);
  const admin = typeof akunAdmin === "function" && akunAdmin(typeof session !== "undefined" ? session : null);
  const locked = ["TTD_TERUPLOAD", "INPUT_SIPD_RI", "SUDAH_DIBAYAR", "DIARSIPKAN"].includes(status) && !admin;
  const unggah = !opsi || opsi.unggah !== false;
  const missing = [];
  if (status === "MENUNGGU_TTD_HARDCOPY") missing.push("Scan BA atau SPK bertanda tangan");
  if (status === "INPUT_SIPD_RI") missing.push("Tanggal bayar, nomor SP2D, dan scan bukti kas atau transfer");
  return `<section class="card hardcopy-panel no-print">
    <div class="hardcopy-steps">${HARDCOPY_STEPS.map(([id, label]) => `<span class="${id === status ? "active" : ""}">${label}</span>`).join("")}</div>
    ${locked ? `<div class="lock-banner">Berkas terkunci. Nominal dan pejabat cetak tidak boleh diubah tanpa persetujuan koreksi.</div>` : ""}
    ${admin && ["TTD_TERUPLOAD", "INPUT_SIPD_RI", "SUDAH_DIBAYAR", "DIARSIPKAN"].includes(status) ? `<div class="lock-banner">Admin dapat mengoreksi atau menghapus pembayaran ini.</div>` : ""}
    ${missing.length ? `<p class="muted">Masih kurang: ${missing.join(", ")}.</p>` : ""}
    <div class="row-actions">
      <button type="button" class="btn" data-print-mode="DRAFT_WATERMARK">Cetak Draf Review</button>
      <button type="button" class="btn btn-primary" data-print-mode="FINAL_PRINT">Cetak Final untuk TTD</button>
      ${!locked ? `<button type="button" class="btn" data-hardcopy-next="${status}">Lanjut alur</button>` : ""}
      ${locked && session && session.roleId === "OPERATOR" ? `<button type="button" class="btn" data-unlock-request>Ajukan Koreksi</button>` : ""}
    </div>
    ${unggah ? `<div class="grid grid-2" style="margin-top:12px">
      <div class="field"><label>Unggah scan bukti</label><input type="file" id="hardcopy-file" accept=".pdf,.jpg,.jpeg,.png" /></div>
      <div class="field"><label>Jenis bukti</label><select id="hardcopy-kategori">
        <option value="SCAN_BA_TTD">Scan BA bertanda tangan</option>
        <option value="SCAN_SPK_TTD">Scan SPK bertanda tangan</option>
        <option value="SCAN_BUKTI_KAS_TTD">Scan bukti kas bertanda tangan</option>
        <option value="BUKTI_TRANSFER_SP2D">Bukti transfer SP2D</option>
        <option value="BUKTI_SIPD_RI">Bukti SIPD-RI</option>
      </select></div>
    </div>
    <p class="muted">PPTK, PPK, PA, BPP, dan Pengurus Barang meninjau serta menandatangani di kertas. Mereka tidak masuk ke aplikasi.</p>` : `<p class="muted">Unggah scan ada di bagian Unggah hard copy.</p>`}
  </section>`;
}

async function ensureServerRecords(state, contract, disb) {
  if (typeof apiAvailable === "function" && !(await apiAvailable())) {
    return { contractId: contract.id, disbursementId: disb.id, local: true };
  }
  if (disb.serverId && contract.serverId) return { contractId: contract.serverId, disbursementId: disb.serverId };
  const created = await api("/api/contracts", {
    method: "POST",
    body: JSON.stringify({
      tahunAnggaran: Number(state.opd.tahunAnggaran) || 2026,
      sumber: contract.sourceType === "EXTERNAL_INAPROC" ? "INAPROC" : contract.sourceType === "EXTERNAL_SPSE" ? "SPSE" : "INTERNAL",
      subKegiatan: contract.subKegiatan || state.anggaran.subKegiatan,
      kodeRekening: contract.kodeRekening || state.anggaran.kodeRekening,
      nomorKontrak: contract.nomorKontrak || state.kontrak.nomor.spk,
      namaPaket: contract.namaPaket || state.kontrak.namaPaket,
      nilaiKontrak: Number(contract.nilaiKontrak || disb.nilaiBruto || 1),
      metode: contract.jenisKontrak === "SPK" ? "Pengadaan Langsung" : "Internal",
      payload: { kontrak: state.kontrak, pencairan: state.pencairan }
    })
  });
  const pencairan = await api("/api/disbursements", {
    method: "POST",
    body: JSON.stringify({ contractId: created.id, nilaiBruto: Number(disb.nilaiBruto) || 0, nilaiPajak: pajakPemotong(disb), payload: disb })
  });
  contract.serverId = created.id;
  disb.serverId = pencairan.id;
  persist();
  return { contractId: created.id, disbursementId: pencairan.id };
}

async function advanceHardcopy(state) {
  const contract = kontrakById(state, (disbursementById(state, state.ui.cairDetailId) || {}).contractId);
  const disb = disbursementById(state, state.ui.cairDetailId);
  if (!contract || !disb) return toast("Pilih pencairan dulu.");
  const ids = await ensureServerRecords(state, contract, disb);
  const current = hardcopyStatus(disb);
  const order = HARDCOPY_STEPS.map((s) => s[0]);
  const next = order[order.indexOf(current) + 1];
  if (!next) return toast("Alur sudah selesai.");
  const payload = { to: next };
  if (next === "INPUT_SIPD_RI") {
    payload.sipdRiRef = disb.sipdRiRef || prompt("Referensi SIPD-RI") || "";
    payload.sipdRiTanggal = disb.sipdRiTanggal || prompt("Tanggal SIPD-RI (YYYY-MM-DD)") || "";
  }
  if (next === "SUDAH_DIBAYAR") {
    payload.sp2dRef = disb.nomorSp2dAtauRefCms || prompt("Nomor SP2D") || "";
    payload.tanggalBayar = disb.tanggalBayar || prompt("Tanggal bayar (YYYY-MM-DD)") || "";
  }
  if (ids.local) {
    disb.status = next;
    if (payload.sp2dRef) disb.nomorSp2dAtauRefCms = payload.sp2dRef;
    if (payload.tanggalBayar) disb.tanggalBayar = payload.tanggalBayar;
    persist();
    navigate("pencairan");
    toast("Status menjadi " + (STATUS_LABEL[disb.status] || disb.status));
    return;
  }
  const result = await api("/api/disbursements/" + ids.disbursementId + "/transition", { method: "POST", body: JSON.stringify(payload) });
  disb.status = result.disbursement.status;
  disb.docCode = result.verification && result.verification.docCode;
  persist();
  navigate("pencairan");
  toast("Status menjadi " + (STATUS_LABEL[disb.status] || disb.status));
}

async function uploadHardcopy(state) {
  const file = document.getElementById("hardcopy-file").files[0];
  if (!file) return toast("Pilih berkas scan.");
  const disb = disbursementById(state, state.ui.cairDetailId);
  const contract = kontrakById(state, disb.contractId);
  const ids = await ensureServerRecords(state, contract, disb);
  if (ids.local) {
    disb.hardcopyScans = Array.isArray(disb.hardcopyScans) ? disb.hardcopyScans : [];
    disb.hardcopyScans.push({
      name: file.name,
      kategori: document.getElementById("hardcopy-kategori").value,
      uploadedAt: new Date().toISOString()
    });
    persist();
    toast("Scan dicatat di peramban ini.");
    return;
  }
  const fd = new FormData();
  fd.append("entityType", "Disbursement");
  fd.append("entityId", ids.disbursementId);
  fd.append("kategoriBukti", document.getElementById("hardcopy-kategori").value);
  fd.append("tahun", state.opd.tahunAnggaran);
  fd.append("kodeRekening", contract.kodeRekening || "");
  fd.append("noSPK", contract.nomorKontrak || "");
  fd.append("file", file);
  await api("/api/attachments", { method: "POST", body: fd });
  toast("Scan tersimpan.");
}

function applyPrintMode(mode) {
  document.body.classList.toggle("print-draft", mode === "DRAFT_WATERMARK");
  document.body.classList.toggle("print-final", mode === "FINAL_PRINT");
  window.print();
}

let accountEditKey = "";

function renderAccountAdminPanel(users, opsi) {
  const mode = (opsi && opsi.mode) || "local";
  const editing = (users || []).find((u) => (u.username || u.email || u.id || "") === accountEditKey) || null;
  const rows = (users || []).map((u) => {
    const username = u.username || u.email || "";
    const role = u.role || u.roleId || "";
    const id = u.id || username;
    const canDelete = role !== "ADMIN" && username !== ((typeof session !== "undefined" && session && session.username) || "");
    const editAttr = mode === "hostinger" ? `data-edit-host-user="${escapeHtml(username)}"` : `data-edit-user="${escapeHtml(id)}"`;
    const delAttr = mode === "hostinger" ? `data-del-host-user="${escapeHtml(username)}"` : `data-del-user="${escapeHtml(id)}"`;
    return `<tr>
      <td>${escapeHtml(u.nama || "")}</td>
      <td>${escapeHtml(username)}</td>
      <td><span class="role-badge">${escapeHtml(typeof roleLabel === "function" ? roleLabel(typeof auth !== "undefined" ? auth : { roles: [] }, role) : role)}</span></td>
      <td class="row-actions">
        <button type="button" class="btn btn-small" ${editAttr}>Edit</button>
        ${canDelete ? `<button type="button" class="btn btn-small btn-danger" ${delAttr}>Hapus</button>` : `<span class="muted">Dilindungi</span>`}
      </td>
    </tr>`;
  }).join("");
  const editRole = editing ? (editing.role || editing.roleId || "OPERATOR") : "OPERATOR";
  const roleLocked = Boolean(editing && editRole === "ADMIN");
  const roleField = mode === "hostinger"
    ? `<div class="field"><label>Peran</label><select id="adm-role" ${roleLocked ? "disabled" : ""}><option value="OPERATOR" ${editRole === "OPERATOR" ? "selected" : ""}>Operator</option><option value="PEMERIKSA" ${editRole === "PEMERIKSA" ? "selected" : ""}>Pemeriksa</option>${roleLocked ? `<option value="ADMIN" selected>Admin</option>` : ""}</select></div>`
    : `<div class="field"><label>Peran</label><select id="new-role" ${roleLocked ? "disabled" : ""}>${((typeof auth !== "undefined" && auth.roles) || []).map((r) => `<option value="${escapeHtml(r.id)}" ${editRole === r.id ? "selected" : ""}>${escapeHtml(r.label)}</option>`).join("")}</select></div>`;
  const namaId = mode === "hostinger" ? "adm-nama" : "new-nama";
  const userId = mode === "hostinger" ? "adm-username" : "new-username";
  const passId = mode === "hostinger" ? "adm-pass" : "new-password";
  const addId = mode === "hostinger" ? "adm-add-user" : "btn-add-user";
  const saveId = mode === "hostinger" ? "adm-save-user" : "btn-save-user";
  return `<div class="grid">
    <div class="card">
      <h3>${editing ? "Edit akun" : "Buat akun operator"}</h3>
      <p class="muted">${editing ? "Ubah nama, peran, atau kata sandi. Kosongkan kata sandi jika tidak diganti." : "Admin dapat menambah, mengubah, dan menghapus akun operator atau pemeriksa."}</p>
      <div class="grid grid-2">
        <div class="field"><label>Nama lengkap</label><input id="${namaId}" value="${escapeHtml(editing ? (editing.nama || "") : "")}" /></div>
        <div class="field"><label>Nama pengguna</label><input id="${userId}" autocomplete="off" value="${escapeHtml(editing ? (editing.username || editing.email || "") : "")}" ${editing ? "readonly" : ""} /></div>
        <div class="field"><label>${editing ? "Kata sandi baru" : "Kata sandi"}</label><input id="${passId}" type="password" autocomplete="new-password" /></div>
        ${roleField}
      </div>
      <div class="row-actions">
        ${editing ? `<button type="button" class="btn btn-primary" id="${saveId}">Simpan perubahan</button><button type="button" class="btn" id="adm-cancel-edit">Batal</button>` : `<button type="button" class="btn btn-primary" id="${addId}">Simpan akun</button>`}
      </div>
    </div>
    <div class="card">
      <h3>Daftar akun</h3>
      <table class="data"><thead><tr><th>Nama</th><th>Pengguna</th><th>Peran</th><th></th></tr></thead>
      <tbody>${rows || `<tr><td colspan="4" class="muted">Belum ada akun.</td></tr>`}</tbody></table>
    </div>
    <div class="card">
      <h3>Tahun anggaran</h3>
      <p class="muted">Setiap tahun menyimpan paket, DPA, dan jejaknya sendiri. Tahun 2026 dan 2027 sudah tersedia.</p>
      ${((typeof auth !== "undefined" && auth.years) || ["2026", "2027"]).map((y) => `<div class="activity-item" style="display:flex;justify-content:space-between;gap:8px;align-items:center">
        <strong>${escapeHtml(y)}</strong>
        <button type="button" class="btn btn-small btn-danger" data-del-year="${escapeHtml(y)}">Hapus tahun</button>
      </div>`).join("")}
      <div class="field" style="margin-top:12px"><label>Tambah tahun</label><input id="new-year" type="number" placeholder="2028" /></div>
      <button type="button" class="btn btn-primary" id="btn-add-year">Simpan tahun</button>
    </div>
  </div>`;
}

async function renderAdminPage() {
  if (typeof hostingerSyncAvailable === "function" && await hostingerSyncAvailable()) {
    const data = await api("/api/admin/users");
    return renderAccountAdminPanel(data.users || [], { mode: "hostinger" });
  }
  if (typeof apiAvailable === "function" && !(await apiAvailable())) {
    const localUsers = (typeof auth !== "undefined" && auth.users) || [];
    return renderAccountAdminPanel(localUsers, { mode: "local" });
  }
  const [users, sessions, pejabat, pagu, logs, unlocks, integrity] = await Promise.all([
    api("/api/admin/users"),
    api("/api/admin/sessions"),
    api("/api/admin/pejabat"),
    api("/api/admin/pagu"),
    api("/api/admin/audit-log"),
    api("/api/unlock-requests"),
    api("/api/admin/audit-integrity")
  ]);
  return `<div class="grid">
    <div class="card"><h3>Akun operator</h3>
      <div class="grid grid-2">
        <div class="field"><label>Email</label><input id="adm-email" /></div>
        <div class="field"><label>Nama</label><input id="adm-nama" /></div>
        <div class="field"><label>Kata sandi awal</label><input id="adm-pass" type="password" /></div>
        <div class="field"><label>Lingkup subkegiatan</label><input id="adm-scope" value="*" /></div>
      </div>
      <button type="button" class="btn btn-primary" id="adm-add-user">Buat operator</button>
      <table class="data" style="margin-top:12px"><thead><tr><th>Nama</th><th>Email</th><th>Peran</th><th>Status</th><th></th></tr></thead>
      <tbody>${users.map((u) => `<tr><td>${escapeHtml(u.nama)}</td><td>${escapeHtml(u.email)}</td><td>${escapeHtml(u.role)}</td><td>${u.isActive ? "Aktif" : "Nonaktif"}</td><td>${u.role !== "ADMIN" && u.isActive ? `<button type="button" class="btn btn-small btn-danger" data-del-api-user="${escapeHtml(u.id)}">Hapus</button>` : ""}</td></tr>`).join("")}</tbody></table>
    </div>
    <div class="card"><h3>Sesi aktif</h3>
      ${sessions.map((s) => `<div class="activity-item"><strong>${escapeHtml(s.user.nama)}</strong><div class="muted">${escapeHtml(s.user.email)}</div><button type="button" class="btn btn-small" data-revoke-session="${s.id}">Cabut Sesi</button></div>`).join("") || "<p class='muted'>Tidak ada sesi.</p>"}
    </div>
    <div class="card"><h3>Persetujuan koreksi</h3>
      ${unlocks.map((u) => `<div class="activity-item"><strong>${escapeHtml(u.status)}</strong><div>${escapeHtml(u.reason)}</div>${u.status === "PENDING" ? `<button type="button" class="btn btn-small" data-approve-unlock="${u.id}">Setujui</button>` : ""}</div>`).join("") || "<p class='muted'>Tidak ada permintaan.</p>"}
    </div>
    <div class="card"><h3>Master pejabat</h3>
      ${pejabat.map((p) => `<div class="activity-item"><strong>${escapeHtml(p.nama)}</strong><div class="muted">${escapeHtml(p.jabatan)} · NIP ${escapeHtml(p.nip)} · SK s.d. ${String(p.berlakuSampai).slice(0, 10)}</div></div>`).join("") || "<p class='muted'>Belum ada pejabat.</p>"}
    </div>
    <div class="card"><h3>Pagu DPA</h3>
      ${pagu.map((p) => `<div class="activity-item"><strong>${escapeHtml(p.kodeRekening)}</strong><div class="muted">${escapeHtml(p.jenisDpa)} versi ${p.versi} · pagu aktif ${p.paguAktif}</div></div>`).join("")}
    </div>
    <div class="card"><h3>Audit log</h3>
      <p>Integritas hash-chain: <strong>${escapeHtml(integrity.status)}</strong> · ${integrity.checked} baris</p>
      <div class="row-actions">
        <button type="button" class="btn" id="adm-integrity">Verifikasi Integritas Hash-Chain</button>
        <a class="btn btn-primary" href="/api/admin/audit-pack">Unduh Audit Pack (.zip)</a>
      </div>
      ${logs.slice(0, 12).map((l) => `<div class="activity-item"><strong>${escapeHtml(l.action)}</strong><div class="muted">${escapeHtml(l.actorRole || "-")} · ${escapeHtml(l.entityType)}</div></div>`).join("")}
    </div>
  </div>`;
}
