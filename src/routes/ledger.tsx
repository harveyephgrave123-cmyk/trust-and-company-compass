import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { useEffect, useState } from "react";
import { fmt } from "@/lib/entities";
import { documents } from "@/lib/documents";
import { seedEntries, ledgerEntities, entryTypes, currencies, withBalances, searchLedger, money, type LedgerEntry, type EntryType } from "@/lib/ledger";

export const Route = createFileRoute("/ledger")({
  validateSearch: zodValidator(z.object({ q: fallback(z.string(), "").default(""), entity: fallback(z.string(), "").default("") })),
  head: () => ({
    meta: [
      { title: "Lighter — Ledger" },
      { name: "description", content: "Record ledger entries for trusts and companies with running balances." },
      { property: "og:title", content: "Lighter — Ledger" },
      { property: "og:description", content: "Trust and company ledgers with running balances, linked documents and search." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Ledger,
});

const KEY = "lighter-ledger";
const today = new Date().toISOString().slice(0, 10);
const blank = { date: today, description: "", type: "Receipt" as EntryType, amount: "", currency: "GBP", docId: "" };
const inputCls = "w-full rounded border border-border bg-background px-2 py-1.5 text-sm outline-none focus:border-brass";

function Ledger() {
  const { q, entity } = Route.useSearch();
  const navigate = useNavigate({ from: "/ledger" });
  const [entries, setEntries] = useState<LedgerEntry[]>(seedEntries);
  const [form, setForm] = useState(blank);
  useEffect(() => { const s = localStorage.getItem(KEY); if (s) setEntries(JSON.parse(s)); }, []);
  const save = (next: LedgerEntry[]) => { setEntries(next); localStorage.setItem(KEY, JSON.stringify(next)); };

  const target = entity || ledgerEntities[0]!.id;
  const scoped = withBalances(entries).filter((e) => !entity || e.entityId === entity);
  const rows = searchLedger(scoped, q).reverse();
  const totals = new Map<string, number>();
  scoped.forEach((e) => totals.set(e.currency, (totals.get(e.currency) ?? 0) + e.amount));
  const outTypes: EntryType[] = ["Payment", "Fee", "Distribution"];

  const add = (ev: React.FormEvent) => {
    ev.preventDefault();
    const n = Math.abs(Number(form.amount));
    if (!form.description.trim() || !n) return;
    save([...entries, { id: crypto.randomUUID(), entityId: target, date: form.date, description: form.description.trim(), type: form.type, amount: outTypes.includes(form.type) ? -n : n, currency: form.currency, docId: form.docId }]);
    setForm({ ...blank, date: form.date, currency: form.currency });
  };
  const name = (id: string) => ledgerEntities.find((e) => e.id === id)?.name ?? id;
  const docsFor = documents.filter((d) => d.entityIds.includes(target));

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-ink text-ink-foreground">
        <div className="mx-auto max-w-7xl px-5 py-5">
          <div className="flex items-baseline gap-6">
            <span className="font-display text-2xl">Lighter</span>
            <nav className="flex gap-4 text-sm">
              <Link to="/" search={{ q: "", id: "" }} className="text-ink-foreground/70 hover:text-brass">Search</Link>
              <Link to="/dashboard" className="text-ink-foreground/70 hover:text-brass">Dashboard</Link>
              <Link to="/documents" search={{ q: "", cat: "", tag: "" }} className="text-ink-foreground/70 hover:text-brass">Documents</Link>
              <span className="text-brass">Ledger</span>
            </nav>
          </div>
          <input value={q} onChange={(e) => navigate({ search: (p) => ({ ...p, q: e.target.value }), replace: true })} placeholder="Search entries, types, amounts, documents…"
            className="mt-4 w-full rounded-lg border border-ink-foreground/15 bg-ink-foreground/10 px-4 py-3 text-ink-foreground placeholder:text-ink-foreground/50 outline-none focus:border-brass" />
        </div>
      </header>
      <main className="mx-auto grid max-w-7xl gap-5 px-5 py-5 lg:grid-cols-[240px_1fr]">
        <aside>
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Trusts & companies</h2>
          <ul className="space-y-1 text-sm">
            {[{ id: "", name: "All ledgers" }, ...ledgerEntities].map((e) => (
              <li key={e.id}><button onClick={() => navigate({ search: (p) => ({ ...p, entity: e.id }) })} className={`w-full rounded px-2 py-1 text-left ${entity === e.id ? "bg-card font-medium text-brass" : "hover:bg-card"}`}>{e.name}</button></li>
            ))}
          </ul>
        </aside>
        <section className="space-y-4">
          <div className="flex flex-wrap gap-3">
            {[...totals].map(([c, t]) => (
              <div key={c} className="rounded-lg border border-border bg-card px-4 py-3">
                <p className="text-xs uppercase tracking-widest text-muted-foreground">Balance {c}</p>
                <p className={`font-display text-2xl ${t < 0 ? "text-risk-high" : "text-foreground"}`}>{money(t, c)}</p>
              </div>
            ))}
          </div>
          <form onSubmit={add} className="rounded-lg border border-border bg-card p-4">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">New entry · {name(target)}</h3>
            <div className="grid gap-2 md:grid-cols-[130px_1fr_130px_110px_90px]">
              <input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={inputCls} />
              <input required placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inputCls} />
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as EntryType })} className={inputCls}>{entryTypes.map((t) => <option key={t}>{t}</option>)}</select>
              <input required type="number" step="0.01" min="0" placeholder="Amount" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className={inputCls} />
              <select value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} className={inputCls}>{currencies.map((c) => <option key={c}>{c}</option>)}</select>
            </div>
            <div className="mt-2 flex gap-2">
              <select value={form.docId} onChange={(e) => setForm({ ...form, docId: e.target.value })} className={inputCls}>
                <option value="">No linked document</option>
                {docsFor.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
              <button className="shrink-0 rounded bg-brass px-4 py-1.5 text-sm font-medium text-ink">Add entry</button>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Payments, fees and distributions are recorded as money out.{!entity && " Pick a trust or company on the left to record against it."}</p>
          </form>
          <div className="overflow-x-auto rounded-lg border border-border bg-card">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-widest text-muted-foreground">
                <tr className="border-b border-border">{["Date", "Description", "Type", "Document", "Amount", "Balance"].map((h) => <th key={h} className={`px-3 py-2 ${h === "Amount" || h === "Balance" ? "text-right" : ""}`}>{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((r) => {
                  const doc = documents.find((d) => d.id === r.docId);
                  return (
                    <tr key={r.id}>
                      <td className="whitespace-nowrap px-3 py-2 text-muted-foreground">{fmt(r.date)}</td>
                      <td className="px-3 py-2">{r.description}{!entity && <span className="block text-xs text-muted-foreground">{name(r.entityId)}</span>}</td>
                      <td className="px-3 py-2">{r.type}</td>
                      <td className="px-3 py-2 text-xs">{doc ? <Link to="/documents" search={{ q: doc.name, cat: "", tag: "" }} className="text-brass hover:underline">{doc.name}</Link> : "—"}</td>
                      <td className={`whitespace-nowrap px-3 py-2 text-right ${r.amount < 0 ? "text-risk-high" : "text-risk-low"}`}>{money(r.amount, r.currency)}</td>
                      <td className="whitespace-nowrap px-3 py-2 text-right font-medium">{money(r.balance, r.currency)}</td>
                    </tr>
                  );
                })}
                {rows.length === 0 && <tr><td colSpan={6} className="px-3 py-6 text-center text-muted-foreground">No matching entries.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
