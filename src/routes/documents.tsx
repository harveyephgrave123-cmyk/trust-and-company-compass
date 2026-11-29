import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { entities, fmt } from "@/lib/entities";
import { categories, documents, filterDocs, tags } from "@/lib/documents";

export const Route = createFileRoute("/documents")({
  validateSearch: zodValidator(z.object({
    q: fallback(z.string(), "").default(""),
    cat: fallback(z.string(), "").default(""),
    tag: fallback(z.string(), "").default(""),
  })),
  head: () => ({
    meta: [
      { title: "Lighter — Document hub" },
      { name: "description", content: "Search, categorise and tag documents linked to trusts and companies." },
      { property: "og:title", content: "Lighter — Document hub" },
      { property: "og:description", content: "Every document in one place, filtered by category, tag and entity." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Hub,
});

const chip = (on: boolean) => `rounded-full border px-2.5 py-1 text-xs transition-colors ${on ? "border-brass bg-brass/15 text-brass" : "border-border bg-card text-muted-foreground hover:text-foreground"}`;

function Hub() {
  const { q, cat, tag } = Route.useSearch();
  const navigate = useNavigate({ from: "/documents" });
  const list = filterDocs(q, cat, tag);
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-ink text-ink-foreground">
        <div className="mx-auto max-w-7xl px-5 py-5">
          <div className="flex items-baseline gap-6">
            <span className="font-display text-2xl">Lighter</span>
            <nav className="flex gap-4 text-sm">
              <Link to="/" search={{ q: "", id: "" }} className="text-ink-foreground/70 hover:text-brass">Search</Link>
              <Link to="/dashboard" className="text-ink-foreground/70 hover:text-brass">Dashboard</Link>
              <span className="text-brass">Documents</span>
            <Link to="/cdd" search={{ view: "all", q: "" }} className="text-ink-foreground/70 hover:text-brass">CDD</Link><Link to="/ledger" search={{ q: "", entity: "" }} className="text-ink-foreground/70 hover:text-brass">Ledger</Link>
            </nav>
          </div>
          <input
            value={q}
            onChange={(e) => navigate({ search: (p) => ({ ...p, q: e.target.value }), replace: true })}
            placeholder="Search documents, tags, entities…"
            className="mt-4 w-full rounded-lg border border-ink-foreground/15 bg-ink-foreground/10 px-4 py-3 text-ink-foreground placeholder:text-ink-foreground/50 outline-none focus:border-brass"
          />
        </div>
      </header>
      <main className="mx-auto grid max-w-7xl gap-5 px-5 py-5 lg:grid-cols-[240px_1fr]">
        <aside className="space-y-5">
          <div>
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Categories</h2>
            <ul className="space-y-1 text-sm">
              {["", ...categories].map((c) => (
                <li key={c}>
                  <button onClick={() => navigate({ search: (p) => ({ ...p, cat: c }) })} className={`flex w-full justify-between rounded px-2 py-1 text-left ${cat === c ? "bg-card font-medium text-brass" : "hover:bg-card"}`}>
                    <span>{c || "All documents"}</span>
                    <span className="text-xs text-muted-foreground">{c ? documents.filter((d) => d.category === c).length : documents.length}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Tags</h2>
            <div className="flex flex-wrap gap-1.5">
              {tags.map((t) => <button key={t} onClick={() => navigate({ search: (p) => ({ ...p, tag: tag === t ? "" : t }) })} className={chip(tag === t)}>#{t}</button>)}
            </div>
          </div>
        </aside>
        <section className="rounded-lg border border-border bg-card">
          <p className="border-b border-border px-4 py-3 text-xs uppercase tracking-widest text-muted-foreground">{list.length} documents</p>
          {list.length === 0 && <p className="p-4 text-sm text-muted-foreground">No matching documents.</p>}
          <ul className="divide-y divide-border">
            {list.map((d) => (
              <li key={d.id} className="px-4 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-foreground">{d.name}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{d.category} · {fmt(d.date)}</p>
                  </div>
                  <div className="flex flex-wrap justify-end gap-1">
                    {d.tags.map((t) => <button key={t} onClick={() => navigate({ search: (p) => ({ ...p, tag: t }) })} className={chip(tag === t)}>#{t}</button>)}
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap gap-2 text-xs">
                  {d.entityIds.map((id) => (
                    <Link key={id} to="/" search={{ q: "", id }} className="rounded bg-muted px-2 py-0.5 text-foreground hover:text-brass">
                      → {entities.find((e) => e.id === id)?.name}
                    </Link>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
