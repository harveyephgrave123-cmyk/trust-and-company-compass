import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { fmt } from "@/lib/entities";
import { cddDocs, subjects, missingFor, expiryState, cddAlerts, alertText, type CddAlert, type CddSubject, type ExpiryState, type ReviewStatus } from "@/lib/cdd";
import { useWorkspace } from "@/lib/workspace-query";
import { relevantEntities, relevantEntityIds } from "@/lib/relevance";

export const Route = createFileRoute("/_authenticated/cdd")({
  validateSearch: zodValidator(z.object({ view: fallback(z.string(), "all").default("all"), q: fallback(z.string(), "").default("") })),
  head: () => ({ meta: [
    { title: "Lighter — CDD: what needs attention" },
    { name: "description", content: "Missing, expired and expiring CDD documents and reviews due, for the people and entities that need action." },
    { property: "og:title", content: "Lighter — CDD: what needs attention" },
    { property: "og:description", content: "Only the CDD exceptions that need action." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Cdd,
});

const TODAY = "2026-11-27";
const CARDS = [
  ["missing", "Missing Documents", ["Missing", "Rejected"], "text-risk-high"],
  ["expired", "Expired Documents", ["Expired"], "text-risk-high"],
  ["expiring", "Expiring Documents", ["Expiring"], "text-risk-med"],
  ["review", "Reviews Due", ["Pending review"], "text-risk-med"],
] as const;
const dot: Record<CddAlert["kind"], string> = { Missing: "bg-risk-high", Rejected: "bg-risk-high", Expired: "bg-risk-high", Expiring: "bg-risk-med", "Pending review": "bg-risk-med" };
const expClass: Record<ExpiryState, string> = { Expired: "text-risk-high", Expiring: "text-risk-med", Valid: "text-risk-low", "No expiry": "text-muted-foreground" };
const revClass: Record<ReviewStatus, string> = { Approved: "text-risk-low", "Pending review": "text-risk-med", Rejected: "text-risk-high" };

function Cdd() {
  const { view, q } = Route.useSearch();
  const navigate = Route.useNavigate();
  const workspace = useWorkspace();
  const relevantIds = relevantEntityIds(workspace);
  const relevant = relevantEntities(workspace);
  const [showCompliant, setShowCompliant] = useState(false);
  const term = q.trim().toLowerCase();
  // Filter subjects to those relevant to the current user (entities they are responsible for, or individuals linked to those entities)
  const relevantSubjects = subjects.filter((s) => 
    relevantIds.has(s.id) || 
    relevant.some((e) => e.name === s.name || (e.beneficiaries ?? []).some(b => b.name === s.name) || (e.trustees ?? []).some(t => t.name === s.name) || (e.directors ?? []).some(d => d.name === s.name) || (e.ubos ?? []).some(u => u.name === s.name) || (e.settlor && e.settlor.name === s.name))
  );
  const all = cddAlerts(TODAY).filter((a) => relevantSubjects.some((s) => s.id === a.subject.id));
  const card = CARDS.find(([k]) => k === view);
  const alerts = all.filter((a) => (!card || (card[2] as readonly string[]).includes(a.kind)) && (!term || a.subject.name.toLowerCase().includes(term)));
  const flagged = relevantSubjects.filter((s) => alerts.some((a) => a.subject.id === s.id));
  const compliant = relevantSubjects.filter((s) => !all.some((a) => a.subject.id === s.id) && (!term || s.name.toLowerCase().includes(term)));
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-ink text-ink-foreground">
        <div className="mx-auto flex max-w-5xl flex-wrap items-baseline gap-6 px-5 py-5">
          <span className="font-display text-2xl">Lighter</span>
          <nav className="flex flex-wrap gap-4 text-sm">
            <Link to="/" search={{ q: "", id: "", tab: "overview" }} className="text-ink-foreground/70 hover:text-brass">Search</Link>
            <Link to="/dashboard" className="text-ink-foreground/70 hover:text-brass">Dashboard</Link>
            <Link to="/documents" search={{ q: "", cat: "", tag: "" }} className="text-ink-foreground/70 hover:text-brass">Documents</Link>
            <span className="text-brass">CDD</span>
            <Link to="/ledger" search={{ q: "", entity: "" }} className="text-ink-foreground/70 hover:text-brass">Ledger</Link>
          </nav>
          <span className="ml-auto text-xs text-ink-foreground/60">Today · {fmt(TODAY)}</span>
        </div>
      </header>
      <main className="mx-auto max-w-5xl space-y-6 px-5 py-8">
        <h1 className="font-display text-3xl">What needs attention?</h1>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {CARDS.map(([k, label, kinds, tone]) => {
            const n = all.filter((a) => (kinds as readonly string[]).includes(a.kind)).length;
            const active = view === k;
            return (
              <button key={k} onClick={() => navigate({ to: ".", search: (p) => ({ ...p, view: active ? "all" : k }) })}
                className={`rounded-lg border bg-card p-4 text-left transition-colors ${active ? "border-brass ring-1 ring-brass" : "border-border hover:border-brass/60"}`}>
                <p className="text-xs uppercase tracking-widest text-muted-foreground">{label}</p>
                <p className={`font-display text-3xl ${n ? tone : "text-muted-foreground"}`}>{n}</p>
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-muted-foreground">{flagged.length} {flagged.length === 1 ? "record needs" : "records need"} action{card ? ` · ${card[1]}` : ""}</p>
          {card && <button onClick={() => navigate({ to: ".", search: (p) => ({ ...p, view: "all" }) })} className="text-sm text-brass hover:underline">Clear filter</button>}
          <input value={q} onChange={(e) => navigate({ to: ".", search: (p) => ({ ...p, q: e.target.value }), replace: true })} placeholder="Filter by name…" className="ml-auto rounded-md border border-border bg-card px-3 py-1.5 text-sm outline-hidden focus:border-brass" />
        </div>
        {flagged.length === 0 ? (
          <p className="rounded-lg border border-border bg-card p-6 text-sm text-muted-foreground">Nothing needs attention here.</p>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border bg-card">
            {flagged.map((s) => (
              <SubjectRow key={s.id} s={s} items={alerts.filter((a) => a.subject.id === s.id)} />
            ))}
          </ul>
        )}
        {compliant.length > 0 && (
          <div>
            <button onClick={() => setShowCompliant((v) => !v)} className="text-sm text-muted-foreground hover:text-foreground">
              {showCompliant ? "Hide" : "Show"} {compliant.length} compliant {compliant.length === 1 ? "record" : "records"}
            </button>
            {showCompliant && (
              <ul className="mt-3 divide-y divide-border rounded-lg border border-border bg-card">
                {compliant.map((s) => <SubjectRow key={s.id} s={s} items={[]} />)}
              </ul>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

function SubjectRow({ s, items }: { s: CddSubject; items: CddAlert[] }) {
  const [open, setOpen] = useState(false);
  const docs = cddDocs.filter((d) => d.subjectId === s.id);
  const missing = missingFor(s);
  return (
    <li className="p-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <Link to="/" search={{ q: "", id: s.id, tab: "compliance" }} className="font-medium hover:text-brass">{s.name}</Link>
          <span className="ml-2 text-xs text-muted-foreground">{s.kind}</span>
          {items.length ? (
            <ul className="mt-1 space-y-0.5">
              {items.map((a) => (
                <li key={a.type + a.kind} className="flex items-center gap-2 text-sm"><span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot[a.kind]}`} />{alertText(a, TODAY)}</li>
              ))}
            </ul>
          ) : <p className="mt-1 text-sm text-risk-low">All documents in order</p>}
        </div>
        <button onClick={() => setOpen((v) => !v)} aria-expanded={open} className="shrink-0 rounded-md border border-border px-3 py-1 text-xs hover:border-brass">
          {open ? "Hide Complete File" : "View Complete File"}
        </button>
      </div>
      {open && (
        <table className="mt-3 w-full text-sm">
          <thead><tr className="text-left text-xs text-muted-foreground"><th className="py-1 font-normal">Document</th><th className="font-normal">Reference</th><th className="font-normal">Expiry</th><th className="font-normal">Review</th></tr></thead>
          <tbody className="divide-y divide-border">
            {docs.map((d) => { const e = expiryState(d, TODAY); return (
              <tr key={d.type + d.ref}>
                <td className="py-1.5">{d.type}</td>
                <td className="text-muted-foreground">{d.ref}</td>
                <td>{d.expiry ? fmt(d.expiry) : "—"} <span className={`text-xs ${expClass[e]}`}>{e}</span></td>
                <td><span className={`text-xs ${revClass[d.review]}`}>{d.review}</span> <span className="text-xs text-muted-foreground">{d.reviewer}</span></td>
              </tr>); })}
            {missing.filter((t) => !docs.some((d) => d.type === t)).map((t) => (
              <tr key={t}><td className="py-1.5">{t}</td><td colSpan={3} className="text-xs text-risk-high">Not on file</td></tr>
            ))}
          </tbody>
        </table>
      )}
    </li>
  );
}
