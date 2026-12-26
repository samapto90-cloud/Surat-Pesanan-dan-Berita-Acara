const DPA_DB = "sp_dan_ba_files_v1";
const DPA_STORE = "files";
const DPA_KEY = "dpa";
const DPA_MAX_BYTES = 20 * 1024 * 1024;
const DPA_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

function openDpaDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DPA_DB, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(DPA_STORE)) db.createObjectStore(DPA_STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function idbRequest(mode, run) {
  return openDpaDb().then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(DPA_STORE, mode);
    const req = run(tx.objectStore(DPA_STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  }));
}

function saveDpaRecord(record) {
  return idbRequest("readwrite", (store) => store.put(record, DPA_KEY));
}

function loadDpaRecord() {
  return idbRequest("readonly", (store) => store.get(DPA_KEY));
}

function deleteDpaRecord() {
  return idbRequest("readwrite", (store) => store.delete(DPA_KEY));
}

function isAllowedDpaFile(file) {
  if (!file) return "Pilih berkas DPA terlebih dahulu.";
  const type = file.type || "";
  const name = String(file.name || "").toLowerCase();
  const okType = DPA_TYPES.includes(type) || name.endsWith(".pdf") || name.endsWith(".jpg") || name.endsWith(".jpeg") || name.endsWith(".png") || name.endsWith(".webp");
  if (!okType) return "Unggah PDF atau gambar JPG, PNG, atau WEBP.";
  if (file.size > DPA_MAX_BYTES) return "Ukuran berkas DPA maksimal 20 MB.";
  if (!file.size) return "Berkas DPA kosong.";
  return "";
}

function formatFileSize(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return n + " B";
  if (n < 1024 * 1024) return (n / 1024).toFixed(1).replace(".", ",") + " KB";
  return (n / (1024 * 1024)).toFixed(1).replace(".", ",") + " MB";
}
