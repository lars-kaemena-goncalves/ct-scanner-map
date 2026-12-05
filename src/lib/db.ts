import postgres from "postgres";

/** Vercel's Neon and Supabase integrations use different variable names. */
export function databaseUrl(): string | undefined {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || undefined;
}

let client: postgres.Sql | null = null;

/** Returns a shared client, or null when no database is configured. */
export function getSql(): postgres.Sql | null {
  const url = databaseUrl();
  if (!url) return null;
  if (!client) {
    client = postgres(url, {
      max: 3,
      idle_timeout: 20,
      connect_timeout: 10,
      // Pooled connections (pgbouncer, Neon pooler) do not support prepared statements.
      prepare: false,
    });
  }
  return client;
}
