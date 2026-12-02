import { describe, it, expect } from "vitest";
import { keyDocuments, recentDocuments, type Doc } from "./documents";
const d = (id: string, category: string, date: string, e = "a"): Doc => ({ id, name: id, category, date, tags: [], entityIds: [e] });
const list = [d("m1", "Minutes", "2025-01-01"), d("m2", "Minutes", "2026-01-01"), d("r", "Review", "2026-02-01", "b"), d("x", "Report", "2026-03-01"), d("y", "Report", "2026-04-01"), d("z", "Report", "2026-05-01")];
describe("documents", () => {
  it("picks the latest of each key type", () => {
    const k = keyDocuments("", list);
    expect(k.map((x) => x.doc?.id)).toEqual([undefined, undefined, "r", "m2"]);
    expect(keyDocuments("a", list)[2]?.doc).toBeUndefined();
  });
  it("shows only the 5 most recent", () => {
    expect(recentDocuments("", list).map((x) => x.id)).toEqual(["z", "y", "x", "r", "m2"]);
  });
});
