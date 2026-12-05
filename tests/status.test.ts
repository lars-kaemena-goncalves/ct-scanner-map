import { describe, expect, it } from "vitest";
import { checkpointId, coverage, isDisputed, latestDate } from "../src/lib/status";

describe("coverage", () => {
  it("is all when every checkpoint says yes", () => expect(coverage(["yes", "yes"])).toBe("all"));
  it("is some when at least one says yes", () => expect(coverage(["yes", "no", "unknown"])).toBe("some"));
  it("is none only when every checkpoint is a confirmed no", () => expect(coverage(["no", "no"])).toBe("none"));
  it("never turns unknown into no", () => expect(coverage(["no", "unknown"])).toBe("unknown"));
  it("is unknown without checkpoints", () => expect(coverage([])).toBe("unknown"));
});

describe("latestDate", () => {
  it("handles mixed precision ISO dates", () => expect(latestDate(["2026-03", "2026-11-23", "2026-08-11"])).toBe("2026-11-23"));
});

describe("isDisputed", () => {
  it("needs at least three downvotes", () => expect(isDisputed({ up: 0, down: 2 })).toBe(false));
  it("needs more downvotes than upvotes", () => {
    expect(isDisputed({ up: 3, down: 3 })).toBe(false);
    expect(isDisputed({ up: 1, down: 3 })).toBe(true);
  });
});

describe("checkpointId", () => {
  it("is stable and url safe", () => {
    expect(checkpointId("EDDM", "Terminal 1", "Modul D, Ebene 5", "Sicherheitskontrolle")).toBe(
      "eddm--terminal-1--modul-d-ebene-5--sicherheitskontrolle",
    );
    expect(checkpointId("EPWR", "Main Terminal", null, "Wrocław Süd")).toBe("epwr--main-terminal--wroclaw-sud");
  });
});
