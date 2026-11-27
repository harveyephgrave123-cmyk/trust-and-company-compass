import { describe, it, expect } from "vitest";
import { withBalances, searchLedger, type LedgerEntry } from "./ledger";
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
});
