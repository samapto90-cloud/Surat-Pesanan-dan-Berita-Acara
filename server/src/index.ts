import { loadDotenv } from "./loadDotenv.js";
import { loadEnv } from "./env.js";

loadDotenv();
import { buildApp } from "./app.js";
import { seedUsers } from "./seed.js";

const env = loadEnv();
await seedUsers();
const app = await buildApp(env);
await app.listen({ port: env.PORT, host: "127.0.0.1" });
console.log(`SP dan BA API di http://127.0.0.1:${env.PORT}`);
