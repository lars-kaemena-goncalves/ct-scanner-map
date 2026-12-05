import { describe, expect, it } from "vitest";
import { analyzeText, hashText, reviewReasons } from "../src/lib/analyze";

const page = `Dank modernster CT-Scanner dürfen Flüssigkeiten bis zu 2 Liter im Handgepäck bleiben.
  An allen anderen Kontrollstellen gilt weiterhin: maximal 100 ml je Behälter.`;

describe("analyzeText", () => {
  it("counts CT and liquid signals", () => {
    const s = analyzeText(page);
    expect(s.ctMentions["CT-Scanner"]).toBe(1);
    expect(s.liquids2l).toBe(1);
    expect(s.liquids100ml).toBe(1);
  });
  it("recognises common 2 litre spellings", () => {
    expect(analyzeText("up to 2 litres").liquids2l).toBe(1);
    expect(analyzeText("bis 2.000 ml").liquids2l).toBe(1);
    expect(analyzeText("2L allowed").liquids2l).toBe(1);
    expect(analyzeText("12 litres").liquids2l).toBe(0);
  });
});

describe("hashText", () => {
  it("ignores whitespace only changes", () => expect(hashText("a  b\n c")).toBe(hashText("a b c")));
});

describe("reviewReasons", () => {
  const signals = { ...analyzeText(page), textLength: 1500 };
  it("is quiet when page and data agree", () => {
    expect(reviewReasons(signals, { ct: ["yes"], liquids: ["yes", "no"] }, false)).toEqual([]);
  });
  it("flags a 2 litre mention we do not publish", () => {
    const r = reviewReasons(signals, { ct: ["yes"], liquids: ["no"] }, false);
    expect(r.some((x) => x.includes("2 litre"))).toBe(true);
  });
  it("flags content changes", () => {
    expect(reviewReasons(signals, { ct: ["yes"], liquids: ["yes"] }, true)[0]).toMatch(/changed/);
  });
});
