import { createFileRoute, Link } from "@tanstack/react-router";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { fmt } from "@/lib/entities";
import { documentsFor, filterDocs, keyDocuments, recentDocuments, RECENT_LIMIT, type Doc } from "@/lib/documents";
import { useWorkspace, workspaceQueryOptions } from "@/lib/workspace-query";

export const Route = createFileRoute("/_authenticated/documents")({
  loader: ({ context }) => context.queryClient.ensureQueryData(workspaceQueryOptions),
  validateSearch: zodValidator(z.object({
    q: fallback(z.string(), "").default(""),
    cat: fallback(z.string(), "").default(""),
    tag: fallback(z.string(), "").default(""),
    entity: fallback(z.string(), "").default(""),
  })),
  head: () => ({
    meta: [
      { title: "Lighter — Documents" },
      { name: "description", content: "Key documents and the five most recent, with search to find anything else." },
      { property: "og:title", content: "Lighter — Documents" },
      { property: "og:description", content: "Trust deeds, letters of wishes, reviews and board minutes at a glance." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Hub,
});

const SEARCH_LIMIT = 8;

function Row({ d }: { d: Doc }) {
  const { entities } = useWorkspace();
  const entityName = (id: string) => entities.find((entity) => entity.id === id)?.name ?? id;
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 px-4 py-3">
      <div className="min-w-0">
        <p className="truncate font-medium">{d.name}</p>
        <p className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-muted-foreground">
          {d.entityIds.map((id) => <Link key={id} to="/" search={{ q: "", id, tab: "overview" }} className="hover:text-brass">{entityName(id)}</Link>)}
        </p>
      </div>
      <span className="shrink-0 text-xs text-muted-foreground">{fmt(d.date)}</span>
    </li>
  );
}

function Hub() {
  const { q, entity } = Route.useSearch();
  const { entities } = useWorkspace();
  const documents = documentsFor(entities);
  const entityName = (id: string) => entities.find((item) => item.id === id)?.name ?? id;
  const navigate = Route.useNavigate();
  const term = q.trim();
  const hits = term ? filterDocs(term, "", "", documents, entities).filter((d) => !entity || d.entityIds.includes(entity)) : [];
  const owners = entities.filter((e) => e.documents.length);
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-ink text-ink-foreground">
        <div className="mx-auto flex max-w-4xl flex-wrap items-baseline gap-6 px-5 py-5">
          <span className="font-display text-2xl">Lighter</span>
          <nav className="flex flex-wrap gap-4 text-sm">
            <Link to="/" search={{ q: "", id: "", tab: "overview" }} className="text-ink-foreground/70 hover:text-brass">Search</Link>
            <Link to="/dashboard" className="text-ink-foreground/70 hover:text-brass">Dashboard</Link>
            <span className="text-brass">Documents</span>
            <Link to="/cdd" search={{ view: "all", q: "" }} className="text-ink-foreground/70 hover:text-brass">CDD</Link>
            <Link to="/ledger" search={{ q: "", entity: "" }} className="text-ink-foreground/70 hover:text-brass">Ledger</Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-4xl space-y-8 px-5 py-8">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          <input
            value={q}
            onChange={(e) => navigate({ to: ".", search: (p) => ({ ...p, q: e.target.value }), replace: true })}
            placeholder="Search for a document…"
            aria-label="Search documents"
            className="w-full rounded-full border border-border bg-card px-5 py-3 outline-hidden focus:border-brass"
          />
          <select
            value={entity}
            onChange={(e) => navigate({ to: ".", search: (p) => ({ ...p, entity: e.target.value }) })}
            aria-label="Entity"
            className="rounded-full border border-border bg-card px-4 py-3 text-sm outline-hidden focus:border-brass"
          >
            <option value="">All trusts & companies</option>
            {owners.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </div>

        {term ? (
          <section>
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              {hits.length ? `${hits.length} ${hits.length === 1 ? "match" : "matches"}` : "No matching documents"}
            </h2>
            {hits.length > 0 && <ul className="divide-y divide-border rounded-lg border border-border bg-card">{hits.slice(0, SEARCH_LIMIT).map((d) => <Row key={d.id} d={d} />)}</ul>}
            {hits.length > SEARCH_LIMIT && <p className="mt-2 text-xs text-muted-foreground">Showing the {SEARCH_LIMIT} newest. Refine your search to narrow it down.</p>}
          </section>
        ) : (
          <>
            <section>
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Key Documents</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {keyDocuments(entity, documents).map(({ label, doc }) => (
                  <div key={label} className="rounded-lg border border-border bg-card p-4">
                    <p className="text-xs uppercase tracking-widest text-brass">{label}</p>
                    {doc ? (
                      <>
                        <p className="mt-1 font-medium">{doc.name}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{fmt(doc.date)} · {doc.entityIds.map(entityName).join(", ")}</p>
                      </>
                    ) : <p className="mt-1 text-sm text-muted-foreground">None on file</p>}
                  </div>
                ))}
              </div>
            </section>
            <section>
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Recent Documents</h2>
              <ul className="divide-y divide-border rounded-lg border border-border bg-card">
                {recentDocuments(entity, documents).map((d) => <Row key={d.id} d={d} />)}
              </ul>
              <p className="mt-2 text-xs text-muted-foreground">The {RECENT_LIMIT} most recent. Use search to find anything older.</p>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
