import pg from "pg";

const url = process.env.DATABASE_MIGRATE_URL || process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_MIGRATE_URL wajib diisi");
  process.exit(1);
}

const ssl = url.includes("sslmode=require")
  ? { rejectUnauthorized: process.env.DATABASE_SSL_NO_VERIFY !== "true" }
  : undefined;
const client = new pg.Client({ connectionString: url, ssl });
await client.connect();
const dbName = new URL(url).pathname.replace(/^\//, "").split("?")[0];
await client.query(`GRANT CONNECT ON DATABASE "${dbName}" TO app_user`);
await client.query("GRANT USAGE ON SCHEMA public TO app_user");
await client.query("GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_user");
await client.query("GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO app_user");
await client.query('REVOKE UPDATE, DELETE ON TABLE "AuditLog" FROM app_user');
await client.query('GRANT SELECT, INSERT ON TABLE "AuditLog" TO app_user');
await client.end();
console.log("Hak app_user diterapkan; AuditLog tetap append-only.");
