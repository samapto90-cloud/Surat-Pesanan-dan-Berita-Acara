const AUTH_KEY = "sp_dan_ba_auth_v1";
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
    { id: "ADMIN", label: "Admin", desc: "Mengelola akun, serta menghapus atau mengoreksi dokumen kontrak dan pembayaran.", builtin: true, canEdit: true, pages: MENU_OPTIONS.map((m) => m[0]) },
    { id: "OPERATOR", label: "Operator", desc: "Menyusun paket, mencetak dokumen, dan menjalankan alur hard copy.", builtin: true, canEdit: true, pages: ["dashboard", "dpa", "master", "input", "kontrak", "pencairan"] },
    { id: "PEMERIKSA", label: "Pemeriksa", desc: "Melihat pekerjaan dan mengecek kelengkapan dokumen.", builtin: true, canEdit: false, pages: ["dashboard", "dpa", "kontrak", "pencairan"] }
  ];
}

function starterAccounts() {
  return [
    { username: "admin", nama: "Admin Aplikasi", roleId: "ADMIN", password: "Admin#2026" },
    { username: "operator", nama: "Operator", roleId: "OPERATOR", password: "Susun#2026" },
    { username: "penyusun", nama: "Penyusun Dokumen", roleId: "OPERATOR", password: "Susun#2026" },
    { username: "pemeriksa", nama: "Pemeriksa Dokumen", roleId: "PEMERIKSA", password: "Cek#2026" },
    { username: "bendahara", nama: "Bendahara", roleId: "OPERATOR", password: "Bayar#2026" }
  ];
}

const LEGACY_ROLE_MAP = {
  admin: "ADMIN",
  penyusun: "OPERATOR",
  bendahara: "OPERATOR",
  pemeriksa: "PEMERIKSA",
  operator: "OPERATOR"
};

function mapLegacyRole(roleId) {
  return LEGACY_ROLE_MAP[roleId] || roleId;
}

function tahunAnggaranBawaan() {
  return ["2026", "2027"];
}

function pastikanTahunAnggaran(auth) {
  const years = Array.isArray(auth.years) ? auth.years.map((year) => String(year)).filter(Boolean) : [];
  tahunAnggaranBawaan().forEach((year) => {
    if (!years.includes(year)) years.push(year);
  });
  auth.years = [...new Set(years)].sort();
  return auth;
}

function migrateLegacyAuth(auth) {
  builtinRoles().forEach((role) => {
    const current = auth.roles.find((r) => r.id === role.id);
    if (!current) {
      auth.roles.push(role);
      return;
    }
    current.label = role.label;
    current.desc = role.desc;
    current.builtin = true;
    current.canEdit = role.canEdit;
    current.pages = role.pages.slice();
  });
  (auth.users || []).forEach((user) => {
    user.roleId = mapLegacyRole(user.roleId);
  });
  return pastikanTahunAnggaran(auth);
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
  return { users: [], roles: builtinRoles(), years: tahunAnggaranBawaan(), activity: [] };
}

function loadAuth() {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    if (!raw) return emptyAuth();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.users) || !Array.isArray(parsed.roles)) return emptyAuth();
    if (!Array.isArray(parsed.years) || !parsed.years.length) parsed.years = tahunAnggaranBawaan();
    if (!Array.isArray(parsed.activity)) parsed.activity = [];
    const sebelum = JSON.stringify(parsed.years || []);
    const next = migrateLegacyAuth(parsed);
    if (sebelum !== JSON.stringify(next.years)) saveAuth(next);
    return next;
  } catch (e) {
    return emptyAuth();
  }
}

function saveAuth(auth) {
  localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
}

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

function peranSesi(session) {
  return session ? mapLegacyRole(session.roleId) : "";
}

function akunAdmin(session) {
  return peranSesi(session) === "ADMIN";
}

function canOpenPage(auth, session, page) {
  if (!session) return false;
  if (akunAdmin(session)) return MENU_OPTIONS.some((item) => item[0] === page);
  const role = findRole(auth, peranSesi(session));
  return Boolean(role && role.pages && role.pages.includes(page));
}

function canEditPage(auth, session, page) {
  if (!session) return false;
  if (page === "admin") return akunAdmin(session);
  if (akunAdmin(session)) return canOpenPage(auth, session, page);
  const role = findRole(auth, peranSesi(session));
  if (role && role.canEdit === false) return false;
  return canOpenPage(auth, session, page);
}

function logActivity() {}

async function ensureLocalUsers(auth) {
  const next = migrateLegacyAuth(auth && Array.isArray(auth.users) ? auth : emptyAuth());
  for (const starter of starterAccounts()) {
    if (findUser(next, starter.username)) continue;
    const salt = randomSalt();
    next.users.push({
      id: "user-" + starter.username,
      username: starter.username,
      nama: starter.nama,
      roleId: starter.roleId,
      salt,
      passwordHash: await hashPassword(starter.password, salt),
      active: true
    });
  }
  saveAuth(next);
  return next;
}

async function ensureAuthReady() {
  if (typeof apiAvailable === "function" && await apiAvailable()) return emptyAuth();
  if (typeof hostingerSyncAvailable === "function" && await hostingerSyncAvailable()) return emptyAuth();
  return ensureLocalUsers(loadAuth());
}

function sessionFromUser(user, year) {
  return {
    userId: user.id,
    username: user.email || user.username,
    nama: user.nama,
    roleId: user.role || user.roleId,
    year: String(year || "2026"),
    scopes: user.subKegiatanScopes || ["*"]
  };
}

async function verifyLocalLogin(username, password, year) {
  const auth = await ensureLocalUsers(loadAuth());
  const user = findUser(auth, username);
  if (!user || user.active === false) return { ok: false, message: "Nama pengguna atau kata sandi salah." };
  const hash = await hashPassword(password, user.salt);
  if (hash !== user.passwordHash) return { ok: false, message: "Nama pengguna atau kata sandi salah." };
  const session = sessionFromUser(user, year);
  saveSession(session);
  return { ok: true, session, auth };
}

async function verifyLogin(username, password, year) {
  const hostinger = typeof hostingerSyncAvailable === "function" && await hostingerSyncAvailable();
  const fastify = typeof apiAvailable === "function" && await apiAvailable();
  if (!hostinger && !fastify) return verifyLocalLogin(username, password, year);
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
  const hostinger = typeof hostingerSyncAvailable === "function" && await hostingerSyncAvailable();
  const fastify = typeof apiAvailable === "function" && await apiAvailable();
  if (!hostinger && !fastify) {
    const session = loadSession();
    if (!session) return null;
    session.roleId = mapLegacyRole(session.roleId);
    session.year = String(year || session.year || "2026");
    saveSession(session);
    return session;
  }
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
