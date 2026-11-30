import { describe, expect, it } from "vitest";
import { searchRecords } from "./search";

describe("Focused global search", () => {
  it.each([
    ["The Ashworth Family Trust", "t-ashworth"],
    ["Sarnia Holdings Limited", "c-sarnia"],
    ["Margaret Ashworth", "p-margaret-ashworth"],
    ["Sarnia Heritage Foundation", "f-sarnia"],
    ["Havelet Ventures LP", "lp-havelet"],
  ])("returns only the named record for %s", (query, id) => {
    expect(searchRecords(query).map((record) => record.id)).toEqual([id]);
  });

  it("does not return trusts or companies because they contain a matching individual", () => {
    expect(searchRecords("Margaret").map((record) => record.id)).toEqual(["p-margaret-ashworth"]);
  });

  it("does not return shareholders or companies connected to a matching company", () => {
    expect(searchRecords("Sarnia Holdings").map((record) => record.id)).toEqual(["c-sarnia"]);
  });

  it("returns only direct matches when a partial name is ambiguous", () => {
    expect(searchRecords("Havelet").map((record) => record.id)).toEqual(["c-havelet", "lp-havelet"]);
  });

  it("matches references without expanding relationships", () => {
    expect(searchRecords(" co-01187 ").map((record) => record.id)).toEqual(["c-sarnia"]);
  });

  it("returns nothing before searching or for an unknown name", () => {
    expect(searchRecords(" ")).toEqual([]);
    expect(searchRecords("Unknown record")).toEqual([]);
  });
});