import { entities } from "./entities";
import { documents } from "./documents";
import { graph, type NodeKind } from "./relationships";
import { fmt } from "./entities";

export type EntryType = "Receipt" | "Payment" | "Fee" | "Distribution" | "Transfer";
export const entryTypes: EntryType[] = ["Receipt", "Payment", "Fee", "Distribution", "Transfer"];
export const currencies = ["GBP", "USD", "EUR", "CHF"];
/** amount is signed: positive = money in, negative = money out */
export interface LedgerEntry { id: string; entityId: string; date: string; description: string; type: EntryType; amount: number; currency: string; docId: string }

export const seedEntries: LedgerEntry[] = [
  { id: "l1", entityId: "t-ashworth", date: "2026-01-05", description: "Opening cash balance", type: "Receipt", amount: 250000, currency: "GBP", docId: "" },
  { id: "l2", entityId: "t-ashworth", date: "2026-03-31", description: "Trustee fees Q1", type: "Fee", amount: -3200, currency: "GBP", docId: "" },
  { id: "l3", entityId: "t-ashworth", date: "2026-06-30", description: "Distribution to M. Ashworth", type: "Distribution", amount: -40000, currency: "GBP", docId: "t-ashworth-1" },
  { id: "l4", entityId: "t-ashworth", date: "2026-07-15", description: "Portfolio income Q2", type: "Receipt", amount: 12450, currency: "GBP", docId: "t-ashworth-2" },
  { id: "l5", entityId: "c-sarnia", date: "2026-02-01", description: "Share capital", type: "Receipt", amount: 500000, currency: "USD", docId: "c-sarnia-0" },
  { id: "l6", entityId: "c-sarnia", date: "2026-09-18", description: "Property deposit", type: "Payment", amount: -75000, currency: "USD", docId: "c-sarnia-2" },
  { id: "l7", entityId: "c-sarnia", date: "2026-09-30", description: "Director fees", type: "Fee", amount: -2500, currency: "GBP", docId: "" },
  { id: "l8", entityId: "t-lemarchant", date: "2026-05-01", description: "Grant to Island Hospice", type: "Distribution", amount: -15000, currency: "GBP", docId: "t-lemarchant-1" },
];

export const ledgerKinds: NodeKind[] = ["Trust", "Company", "Foundation", "Partnership"];
export const ledgerEntities = [...graph.nodes.values()].filter((record) => ledgerKinds.includes(record.kind));

/** Never show entries without a valid, explicit entity selection. */
export function entriesForEntity(list: LedgerEntry[], entityId: string, validRecords = ledgerEntities) {
  if (!validRecords.some((record) => record.id === entityId)) return [];
  return list.filter((entry) => entry.entityId === entityId);
}

/** Running balance per entity + currency, in date order. */
export function withBalances(list: LedgerEntry[]) {
  const sorted = [...list].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  const bal = new Map<string, number>();
  return sorted.map((e) => {
    const k = e.entityId + "|" + e.currency;
    const b = Math.round(((bal.get(k) ?? 0) + e.amount) * 100) / 100;
    bal.set(k, b);
    return { ...e, balance: b };
  });
}

export function searchLedger<T extends LedgerEntry>(list: T[], q: string, records = entities, documentList = documents) {
  const s = q.trim().toLowerCase();
  if (!s) return list;
  return list.filter((e) => [e.description, e.type, e.currency, e.date, fmt(e.date), e.date.split("-").reverse().join("/"), String(e.amount), String(Math.abs(e.amount)), money(e.amount, e.currency),
    records.find((x) => x.id === e.entityId)?.name ?? "", documentList.find((d) => d.id === e.docId)?.name ?? ""]
    .some((v) => v.toLowerCase().includes(s)));
}

export const money = (n: number, c: string) => new Intl.NumberFormat("en-GB", { style: "currency", currency: c }).format(n);
