function namaBerkasWorkspace() {
  return "sp-ba-workspace-" + String(typeof currentYear === "function" ? currentYear() : "2026") + ".json";
}

function isiBerkasWorkspace() {
  return JSON.stringify(state, null, 2);
}

function bukaPilihSimpan() {
  const modal = document.getElementById("save-chooser");
  if (!modal) return;
  const yearEl = document.getElementById("save-chooser-year");
  if (yearEl) yearEl.textContent = typeof currentYear === "function" ? currentYear() : "2026";
  modal.hidden = false;
}

function tutupPilihSimpan() {
  const modal = document.getElementById("save-chooser");
  if (modal) modal.hidden = true;
}

function toastSimpanAplikasi() {
  if (typeof apiHealth === "function") {
    apiHealth().then((health) => {
      if (health && health.backend === "hostinger") toast("Perubahan disimpan di database dan OneDrive.");
      else if (health && health.backend === "fastify") toast("Perubahan disimpan di server.");
      else toast("Perubahan disimpan di peramban ini.");
    });
    return;
  }
  if (typeof apiAvailable === "function") {
    apiAvailable().then((ok) => toast(ok ? "Perubahan disimpan di server." : "Perubahan disimpan di peramban ini."));
    return;
  }
  toast("Perubahan disimpan.");
}

function unduhBerkasWorkspace(teks, nama) {
  const blob = new Blob([teks], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = nama;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function simpanWorkspaceKeBerkas() {
  const nama = namaBerkasWorkspace();
  const teks = isiBerkasWorkspace();
  if (typeof window.showSaveFilePicker === "function") {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: nama,
        types: [{ description: "Berkas data SP dan BA", accept: { "application/json": [".json"] } }]
      });
      const writable = await handle.createWritable();
      await writable.write(teks);
      await writable.close();
      tutupPilihSimpan();
      toast("Berkas disimpan di lokasi yang dipilih.");
      return true;
    } catch (err) {
      if (err && err.name === "AbortError") return false;
    }
  }
  unduhBerkasWorkspace(teks, nama);
  tutupPilihSimpan();
  toast("Berkas diunduh. Simpan atau pindahkan ke lokasi yang Anda pilih.");
  return true;
}

function simpanWorkspaceKeAplikasi() {
  persist();
  tutupPilihSimpan();
  toastSimpanAplikasi();
}

function tanganiKlikSimpan(e) {
  if (e.target.id === "btn-save" || e.target.closest("#btn-save")) {
    bukaPilihSimpan();
    return true;
  }
  if (e.target.id === "save-chooser-cancel" || (e.target.closest && e.target.closest("#save-chooser-cancel"))) {
    tutupPilihSimpan();
    return true;
  }
  if (e.target.closest && e.target.closest("#save-chooser-file")) {
    simpanWorkspaceKeBerkas();
    return true;
  }
  if (e.target.closest && e.target.closest("#save-chooser-server")) {
    simpanWorkspaceKeAplikasi();
    return true;
  }
  return false;
}

document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  const modal = document.getElementById("save-chooser");
  if (modal && !modal.hidden) tutupPilihSimpan();
});
