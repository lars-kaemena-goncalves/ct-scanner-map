import http from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { checkSource } from "../src/lib/scrape";

const filler = "Allgemeine Hinweise zur Sicherheitskontrolle am Flughafen. ".repeat(10);
const pages: Record<string, string> = {
  "/robots.txt": "User-agent: *\nDisallow: /private",
  "/security": `<html><body><nav>CT-Scanner Werbung im Menü</nav>
    <div id="main"><p>Neue CT-Scanner in Terminal 1. Flüssigkeiten bis 2 Liter erlaubt.</p><p>${filler}</p></div>
    <script>var x = "100 ml";</script></body></html>`,
  "/private/page": "<div id='main'>secret</div>",
};

let base = "";
const server = http.createServer((req, res) => {
  if (req.url === "/blocked") {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }
  const body = pages[req.url ?? ""];
  res.writeHead(body ? 200 : 404, { "content-type": "text/html; charset=utf-8" });
  res.end(body ?? "not found");
});

beforeAll(async () => {
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => server.close());

const published = { ct: ["yes" as const], liquids: ["no" as const] };

describe("checkSource", () => {
  it("extracts only the selected section and finds signals", async () => {
    const r = await checkSource({ id: "t", icao: "TEST", url: `${base}/security`, selector: "#main" }, null, published);
    expect(r.ok).toBe(true);
    expect(r.signals?.ctMentions["CT-Scanner"]).toBe(1); // nav mention is outside the selector
    expect(r.signals?.liquids2l).toBe(1);
    expect(r.signals?.liquids100ml).toBe(0); // script content is stripped
    expect(r.changed).toBe(false);
    expect(r.review.some((x) => x.includes("2 litre"))).toBe(true);
  });

  it("detects content changes through the text hash", async () => {
    const r = await checkSource({ id: "t", icao: "TEST", url: `${base}/security`, selector: "#main" }, "old-hash", published);
    expect(r.changed).toBe(true);
  });

  it("fails loudly when the selector matches nothing", async () => {
    const r = await checkSource({ id: "t", icao: "TEST", url: `${base}/security`, selector: ".gone" }, null, published);
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/matched nothing/);
  });

  it("respects robots.txt", async () => {
    const r = await checkSource({ id: "t", icao: "TEST", url: `${base}/private/page`, selector: "#main" }, null, published);
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/robots/);
  });

  it("reports HTTP errors", async () => {
    const r = await checkSource({ id: "t", icao: "TEST", url: `${base}/missing`, selector: "#main" }, null, published);
    expect(r.error).toBe("HTTP 404");
    expect(r.blocked).toBe(false);
  });

  it("marks bot blocking as blocked instead of broken", async () => {
    const r = await checkSource({ id: "t", icao: "TEST", url: `${base}/blocked`, selector: "#main" }, null, published);
    expect(r.ok).toBe(false);
    expect(r.blocked).toBe(true);
  });
});
