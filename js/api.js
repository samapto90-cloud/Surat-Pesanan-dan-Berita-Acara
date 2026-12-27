const API_BASE = "";
let apiReadyPromise = null;

function readCookie(name) {
  return document.cookie.split(";").map((p) => p.trim()).find((p) => p.startsWith(name + "="))?.slice(name.length + 1) || "";
}

async function apiAvailable() {
  if (!apiReadyPromise) {
    apiReadyPromise = fetch(API_BASE + "/api/health", { credentials: "include" })
      .then((res) => res.ok)
      .catch(() => false);
  }
  return apiReadyPromise;
}

async function api(path, options = {}) {
  const headers = Object.assign({ Accept: "application/json" }, options.headers || {});
  if (options.body && !(options.body instanceof FormData) && !headers["Content-Type"]) headers["Content-Type"] = "application/json";
  const method = (options.method || "GET").toUpperCase();
  if (method !== "GET" && method !== "HEAD") headers["X-CSRF-Token"] = readCookie("spba_csrf");
  const res = await fetch(API_BASE + path, Object.assign({ credentials: "include" }, options, { headers }));
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (e) { data = { error: text }; }
  if (!res.ok) {
    const err = new Error((data && data.error) || "Permintaan gagal");
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}
