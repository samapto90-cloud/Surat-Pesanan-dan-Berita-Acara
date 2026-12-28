let state = getDefaultState();
let confirmCb = null;
let dpaUrl = "";
let dpaReady = false;
let auth = emptyAuth();
let session = null;
let halamanTampil = "";

const titles = {
  dashboard: ["Dashboard", "Ringkasan paket, kontrak, dan pembayaran"],
  dpa: ["Rujukan DPA", "Unggah dokumen anggaran untuk dicek saat menyusun SP dan BA"],
  master: ["Master Data", "Identitas dinas, daftar pejabat, SK penetapan, dan daftar penyedia"],
  input: ["Input Paket", "Isi paket dari INAPROC, pencatatan non-tender, atau SPSE"],
  kontrak: ["Dokumen Kontrak", "Pilih nomor kontrak, lalu buka HPS dan berita acara"],
  pencairan: ["Pencairan & Pembayaran", "Register pembayaran internal dan eksternal"],
  admin: ["Admin & Keamanan", "Akun operator, master pejabat, pagu, dan jejak audit"]
};

function toast(msg) {
  const el = document.getElementById("toast");
  el.hidden = false;
  el.textContent = msg;
  setTimeout(() => { el.hidden = true; }, 2400);
}

function persist() { saveState(state); }

function pembayaranTerkunci(disb) {
  return Boolean(disb && ["TTD_TERUPLOAD", "INPUT_SIPD_RI", "SUDAH_DIBAYAR", "DIARSIPKAN"].includes(disb.status));
}

function bolehUbahPencairanAktif() {
  if (akunAdmin(session)) return true;
  const disb = typeof disbursementById === "function" ? disbursementById(state, state.ui.cairDetailId) : null;
  return !pembayaranTerkunci(disb);
}

function currentYear() {
  return (session && session.year) || state.opd.tahunAnggaran || "2026";
}

function noteActivity(action, detail) {
  if (!session) return;
  logActivity(auth, session, action, detail);
  auth = migrateLegacyAuth(loadAuth());
}

function koreksiPaperClass(state) {
  const cfg = state.koreksi || {};
  const f4 = cfg.ukuranKertas === "F4" ? " paper-f4" : " paper-a4-doc";
  const land = cfg.orientasi === "landscape" ? " landscape" : "";
  return ("paper-ka" + f4 + land).trim();
}

function field(path, label, value, type = "text", hanyaBaca) {
  return `<div class="field"><label>${label}</label><input data-path="${path}" type="${type}" value="${escapeHtml(value)}" ${hanyaBaca ? "readonly" : ""} /></div>`;
}

function applyRoleChrome() {
  document.querySelectorAll("[data-nav]").forEach((btn) => {
    btn.hidden = !canOpenPage(auth, session, btn.dataset.nav);
  });
  document.getElementById("user-name").textContent = session ? session.nama : "-";
  document.getElementById("user-role").textContent = session ? roleLabel(auth, session.roleId) : "-";
  const avatar = document.getElementById("user-avatar");
  if (avatar) avatar.textContent = session && session.nama ? session.nama.trim().charAt(0).toUpperCase() : "A";
  const yearSwitch = document.getElementById("year-switch");
  yearSwitch.innerHTML = auth.years.map((y) => `<option value="${escapeHtml(y)}" ${session && session.year === y ? "selected" : ""}>${escapeHtml(y)}</option>`).join("");
  const resetBtn = document.getElementById("btn-reset");
  resetBtn.hidden = !(session && session.roleId === "ADMIN");
}

function jejakFokusIsi(view) {
  const el = document.activeElement;
  if (!el || !view || !view.contains(el)) return null;
  let caret = null;
  let akhir = null;
  try {
    if (typeof el.selectionStart === "number") caret = el.selectionStart;
    if (typeof el.selectionEnd === "number") akhir = el.selectionEnd;
  } catch (err) {}
  const jejak = {
    id: el.id || "",
    path: el.getAttribute("data-path") || "",
    caret,
    akhir,
    data: {}
  };
  Object.keys(el.dataset || {}).forEach((kunci) => { jejak.data[kunci] = el.dataset[kunci]; });
  return jejak;
}

function pilihJejakFokus(view, jejak) {
  if (!jejak || !view) return null;
  if (jejak.id) {
    const byId = document.getElementById(jejak.id);
    if (byId && view.contains(byId)) return byId;
  }
  if (jejak.path) {
    const aman = String(jejak.path).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
    const byPath = view.querySelector('[data-path="' + aman + '"]');
    if (byPath) return byPath;
  }
  const kunci = Object.keys(jejak.data || {});
  if (!kunci.length) return null;
  return [...view.querySelectorAll("input, select, textarea, button")].find((el) => kunci.every((nama) => el.dataset[nama] === jejak.data[nama])) || null;
}

function pulihkanGulirIsi(view, gulir, jejak) {
  if (!view) return;
  view.scrollTop = gulir;
  const el = pilihJejakFokus(view, jejak);
  if (el && typeof el.focus === "function") {
    el.focus({ preventScroll: true });
    if (jejak && jejak.caret != null && typeof el.setSelectionRange === "function") {
      try { el.setSelectionRange(jejak.caret, jejak.akhir == null ? jejak.caret : jejak.akhir); } catch (err) {}
    }
  }
  view.scrollTop = gulir;
}

function navigate(page) {
  if (!session) return;
  if (!titles[page] || !canOpenPage(auth, session, page)) page = canOpenPage(auth, session, "dashboard") ? "dashboard" : (findRole(auth, session.roleId).pages[0] || "dashboard");
  const view = document.getElementById("view");
  const halamanSama = halamanTampil === page;
  const gulir = halamanSama ? view.scrollTop : 0;
  const jejak = halamanSama ? jejakFokusIsi(view) : null;
  state.ui.page = page;
  persist();
  applyRoleChrome();
  document.querySelectorAll("[data-nav]").forEach((btn) => btn.classList.toggle("active", btn.dataset.nav === page));
  document.getElementById("page-title").textContent = titles[page][0];
  document.getElementById("page-sub").textContent = titles[page][1];
  document.getElementById("mode-badge").textContent = (typeof labelSumberProses === "function" ? labelSumberProses(state.kontrak) : state.kontrak.mode);
  document.getElementById("pkg-title").textContent = state.kontrak.namaPaket || "Paket belum diisi";
  document.getElementById("ta-label").textContent = state.opd.tahunAnggaran;
  const issues = runGuardrails(state);
  const err = issues.filter((i) => i.level === "error").length;
  document.getElementById("guard-count").textContent = err || issues.length || "OK";
  document.getElementById("btn-save").hidden = !canEditPage(auth, session, page);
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
    const disb = typeof disbursementById === "function" ? disbursementById(state, state.ui.cairDetailId) : null;
    if (disb && !akunAdmin(session) && ["TTD_TERUPLOAD", "INPUT_SIPD_RI", "SUDAH_DIBAYAR", "DIARSIPKAN"].includes(disb.status)) {
      view.querySelectorAll(".card input, .card select, .card textarea").forEach((el) => {
        if (el.matches("[data-cair-rincian-bagian], [data-cair-kontrak-bagian], [data-cair-dokumen-pilih], [data-cair-doc-pilih]")) return;
        el.disabled = true;
      });
    }
  }
  if (page === "admin") {
    view.innerHTML = `<div class="card">Memuat panel admin...</div>`;
    renderAdminPage().then((html) => {
      if (state.ui.page === "admin") {
        view.innerHTML = html;
        pulihkanGulirIsi(view, gulir, jejak);
      }
      applyRoleChrome();
    }).catch((err) => { view.innerHTML = `<div class="card">${escapeHtml(err.message)}</div>`; });
  }
  halamanTampil = page;
  pulihkanGulirIsi(view, gulir, jejak);
  sesuaikanPratinjauKertas();
  applyRoleChrome();
}

let pengamatKertas = null;
let sedangSesuaikanKertas = false;

function sesuaikanPratinjauKertas() {
  if (sedangSesuaikanKertas) return;
  sedangSesuaikanKertas = true;
  try {
    if (!pengamatKertas && typeof ResizeObserver === "function") {
      pengamatKertas = new ResizeObserver(() => sesuaikanPratinjauKertas());
    }
    document.querySelectorAll(".paper-wrap").forEach((wrap) => {
      if (pengamatKertas) pengamatKertas.observe(wrap);
      let paper = wrap.querySelector(":scope > .paper");
      let fit = wrap.querySelector(":scope > .paper-fit");
      if (!paper && fit) paper = fit.querySelector(":scope > .paper");
      if (!paper) return;
      if (!fit) {
        fit = document.createElement("div");
        fit.className = "paper-fit";
        paper.replaceWith(fit);
        fit.appendChild(paper);
      }
      paper.style.transform = "none";
      fit.style.width = "";
      fit.style.height = "";
      const gaya = getComputedStyle(wrap);
      const tersedia = wrap.clientWidth - parseFloat(gaya.paddingLeft || "0") - parseFloat(gaya.paddingRight || "0");
      const lebar = paper.offsetWidth;
      const tinggi = paper.offsetHeight;
      const skala = lebar > tersedia + 1 ? tersedia / lebar : 1;
      fit.style.width = Math.ceil(lebar * skala) + "px";
      fit.style.height = Math.ceil(tinggi * skala) + "px";
      paper.style.transform = skala < 0.999 ? "scale(" + skala + ")" : "none";
    });
  } finally {
    sedangSesuaikanKertas = false;
  }
}

function dashboardBayarRows() {
  if (typeof ensurePencairanShape === "function") ensurePencairanShape(state);
  return state.disbursements || [];
}

function sapaanHari() {
  const jam = new Date().getHours();
  if (jam < 11) return "Selamat pagi";
  if (jam < 15) return "Selamat siang";
  if (jam < 18) return "Selamat sore";
  return "Selamat malam";
}

