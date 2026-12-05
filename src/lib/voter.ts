import { createHmac, randomUUID } from "node:crypto";
import { cookies, headers } from "next/headers";

const COOKIE = "ctsm_voter";
const ONE_YEAR = 60 * 60 * 24 * 365;

function secret(): string {
  // A dedicated secret is preferred. Falling back to the database URL keeps
  // hashes stable without extra setup, and it is never exposed to clients.
  return process.env.VOTE_SECRET || process.env.DATABASE_URL || process.env.POSTGRES_URL || "dev-secret";
}

export function hmac(value: string): string {
  return createHmac("sha256", secret()).update(value).digest("hex");
}

/** Anonymous voter identity: a random id in an httpOnly cookie, stored only as an HMAC. */
export async function voterIdentity(): Promise<{ voterHash: string; ipHash: string }> {
  const jar = await cookies();
  let id = jar.get(COOKIE)?.value;
  if (!id || !/^[0-9a-f-]{36}$/.test(id)) {
    id = randomUUID();
    jar.set(COOKIE, id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: ONE_YEAR, path: "/" });
  }
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  return { voterHash: hmac(`voter:${id}`), ipHash: hmac(`ip:${ip}`) };
}
