import { createFileRoute, Link } from "@tanstack/react-router";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { fmt } from "@/lib/entities";
import { CDD_TYPES, REQUIRED, EXPIRING_DAYS, cddDocs, subjects, missingFor, expiryState, cddAlerts, type ExpiryState, type ReviewStatus } from "@/lib/cdd";

export const Route = createFileRoute("/cdd")({
  validateSearch: zodValidator(z.object({ view: fallback(z.string(), "all").default("all"), q: fallback(z.string(), "").default("") })),
  head: () => ({ meta: [
    { title: "Lighter — CDD documents" },
    { name: "description", content: "Customer due diligence documents, expiry dates, missing items and review status." },
    { property: "og:title", content: "Lighter — CDD documents" },
    { property: "og:description", content: "Customer due diligence documents, expiry dates, missing items and review status." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Cdd,
});

const TODAY = "2026-11-27";
const expClass: Record<ExpiryState, string> = { Expired: "bg-risk-high/15 text-risk-high", Expiring: "bg-risk-med/15 text-risk-med", Valid: "bg-risk-low/15 text-risk-low", "No expiry": "bg-muted text-muted-foreground" };
const revClass: Record<ReviewStatus, string> = { Approved: "bg-risk-low/15 text-risk-low", "Pending review": "bg-risk-med/15 text-risk-med", Rejected: "bg-risk-high/15 text-risk-high" };
const VIEWS = [["all", "All"], ["missing", "Missing"], ["expiring", "Expiring / expired"], ["review", "Awaiting review"]] as const;

function Cdd() {
  const { view, q } = Route.useSearch();
  const navigate = Route.useNavigate();
  const term = q.trim().toLowerCase();
  const alerts = cddAlerts(TODAY);
  const count = (k: string) => alerts.filter((a) => a.kind === k).length;
  const shown = subjects.filter((s) => !term || s.name.toLowerCase().includes(term));
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-ink text-ink-foreground">
        <div className="mx-auto flex max-w-7xl flex-wrap items-baseline gap-6 px-5 py-5">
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
      <main className="mx-auto max-w-7xl space-y-5 px-5 py-5">
        <div className="grid gap-3 sm:grid-cols-4">
          {([["Missing", "text-risk-high"], ["Expired", "text-risk-high"], ["Expiring", "text-risk-med"], ["Pending review", "text-risk-med"]] as const).map(([k, t]) => (
            <div key={k} className="rounded-lg border border-border bg-card p-4"><p className="text-xs uppercase tracking-widest text-muted-foreground">{k}</p><p className={`font-display text-3xl ${t}`}>{count(k)}</p></div>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {VIEWS.map(([v, l]) => (
            <button key={v} onClick={() => navigate({ to: ".", search: (p) => ({ ...p, view: v }) })} className={`rounded-full border px-3 py-1 text-sm ${view === v ? "border-brass bg-brass/15 text-foreground" : "border-border text-muted-foreground hover:text-foreground"}`}>{l}</button>
          ))}
          <input value={q} onChange={(e) => navigate({ to: ".", search: (p) => ({ ...p, q: e.target.value }), replace: true })} placeholder="Filter by name…" className="ml-auto rounded-md border border-border bg-card px-3 py-1.5 text-sm outline-hidden focus:border-brass" />
        </div>
        <p className="text-xs text-muted-foreground">"Expiring" means expiring within {EXPIRING_DAYS} days. Rejected documents count as missing.</p>
        {shown.map((s) => {
          const docs = cddDocs.filter((d) => d.subjectId === s.id).filter((d) =>
            view === "expiring" ? ["Expired", "Expiring"].includes(expiryState(d, TODAY)) : view === "review" ? d.review !== "Approved" : view === "missing" ? false : true);
          const missing = view === "all" || view === "missing" ? missingFor(s) : [];
          if (view !== "all" && !docs.length && !missing.length) return null;
          return (
            <section key={s.id} className="rounded-lg border border-border bg-card p-4">
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                <Link to="/" search={{ q: "", id: s.id, tab: "compliance" }} className="font-medium text-foreground hover:text-brass">{s.name}</Link>
                <span className="text-xs text-muted-foreground">{s.kind} · requires {REQUIRED[s.kind].length} document types</span>
              </div>
              <table className="w-full text-sm">
                <thead><tr className="text-left text-xs text-muted-foreground"><th className="py-1 font-normal">Document type</th><th className="font-normal">Reference</th><th className="font-normal">Expiry date</th><th className="font-normal">Review status</th></tr></thead>
                <tbody className="divide-y divide-border">
                  {docs.map((d) => { const e = expiryState(d, TODAY); return (
                    <tr key={d.type + d.ref}>
                      <td className="py-2">{d.type}</td>
                      <td className="text-muted-foreground">{d.ref}</td>
                      <td>{d.expiry ? fmt(d.expiry) : "—"} <span className={`ml-1 rounded px-1.5 py-0.5 text-[10px] font-semibold ${expClass[e]}`}>{e}</span></td>
                      <td><span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${revClass[d.review]}`}>{d.review}</span> <span className="text-xs text-muted-foreground">{d.reviewer}</span></td>
                    </tr>); })}
                  {missing.map((t) => (
                    <tr key={t} className="bg-risk-high/5"><td className="py-2">{t}</td><td colSpan={3}><span className="rounded bg-risk-high/15 px-1.5 py-0.5 text-[10px] font-semibold text-risk-high">Missing</span></td></tr>
                  ))}
                </tbody>
              </table>
            </section>
          );
        })}
        <p className="text-xs text-muted-foreground">Document types: {CDD_TYPES.join(" · ")}</p>
      </main>
    </div>
  );
}