function dashLineChart(values) {
  const w = 640;
  const h = 210;
  const padX = 16;
  const padY = 18;
  const max = Math.max(1, ...values);
  const pts = values.map((nilai, i) => {
    const x = padX + (i * (w - padX * 2)) / Math.max(1, values.length - 1);
    const y = h - padY - (nilai / max) * (h - padY * 2);
    return [x, y];
  });
  const line = pts.map((pt, i) => (i ? "L" : "M") + pt[0].toFixed(1) + " " + pt[1].toFixed(1)).join(" ");
  const area = line + " L " + pts[pts.length - 1][0].toFixed(1) + " " + (h - padY) + " L " + pts[0][0].toFixed(1) + " " + (h - padY) + " Z";
  const dots = pts.map((pt) => `<circle cx="${pt[0].toFixed(1)}" cy="${pt[1].toFixed(1)}" r="3.2" fill="#fff" stroke="currentColor" stroke-width="2"/>`).join("");
  return `<svg class="dash-line" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id="dashFill" x1="0" y1="0" x2="0" y2="1">
        <stop class="dash-fill-a" offset="0%" stop-opacity=".55"/>
        <stop class="dash-fill-b" offset="100%" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="dashStroke" x1="0" y1="0" x2="1" y2="0">
        <stop class="dash-stroke-a" offset="0%"/>
        <stop class="dash-stroke-b" offset="100%"/>
      </linearGradient>
    </defs>
    <path d="${area}" fill="url(#dashFill)"/>
    <path d="${line}" fill="none" stroke="url(#dashStroke)" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
    ${dots}
  </svg>`;
}

function dashDonut(pct) {
  const r = 54;
  const c = 2 * Math.PI * r;
  const dash = (Math.max(0, Math.min(100, pct)) / 100) * c;
  return `<div class="dash-donut">
    <svg viewBox="0 0 140 140" aria-hidden="true">
      <defs>
        <linearGradient id="donutStroke" x1="0" y1="0" x2="1" y2="1">
          <stop class="dash-stroke-a" offset="0%"/>
          <stop class="dash-stroke-b" offset="100%"/>
        </linearGradient>
      </defs>
      <circle cx="70" cy="70" r="${r}" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="12"/>
      <circle cx="70" cy="70" r="${r}" fill="none" stroke="url(#donutStroke)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${dash.toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 70 70)"/>
    </svg>
    <div class="dash-donut-label"><strong>${pct}%</strong><span>Dibayar</span></div>
  </div>`;
}

