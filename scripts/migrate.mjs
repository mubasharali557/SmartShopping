// Runs before `next build`: checks required settings and applies pending database migrations.
// Fails the build with a clear message instead of deploying a site that crashes at runtime.
import { execSync } from "node:child_process";
import { existsSync } from "node:fs";

// Locally, settings live in .env (on Vercel they come from the project settings).
if (existsSync(".env")) process.loadEnvFile(".env");

const fail = (message) => {
  console.error(`\n[build] ${message}\n`);
  process.exit(1);
};

const url = process.env.DATABASE_URL;
if (!url) {
  fail(
    "DATABASE_URL is not set. Add a PostgreSQL database (on Vercel: Storage > Create Database > Neon) " +
      "and make sure DATABASE_URL is available to this environment.",
  );
}
if (!/^postgres(ql)?:\/\//.test(url)) {
  fail(`DATABASE_URL must be a PostgreSQL connection string (postgresql://...), not "${url.split(":")[0]}:...".`);
}

const isProduction = process.env.VERCEL_ENV === "production" || process.env.NODE_ENV === "production";
if (isProduction && (process.env.SESSION_SECRET ?? "").length < 32) {
  fail("SESSION_SECRET must be set to a random string of at least 32 characters (admin sign-in depends on it).");
}

// Migrations need a direct (non-pooled) connection; hosted Postgres providers expose one separately.
const directUrl = process.env.DATABASE_URL_UNPOOLED || process.env.POSTGRES_URL_NON_POOLING || process.env.DIRECT_URL || url;
execSync("npx prisma migrate deploy", { stdio: "inherit", env: { ...process.env, DATABASE_URL: directUrl } });
