import { getSql } from "@/lib/db";

/** Counts one airport page view. The client sends it at most once per airport and browser session. */
export async function POST(request: Request) {
  const sql = getSql();
  if (!sql) return new Response(null, { status: 204 });
  let icao: unknown;
  try {
    ({ icao } = await request.json());
  } catch {
    return new Response(null, { status: 400 });
  }
  if (typeof icao !== "string" || !/^[A-Z0-9]{4}$/.test(icao)) return new Response(null, { status: 400 });
  try {
    await sql`
      insert into airport_views (icao, views)
      select icao, 1 from airports where icao = ${icao} and is_active
      on conflict (icao) do update set views = airport_views.views + 1, updated_at = now()`;
  } catch (error) {
    console.error("view count failed:", error);
  }
  return new Response(null, { status: 204 });
}