function dashKpiIcon(kind) {
  if (kind === "bayar") return `<svg viewBox="0 0 24 24"><path d="M5 12.5 9.2 17 19 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  if (kind === "proses") return `<svg viewBox="0 0 24 24"><path d="M12 7v5l3 2M12 20a8 8 0 1 1 0-16 8 8 0 0 1 0 16Z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>`;
  if (kind === "sisa") return `<svg viewBox="0 0 24 24"><path d="M5 8h14v10H5V8Zm0 3h14M9 15h3" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>`;
  return `<svg viewBox="0 0 24 24"><path d="M4 16.5 9 11l3.5 3.5L20 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

function renderDashboard() {
  const tot = calcTotals(state);
  const issues = runGuardrails(state);
  const bayar = dashboardBayarRows();
  const sudah = bayar.filter((row) => row.status === "SUDAH_DIBAYAR");
  const proses = bayar.filter((row) => row.status && row.status !== "SUDAH_DIBAYAR");
  const nilaiPaket = (state.paketList || []).reduce((sum, paket) => {
    const items = (paket.kontrak && paket.kontrak.items) || [];
    return sum + items.reduce((acc, it) => acc + ((Number(it.volNego) || Number(it.volHps) || 0) * (Number(it.hsNegosiasi == null || it.hsNegosiasi === "" ? it.hargaNego : it.hsNegosiasi) || 0) + (Number(it.ongkir) || 0)), 0);
  }, 0);
  const totalBayar = sudah.reduce((sum, row) => sum + (Number(row.nilaiBruto) || 0), 0);
  const totalProses = proses.reduce((sum, row) => sum + (Number(row.nilaiBruto) || 0), 0);
  const paketSp = (state.paketList || []).filter((paket) => paket.kontrak && paket.kontrak.mode === "SP").length;
  const paketSpk = (state.paketList || []).length - paketSp;
  const bulan = Array.from({ length: 12 }, (_, i) => {
    const key = String(state.opd.tahunAnggaran || "2026") + "-" + String(i + 1).padStart(2, "0");
    return bayar.filter((row) => String(row.tanggalBayar || "").slice(0, 7) === key).reduce((sum, row) => sum + (Number(row.nilaiBruto) || 0), 0);
  });
  const maxBulan = Math.max(1, ...bulan);
  const statusHitung = ["DRAFT", "SERAH_TERIMA", "VERIFIKASI_ADM", "PROSES_CAIR", "SUDAH_DIBAYAR"].map((status) => ({
    status,
    label: (typeof STATUS_LABEL === "object" && STATUS_LABEL[status]) || status,
    jumlah: bayar.filter((row) => row.status === status).length
  }));
  const maxStatus = Math.max(1, ...statusHitung.map((row) => row.jumlah));
  const aktivitas = (auth.activity || []).filter((row) => !session || !row.year || row.year === session.year).slice(0, 5);
  const belumLengkap = issues.slice(0, 4);
  const jatuhTempo = proses.slice(0, 4);
  const recent = bayar.slice().sort((a, b) => String(b.tanggalBayar || "").localeCompare(String(a.tanggalBayar || ""))).slice(0, 5);
  const nilaiKontrakSemua = (state.unifiedContracts || []).reduce((sum, row) => sum + (Number(row.nilaiKontrak) || 0), 0) || nilaiPaket || tot.totalKontrak;
  const sisaBayar = Math.max(0, nilaiKontrakSemua - totalBayar - totalProses);
  const pct = nilaiKontrakSemua ? Math.min(100, Math.round((totalBayar / nilaiKontrakSemua) * 100)) : 0;
  const namaSapaan = session && session.nama ? session.nama : "Pengguna";
  const warnaStatus = ["var(--p-bright)", "var(--p-mid)", "var(--p-glow)", "var(--p-deep)", "#86efac"];
  return `<div class="dash-grid">
    <div class="hero">
      <div>
        <div class="muted">${escapeHtml(state.opd.pemda)} · ${escapeHtml(state.opd.namaOpd)}</div>
        <h2>${escapeHtml(sapaanHari())}, ${escapeHtml(namaSapaan)}</h2>
        <p>${escapeHtml(state.kontrak.namaPaket)} · ${escapeHtml(typeof labelSumberProses === "function" ? labelSumberProses(state.kontrak) : state.kontrak.mode)} · RUP ${escapeHtml(state.anggaran.kodeRup)} · TA ${escapeHtml(state.opd.tahunAnggaran)}</p>
      </div>
      <div class="row-actions">
        <button class="btn" data-nav="dpa">Rujukan DPA</button>
        <button class="btn" data-nav="input">Input Paket</button>
        <button class="btn" data-nav="kontrak">Dokumen kontrak</button>
        <button class="btn" data-nav="pencairan">Pencairan & Pembayaran</button>
      </div>
    </div>
    <div class="dash-kpis">
      <div class="card dash-kpi"><div class="dash-kpi-ico violet">${dashKpiIcon("kontrak")}</div><div><div class="muted">Total nilai kontrak</div><div class="kpi">${formatRupiah(nilaiKontrakSemua)}</div><div class="muted">${(state.unifiedContracts || []).length || (state.paketList || []).length} kontrak · ${(state.paketList || []).length} paket internal</div></div></div>
      <div class="card dash-kpi"><div class="dash-kpi-ico blue">${dashKpiIcon("bayar")}</div><div><div class="muted">Pembayaran selesai</div><div class="kpi">${formatRupiah(totalBayar)}</div><div class="dash-trend">${sudah.length} transaksi lunas</div></div></div>
      <div class="card dash-kpi"><div class="dash-kpi-ico cyan">${dashKpiIcon("proses")}</div><div><div class="muted">Pembayaran tertunda</div><div class="kpi">${formatRupiah(totalProses)}</div><div class="muted">${proses.length} masih diproses</div></div></div>
      <div class="card dash-kpi"><div class="dash-kpi-ico pink">${dashKpiIcon("sisa")}</div><div><div class="muted">Sisa tagihan</div><div class="kpi">${formatRupiah(sisaBayar)}</div><div class="muted">${pct}% sudah dibayar · pagu ${formatRupiah(state.anggaran.pagu)}</div></div></div>
    </div>
    <div class="dash-split">
      <div class="card">
        <h3>Nilai pembayaran bulanan</h3>
        <div class="kpi">${formatRupiah(totalBayar)}</div>
        ${dashLineChart(bulan)}
        <div class="dash-line-labels">${["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"].map((nama) => `<span>${nama}</span>`).join("")}</div>
      </div>
      <div class="card">
        <h3>Progres pembayaran</h3>
        <div class="dash-donut-wrap">
          ${dashDonut(pct)}
          <div class="dash-legend">${statusHitung.map((row, i) => `<div class="dash-legend-row"><span class="dash-dot" style="background:${warnaStatus[i]}"></span><span>${escapeHtml(row.label)}</span><strong>${row.jumlah}</strong></div>`).join("")}</div>
        </div>
      </div>
    </div>
    <div class="dash-split">
      <div class="card">
        <h3>Transaksi terbaru</h3>
        ${recent.length ? `<table class="data"><thead><tr><th>Tanggal</th><th>Paket</th><th>Status</th><th class="right">Nilai</th></tr></thead><tbody>${recent.map((row) => {
          const kontrak = typeof kontrakById === "function" ? kontrakById(state, row.contractId) : null;
          return `<tr><td>${escapeHtml(row.tanggalBayar || "-")}</td><td>${escapeHtml((kontrak && kontrak.namaPaket) || row.labelPembayaran || "-")}</td><td>${escapeHtml((typeof STATUS_LABEL === "object" && STATUS_LABEL[row.status]) || row.status || "-")}</td><td class="right">${formatRupiah(row.nilaiBruto)}</td></tr>`;
        }).join("")}</tbody></table>` : `<p class="muted">Belum ada transaksi pembayaran.</p>`}
      </div>
      <div class="card">
        <h3>Aktivitas terbaru</h3>
        ${aktivitas.length ? aktivitas.map((row) => `<div class="dash-note"><div class="dash-note-ico">${dashKpiIcon("bayar")}</div><div><strong>${escapeHtml(row.action)}</strong><div>${escapeHtml(row.detail)}</div><div class="muted">${escapeHtml(row.at)} · ${escapeHtml(row.nama)}</div></div></div>`).join("") : `<p class="muted">Belum ada aktivitas pada tahun ini.</p>`}
      </div>
    </div>
    <div class="dash-split">
      <div class="card">
        <h3>Pembayaran belum selesai</h3>
        ${jatuhTempo.length ? jatuhTempo.map((row) => {
          const kontrak = typeof kontrakById === "function" ? kontrakById(state, row.contractId) : null;
          return `<div class="dash-note"><strong>${escapeHtml((kontrak && kontrak.namaPaket) || "Pembayaran")}</strong><div class="muted">${escapeHtml((typeof STATUS_LABEL === "object" && STATUS_LABEL[row.status]) || row.status)} · ${formatRupiah(row.nilaiBruto)}</div></div>`;
        }).join("") : `<p class="muted">Tidak ada pembayaran tertunda.</p>`}
      </div>
      <div class="card">
        <h3>Dokumen belum lengkap</h3>
        ${belumLengkap.length ? belumLengkap.map((it) => `<div class="dash-note"><strong>${escapeHtml(it.title)}</strong><div class="muted">${escapeHtml(it.detail)}</div></div>`).join("") : `<p class="muted">Tidak ada catatan kelengkapan.</p>`}
      </div>
    </div>
    <div class="card">
      <h3>Item pekerjaan paket aktif</h3>
      <table class="data"><thead><tr><th>Uraian</th><th>Vol</th><th class="right">HPS</th><th class="right">Negosiasi + ongkir</th></tr></thead>
      <tbody>${state.kontrak.items.map((it) => `<tr><td>${escapeHtml(it.uraian)}</td><td>${it.volNego} ${escapeHtml(it.satuan)}</td><td class="right">${formatRupiah(lineTotal(it, "volHps", "hargaHps"))}</td><td class="right">${formatRupiah(lineTotal(it, "volNego", "hargaNego"))}</td></tr>`).join("")}</tbody></table>
    </div>
  </div>`;
}

function renderDpaPreview() {
  if (!hasDpaFile(state)) {
    return `<div class="dpa-preview dpa-preview-empty"><div class="dpa-empty">Belum ada berkas DPA. Unggah PDF atau gambar tiap sub kegiatan, termasuk pergeseran dan perubahan, agar pagu dapat dicek saat menyusun SP dan BA.</div></div>`;
  }
  if (!dpaUrl) {
    return `<div class="dpa-preview dpa-preview-empty"><div class="dpa-empty">${dpaReady ? "Berkas DPA tidak ditemukan di peramban ini. Unggah ulang dokumennya." : "Memuat rujukan DPA..."}</div></div>`;
  }
  const isImage = String(state.dpa.mimeType || "").startsWith("image/");
  const media = isImage
    ? `<img src="${dpaUrl}" alt="Rujukan DPA ${escapeHtml(state.dpa.fileName)}" />`
    : `<iframe src="${dpaUrl}" title="Rujukan DPA ${escapeHtml(state.dpa.fileName)}"></iframe>`;
  return `<div class="card dpa-preview-card">
    <div class="dpa-preview-head">
      <div><h3>Pratinjau DPA</h3><p class="muted">${escapeHtml(state.dpa.fileName || "Berkas terpilih")}</p></div>
      <button type="button" class="btn" id="btn-dpa-open">Buka di tab baru</button>
    </div>
    <div class="dpa-preview">${media}</div>
  </div>`;
}

function renderDpaDocCard(row) {
  const selected = row.id === state.dpa.selectedId;
  return `<article class="dpa-doc${selected ? " active" : ""}">
    <div class="dpa-doc-head">
      <strong>${escapeHtml(row.subKegiatan || row.fileName)}</strong>
      <span class="dpa-jenis">${escapeHtml(dpaJenisLabel(row.jenis))}${row.aktif === false ? "" : " · berlaku"}</span>
    </div>
    <div class="muted">${escapeHtml(row.fileName)} · ${escapeHtml(formatFileSize(row.size))}${dpaPunyaKatalog(row) ? " · " + row.rincian.length + " rekening" : ""}</div>
    <div class="grid grid-2">
      <div class="field"><label>Jenis dokumen</label><select data-dpa-id="${escapeHtml(row.id)}" data-dpa-field="jenis">
        <option value="DPA" ${row.jenis === "DPA" ? "selected" : ""}>DPA murni</option>
        <option value="PERGESERAN" ${row.jenis === "PERGESERAN" ? "selected" : ""}>Pergeseran</option>
        <option value="PERUBAHAN" ${row.jenis === "PERUBAHAN" ? "selected" : ""}>Perubahan</option>
      </select></div>
      <div class="field"><label>Pagu sub kegiatan</label><input data-dpa-id="${escapeHtml(row.id)}" data-dpa-field="pagu" type="number" value="${escapeHtml(row.pagu || "")}" /></div>
    </div>
    <div class="field"><label>Sub kegiatan</label><input data-dpa-id="${escapeHtml(row.id)}" data-dpa-field="subKegiatan" value="${escapeHtml(row.subKegiatan || "")}" /></div>
    <div class="field"><label>Nomor DPA, DPPA, atau perubahan</label><input data-dpa-id="${escapeHtml(row.id)}" data-dpa-field="nomorDokumen" value="${escapeHtml(row.nomorDokumen || "")}" /></div>
    <div class="row-actions">
      <button type="button" class="btn btn-small" data-dpa-lihat="${escapeHtml(row.id)}">Lihat</button>
      <button type="button" class="btn btn-small" data-dpa-pakai="${escapeHtml(row.id)}">Pakai untuk paket</button>
      ${row.aktif === false ? `<button type="button" class="btn btn-small" data-dpa-aktif="${escapeHtml(row.id)}">Jadikan berlaku</button>` : `<span class="dpa-berlaku">Berlaku</span>`}
      <button type="button" class="btn btn-small btn-danger" data-dpa-hapus="${escapeHtml(row.id)}">Hapus</button>
    </div>
  </article>`;
}

function renderDpaPage() {
  const a = state.anggaran;
  const docs = daftarDpa(state);
  return `<div class="dpa-page">
    <div class="dpa-top">
      <div class="card">
        <h3>Unggah DPA</h3>
        <p class="muted">Satu tahun bisa punya beberapa sub kegiatan. Unggah tiap berkas, tandai DPA murni, pergeseran, atau perubahan, lalu isi pagu dari dokumen. Berkas lama tetap tersimpan.</p>
        <div class="grid grid-2">
          <div class="field"><label for="dpa-jenis">Jenis dokumen</label><select id="dpa-jenis">
            <option value="DPA">DPA murni</option>
            <option value="PERGESERAN">Pergeseran</option>
            <option value="PERUBAHAN" selected>Perubahan</option>
          </select></div>
          <div class="field"><label for="dpa-nomor">Nomor dokumen</label><input id="dpa-nomor" placeholder="Contoh: DPPA/A.4/..." /></div>
        </div>
        <div class="dropzone" id="dpa-drop">
          <strong>Letakkan berkas DPA di sini</strong>
          <p class="muted">Bisa lebih dari satu berkas. PDF, JPG, PNG, atau WEBP. Maksimal 20 MB per berkas. Berkas hanya tersimpan di peramban ini.</p>
          <div class="row-actions" style="justify-content:center;margin-top:12px">
            <label class="btn btn-primary" for="dpa-file">Pilih berkas DPA</label>
            <input id="dpa-file" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp" multiple hidden />
          </div>
        </div>
      </div>
      <div class="dpa-side">
        <div class="card">
          <h3>Nilai yang dicek ke DPA</h3>
          <ul class="ref-list">
            <li>Sumber dana: ${escapeHtml(a.sumberDana)}</li>
            <li>Kegiatan: ${escapeHtml(a.kegiatan)}</li>
            <li>Sub kegiatan: ${escapeHtml(a.subKegiatan)}</li>
            <li>Kode rekening: ${escapeHtml(typeof labelRekeningAnggaran === "function" ? labelRekeningAnggaran(a) : a.kodeRekening)}</li>
            <li>Uraian belanja: ${escapeHtml(a.uraianBelanja)}</li>
            <li>Pekerjaan: ${escapeHtml((typeof labelPekerjaanAnggaran === "function" ? labelPekerjaanAnggaran(a) : a.pekerjaan) || "-")}</li>
            <li>Pagu DPA: ${formatRupiah(a.pagu)}</li>
            <li>Kode RUP: ${escapeHtml(a.kodeRup)}</li>
          </ul>
          <div class="row-actions" style="margin-top:12px"><button type="button" class="btn" data-nav="input">Ubah pagu di Input Paket</button></div>
        </div>
        <div class="card">
          <h3>Catatan rujukan</h3>
          <div class="field"><label>Catatan dari DPA</label><textarea data-path="dpa.catatan" rows="4" placeholder="Contoh: pagu sub kegiatan, kode rekening, atau halaman DPA">${escapeHtml(state.dpa.catatan)}</textarea></div>
        </div>
      </div>
    </div>
    <div class="card">
      <div class="dpa-list-head">
        <div>
          <h3>Berkas rujukan</h3>
          <p class="muted">${docs.length ? docs.length + " berkas tersimpan untuk tahun ini." : "Belum ada DPA rujukan."}</p>
        </div>
      </div>
      ${docs.length ? `<div class="dpa-list">${docs.map(renderDpaDocCard).join("")}</div>` : `<p class="muted">Unggah berkas DPA agar daftar ini terisi.</p>`}
    </div>
    ${renderDpaPreview()}
  </div>`;
}

function renderKartuPejabatMaster(peran, orang, idx, canEdit) {
  const meta = metaPejabat(peran);
  const path = "daftarPejabat." + peran + "." + idx;
  return `<div class="card">
    <div class="row-actions" style="justify-content:space-between">
      <h3>${escapeHtml(meta.singkat)} ${idx + 1}</h3>
      ${canEdit && daftarOrangPejabat(state, peran).length > 1 ? `<button type="button" class="btn btn-small btn-danger" data-hapus-pejabat="${escapeHtml(peran)}" data-pejabat-id="${escapeHtml(orang.id)}">Hapus</button>` : ""}
    </div>
    ${field(path + ".jabatan", "Jabatan", orang.jabatan)}
    ${field(path + ".nama", "Nama", orang.nama)}
    ${field(path + ".nip", "NIP", orang.nip)}
    ${meta.unit ? field(path + ".jabatanResmi", "Jabatan resmi", orang.jabatanResmi || orang.jabatan) + field(path + ".unitKerja", "Unit kerja", orang.unitKerja || "") + field(path + ".alamatUnit", "Alamat unit", orang.alamatUnit || "") : ""}
    <div class="field"><label>Jenis SK penetapan</label>
      <select data-path="${path}.skJenis">
        <option value="KEPUTUSAN_WALI_KOTA" ${orang.skJenis !== "KEPUTUSAN_KEPALA_DINAS" ? "selected" : ""}>Keputusan Wali Kota</option>
        <option value="KEPUTUSAN_KEPALA_DINAS" ${orang.skJenis === "KEPUTUSAN_KEPALA_DINAS" ? "selected" : ""}>Keputusan Kepala Dinas</option>
      </select>
    </div>
    ${field(path + ".skNomor", "Nomor SK penetapan", orang.skNomor || "")}
    ${field(path + ".skTanggal", "Tanggal SK penetapan", orang.skTanggal || "", "date")}
    ${field(path + ".skTentang", "Tentang SK", orang.skTentang || "")}
  </div>`;
}

function renderKartuPenyediaMaster(orang, idx, canEdit) {
  const path = "daftarPenyedia." + idx;
  return `<div class="card">
    <div class="row-actions" style="justify-content:space-between">
      <h3>Penyedia ${idx + 1}</h3>
      ${canEdit && daftarPenyedia(state).length > 1 ? `<button type="button" class="btn btn-small btn-danger" data-hapus-penyedia="${escapeHtml(orang.id)}">Hapus</button>` : ""}
    </div>
    ${field(path + ".nama", "Nama penyedia", orang.nama)}
    ${field(path + ".direktur", "Direktur atau penanggung jawab", orang.direktur)}
    ${field(path + ".jabatan", "Jabatan", orang.jabatan)}
    ${field(path + ".alamat", "Alamat", orang.alamat)}
    ${field(path + ".npwp", "NPWP", orang.npwp)}
    <div class="field"><label>Status PKP</label>
      <select data-path="${path}.statusPkp">
        <option value="" ${!orang.statusPkp ? "selected" : ""}>Belum dipilih</option>
        <option value="NON_PKP" ${orang.statusPkp === "NON_PKP" ? "selected" : ""}>Non-PKP</option>
        <option value="PKP" ${orang.statusPkp === "PKP" ? "selected" : ""}>PKP</option>
      </select>
    </div>
    ${field(path + ".bank", "Bank", orang.bank)}
    ${field(path + ".noRek", "Nomor rekening", orang.noRek)}
  </div>`;
}

function renderMaster() {
  if (typeof ensureDaftarPejabat === "function") ensureDaftarPejabat(state);
  if (typeof ensureDaftarPenyedia === "function") ensureDaftarPenyedia(state);
  const canEdit = canEditPage(auth, session, "master");
  const pejabat = PERAN_PEJABAT.map((meta) => {
    const daftar = daftarOrangPejabat(state, meta.id);
    const ket = meta.jumlah ? "Dinas Pendidikan memakai " + meta.jumlah + " " + meta.singkat + ". Tambahkan setiap orang di sini." : "Tambahkan pejabat yang dipakai pada dokumen.";
    return `<div class="card">
      <div class="row-actions" style="justify-content:space-between">
        <div>
          <h3>${escapeHtml(meta.label)}</h3>
          <p class="muted">${escapeHtml(ket)} Nomor SK penetapan diisi di kartu orangnya, bukan diulang pada paket.</p>
        </div>
        ${canEdit ? `<button type="button" class="btn" data-tambah-pejabat="${escapeHtml(meta.id)}">Tambah ${escapeHtml(meta.singkat)}</button>` : ""}
      </div>
      <div class="grid grid-2">${daftar.map((orang, idx) => renderKartuPejabatMaster(meta.id, orang, idx, canEdit)).join("")}</div>
    </div>`;
  }).join("");
  return `<div class="grid">
    <div class="card">
      <h3>Fungsi Master Data</h3>
      <p class="muted">Master Data menyimpan data yang dipakai bersama oleh semua paket: identitas dinas, daftar pejabat beserta nomor SK penetapan, daftar penyedia beserta NPWP, status PKP, bank, dan rekening, serta ringkasan DPA. Admin dan Operator mengisi daftar ini. Pemeriksa tidak membuka Master Data. Pilihan pejabat dan penyedia untuk satu paket dilakukan di Input Paket, lalu dokumen dan pencairan mengikuti pilihan itu. Nilai anggaran tidak diketik di sini; pagu dipilih dari DPA yang sudah diunggah.</p>
    </div>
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
    ${pejabat}
    <div class="card">
      <div class="row-actions" style="justify-content:space-between">
        <div>
          <h3>Daftar penyedia</h3>
          <p class="muted">Setiap penyedia diisi sekali di sini, termasuk NPWP, status PKP, bank, dan rekening. Paket hanya memilih penyedia yang sudah ada, jadi data tidak diketik ulang.</p>
        </div>
        ${canEdit ? `<button type="button" class="btn" data-tambah-penyedia>Tambah penyedia</button>` : ""}
      </div>
      <div class="grid grid-2">${daftarPenyedia(state).map((orang, idx) => renderKartuPenyediaMaster(orang, idx, canEdit)).join("")}</div>
    </div>
    <div class="grid grid-2">
      <div class="card"><h3>Anggaran / DPA</h3>
        <p class="muted">${hasDpaFile(state) ? "Rujukan terunggah: " + daftarDpa(state).length + " berkas. Nilai di bawah mengikuti pilihan pagu paket dan berkas DPA." : "Belum ada berkas DPA rujukan."}</p>
        <div class="row-actions" style="margin-bottom:12px">
          <button type="button" class="btn" data-nav="dpa">${hasDpaFile(state) ? "Buka rujukan DPA" : "Unggah DPA"}</button>
          <button type="button" class="btn" data-nav="input">Pilih pagu di Input Paket</button>
        </div>
        ${typeof peringatanAnggaranPaket === "function" && peringatanAnggaranPaket(state) ? `<p class="muted">${escapeHtml(peringatanAnggaranPaket(state))}</p>` : ""}
        <ul class="ref-list">
          <li>Sumber dana: ${escapeHtml(state.anggaran.sumberDana || "-")}</li>
          <li>Kegiatan: ${escapeHtml(state.anggaran.kegiatan || "-")}</li>
          <li>Sub kegiatan: ${escapeHtml(state.anggaran.subKegiatan || "-")}</li>
          <li>Kode rekening: ${escapeHtml(typeof labelRekeningAnggaran === "function" ? labelRekeningAnggaran(state.anggaran) : (state.anggaran.kodeRekening || "-"))}</li>
          <li>Uraian belanja: ${escapeHtml(state.anggaran.uraianBelanja || "-")}</li>
          <li>Pekerjaan: ${escapeHtml((typeof labelPekerjaanAnggaran === "function" ? labelPekerjaanAnggaran(state.anggaran) : state.anggaran.pekerjaan) || "-")}</li>
          <li>Pagu DPA: ${formatRupiah(state.anggaran.pagu)}</li>
          <li>Kode RUP: ${escapeHtml(state.anggaran.kodeRup || "-")}</li>
        </ul>
      </div>
    </div>
  </div>`;
}

function renderInput() {
  return renderInputPaket(state);
}

function renderKontrakPicker() {
  const canEdit = canEditPage(auth, session, "kontrak") || canEditPage(auth, session, "input");
  return `<div class="card">
    <h3>Pilih nomor dokumen kontrak</h3>
    <p class="muted">HPS dan berita acara baru muncul setelah nomor kontrak dipilih.</p>
    <div class="contract-pick">
      ${state.paketList.map((paket) => `<div class="contract-pick-item">
        <button type="button" class="contract-card" data-pick-paket="${escapeHtml(paket.id)}">
        <strong>${escapeHtml(paketLabel(paket))}</strong>
        <span>${escapeHtml(paket.kontrak.namaPaket || "Paket belum diisi")}</span>
        <small>${escapeHtml(typeof labelSumberProses === "function" ? labelSumberProses(paket.kontrak) : paket.kontrak.mode)} · ${escapeHtml(paket.kontrak.mode)} · ${formatTanggalIndo(paket.kontrak.tanggal.spk)}</small>
      </button>
        ${akunAdmin(session) ? `<button type="button" class="btn btn-small btn-danger" data-del-paket-id="${escapeHtml(paket.id)}">Hapus</button>` : ""}
      </div>`).join("")}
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
        ${(akunAdmin(session) || (state.paketList.length > 1 && (canEditPage(auth, session, "kontrak") || canEditPage(auth, session, "input")))) ? `<button type="button" class="btn btn-danger" id="btn-del-paket">Hapus paket</button>` : ""}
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
        <small>${escapeHtml(typeof labelSumberProses === "function" ? labelSumberProses(paket.kontrak) : paket.kontrak.mode)} · ${escapeHtml(paket.kontrak.mode)} · ${formatTanggalIndo(paket.kontrak.tanggal.spk)}</small>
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
      ${typeof htmlPilihanPajakTermin === "function" ? htmlPilihanPajakTermin(term, state) : ""}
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
        <p class="muted">Setiap tahun menyimpan paket, DPA, dan jejaknya sendiri. Tahun 2026 dan 2027 sudah tersedia.</p>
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
  if (e.target.closest("[data-lokasi-tambah], [data-lokasi-hapus]")) {
    if (session && !canEditPage(auth, session, state.ui.page)) return;
    if (typeof handleLokasiClick === "function" && handleLokasiClick(e, state)) {
      persist();
      navigate(state.ui.page);
      return;
    }
  }
  if (state.ui.page === "pencairan" || e.target.closest("#cair-modal") || e.target.closest("[data-cair-add]")) {
    const ubahCair = e.target.closest("[data-cair-add], [data-cair-buat], [data-cair-save], [data-cair-item-add], [data-cair-item-del], [data-cair-hapus], [data-cair-next], [data-cair-mode], [data-cair-realisasi]");
    if (ubahCair && session && !canEditPage(auth, session, "pencairan")) return;
    if (ubahCair && !e.target.closest("#cair-modal") && e.target.closest("[data-cair-item-add], [data-cair-item-del]") && !bolehUbahPencairanAktif()) return;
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
        toast("Pencairan disimpan. Periksa nomor dan tanggal dokumen.");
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
  if (e.target.closest("[data-sumber-proses]")) {
    if (session && !canEditPage(auth, session, "input")) return;
    terapkanSumberProses(state, e.target.closest("[data-sumber-proses]").dataset.sumberProses);
    persist();
    noteActivity("Ubah sumber paket", labelSumberProses(state.kontrak));
    navigate("input");
    return;
  }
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
  const delPaketId = e.target.closest("[data-del-paket-id]");
  if (delPaketId) {
    if (!akunAdmin(session)) return;
    const paket = state.paketList.find((row) => row.id === delPaketId.dataset.delPaketId);
    if (!paket) return;
    const nama = (paket.kontrak && paket.kontrak.namaPaket) || "Paket ini";
    const nomor = paket.kontrak && paket.kontrak.nomor && paket.kontrak.nomor.spk ? paket.kontrak.nomor.spk : "";
    document.getElementById("confirm").hidden = false;
    document.getElementById("confirm-title").textContent = "Hapus dokumen kontrak ini?";
    document.getElementById("confirm-desc").textContent = nama + (nomor ? " (" + nomor + ")" : "") + " beserta pembayaran terkait akan dihapus.";
    confirmCb = () => {
      const dihapus = hapusPaketById(state, paket.id, { kosongkanTerakhir: true });
      if (!dihapus) return toast("Dokumen kontrak tidak ditemukan.");
      persist();
      noteActivity("Hapus dokumen kontrak", (dihapus.kontrak && dihapus.kontrak.namaPaket) || dihapus.id);
      navigate("kontrak");
      toast("Dokumen kontrak dihapus.");
    };
    return;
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
  if (e.target.closest("[data-tambah-pejabat]")) {
    if (session && !canEditPage(auth, session, "master")) return;
    const peran = e.target.closest("[data-tambah-pejabat]").dataset.tambahPejabat;
    tambahPejabat(state, peran);
    persist();
    navigate("master");
    toast("Pejabat ditambahkan. Isi nama, NIP, dan nomor SK.");
    return;
  }
  if (e.target.closest("[data-hapus-pejabat]")) {
    if (session && !canEditPage(auth, session, "master")) return;
    const btn = e.target.closest("[data-hapus-pejabat]");
    if (!hapusPejabat(state, btn.dataset.hapusPejabat, btn.dataset.pejabatId)) return toast("Minimal satu pejabat untuk jabatan ini.");
    persist();
    navigate("master");
    toast("Pejabat dihapus dari daftar.");
    return;
  }
  if (e.target.closest("[data-tambah-penyedia]")) {
    if (session && !canEditPage(auth, session, "master")) return;
    tambahPenyedia(state);
    persist();
    navigate("master");
    toast("Penyedia ditambahkan. Isi nama, NPWP, status PKP, dan rekening.");
    return;
  }
  if (e.target.closest("[data-hapus-penyedia]")) {
    if (session && !canEditPage(auth, session, "master")) return;
    const btn = e.target.closest("[data-hapus-penyedia]");
    if (!hapusPenyedia(state, btn.dataset.hapusPenyedia)) return toast("Minimal satu penyedia.");
    persist();
    navigate("master");
    toast("Penyedia dihapus dari daftar.");
    return;
  }
  if (e.target.id === "btn-add-paket") {
    const paket = createPaket(state);
    state.ui.kontrakPicked = false;
    noteActivity("Tambah kontrak", paketLabel(paket));
    navigate("input");
    toast("Paket baru dibuat. Pilih pagu DPA di Identitas paket.");
  }
  if (e.target.id === "btn-del-paket") {
    const admin = akunAdmin(session);
    if (!admin && !(canEditPage(auth, session, "input") || canEditPage(auth, session, "kontrak"))) return;
    if (!admin && state.paketList.length <= 1) return toast("Minimal satu paket.");
    const nama = state.kontrak.namaPaket || "Paket ini";
    const nomor = state.kontrak.nomor && state.kontrak.nomor.spk ? state.kontrak.nomor.spk : "";
    const halaman = state.ui.page;
    document.getElementById("confirm").hidden = false;
    document.getElementById("confirm-title").textContent = "Hapus paket ini?";
    document.getElementById("confirm-desc").textContent = nama + (nomor ? " (" + nomor + ")" : "") + " beserta dokumen kontrak dan pencairan terkait akan dihapus.";
    confirmCb = () => {
      const dihapus = hapusPaketAktif(state, { kosongkanTerakhir: admin });
      if (!dihapus) return toast("Minimal satu paket.");
      persist();
      noteActivity("Hapus paket", (dihapus.kontrak && dihapus.kontrak.namaPaket) || dihapus.id);
      navigate(halaman === "kontrak" ? "kontrak" : "input");
      toast("Paket dihapus.");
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
  if (e.target.id === "btn-tarik-dpa") {
    if (session && !canEditPage(auth, session, "input")) return;
    if (typeof tarikItemDariGabunganDpa === "function") tarikItemDariGabunganDpa(state);
    persist();
    navigate("input");
    toast("Pekerjaan DPA ditarik ke item kontrak.");
    return;
  }
  const hapusGabungan = e.target.closest("[data-hapus-gabungan]");
  if (hapusGabungan) {
    if (session && !canEditPage(auth, session, "input")) return;
    if (typeof hapusGabunganDpa === "function") hapusGabunganDpa(state, hapusGabungan.getAttribute("data-hapus-gabungan"));
    persist();
    navigate("input");
    return;
  }
  if (e.target.dataset.delItem) {
    const idx = Number(e.target.dataset.delItem);
    const it = state.kontrak.items[idx];
    if (state.kontrak.items.length <= 1) return toast("Minimal satu item.");
    if (it && it.sumberDpa && state.anggaran && Array.isArray(state.anggaran.gabungan) && typeof hapusGabunganDpa === "function" && typeof kunciGabunganDpa === "function") {
      const row = state.anggaran.gabungan.find((item) => kunciGabunganDpa(item) === it.sumberDpa);
      if (row) hapusGabunganDpa(state, row.id);
      else state.kontrak.items.splice(idx, 1);
    } else {
      state.kontrak.items.splice(idx, 1);
    }
    persist();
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
  if (e.target.id === "btn-save") {
    persist();
    if (typeof apiHealth === "function") {
      apiHealth().then((health) => {
        if (health && health.backend === "hostinger") toast("Perubahan disimpan di database dan OneDrive.");
        else if (health && health.backend === "fastify") toast("Perubahan disimpan di server.");
        else toast("Perubahan disimpan di peramban ini.");
      });
    } else if (typeof apiAvailable === "function") {
      apiAvailable().then((ok) => toast(ok ? "Perubahan disimpan di server." : "Perubahan disimpan di peramban ini."));
    } else {
      toast("Perubahan disimpan.");
    }
  }
  if (e.target.id === "btn-logout") {
    const done = () => {
      saveSession(null);
      session = null;
      location.reload();
    };
    if (typeof remoteStoreAvailable === "function") {
      remoteStoreAvailable().then((ok) => ok ? api("/api/auth/logout", { method: "POST", body: "{}" }).finally(done) : done());
    } else if (typeof apiAvailable === "function") {
      apiAvailable().then((ok) => ok ? api("/api/auth/logout", { method: "POST", body: "{}" }).finally(done) : done());
    } else {
      api("/api/auth/logout", { method: "POST", body: "{}" }).finally(done);
    }
  }
  const printMode = e.target.closest("[data-print-mode]");
  if (printMode) applyPrintMode(printMode.dataset.printMode);
  if (e.target.closest("[data-hardcopy-next]")) advanceHardcopy(state).catch((err) => toast(err.message));
  if (e.target.id === "hardcopy-file") uploadHardcopy(state).catch((err) => toast(err.message));
  if (e.target.closest("[data-unlock-request]")) {
    const reason = prompt("Alasan koreksi");
    if (reason) {
      const disb = disbursementById(state, state.ui.cairDetailId);
      const contract = kontrakById(state, disb.contractId);
      ensureServerRecords(state, contract, disb).then((ids) => {
        if (ids.local) {
          disb.unlockReason = reason;
          persist();
          toast("Koreksi dicatat di peramban ini.");
          return;
        }
        return api("/api/unlock-requests", { method: "POST", body: JSON.stringify({ contractId: ids.contractId, disbursementId: ids.disbursementId, reason }) }).then(() => toast("Koreksi diajukan."));
      }).catch((err) => toast(err.message));
    }
  }
  if (e.target.id === "adm-add-user") {
    const usernameEl = document.getElementById("adm-username") || document.getElementById("adm-email");
    const roleEl = document.getElementById("adm-role");
    api("/api/admin/users", { method: "POST", body: JSON.stringify({
      username: usernameEl ? usernameEl.value : "",
      email: usernameEl ? usernameEl.value : "",
      nama: document.getElementById("adm-nama").value,
      password: document.getElementById("adm-pass").value,
      role: roleEl ? roleEl.value : "OPERATOR",
      subKegiatanScopes: [((document.getElementById("adm-scope") || {}).value) || "*"]
    }) }).then(() => navigate("admin")).catch((err) => toast(err.message));
  }
  const editHostUser = e.target.closest("[data-edit-host-user]");
  if (editHostUser) {
    accountEditKey = editHostUser.dataset.editHostUser;
    navigate("admin");
  }
  const editUser = e.target.closest("[data-edit-user]");
  if (editUser) {
    accountEditKey = editUser.dataset.editUser;
    navigate("admin");
  }
  if (e.target.id === "adm-cancel-edit") {
    accountEditKey = "";
    navigate("admin");
  }
  if (e.target.id === "adm-save-user") saveHostingerUser();
  if (e.target.id === "btn-save-user") saveLocalUser();
  const delHostUser = e.target.closest("[data-del-host-user]");
  if (delHostUser) deleteHostingerUser(delHostUser.dataset.delHostUser);
  const delApiUser = e.target.closest("[data-del-api-user]");
  if (delApiUser) {
    document.getElementById("confirm").hidden = false;
    document.getElementById("confirm-title").textContent = "Hapus akun?";
    document.getElementById("confirm-desc").textContent = "Akun ini tidak bisa masuk lagi setelah dihapus.";
    confirmCb = () => api("/api/admin/users/" + encodeURIComponent(delApiUser.dataset.delApiUser), { method: "PATCH", body: JSON.stringify({ isActive: false }) }).then(() => { navigate("admin"); toast("Akun dihapus."); }).catch((err) => toast(err.message));
  }
  const revoke = e.target.closest("[data-revoke-session]");
  if (revoke) api("/api/admin/sessions/" + revoke.dataset.revokeSession + "/revoke", { method: "POST", body: "{}" }).then(() => navigate("admin")).catch((err) => toast(err.message));
  const approve = e.target.closest("[data-approve-unlock]");
  if (approve) api("/api/unlock-requests/" + approve.dataset.approveUnlock + "/review", { method: "POST", body: JSON.stringify({ status: "APPROVED", reviewNote: "Disetujui admin" }) }).then(() => navigate("admin")).catch((err) => toast(err.message));
  if (e.target.id === "adm-integrity") api("/api/admin/audit-integrity").then((r) => toast("Integritas: " + r.status)).catch((err) => toast(err.message));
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
      try { await deleteAllDpaRecords(currentYear(), daftarDpa(state).map((row) => row.id)); } catch (err) {}
      clearDpaUrl();
      state = typeof freshState === "function" ? freshState(currentYear()) : ensureStateShape(getDefaultState());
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
  if (e.target.closest("[data-dpa-lihat]")) {
    pilihDpaDoc(e.target.closest("[data-dpa-lihat]").getAttribute("data-dpa-lihat")).then(() => {
      const preview = document.querySelector(".dpa-preview-card, .dpa-preview-empty");
      if (preview) preview.scrollIntoView({ behavior: "smooth", block: "start" });
    }).catch((err) => toast(err.message));
    return;
  }
  if (e.target.closest("[data-dpa-pakai]")) {
    if (session && !canEditPage(auth, session, "dpa")) return;
    pakaiDpaDoc(e.target.closest("[data-dpa-pakai]").getAttribute("data-dpa-pakai"));
    return;
  }
  if (e.target.closest("[data-dpa-aktif]")) {
    if (session && !canEditPage(auth, session, "dpa")) return;
    jadikanDpaBerlaku(e.target.closest("[data-dpa-aktif]").getAttribute("data-dpa-aktif"));
    return;
  }
  if (e.target.closest("[data-dpa-hapus]")) {
    if (session && !canEditPage(auth, session, "dpa")) return;
    const id = e.target.closest("[data-dpa-hapus]").getAttribute("data-dpa-hapus");
    document.getElementById("confirm").hidden = false;
    document.getElementById("confirm-title").textContent = "Hapus rujukan DPA?";
    document.getElementById("confirm-desc").textContent = "Berkas ini dihapus dari daftar rujukan. Berkas sub kegiatan lain tetap ada.";
    confirmCb = async () => { await hapusDpaDoc(id); toast("Rujukan DPA dihapus."); };
    return;
  }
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
  const files = e.dataTransfer && e.dataTransfer.files;
  if (files && files.length && canEditPage(auth, session, "dpa")) handleDpaFiles(files);
});

document.addEventListener("input", (e) => {
  const t = e.target;
  if (t && t.dataset && t.dataset.dpaId && t.dataset.dpaField) {
    if (session && !canEditPage(auth, session, "dpa")) return;
    const row = daftarDpa(state).find((item) => item.id === t.dataset.dpaId);
    if (!row) return;
    row[t.dataset.dpaField] = t.dataset.dpaField === "pagu" ? Number(t.value) || 0 : t.value;
    persist();
    return;
  }
  if (t && typeof handleLokasiInput === "function" && handleLokasiInput(t, state)) {
    persist();
    return;
  }
  if (t && state.ui.page === "pencairan") {
    const lihatSaja = t.dataset.cairFilter || t.dataset.cairRincianBagian !== undefined || t.dataset.cairKontrakBagian !== undefined || t.dataset.cairDokumenPilih !== undefined || t.dataset.cairDocPilih !== undefined || t.dataset.cairKertas !== undefined;
    if (!lihatSaja && session && !canEditPage(auth, session, "pencairan")) return;
    if (!lihatSaja && !bolehUbahPencairanAktif()) return;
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
  if (t && typeof handleLokasiInput === "function" && handleLokasiInput(t, state)) {
    persist();
    if (typeof segarkanTautanLokasi === "function") segarkanTautanLokasi(t);
    return;
  }
  if (t && (state.ui.page === "pencairan" || t.closest("#cair-modal"))) {
    const lihatSaja = t.dataset.cairFilter || t.dataset.cairRincianBagian !== undefined || t.dataset.cairKontrakBagian !== undefined || t.dataset.cairDokumenPilih !== undefined || t.dataset.cairDocPilih !== undefined || t.dataset.cairKertas !== undefined;
    if (!lihatSaja && session && !canEditPage(auth, session, "pencairan")) return;
    if (!lihatSaja && !t.closest("#cair-modal") && !bolehUbahPencairanAktif()) return;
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
    const files = Array.from(t.files || []);
    t.value = "";
    if (files.length && canEditPage(auth, session, "dpa")) handleDpaFiles(files);
    return;
  }
  if (t.dataset.dpaId && t.dataset.dpaField) {
    if (session && !canEditPage(auth, session, "dpa")) return;
    const row = daftarDpa(state).find((item) => item.id === t.dataset.dpaId);
    if (!row) return;
    row[t.dataset.dpaField] = t.dataset.dpaField === "pagu" ? Number(t.value) || 0 : t.value;
    persist();
    if (t.dataset.dpaField === "jenis" || t.dataset.dpaField === "subKegiatan") navigate("dpa");
    return;
  }
  if (t.dataset.dpaPilih) {
    if (session && !canEditPage(auth, session, "input")) return;
    const konsolidasi = Boolean(state.anggaran && state.anggaran.konsolidasi);
    if (konsolidasi && t.dataset.dpaPilih === "kodeRekening") {
      state.ui.dpaGabungRekening = t.value;
      persist();
      navigate("input");
      return;
    }
    const pilih = { bertahap: true };
    if (t.dataset.dpaPilih === "kegiatan") {
      pilih.kegiatan = t.value;
      pilih.dpaId = "";
      pilih.kodeRekening = "";
      pilih.pekerjaan = "";
    }
    if (t.dataset.dpaPilih === "subKegiatan") {
      pilih.dpaId = t.value;
      pilih.kodeRekening = "";
      pilih.pekerjaan = "";
    }
    if (t.dataset.dpaPilih === "kodeRekening") {
      pilih.kodeRekening = t.value;
      pilih.pekerjaan = "";
    }
    if (t.dataset.dpaPilih === "pekerjaan") pilih.pekerjaan = t.value;
    terapkanPilihanAnggaranDpa(state, pilih);
    if (konsolidasi) {
      state.ui.dpaGabungRekening = "";
      if (typeof tarikItemDariGabunganDpa === "function") tarikItemDariGabunganDpa(state);
    }
    const rek = typeof rekeningDpaUntukAnggaran === "function" ? rekeningDpaUntukAnggaran(state) : null;
    const isiDariRekening = t.dataset.dpaPilih === "kodeRekening" && rek && !(rek.pekerjaan && rek.pekerjaan.length);
    if ((t.dataset.dpaPilih === "pekerjaan" || isiDariRekening) && typeof isiIdentitasDariPekerjaan === "function") {
      isiIdentitasDariPekerjaan(state);
    }
    persist();
    navigate("input");
    return;
  }
  if (t.dataset.dpaGabungKerja !== undefined || t.dataset.dpaGabungRekening !== undefined) {
    if (session && !canEditPage(auth, session, "input")) return;
    const doc = typeof dokumenDpaUntukAnggaran === "function" ? dokumenDpaUntukAnggaran(state) : null;
    const kodeRek = (state.ui && state.ui.dpaGabungRekening) || (state.anggaran && state.anggaran.kodeRekening) || "";
    const rekening = doc && (doc.rincian || []).find((row) => row.kode === kodeRek);
    if (!doc || !rekening) return toast("Pilih kode rekening dulu.");
    const namaKerja = t.dataset.dpaGabungKerja !== undefined ? t.getAttribute("data-dpa-gabung-kerja") : "";
    const kerja = namaKerja ? (rekening.pekerjaan || []).find((row) => row.nama === namaKerja) : null;
    if (t.checked) {
      if (typeof tambahGabunganDpa === "function") {
        tambahGabunganDpa(state, {
          dpaId: doc.id,
          subKegiatan: doc.subKegiatan,
          kodeRekening: rekening.kode,
          uraianBelanja: rekening.uraian || "",
          pekerjaan: kerja ? kerja.nama : "",
          pagu: Number((kerja && kerja.pagu) || rekening.pagu) || 0
        });
      }
    } else if (typeof hapusGabunganDpa === "function") {
      const row = (state.anggaran.gabungan || []).find((item) => item.kodeRekening === rekening.kode && String(item.pekerjaan || "") === String(namaKerja || ""));
      if (row) hapusGabunganDpa(state, row.id);
    }
    persist();
    navigate("input");
    return;
  }
  if (t.dataset.ui === "saringSisaPagu") {
    state.ui.saringSisaPagu = t.checked;
    persist();
    navigate("input");
    return;
  }
  if (t.dataset.ui === "konsolidasiAnggaran") {
    if (session && !canEditPage(auth, session, "input")) return;
    if (typeof setKonsolidasiAnggaran === "function") setKonsolidasiAnggaran(state, t.checked);
    state.ui.dpaGabungRekening = t.checked ? (state.anggaran.kodeRekening || "") : "";
    persist();
    navigate("input");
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
  if (t.dataset.pilihPejabat) {
    if (session && !canEditPage(auth, session, "input")) return;
    pilihPejabatPaket(state, t.dataset.pilihPejabat, t.value);
    persist();
    navigate("input");
    return;
  }
  if (t.dataset.pilihPenyedia != null && t.dataset.pilihPenyedia !== undefined && t.hasAttribute("data-pilih-penyedia")) {
    if (session && !canEditPage(auth, session, "input")) return;
    pilihPenyediaPaket(state, t.value);
    persist();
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
    if ((t.dataset.path === "kontrak.tanggal.mulai" || t.dataset.path === "kontrak.tanggal.selesai") && typeof sinkronMasaPelaksanaan === "function") sinkronMasaPelaksanaan(state);
    if (String(t.dataset.path || "").indexOf("undangan.jadwalPengadaan.") === 0) salinJadwalKeKontrak(state);
    if (/^kontrak\.tanggal\.(undangan|penawaran|koreksi|evaluasi|negosiasi|sppbj|spk)$/.test(String(t.dataset.path || "")) || t.dataset.path === "sppbj.tanggalBahp") {
      if (typeof salinTanggalProsesKeJadwal === "function") salinTanggalProsesKeJadwal(state);
    }
    if (t.dataset.path === "kontrak.jenisPengadaan" && typeof pastikanSumberKontrak === "function") {
      pastikanSumberKontrak(state.kontrak);
      if (state.kontrak.sumberProses === "SPSE") {
        state.kontrak.metodePemilihan = state.kontrak.jenisPengadaan === "JASA_KONSULTANSI" ? "Seleksi" : (state.kontrak.metodePemilihan === "Tender Cepat" ? "Tender Cepat" : "Tender");
      }
      if (state.koreksi) state.koreksi.metodePengadaan = labelMetodePaket(state);
    }
    if (t.dataset.path === "kontrak.kodePaketSistem" || t.dataset.path === "kontrak.nomorPesananSistem" || t.dataset.path === "kontrakCetak.epurchasingMeta.platform") {
      if (typeof sinkronIdentitasSistem === "function") sinkronIdentitasSistem(state);
      if (state.koreksi && typeof labelMetodePaket === "function") state.koreksi.metodePengadaan = labelMetodePaket(state);
    }
    if (String(t.dataset.path || "").indexOf("kontrakCetak.") === 0 && typeof sinkronkanKontrakAktif === "function") sinkronkanKontrakAktif(state);
    if (String(t.dataset.path || "").indexOf("spmk.") === 0 && typeof sinkronkanSpmk === "function") sinkronkanSpmk(state);
    if (String(t.dataset.path || "").indexOf("pdn.") === 0 && typeof sinkronkanPdn === "function") sinkronkanPdn(state);
    if (String(t.dataset.path || "").indexOf("daftarPejabat.") === 0 && typeof segarkanPejabatDariKatalog === "function") segarkanPejabatDariKatalog(state);
    if (String(t.dataset.path || "").indexOf("daftarPenyedia.") === 0 && typeof segarkanPenyediaDariKatalog === "function") segarkanPenyediaDariKatalog(state);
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
    const idx = Number(t.dataset.jadwal);
    if (state.kontrak.jadwal[idx]) state.kontrak.jadwal[idx][t.dataset.field] = t.value;
    if (t.dataset.field === "jam" && typeof salinJamJadwalKeUndangan === "function") salinJamJadwalKeUndangan(state, idx);
    persist();
  }
  if (t.dataset.eval) {
    state.kontrak.evaluasi[t.dataset.eval][Number(t.dataset.idx)][t.dataset.field] = t.value;
    persist();
  }
  if (t.dataset.term) {
    const term = state.pencairan[state.ui.selectedTerminIdx];
    term[t.dataset.term] = t.type === "number" ? Number(t.value) : t.value;
    if (t.dataset.term === "pph42Kategori") term.pph42Sertifikasi = "";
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

async function lengkapiKatalogDpa() {
  if (typeof parseDpaPdfBlob !== "function") return false;
  let berubah = false;
  for (const row of daftarDpa(state)) {
    if (dpaPunyaKatalog(row)) continue;
    const pdf = String(row.mimeType || "").includes("pdf") || /\.pdf$/i.test(row.fileName || "");
    if (!pdf) continue;
    let record = await loadDpaDocRecord(currentYear(), row.id);
    if ((!record || !record.blob) && row.id === "dpa-lama") record = await loadDpaRecord(currentYear());
    if (!record || !record.blob) continue;
    try {
      const parsed = await parseDpaPdfBlob(record.blob);
      terapkanHasilParseDpa(row, parsed);
      berubah = true;
    } catch (err) {}
  }
  return berubah;
}

async function restoreDpaFile() {
  dpaReady = false;
  try {
    ensureStateShape(state);
    if (!daftarDpa(state).length) {
      const legacy = await loadDpaRecord(currentYear());
      if (legacy && legacy.blob) {
        const id = "dpa-lama";
        await saveDpaDocRecord(legacy, currentYear(), id);
        state.dpa.dokumen = [{
          id,
          fileName: legacy.fileName || state.dpa.fileName || "DPA",
          mimeType: legacy.mimeType || legacy.blob.type || "application/pdf",
          size: legacy.size || legacy.blob.size || 0,
          uploadedAt: legacy.uploadedAt || "",
          jenis: "DPA",
          subKegiatan: state.anggaran.subKegiatan || "",
          nomorDokumen: "",
          pagu: Number(state.anggaran.pagu) || 0,
          catatan: state.dpa.catatan || "",
          aktif: true
        }];
        state.dpa.selectedId = id;
      }
    }
    const selected = daftarDpa(state).find((row) => row.id === state.dpa.selectedId) || daftarDpa(state)[0];
    if (selected) {
      let record = await loadDpaDocRecord(currentYear(), selected.id);
      if ((!record || !record.blob) && selected.id === "dpa-lama") record = await loadDpaRecord(currentYear());
      if (record && record.blob) {
        state.dpa.selectedId = selected.id;
        sinkronDpaAktif(state);
        setDpaUrl(record.blob);
      } else {
        clearDpaUrl();
      }
    } else {
      clearDpaUrl();
      sinkronDpaAktif(state);
    }
    await lengkapiKatalogDpa();
  } catch (err) {
    toast("Rujukan DPA tidak dapat dimuat dari peramban.");
  }
  dpaReady = true;
  syncDpaChecklist(state);
  persist();
}

function jenisDpaUnggah() {
  const el = document.getElementById("dpa-jenis");
  const jenis = el ? el.value : "PERUBAHAN";
  return ["DPA", "PERGESERAN", "PERUBAHAN"].includes(jenis) ? jenis : "PERUBAHAN";
}

function nomorDpaUnggah() {
  const el = document.getElementById("dpa-nomor");
  return el ? String(el.value || "").trim() : "";
}

async function handleDpaFiles(fileList) {
  const files = Array.from(fileList || []);
  if (!files.length) return toast("Pilih berkas DPA terlebih dahulu.");
  const jenis = jenisDpaUnggah();
  const nomorDokumen = nomorDpaUnggah();
  const uploadedAt = new Date().toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }) + " WIB";
  let lastId = "";
  try {
    for (const file of files) {
      const problem = isAllowedDpaFile(file);
      if (problem) {
        toast(problem);
        continue;
      }
      const id = "dpa-" + Date.now() + "-" + Math.random().toString(16).slice(2, 8);
      const subKegiatan = subKegiatanDariNamaBerkas(file.name);
      const record = {
        blob: file,
        fileName: file.name,
        mimeType: file.type || (String(file.name).toLowerCase().endsWith(".pdf") ? "application/pdf" : "application/octet-stream"),
        size: file.size,
        uploadedAt
      };
      await saveDpaDocRecord(record, currentYear(), id);
      const dok = {
        id,
        fileName: record.fileName,
        mimeType: record.mimeType,
        size: record.size,
        uploadedAt,
        jenis,
        subKegiatan,
        nomorDokumen,
        pagu: 0,
        catatan: "",
        aktif: true,
        rincian: []
      };
      if (typeof parseDpaPdfBlob === "function" && (String(record.mimeType).includes("pdf") || /\.pdf$/i.test(record.fileName))) {
        try { terapkanHasilParseDpa(dok, await parseDpaPdfBlob(file)); } catch (err) {}
      }
      const subAktif = String(dok.subKegiatan || subKegiatan || "").trim();
      if (subAktif) {
        daftarDpa(state).forEach((row) => {
          if (String(row.subKegiatan || "").trim().toLowerCase() === subAktif.toLowerCase()) row.aktif = false;
        });
      }
      state.dpa.dokumen.push(dok);
      lastId = id;
      noteActivity("Unggah DPA", dpaJenisLabel(jenis) + " · " + record.fileName);
    }
    if (lastId) {
      state.dpa.selectedId = lastId;
      await pilihDpaDoc(lastId, true);
    }
    syncDpaChecklist(state);
    persist();
    navigate("dpa");
    toast(files.length > 1 ? files.length + " berkas DPA tersimpan." : "DPA tersimpan sebagai rujukan.");
  } catch (err) {
    toast("DPA gagal disimpan di peramban.");
  }
}

async function pilihDpaDoc(id, quiet) {
  const row = daftarDpa(state).find((item) => item.id === id);
  if (!row) return;
  state.dpa.selectedId = id;
  sinkronDpaAktif(state);
  const record = await loadDpaDocRecord(currentYear(), id);
  if (record && record.blob) setDpaUrl(record.blob);
  else clearDpaUrl();
  persist();
  if (!quiet) navigate("dpa");
}

function pakaiDpaDoc(id) {
  const row = daftarDpa(state).find((item) => item.id === id);
  if (!row) return;
  if (dpaPunyaKatalog(row)) {
    terapkanPilihanAnggaranDpa(state, { dpaId: id, kegiatan: row.kegiatan, kodeRekening: "", pekerjaan: "" });
  } else {
    if (row.subKegiatan) state.anggaran.subKegiatan = row.subKegiatan;
    if (row.kegiatan) state.anggaran.kegiatan = row.kegiatan;
    if (row.pagu != null && row.pagu !== "") state.anggaran.pagu = Number(row.pagu) || 0;
  }
  state.dpa.selectedId = id;
  persist();
  pilihDpaDoc(id, true).then(() => {
    navigate("dpa");
    toast("Anggaran paket diambil dari rujukan DPA.");
  }).catch(() => {
    navigate("dpa");
    toast("Anggaran paket diambil dari rujukan DPA.");
  });
}

function jadikanDpaBerlaku(id) {
  const row = daftarDpa(state).find((item) => item.id === id);
  if (!row) return;
  const sub = String(row.subKegiatan || "").trim().toLowerCase();
  daftarDpa(state).forEach((item) => {
    if (!sub || String(item.subKegiatan || "").trim().toLowerCase() === sub) item.aktif = item.id === id;
  });
  persist();
  navigate("dpa");
  toast("Dokumen ini menjadi rujukan yang berlaku.");
}

async function hapusDpaDoc(id) {
  try { await deleteDpaDocRecord(currentYear(), id); } catch (err) {}
  state.dpa.dokumen = daftarDpa(state).filter((row) => row.id !== id);
  if (state.dpa.selectedId === id) state.dpa.selectedId = (state.dpa.dokumen[0] && state.dpa.dokumen[0].id) || "";
  sinkronDpaAktif(state);
  await restoreDpaFile();
  noteActivity("Hapus DPA", "Menghapus satu rujukan DPA tahun " + currentYear());
  navigate("dpa");
}

async function removeDpaFile() {
  try { await deleteAllDpaRecords(currentYear(), daftarDpa(state).map((row) => row.id)); } catch (err) {}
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
  if (session) session.roleId = mapLegacyRole(session.roleId);
  auth = migrateLegacyAuth(loadAuth());
  setActiveYear(session.year);
  state = await hydrateState(session.year);
  document.getElementById("login-screen").hidden = true;
  document.getElementById("app-shell").hidden = false;
  armIdleWatch();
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
  navigate(state.ui.page === "admin" ? "admin" : "pengguna");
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
    navigate(state.ui.page === "admin" ? "admin" : "pengguna");
    toast("Pengguna dihapus.");
  };
}

function saveHostingerUser() {
  const username = (document.getElementById("adm-username") || {}).value || accountEditKey;
  const nama = ((document.getElementById("adm-nama") || {}).value || "").trim();
  const password = (document.getElementById("adm-pass") || {}).value || "";
  const roleEl = document.getElementById("adm-role");
  const role = roleEl ? roleEl.value : "OPERATOR";
  if (!username || !nama) return toast("Lengkapi nama akun.");
  if (password && password.length < 8) return toast("Kata sandi minimal 8 karakter.");
  api("/api/admin/users/" + encodeURIComponent(username), {
    method: "PATCH",
    body: JSON.stringify({ nama, role, password })
  }).then(() => {
    const selfPass = session && session.username === username && password;
    accountEditKey = "";
    if (selfPass) {
      toast("Kata sandi diganti. Masuk lagi.");
      saveSession(null);
      location.reload();
      return;
    }
    navigate("admin");
    toast("Akun diperbarui.");
  }).catch((err) => toast(err.message));
}

async function saveLocalUser() {
  const id = accountEditKey;
  const user = (auth.users || []).find((u) => u.id === id);
  if (!user) return toast("Akun tidak ditemukan.");
  const nama = ((document.getElementById("new-nama") || {}).value || "").trim();
  const password = (document.getElementById("new-password") || {}).value || "";
  const roleEl = document.getElementById("new-role");
  const roleId = roleEl && !roleEl.disabled ? roleEl.value : user.roleId;
  if (!nama) return toast("Lengkapi nama akun.");
  if (password && password.length < 8) return toast("Kata sandi minimal 8 karakter.");
  if (!findRole(auth, roleId)) return toast("Peran tidak ditemukan.");
  user.nama = nama;
  user.roleId = roleId;
  if (password) {
    user.salt = randomSalt();
    user.passwordHash = await hashPassword(password, user.salt);
  }
  saveAuth(auth);
  noteActivity("Edit pengguna", user.username);
  accountEditKey = "";
  if (session && session.userId === user.id) {
    session.nama = user.nama;
    session.roleId = user.roleId;
    saveSession(session);
  }
  navigate("admin");
  toast("Akun diperbarui.");
}

function deleteHostingerUser(username) {
  if (!username) return;
  if (session && session.username === username) return toast("Akun yang sedang dipakai tidak bisa dihapus.");
  document.getElementById("confirm").hidden = false;
  document.getElementById("confirm-title").textContent = "Hapus akun?";
  document.getElementById("confirm-desc").textContent = username + " tidak bisa masuk lagi setelah dihapus.";
  confirmCb = () => {
    api("/api/admin/users/" + encodeURIComponent(username), { method: "DELETE" })
      .then(() => { navigate("admin"); toast("Akun dihapus."); })
      .catch((err) => toast(err.message));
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
    try { await deleteAllDpaRecords(year, []); } catch (err) {}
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
  if (result.mfa) {
    window.__mfaYear = result.year;
    document.getElementById("login-form").hidden = true;
    document.getElementById("mfa-form").hidden = false;
    if (result.enroll) {
      const enroll = await api("/api/auth/mfa/enroll", { method: "POST", body: "{}" });
      document.getElementById("mfa-secret").textContent = "Kunci MFA: " + enroll.secret;
    }
    return;
  }
  auth = result.auth;
  await enterApp(result.session, "dashboard");
});

document.getElementById("mfa-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    await api("/api/auth/mfa/verify", { method: "POST", body: JSON.stringify({ code: document.getElementById("mfa-code").value }) });
    const sessionNow = await restoreApiSession(window.__mfaYear || "2026");
    await enterApp(sessionNow, "dashboard");
  } catch (err) {
    const error = document.getElementById("login-error");
    error.hidden = false;
    error.textContent = err.message;
  }
});

let idleTimer = null;
function armIdleWatch() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    const box = document.getElementById("idle-modal");
    if (box) box.hidden = false;
  }, 20 * 60 * 1000);
}
["click", "keydown", "mousemove"].forEach((ev) => document.addEventListener(ev, armIdleWatch));
document.getElementById("idle-relogin").addEventListener("click", () => {
  saveSession(null);
  location.reload();
});

window.addEventListener("resize", () => sesuaikanPratinjauKertas());
window.addEventListener("beforeprint", () => {
  document.querySelectorAll(".paper-fit").forEach((fit) => {
    fit.style.width = "";
    fit.style.height = "";
    const paper = fit.querySelector(":scope > .paper");
    if (paper) paper.style.transform = "none";
  });
});
window.addEventListener("afterprint", () => sesuaikanPratinjauKertas());

ensureAuthReady().then(async (readyAuth) => {
  auth = readyAuth;
  const existing = await restoreApiSession((loadSession() && loadSession().year) || "2026");
  if (existing) {
    await enterApp(existing);
    return;
  }
  showLogin();
});
