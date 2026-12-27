const SESSION_KEY = "sp_dan_ba_session_v1";

const MENU_OPTIONS = [
  ["dashboard", "Dashboard"],
  ["dpa", "Rujukan DPA"],
  ["master", "Master Data"],
  ["input", "Input Paket"],
  ["kontrak", "Dokumen Kontrak"],
  ["pencairan", "Pencairan & Pembayaran"],
  ["admin", "Admin & Keamanan"]
];

function builtinRoles() {
  return [
    { id: "ADMIN", label: "Admin", desc: "Mengelola akun operator, master pejabat, pagu, dan keamanan.", builtin: true, canEdit: true, pages: MENU_OPTIONS.map((m) => m[0]) },
    { id: "OPERATOR", label: "Operator", desc: "Menyusun paket, mencetak dokumen, dan menjalankan alur hard copy.", builtin: true, canEdit: true, pages: ["dashboard", "dpa", "master", "input", "kontrak", "pencairan"] }
  ];
}

function emptyAuth() {
  return { users: [], roles: builtinRoles(), years: ["2026"], activity: [] };
}

function loadAuth() {
  return emptyAuth();
}

function saveAuth() {}

function loadSession() {
  try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null"); } catch (e) { return null; }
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
  return (auth.users || []).find((u) => u.username === key || u.email === key) || null;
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
  if (page === "admin") return session.roleId === "ADMIN";
  return canOpenPage(auth, session, page);
}

function logActivity() {}

async function ensureAuthReady() {
  return emptyAuth();
}

function sessionFromUser(user, year) {
  return {
    userId: user.id,
    username: user.email,
    nama: user.nama,
    roleId: user.role,
    year: String(year || "2026"),
    scopes: user.subKegiatanScopes || ["*"]
  };
}

async function verifyLogin(username, password, year) {
  try {
    const result = await api("/api/auth/login", { method: "POST", body: JSON.stringify({ login: username, password, year }) });
    if (result.mfaRequired) return { ok: true, mfa: true, enroll: result.mfaEnroll, year: String(year), user: result.user };
    const session = sessionFromUser(result.user, year);
    saveSession(session);
    return { ok: true, session, auth: emptyAuth() };
  } catch (err) {
    return { ok: false, message: err.message || "Nama pengguna atau kata sandi salah." };
  }
}

async function restoreApiSession(year) {
  try {
    const me = await api("/api/auth/me");
    const session = sessionFromUser(me.user, year || "2026");
    saveSession(session);
    return session;
  } catch (e) {
    saveSession(null);
    return null;
  }
}
