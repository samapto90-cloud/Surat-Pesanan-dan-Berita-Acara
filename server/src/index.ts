import { loadDotenv } from "./loadDotenv.js";
import { loadEnv } from "./env.js";

loadDotenv();
import { buildApp } from "./app.js";
import { seedUsers } from "./seed.js";

const env = loadEnv();
await seedUsers();
const app = await buildApp(env);
const host = env.NODE_ENV === "production" ? "0.0.0.0" : "127.0.0.1";
await app.listen({ port: env.PORT, host });
console.log(`SP dan BA API di http://${host}:${env.PORT}`);
