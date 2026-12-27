<?php
declare(strict_types=1);

header("Content-Type: application/json; charset=utf-8");
header("Cache-Control: no-store");

$configFile = __DIR__ . "/config.php";
if (!is_file($configFile)) {
  http_response_code(503);
  echo json_encode(["error" => "Konfigurasi database belum dipasang."]);
  exit;
}

$config = require $configFile;
$uri = parse_url($_SERVER["REQUEST_URI"] ?? "/", PHP_URL_PATH) ?: "/";
$method = strtoupper($_SERVER["REQUEST_METHOD"] ?? "GET");

function respond(int $status, array $payload): void {
  http_response_code($status);
  echo json_encode($payload, JSON_UNESCAPED_UNICODE);
  exit;
}

function db(array $config): PDO {
  static $pdo = null;
  if ($pdo instanceof PDO) return $pdo;
  $dsn = "mysql:host=" . $config["db_host"] . ";dbname=" . $config["db_name"] . ";charset=utf8mb4";
  $pdo = new PDO($dsn, $config["db_user"], $config["db_pass"], [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC
  ]);
  return $pdo;
}

function ensureSchema(PDO $pdo): void {
  $pdo->exec("CREATE TABLE IF NOT EXISTS app_user (
    username VARCHAR(64) PRIMARY KEY,
    nama VARCHAR(160) NOT NULL,
    role_id VARCHAR(32) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    active TINYINT(1) NOT NULL DEFAULT 1
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  $pdo->exec("CREATE TABLE IF NOT EXISTS app_session (
    token CHAR(64) PRIMARY KEY,
    username VARCHAR(64) NOT NULL,
    expires_at DATETIME NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  $pdo->exec("CREATE TABLE IF NOT EXISTS workspace (
    tahun INT PRIMARY KEY,
    state_json LONGTEXT NOT NULL,
    updated_at DATETIME NOT NULL,
    synced_at DATETIME NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
}

function seedUsers(PDO $pdo): void {
  $starters = [
    ["admin", "Admin Aplikasi", "ADMIN", "Admin#2026"],
    ["operator", "Operator", "OPERATOR", "Susun#2026"],
    ["penyusun", "Penyusun Dokumen", "OPERATOR", "Susun#2026"],
    ["pemeriksa", "Pemeriksa Dokumen", "PEMERIKSA", "Cek#2026"],
    ["bendahara", "Bendahara", "OPERATOR", "Bayar#2026"]
  ];
  $find = $pdo->prepare("SELECT username FROM app_user WHERE username = ?");
  $insert = $pdo->prepare("INSERT INTO app_user (username, nama, role_id, password_hash, active) VALUES (?, ?, ?, ?, 1)");
  foreach ($starters as $row) {
    $find->execute([$row[0]]);
    if ($find->fetch()) continue;
    $insert->execute([$row[0], $row[1], $row[2], password_hash($row[3], PASSWORD_DEFAULT)]);
  }
}

function readJsonBody(): array {
  $raw = file_get_contents("php://input") ?: "";
  if ($raw === "") return [];
  $data = json_decode($raw, true);
  return is_array($data) ? $data : [];
}

function cookieToken(): string {
  return preg_replace("/[^a-f0-9]/", "", $_COOKIE["spba_hostinger"] ?? "") ?? "";
}

function currentUser(PDO $pdo): ?array {
  $token = cookieToken();
  if (strlen($token) !== 64) return null;
  $stmt = $pdo->prepare("SELECT u.username, u.nama, u.role_id FROM app_session s JOIN app_user u ON u.username = s.username WHERE s.token = ? AND s.expires_at > NOW() AND u.active = 1");
  $stmt->execute([$token]);
  $row = $stmt->fetch();
  return $row ?: null;
}

function setSessionCookie(string $token, int $expires): void {
  setcookie("spba_hostinger", $token, [
    "expires" => $expires,
    "path" => "/",
    "secure" => true,
    "httponly" => true,
    "samesite" => "Lax"
  ]);
}

function shareRequest(array $config, string $url, string $method = "GET", ?string $body = null, array $headers = []): array {
  $cookieFile = sys_get_temp_dir() . "/spba-sharepoint-cookie.txt";
  $ch = curl_init($url);
  $httpHeaders = array_merge(["Accept: application/json;odata=nometadata"], $headers);
  curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_FOLLOWLOCATION => true,
    CURLOPT_CUSTOMREQUEST => $method,
    CURLOPT_HTTPHEADER => $httpHeaders,
    CURLOPT_COOKIEJAR => $cookieFile,
    CURLOPT_COOKIEFILE => $cookieFile,
    CURLOPT_TIMEOUT => 40,
    CURLOPT_USERAGENT => "SPBA-Hostinger-Sync"
  ]);
  if ($body !== null) curl_setopt($ch, CURLOPT_POSTFIELDS, $body);
  $response = curl_exec($ch);
  $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
  curl_close($ch);
  return [$status, is_string($response) ? $response : ""];
}

function shareDigest(array $config): string {
  shareRequest($config, $config["share_url"]);
  [$status, $body] = shareRequest($config, rtrim($config["share_site"], "/") . "/_api/contextinfo", "POST", "");
  if ($status >= 400) throw new RuntimeException("OneDrive menolak permintaan digest.");
  $data = json_decode($body, true);
  $digest = is_array($data) ? (string) ($data["FormDigestValue"] ?? "") : "";
  if ($digest === "") throw new RuntimeException("Digest OneDrive kosong.");
  return $digest;
}

function shareEncodePath(string $path): string {
  return str_replace("%2F", "/", rawurlencode($path));
}

function shareFilePath(array $config, int $year): string {
  return rtrim($config["share_folder"], "/") . "/workspace-" . $year . ".json";
}

function uploadWorkspace(array $config, int $year, string $json): void {
  $digest = shareDigest($config);
  $folder = shareEncodePath($config["share_folder"]);
  $name = "workspace-" . $year . ".json";
  $url = rtrim($config["share_site"], "/") . "/_api/web/GetFolderByServerRelativeUrl('" . $folder . "')/Files/add(url='" . $name . "',overwrite=true)";
  [$status] = shareRequest($config, $url, "POST", $json, [
    "X-RequestDigest: " . $digest,
    "Content-Type: application/json"
  ]);
  if ($status >= 400) throw new RuntimeException("Unggah OneDrive gagal.");
}

function downloadWorkspace(array $config, int $year): ?array {
  shareRequest($config, $config["share_url"]);
  $path = shareEncodePath(shareFilePath($config, $year));
  $url = rtrim($config["share_site"], "/") . "/_api/web/GetFileByServerRelativeUrl('" . $path . "')/\$value";
  [$status, $body] = shareRequest($config, $url, "GET", null, ["Accept: application/json"]);
  if ($status === 404 || $body === "") return null;
  if ($status >= 400) return null;
  $data = json_decode($body, true);
  return (is_array($data) && !empty($data["opd"])) ? $data : null;
}

try {
  $pdo = db($config);
  ensureSchema($pdo);
  seedUsers($pdo);
} catch (Throwable $e) {
  respond(500, ["error" => "Database tidak dapat dibuka."]);
}

if ($uri === "/api/health" && $method === "GET") {
  respond(200, ["ok" => true, "backend" => "hostinger"]);
}

if ($uri === "/api/auth/login" && $method === "POST") {
  $body = readJsonBody();
  $login = strtolower(trim((string) ($body["login"] ?? "")));
  $password = (string) ($body["password"] ?? "");
  $stmt = $pdo->prepare("SELECT username, nama, role_id, password_hash, active FROM app_user WHERE username = ?");
  $stmt->execute([$login]);
  $user = $stmt->fetch();
  if (!$user || !(int) $user["active"] || !password_verify($password, $user["password_hash"])) {
    respond(401, ["error" => "Nama pengguna atau kata sandi salah."]);
  }
  $token = bin2hex(random_bytes(32));
  $expires = time() + 8 * 3600;
  $pdo->prepare("INSERT INTO app_session (token, username, expires_at) VALUES (?, ?, FROM_UNIXTIME(?))")->execute([$token, $user["username"], $expires]);
  setSessionCookie($token, $expires);
  respond(200, ["user" => ["id" => $user["username"], "email" => $user["username"], "nama" => $user["nama"], "role" => $user["role_id"], "subKegiatanScopes" => ["*"]]]);
}

if ($uri === "/api/auth/me" && $method === "GET") {
  $user = currentUser($pdo);
  if (!$user) respond(401, ["error" => "Sesi database tidak aktif."]);
  respond(200, ["user" => ["id" => $user["username"], "email" => $user["username"], "nama" => $user["nama"], "role" => $user["role_id"], "subKegiatanScopes" => ["*"]]]);
}

if ($uri === "/api/auth/logout" && $method === "POST") {
  $token = cookieToken();
  if ($token !== "") $pdo->prepare("DELETE FROM app_session WHERE token = ?")->execute([$token]);
  setSessionCookie("", time() - 3600);
  respond(200, ["ok" => true]);
}

if (preg_match("#^/api/workspace/([0-9]{4})$#", $uri, $match)) {
  $user = currentUser($pdo);
  if (!$user) respond(401, ["error" => "Masuk dulu untuk membuka database."]);
  $year = (int) $match[1];
  if ($method === "GET") {
    $stmt = $pdo->prepare("SELECT state_json, updated_at FROM workspace WHERE tahun = ?");
    $stmt->execute([$year]);
    $row = $stmt->fetch();
    $state = $row ? json_decode((string) $row["state_json"], true) : null;
    if (!is_array($state) || empty($state["opd"])) {
      try { $downloaded = downloadWorkspace($config, $year); } catch (Throwable $e) { $downloaded = null; }
      $state = (is_array($downloaded) && !empty($downloaded["opd"])) ? $downloaded : null;
      if (is_array($state)) {
        $pdo->prepare("INSERT INTO workspace (tahun, state_json, updated_at, synced_at) VALUES (?, ?, NOW(), NOW()) ON DUPLICATE KEY UPDATE state_json = VALUES(state_json), updated_at = NOW(), synced_at = NOW()")->execute([$year, json_encode($state, JSON_UNESCAPED_UNICODE)]);
      }
    }
    respond(200, ["state" => is_array($state) ? $state : null, "updatedAt" => $row["updated_at"] ?? null]);
  }
  if ($method === "PUT") {
    $body = readJsonBody();
    $state = $body["state"] ?? null;
    if (!is_array($state)) respond(422, ["error" => "Data paket tidak valid."]);
    $json = json_encode($state, JSON_UNESCAPED_UNICODE);
    $pdo->prepare("INSERT INTO workspace (tahun, state_json, updated_at) VALUES (?, ?, NOW()) ON DUPLICATE KEY UPDATE state_json = VALUES(state_json), updated_at = NOW()")->execute([$year, $json]);
    $synced = false;
    $syncError = null;
    try {
      uploadWorkspace($config, $year, $json ?: "{}");
      $pdo->prepare("UPDATE workspace SET synced_at = NOW() WHERE tahun = ?")->execute([$year]);
      $synced = true;
    } catch (Throwable $e) {
      $syncError = "Database tersimpan, sinkron OneDrive belum berhasil.";
    }
    respond(200, ["ok" => true, "synced" => $synced, "warning" => $syncError]);
  }
}

respond(404, ["error" => "Layanan tidak ditemukan."]);
