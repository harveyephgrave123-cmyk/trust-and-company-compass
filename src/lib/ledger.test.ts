import { describe, it, expect } from "vitest";
import { withBalances, searchLedger, entriesForEntity, ledgerEntities, seedEntries, type LedgerEntry } from "./ledger";
const e = (id: string, date: string, amount: number, currency = "GBP", entityId = "t-ashworth"): LedgerEntry => ({ id, entityId, date, description: "x" + id, type: "Receipt", amount, currency, docId: "" });
describe("ledger", () => {
  it("running balance follows date order", () => {
    const r = withBalances([e("b", "2026-02-01", -30), e("a", "2026-01-01", 100)]);
    expect(r.map((x) => x.balance)).toEqual([100, 70]);
  });
  it("balances are separate per currency and entity", () => {
    const r = withBalances([e("a", "2026-01-01", 100), e("b", "2026-01-02", 50, "USD"), e("c", "2026-01-03", 10, "GBP", "c-sarnia")]);
    expect(r.map((x) => x.balance)).toEqual([100, 50, 10]);
  });
  it("search matches entity name", () => {
    expect(searchLedger([e("a", "2026-01-01", 1), e("b", "2026-01-01", 1, "GBP", "c-sarnia")], "sarnia")).toHaveLength(1);
  });
  it("shows no entries until a valid entity is selected", () => {
    expect(entriesForEntity(seedEntries, "")).toEqual([]);
    expect(entriesForEntity(seedEntries, "unknown")).toEqual([]);
  });
  it.each(["t-ashworth", "c-sarnia", "f-sarnia", "lp-havelet"])("shows only transactions for selected entity %s", (id) => {
    const own = e("own", "2026-01-01", 100, "GBP", id);
    const other = e("other", "2026-01-01", 50, "GBP", "different");
    expect(ledgerEntities.some((record) => record.id === id)).toBe(true);
    expect(entriesForEntity([own, other], id)).toEqual([own]);
  });
  it.each([
    ["Portfolio income", "l4"],
    ["12,450.00", "l4"],
    ["USD", "l5"],
    ["Distribution", "l3"],
    ["Letter of Wishes", "l3"],
    ["2026-07-15", "l4"],
    ["15 Jul 2026", "l4"],
    ["15/07/2026", "l4"],
  ])("searches the requested transaction field using %s", (query, id) => {
    expect(searchLedger(seedEntries, query).map((entry) => entry.id)).toContain(id);
    expect(searchLedger(seedEntries, query).map((entry) => entry.id)).not.toContain("l1");
  });
  it("search cannot reveal another entity's entries", () => {
    expect(searchLedger(entriesForEntity(seedEntries, "t-ashworth"), "Property deposit")).toEqual([]);
  });
});
