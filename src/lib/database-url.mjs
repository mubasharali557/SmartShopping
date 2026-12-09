// Finds the PostgreSQL connection strings in the environment. Shared by the app (src/lib/db.ts)
// and the build step (scripts/migrate.mjs). Hosting integrations name the variable differently:
// Vercel + Neon adds DATABASE_URL, or <PREFIX>_DATABASE_URL / POSTGRES_URL / POSTGRES_PRISMA_URL
// when a custom prefix is chosen, so all of those are accepted.

const isPostgres = (value) => typeof value === "string" && /^postgres(ql)?:\/\//.test(value.trim());
const isDirect = (name) => /(UNPOOLED|NON_POOLING|DIRECT_URL)$/.test(name);

/** Names (never values) of environment variables holding a PostgreSQL connection string. */
export function postgresEnvNames(env = process.env) {
  return Object.keys(env).filter((name) => isPostgres(env[name])).sort();
}

/** @returns {{ url?: string, directUrl?: string, source?: string }} */
export function resolveDatabaseUrls(env = process.env) {
  const names = postgresEnvNames(env);
  const pick = (patterns) => {
    for (const pattern of patterns) {
      const name = names.find((n) => pattern.test(n));
      if (name) return name;
    }
    return undefined;
  };

  const source = isPostgres(env.DATABASE_URL)
    ? "DATABASE_URL"
    : pick([/^POSTGRES_PRISMA_URL$/, /^POSTGRES_URL$/, /_DATABASE_URL$/, /_POSTGRES_PRISMA_URL$/, /_POSTGRES_URL$/]) ??
      names.find((n) => !isDirect(n));
  const direct = pick([/^DATABASE_URL_UNPOOLED$/, /^POSTGRES_URL_NON_POOLING$/, /^DIRECT_URL$/, /UNPOOLED$/, /NON_POOLING$/]);

  const directUrl = direct ? env[direct].trim() : undefined;
  // A direct connection alone still works for the app, just without pooling.
  const url = source ? env[source].trim() : directUrl;
  return { url, directUrl: directUrl ?? url, source: source ?? direct };
}
