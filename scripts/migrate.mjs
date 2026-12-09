// Runs before `next build`: checks required settings and applies pending database migrations.
// Fails the build with a clear message instead of deploying a site that crashes at runtime.
import { execSync } from "node:child_process";
import { existsSync } from "node:fs";
import { postgresEnvNames, resolveDatabaseUrls } from "../src/lib/database-url.mjs";

// Locally, settings live in .env (on Vercel they come from the project settings).
if (existsSync(".env")) process.loadEnvFile(".env");

const fail = (message) => {
  console.error(`\n[build] ${message}\n`);
  process.exit(1);
};

const { url, directUrl, source } = resolveDatabaseUrls();
if (!url) {
  const raw = process.env.DATABASE_URL;
  if (raw) fail(`DATABASE_URL must be a PostgreSQL connection string (postgresql://...), not "${raw.split(":")[0]}:...".`);
  fail(
    "No PostgreSQL database is connected (DATABASE_URL is not set). On Vercel: open the project > Storage > " +
      "Create Database > Neon, connect it to this project for all environments, then redeploy.",
  );
}
console.log(`[build] Using database from ${source} (database variables found: ${postgresEnvNames().join(", ")}).`);

const isProduction = process.env.VERCEL_ENV === "production" || process.env.NODE_ENV === "production";
if (isProduction && (process.env.SESSION_SECRET ?? "").length < 32) {
  fail("SESSION_SECRET must be set to a random string of at least 32 characters (admin sign-in depends on it).");
}

// Migrations use the direct (non-pooled) connection when the provider offers one.
execSync("npx prisma migrate deploy", { stdio: "inherit", env: { ...process.env, DATABASE_URL: directUrl } });
