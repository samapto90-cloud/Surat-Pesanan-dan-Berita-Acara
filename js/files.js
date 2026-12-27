const DPA_DB = "sp_dan_ba_files_v1";
const DPA_STORE = "files";
function dpaStorageKey(year) {
  return "dpa:" + String(year || "2026");
}
function dpaDocStorageKey(year, id) {
  return "dpa:" + String(year || "2026") + ":" + String(id || "");
}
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

function saveDpaRecord(record, year) {
  return idbRequest("readwrite", (store) => store.put(record, dpaStorageKey(year)));
}

function loadDpaRecord(year) {
  return openDpaDb().then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(DPA_STORE, "readonly");
    const store = tx.objectStore(DPA_STORE);
    const req = store.get(dpaStorageKey(year));
    req.onsuccess = () => {
      if (req.result || String(year) !== "2026") return resolve(req.result);
      const legacy = store.get("dpa");
      legacy.onsuccess = () => resolve(legacy.result);
      legacy.onerror = () => reject(legacy.error);
    };
    req.onerror = () => reject(req.error);
  }));
}

function deleteDpaRecord(year) {
  return idbRequest("readwrite", (store) => {
    store.delete(dpaStorageKey(year));
    if (String(year) === "2026") store.delete("dpa");
    return store.get(dpaStorageKey(year));
  });
}

function saveDpaDocRecord(record, year, id) {
  return idbRequest("readwrite", (store) => store.put(record, dpaDocStorageKey(year, id)));
}

function loadDpaDocRecord(year, id) {
  return idbRequest("readonly", (store) => store.get(dpaDocStorageKey(year, id)));
}

function deleteDpaDocRecord(year, id) {
  return idbRequest("readwrite", (store) => store.delete(dpaDocStorageKey(year, id)));
}

function deleteAllDpaRecords(year, ids) {
  return openDpaDb().then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(DPA_STORE, "readwrite");
    const store = tx.objectStore(DPA_STORE);
    const prefix = "dpa:" + String(year || "2026") + ":";
    store.delete(dpaStorageKey(year));
    if (String(year) === "2026") store.delete("dpa");
    (ids || []).forEach((id) => store.delete(dpaDocStorageKey(year, id)));
    const keysReq = store.getAllKeys();
    keysReq.onsuccess = () => {
      (keysReq.result || []).forEach((key) => {
        if (String(key).indexOf(prefix) === 0) store.delete(key);
      });
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  }));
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
