import { revalidateTag } from "next/cache";

/** Called by the scraper after a run so the site shows fresh data. */
export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ ok: false }, { status: 401 });
  }
  revalidateTag("sources", "max");
  revalidateTag("airports", "max");
  revalidateTag("top", "max");
  return Response.json({ ok: true });
}
