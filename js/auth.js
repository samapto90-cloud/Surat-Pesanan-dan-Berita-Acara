const AUTH_KEY = "sp_dan_ba_auth_v1";
const SESSION_KEY = "sp_dan_ba_session_v1";

const MENU_OPTIONS = [
  ["dashboard", "Dashboard"],
  ["dpa", "Rujukan DPA"],
  ["master", "Master Data"],
  ["input", "Input Paket"],
  ["kontrak", "Dokumen Kontrak"],
  ["pencairan", "Pencairan & Pembayaran"],
  ["jejak", "Jejak aktivitas"],
  ["pengguna", "Pengguna & peran"]
];

function builtinRoles() {
  return [
    { id: "admin", label: "Admin", desc: "Mengatur pengguna, peran, tahun, dan semua menu.", builtin: true, canEdit: true, pages: MENU_OPTIONS.map((m) => m[0]) },
    { id: "penyusun", label: "Penyusun dokumen", desc: "Mengisi paket, mengunggah DPA, dan menyusun surat.", builtin: true, canEdit: true, pages: ["dashboard", "dpa", "master", "input", "kontrak", "pencairan", "jejak"] },
    { id: "pemeriksa", label: "Pemeriksa", desc: "Melihat pekerjaan dan mengecek kelengkapan dokumen.", builtin: true, canEdit: false, pages: ["dashboard", "dpa", "kontrak", "pencairan", "jejak"] },
    { id: "bendahara", label: "Bendahara", desc: "Mengurus pencairan, pembayaran, dan status cair.", builtin: true, canEdit: true, pages: ["dashboard", "pencairan", "jejak"] }
  ];
}

function starterAccounts() {
  return [
    { username: "admin", nama: "Admin Aplikasi", roleId: "admin", password: "Admin#2026" },
    { username: "penyusun", nama: "Penyusun Dokumen", roleId: "penyusun", password: "Susun#2026" },
    { username: "pemeriksa", nama: "Pemeriksa Dokumen", roleId: "pemeriksa", password: "Cek#2026" },
    { username: "bendahara", nama: "Bendahara", roleId: "bendahara", password: "Bayar#2026" }
  ];
}

function randomSalt() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function hashPassword(password, salt) {
  const data = new TextEncoder().encode(salt + ":" + password);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function emptyAuth() {
  return { users: [], roles: builtinRoles(), years: ["2026"], activity: [] };
}

function loadAuth() {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    if (!raw) return emptyAuth();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.users) || !Array.isArray(parsed.roles)) return emptyAuth();
    if (!Array.isArray(parsed.years) || !parsed.years.length) parsed.years = ["2026"];
    if (!Array.isArray(parsed.activity)) parsed.activity = [];
    builtinRoles().forEach((role) => {
      const saved = parsed.roles.find((r) => r.id === role.id);
      if (!saved) parsed.roles.unshift(role);
      else if (role.id === "bendahara") saved.desc = role.desc;
    });
    return parsed;
  } catch (e) {
    return emptyAuth();
  }
}

function saveAuth(auth) {
  localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
}

function loadSession() {
  try {
    return JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null");
  } catch (e) {
    return null;
  }
}

function saveSession(session) {
  if (!session) sessionStorage.removeItem(SESSION_KEY);
  else sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

function findRole(auth, roleId) {
  return (auth.roles || []).find((r) => r.id === roleId) || null;
}

function findUser(auth, username) {
  const key = String(username || "").trim().toLowerCase();
  return (auth.users || []).find((u) => u.username === key) || null;
}

function roleLabel(auth, roleId) {
  const role = findRole(auth, roleId);
  return role ? role.label : roleId;
}

function canOpenPage(auth, session, page) {
  if (!session) return false;
  const role = findRole(auth, session.roleId);
  return Boolean(role && role.pages && role.pages.includes(page));
}

function canEditPage(auth, session, page) {
  if (!session) return false;
  const role = findRole(auth, session.roleId);
  if (!role || !role.canEdit) return false;
  if (role.id === "bendahara") return page === "pencairan" || page === "dashboard";
  return canOpenPage(auth, session, page);
}

function logActivity(auth, session, action, detail) {
  auth.activity.unshift({
    id: "act-" + Date.now() + "-" + Math.random().toString(16).slice(2, 6),
    at: new Date().toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }) + " WIB",
    year: session && session.year ? session.year : "",
    user: session && session.username ? session.username : "-",
    nama: session && session.nama ? session.nama : "-",
    role: session && session.roleId ? roleLabel(auth, session.roleId) : "-",
    action,
    detail: detail || ""
  });
  auth.activity = auth.activity.slice(0, 300);
  saveAuth(auth);
}

async function ensureAuthReady() {
  const auth = loadAuth();
  if (auth.users.length) {
    saveAuth(auth);
    return auth;
  }
  for (const account of starterAccounts()) {
    const salt = randomSalt();
    auth.users.push({
      id: "user-" + account.username,
      username: account.username,
      nama: account.nama,
      roleId: account.roleId,
      salt,
      passwordHash: await hashPassword(account.password, salt),
      active: true
    });
  }
  saveAuth(auth);
  return auth;
}

async function verifyLogin(username, password, year) {
  const auth = await ensureAuthReady();
  const user = findUser(auth, username);
  if (!user || !user.active) return { ok: false, message: "Nama pengguna atau kata sandi salah." };
  const hash = await hashPassword(password, user.salt);
  if (hash !== user.passwordHash) return { ok: false, message: "Nama pengguna atau kata sandi salah." };
  if (!auth.years.includes(String(year))) return { ok: false, message: "Tahun anggaran belum tersedia." };
  const session = { userId: user.id, username: user.username, nama: user.nama, roleId: user.roleId, year: String(year) };
  saveSession(session);
  logActivity(auth, session, "Masuk", "Masuk ke tahun anggaran " + year);
  return { ok: true, session, auth };
}
