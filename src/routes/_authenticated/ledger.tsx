import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { useEffect, useState } from "react";
import { Plus, Search, BookOpen, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectGroup, SelectLabel, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { fmt } from "@/lib/entities";
import { documentsFor } from "@/lib/documents";
import { useWorkspace, workspaceQueryOptions } from "@/lib/workspace-query";
import { seedEntries, ledgerKinds, entriesForEntity, entryTypes, currencies, withBalances, searchLedger, money, type LedgerEntry, type EntryType } from "@/lib/ledger";

export const Route = createFileRoute("/_authenticated/ledger")({
  loader: ({ context }) => context.queryClient.ensureQueryData(workspaceQueryOptions),
  validateSearch: zodValidator(z.object({ q: fallback(z.string(), "").default(""), entity: fallback(z.string(), "").default("") })),
  head: () => ({ meta: [
    { title: "Lighter — Ledger" },
    { name: "description", content: "Focused transaction histories for trusts, companies, foundations and partnerships, with searchable entries and linked documents." },
    { property: "og:title", content: "Lighter — Ledger" },
    { property: "og:description", content: "Review one entity's transactions at a time, with searchable entries and linked documents." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Ledger,
});

const KEY = "lighter-ledger";
const emptyForm = () => ({ date: new Date().toISOString().slice(0, 10), description: "", type: "Receipt" as EntryType, amount: "", currency: "GBP", docId: "" });
const selectClass = "h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus:ring-1 focus:ring-ring";

function Ledger() {
  const { q, entity } = Route.useSearch();
  const workspace = useWorkspace();
  const availableEntities = workspace.nodes.filter((record) => ledgerKinds.includes(record.kind));
  const documents = documentsFor(workspace.entities);
  const navigate = useNavigate({ from: "/ledger" });
  const [entries, setEntries] = useState<LedgerEntry[]>(seedEntries);
  const [form, setForm] = useState(emptyForm);
  const [adding, setAdding] = useState(false);
  const [showBalances, setShowBalances] = useState(false);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) setEntries(parsed as LedgerEntry[]);
      }
    } catch { /* Keep existing sample entries when browser storage is unavailable. */ }
  }, []);

  const selected = availableEntities.find((record) => record.id === entity);
  const scoped = withBalances(entriesForEntity(entries, entity, availableEntities));
  const rows = [...searchLedger(scoped, q, workspace.entities, documents)].reverse();
  const docsFor = documents.filter((document) => document.entityIds.includes(entity));
  const chooseEntity = (value: string) => {
    setAdding(false);
    setForm(emptyForm());
    setShowBalances(false);
    void navigate({ search: { entity: value === "none" ? "" : value, q: "" } });
  };
  const add = (event: React.FormEvent) => {
    event.preventDefault();
    const amount = Math.abs(Number(form.amount));
    if (!selected || !form.date || !form.description.trim() || !Number.isFinite(amount) || amount <= 0) return;
    const out = ["Payment", "Fee", "Distribution"].includes(form.type);
    const next = [...entries, { id: crypto.randomUUID(), entityId: selected.id, date: form.date, description: form.description.trim(), type: form.type, amount: out ? -amount : amount, currency: form.currency, docId: form.docId }];
    localStorage.setItem(KEY, JSON.stringify(next));
    setEntries(next);
    setForm(emptyForm());
    setAdding(false);
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-ink text-ink-foreground">
        <div className="mx-auto flex max-w-7xl flex-wrap items-baseline gap-x-6 gap-y-3 px-5 py-5">
          <span className="font-display text-2xl">Lighter</span>
          <nav className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
            <Link to="/" search={{ q: "", id: "", tab: "overview" }} className="text-ink-foreground/70 hover:text-brass">Search</Link>
            <Link to="/dashboard" className="text-ink-foreground/70 hover:text-brass">Dashboard</Link>
            <Link to="/documents" search={{ q: "", cat: "", tag: "" }} className="text-ink-foreground/70 hover:text-brass">Documents</Link>
            <span className="text-brass">Ledger</span>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-8">
        <div className="flex flex-wrap items-center justify-between gap-5 border-b border-border pb-6">
          <h1 className="font-display text-3xl">Ledger</h1>
          <div className="w-full sm:w-96">
            <Select value={selected?.id ?? "none"} onValueChange={chooseEntity}>
              <SelectTrigger aria-label="Select entity" className="bg-card"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Select an entity</SelectItem>
                {ledgerKinds.map((kind) => <SelectGroup key={kind}>
                  <SelectLabel>{kind}</SelectLabel>
                  {availableEntities.filter((record) => record.kind === kind).map((record) => <SelectItem key={record.id} value={record.id}>{record.name}</SelectItem>)}
                </SelectGroup>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        {!selected ? <div className="flex min-h-80 flex-col items-center justify-center gap-4 text-muted-foreground">
          <BookOpen aria-hidden className="h-8 w-8" strokeWidth={1.25} />
          <p className="text-sm">No entity selected</p>
        </div> : <>
          <div className="flex flex-wrap items-start justify-between gap-4 pt-7 pb-5">
            <div className="min-w-0 flex-1"><h2 className="break-words font-display text-2xl">{selected.name}</h2><p className="mt-1 text-xs text-muted-foreground">{selected.kind} · Transaction history</p></div>
            <Button onClick={() => setAdding(true)}><Plus aria-hidden />Add entry</Button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5">
            <div className="relative w-full sm:max-w-md">
              <Search aria-hidden className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input aria-label="Search ledger" placeholder="Search transactions…" value={q} onChange={(event) => void navigate({ search: { entity, q: event.target.value }, replace: true })} className="bg-card pl-9 pr-10" />
              {q && <Button variant="ghost" size="icon" aria-label="Clear ledger search" onClick={() => void navigate({ search: { entity, q: "" }, replace: true })} className="absolute right-0 top-0"><X aria-hidden /></Button>}
            </div>
            <label className="flex items-center gap-2 text-xs text-muted-foreground"><input type="checkbox" checked={showBalances} onChange={(event) => setShowBalances(event.target.checked)} className="accent-primary" />Running balance</label>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full table-fixed text-sm">
              <thead className="border-y border-border text-xs text-muted-foreground">
                <tr><th className="w-24 py-3 pr-3 text-left font-normal sm:w-32">Date</th><th className="py-3 pr-3 text-left font-normal">Transaction</th><th className="w-28 py-3 text-right font-normal sm:w-40">Amount</th>{showBalances && <th className="w-32 py-3 pl-4 text-right font-normal">Balance</th>}</tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((row) => {
                  const document = documents.find((item) => item.id === row.docId);
                  return <tr key={row.id}>
                    <td className="py-5 pr-3 align-top text-xs text-muted-foreground sm:text-sm">{fmt(row.date)}</td>
                    <td className="py-5 pr-3 align-top"><p className="break-words">{row.description}</p><p className="mt-1 text-xs text-muted-foreground">{row.type}</p>{document && <Link to="/documents" search={{ q: document.name, cat: "", tag: "" }} className="mt-1 block break-words text-xs text-brass hover:underline">{document.name}</Link>}</td>
                    <td className="py-5 text-right align-top tabular-nums"><span className={`break-words font-medium ${row.amount < 0 ? "text-foreground" : "text-risk-low"}`}>{row.amount > 0 ? "+" : ""}{money(row.amount, row.currency)}</span><span className="mt-1 block text-xs text-muted-foreground">{row.currency}</span></td>
                    {showBalances && <td className="py-5 pl-4 text-right align-top tabular-nums"><span className="break-words">{money(row.balance, row.currency)}</span><span className="mt-1 block text-xs text-muted-foreground">{row.currency}</span></td>}
                  </tr>;
                })}
                {!rows.length && <tr><td colSpan={showBalances ? 4 : 3} className="py-16 text-center text-muted-foreground">{q ? "No matching transactions." : "No transactions recorded."}</td></tr>}
              </tbody>
            </table>
          </div>
          <Dialog open={adding} onOpenChange={setAdding}>
            <DialogContent className="max-h-[90dvh] overflow-y-auto">
              <DialogHeader><DialogTitle>Add ledger entry</DialogTitle><DialogDescription>{selected.name}</DialogDescription></DialogHeader>
              <form onSubmit={add} className="space-y-4">
                <label className="block space-y-1.5 text-sm"><span>Description</span><Input required value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
                <div className="grid grid-cols-2 gap-4">
                  <label className="block space-y-1.5 text-sm"><span>Date</span><Input type="date" required value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></label>
                  <label className="block space-y-1.5 text-sm"><span>Transaction Type</span><select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value as EntryType })} className={selectClass}>{entryTypes.map((type) => <option key={type}>{type}</option>)}</select></label>
                  <label className="block space-y-1.5 text-sm"><span>Amount</span><Input required type="number" step="0.01" min="0.01" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} /></label>
                  <label className="block space-y-1.5 text-sm"><span>Currency</span><select value={form.currency} onChange={(event) => setForm({ ...form, currency: event.target.value })} className={selectClass}>{currencies.map((currency) => <option key={currency}>{currency}</option>)}</select></label>
                </div>
                <label className="block space-y-1.5 text-sm"><span>Linked Document</span><select value={form.docId} onChange={(event) => setForm({ ...form, docId: event.target.value })} className={selectClass}><option value="">No linked document</option>{docsFor.map((document) => <option key={document.id} value={document.id}>{document.name}</option>)}</select></label>
                <div className="flex justify-end gap-2 pt-2"><Button type="button" variant="ghost" onClick={() => setAdding(false)}>Cancel</Button><Button type="submit"><Plus aria-hidden />Add entry</Button></div>
              </form>
            </DialogContent>
          </Dialog>
        </>}
      </main>
    </div>
  );
}
