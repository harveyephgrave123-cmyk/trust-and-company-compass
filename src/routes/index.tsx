import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { graph, relationshipsFor, searchNodes, type RecordNode } from "@/lib/relationships";
import { complianceFor, nextReview, frequencyLabel, type Check } from "@/lib/compliance";
import { searchEntities, entities, fmt, type Entity, type Party, type Risk } from "@/lib/entities";

export const Route = createFileRoute("/")({
  validateSearch: zodValidator(z.object({
    q: fallback(z.string(), "").default(""),
    id: fallback(z.string(), "").default(""),
    tab: fallback(z.enum(["overview", "compliance"]), "overview").default("overview"),
  })),
  head: () => ({
    meta: [
      { title: "Lighter — Fiduciary search" },
      { name: "description", content: "Find any trust or company and see its full summary in one click." },
      { property: "og:title", content: "Lighter — Fiduciary search" },
      { property: "og:description", content: "Universal search for trusts and companies with complete entity summaries." },
    ],
  }),
  component: Index,
});

const riskClass: Record<Risk, string> = {
  Low: "bg-risk-low/15 text-risk-low",
  Medium: "bg-risk-med/15 text-risk-med",
  High: "bg-risk-high/15 text-risk-high",
};

function Index() {
  const { q, id, tab } = Route.useSearch();
  const navigate = useNavigate({ from: "/" });
  const results = searchEntities(q);
  const others = searchNodes(q);
  const term = q.trim().toLowerCase();
  const nameHit = (n: string) => term && n.toLowerCase().includes(term);
  const bestId = id || (results.find((e) => nameHit(e.name))?.id ?? others.find((n) => nameHit(n.name))?.id ?? results[0]?.id ?? others[0]?.id ?? "");
  const node = graph.nodes.get(bestId);
  const selected = entities.find((e) => e.id === bestId);
  const open = (nid: string) => navigate({ search: (p) => ({ ...p, id: nid, tab: "overview" as const }) });
  const setTab = (t: "overview" | "compliance") => navigate({ search: (p) => ({ ...p, tab: t }) });

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-ink text-ink-foreground">
        <div className="mx-auto max-w-7xl px-5 py-5">
          <div className="flex items-baseline gap-3">
            <span className="font-display text-2xl">Lighter</span>
            <span className="text-xs uppercase tracking-[0.2em] text-ink-foreground/60">Fiduciary</span>
            <nav className="ml-auto flex gap-4 text-sm"><span className="text-brass">Search</span><Link to="/dashboard" className="text-ink-foreground/70 hover:text-brass">Dashboard</Link><Link to="/documents" search={{ q: "", cat: "", tag: "" }} className="text-ink-foreground/70 hover:text-brass">Documents</Link><Link to="/cdd" search={{ view: "all", q: "" }} className="text-ink-foreground/70 hover:text-brass">CDD</Link><Link to="/ledger" search={{ q: "", entity: "" }} className="text-ink-foreground/70 hover:text-brass">Ledger</Link></nav>
          </div>
          <input
            autoFocus
            value={q}
            onChange={(e) => navigate({ search: (p) => ({ ...p, q: e.target.value, id: "" }), replace: true })}
            placeholder="Search trusts, companies, people, references…"
            className="mt-4 w-full rounded-lg border border-ink-foreground/15 bg-ink-foreground/10 px-4 py-3 text-base text-ink-foreground placeholder:text-ink-foreground/50 outline-none focus:border-brass"
          />
          <div className="mt-3 flex gap-4 text-xs text-ink-foreground/70">
            <span>{entities.filter((e) => e.type === "Trust").length} trusts</span>
            <span>{entities.filter((e) => e.type === "Company").length} companies</span>
            <span>{entities.reduce((n, e) => n + e.actions.length, 0)} open actions</span>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-5 px-5 py-5 lg:grid-cols-[320px_1fr]">
        <aside className="space-y-2">
          <p className="text-xs uppercase tracking-widest text-muted-foreground">{results.length} results</p>
          {results.map((e) => (
            <button
              key={e.id}
              onClick={() => navigate({ search: (p) => ({ ...p, id: e.id }) })}
              className={`w-full rounded-lg border p-3 text-left transition-colors ${bestId === e.id ? "border-brass bg-card shadow-sm" : "border-border bg-card/60 hover:bg-card"}`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-medium text-foreground">{e.name}</span>
                <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${riskClass[e.risk]}`}>{e.risk}</span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{e.type} · {e.ref} · {e.jurisdiction}</p>
            </button>
          ))}
          {others.length > 0 && <p className="pt-3 text-xs uppercase tracking-widest text-muted-foreground">People & other records</p>}
          {others.map((n) => (
            <button key={n.id} onClick={() => open(n.id)} className={`w-full rounded-lg border p-3 text-left transition-colors ${bestId === n.id ? "border-brass bg-card shadow-sm" : "border-border bg-card/60 hover:bg-card"}`}>
              <span className="font-medium text-foreground">{n.name}</span>
              <p className="mt-1 text-xs text-muted-foreground">{n.kind} · {n.ref}</p>
            </button>
          ))}
          {results.length === 0 && others.length === 0 && <p className="text-sm text-muted-foreground">No matching entities.</p>}
        </aside>
        {node ? (
          <div className="space-y-3">
            <div role="tablist" className="flex gap-1 border-b border-border">
              {(["overview", "compliance"] as const).map((t) => (
                <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`-mb-px border-b-2 px-4 py-2 text-sm capitalize ${tab === t ? "border-brass text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}>{t}</button>
              ))}
            </div>
            {tab === "compliance" ? <ComplianceTab id={node.id} name={node.name} kind={node.kind} /> : selected ? <Summary e={selected} open={open} onCompliance={() => setTab("compliance")} /> : <NodeSummary n={node} open={open} onCompliance={() => setTab("compliance")} />}
          </div>
        ) : null}
      </main>
    </div>
  );
}

function Card({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-lg border border-border bg-card p-4 ${className}`}>
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">{title}</h3>
      {children}
    </section>
  );
}

function People({ list }: { list?: Party[] | undefined }) {
  if (!list?.length) return <p className="text-sm text-muted-foreground">None recorded</p>;
  return (
    <ul className="space-y-2">
      {list.map((p) => (
        <li key={p.name + p.role} className="text-sm">
          <span className="font-medium text-foreground">{p.name}</span>
          <span className="block text-xs text-muted-foreground">{p.role}{p.detail ? ` · ${p.detail}` : ""}</span>
        </li>
      ))}
    </ul>
  );
}

function Relationships({ id, open }: { id: string; open: (id: string) => void }) {
  const rels = relationshipsFor(id);
  return (
    <Card title={`Relationships (${rels.length})`}>
      {rels.length === 0 ? <p className="text-sm text-muted-foreground">None recorded</p> : (
        <ul className="divide-y divide-border">
          {rels.map((r, i) => (
            <li key={i}>
              <button onClick={() => open(r.other.id)} className="flex w-full items-center justify-between gap-3 py-2 text-left text-sm hover:text-brass">
                <span>
                  <span className="font-medium">{r.other.name}</span>
                  <span className="block text-xs text-muted-foreground">{r.outgoing ? r.role : `Has ${r.role.toLowerCase()} here`}{r.detail ? ` · ${r.detail}` : ""}</span>
                </span>
                <span className="shrink-0 rounded bg-brass/15 px-1.5 py-0.5 text-[10px] font-semibold text-brass">{r.other.kind}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function LinkedOverview({ id, open }: { id: string; open: (id: string) => void }) {
  const linked = relationshipsFor(id).map((r) => entities.find((e) => e.id === r.other.id)).filter((e): e is Entity => !!e);
  const uniq = [...new Map(linked.map((e) => [e.id, e])).values()];
  if (!uniq.length) return null;
  const actions = uniq.flatMap((e) => e.actions.map((a) => ({ ...a, on: e.name })));
  const reviews = uniq.flatMap((e) => e.reviews.map((r) => ({ ...r, on: e.name }))).sort((a, b) => a.due.localeCompare(b.due));
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <Card title="Linked records">
        <ul className="space-y-2 text-sm">
          {uniq.map((e) => (
            <li key={e.id}><button onClick={() => open(e.id)} className="flex w-full justify-between gap-2 text-left hover:text-brass"><span>{e.name}</span><span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${riskClass[e.risk]}`}>{e.risk}</span></button></li>
          ))}
        </ul>
      </Card>
      <Card title="Outstanding actions">
        <ul className="space-y-2 text-sm">{actions.map((a) => <li key={a.on + a.title}>{a.title}<span className="block text-xs text-muted-foreground">{a.on} · due {fmt(a.due)}</span></li>)}</ul>
      </Card>
      <Card title="Upcoming reviews">
        <ul className="space-y-2 text-sm">{reviews.map((r) => <li key={r.on + r.label}>{r.label}<span className="block text-xs text-brass">{r.on} · {fmt(r.due)}</span></li>)}</ul>
      </Card>
    </div>
  );
}

const checkClass: Record<Check, string> = {
  Clear: "bg-risk-low/15 text-risk-low", Verified: "bg-risk-low/15 text-risk-low",
  Pending: "bg-risk-med/15 text-risk-med", Outstanding: "bg-risk-high/15 text-risk-high", Match: "bg-risk-high/15 text-risk-high",
};
const TODAY = "2026-11-27";

function ComplianceSummary({ id, onOpen }: { id: string; onOpen: () => void }) {
  const c = complianceFor(id);
  const next = nextReview(c);
  return (
    <section className="rounded-lg border border-border bg-card p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Compliance profile</h3>
        <button onClick={onOpen} className="text-xs text-brass hover:underline">Full compliance tab →</button>
      </div>
      <div className="grid gap-3 text-sm sm:grid-cols-3 lg:grid-cols-6">
        <div><p className="text-xs text-muted-foreground">Risk</p><span className={`rounded px-1.5 py-0.5 text-xs font-semibold ${riskClass[c.riskRating]}`}>{c.riskRating} · {c.riskScore}</span></div>
        <div><p className="text-xs text-muted-foreground">PEP</p><p>{c.pep}</p></div>
        <div><p className="text-xs text-muted-foreground">Sanctions</p><span className={`rounded px-1.5 py-0.5 text-xs font-semibold ${checkClass[c.sanctions]}`}>{c.sanctions}</span></div>
        <div><p className="text-xs text-muted-foreground">Source of wealth / funds</p><span className={`rounded px-1.5 py-0.5 text-xs font-semibold ${checkClass[c.sourceOfWealth]}`}>{c.sourceOfWealth}</span> <span className={`rounded px-1.5 py-0.5 text-xs font-semibold ${checkClass[c.sourceOfFunds]}`}>{c.sourceOfFunds}</span></div>
        <div><p className="text-xs text-muted-foreground">Next review</p><p className={next < TODAY ? "font-medium text-risk-high" : "text-brass"}>{fmt(next)}{next < TODAY ? " · overdue" : ""}</p></div>
        <div><p className="text-xs text-muted-foreground">Officer</p><p>{c.officer}</p></div>
      </div>
    </section>
  );
}

function ComplianceTab({ id, name, kind }: { id: string; name: string; kind: string }) {
  const c = complianceFor(id);
  const next = nextReview(c);
  const rows: [string, React.ReactNode][] = [
    ["Risk rating", <span className={`rounded px-2 py-0.5 text-xs font-semibold ${riskClass[c.riskRating]}`}>{c.riskRating}</span>],
    ["Risk score", <span className="flex items-center gap-3"><span className="font-medium">{c.riskScore} / 100</span><span className="h-1.5 w-32 rounded bg-muted"><span className="block h-full rounded bg-brass" style={{ width: `${c.riskScore}%` }} /></span></span>],
    ["Client classification", c.classification],
    ["PEP status", c.pep],
    ["Sanctions status", <span className={`rounded px-2 py-0.5 text-xs font-semibold ${checkClass[c.sanctions]}`}>{c.sanctions}</span>],
    ["Source of wealth status", <span className={`rounded px-2 py-0.5 text-xs font-semibold ${checkClass[c.sourceOfWealth]}`}>{c.sourceOfWealth}</span>],
    ["Source of funds status", <span className={`rounded px-2 py-0.5 text-xs font-semibold ${checkClass[c.sourceOfFunds]}`}>{c.sourceOfFunds}</span>],
    ["Last review date", fmt(c.lastReview)],
    ["Next review date", <span className={next < TODAY ? "font-medium text-risk-high" : "text-brass"}>{fmt(next)}{next < TODAY ? " · overdue" : ""}</span>],
    ["Compliance officer", c.officer],
    ["Review frequency", frequencyLabel(c.frequencyMonths)],
  ];
  return (
    <article className="space-y-4">
      <div className="rounded-lg border border-border bg-card p-5">
        <span className="rounded bg-brass/15 px-2 py-0.5 text-xs font-semibold text-brass">{kind}</span>
        <h2 className="mt-2 font-display text-3xl text-foreground">{name}</h2>
        <p className="mt-1 text-sm text-muted-foreground">Compliance profile</p>
      </div>
      <Card title="Compliance details">
        <dl className="divide-y divide-border">
          {rows.map(([k, v]) => (
            <div key={k} className="flex items-center justify-between gap-4 py-2.5 text-sm"><dt className="text-muted-foreground">{k}</dt><dd className="text-right text-foreground">{v}</dd></div>
          ))}
        </dl>
      </Card>
    </article>
  );
}

function NodeSummary({ n, open, onCompliance }: { n: RecordNode; open: (id: string) => void; onCompliance: () => void }) {
  return (
    <article className="space-y-4">
      <div className="rounded-lg border border-border bg-card p-5">
        <span className="rounded bg-brass/15 px-2 py-0.5 text-xs font-semibold text-brass">{n.kind}</span>
        <h2 className="mt-2 font-display text-3xl text-foreground">{n.name}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{n.ref} · {n.detail}</p>
      </div>
      <ComplianceSummary id={n.id} onOpen={onCompliance} />
      <LinkedOverview id={n.id} open={open} />
      <Relationships id={n.id} open={open} />
    </article>
  );
}

function Summary({ e, open, onCompliance }: { e: Entity; open: (id: string) => void; onCompliance: () => void }) {
  const isCo = e.type === "Company";
  return (
    <article className="space-y-4">
      <div className="rounded-lg border border-border bg-card p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded bg-brass/15 px-2 py-0.5 text-xs font-semibold text-brass">{e.type}</span>
          <span className={`rounded px-2 py-0.5 text-xs font-semibold ${riskClass[e.risk]}`}>{e.risk} risk</span>
          <span className="text-xs text-muted-foreground">{e.status}</span>
        </div>
        <h2 className="mt-2 font-display text-3xl text-foreground">{e.name}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{e.ref} · {e.jurisdiction} · Administrator: {e.administrator}</p>
      </div>

      <ComplianceSummary id={e.id} onOpen={onCompliance} />

      <div className="grid gap-4 md:grid-cols-3">
        {isCo ? (
          <>
            <Card title="Directors"><People list={e.directors} /></Card>
            <Card title="Shareholders"><People list={e.shareholders} /></Card>
            <Card title="Beneficial owners"><People list={e.ubos} /></Card>
          </>
        ) : (
          <>
            <Card title="Settlor"><People list={e.settlor ? [e.settlor] : []} /></Card>
            <Card title="Beneficiaries"><People list={e.beneficiaries} /></Card>
            <Card title="Trustees"><People list={e.trustees} /></Card>
          </>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Outstanding actions" className="md:col-span-2">
          <ul className="divide-y divide-border">
            {e.actions.map((a) => (
              <li key={a.title} className="flex items-center justify-between gap-3 py-2 text-sm">
                <div>
                  <p className="text-foreground">{a.title}</p>
                  <p className="text-xs text-muted-foreground">{a.owner} · due {fmt(a.due)}</p>
                </div>
                <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${riskClass[a.priority]}`}>{a.priority}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Upcoming reviews">
          <ul className="space-y-2 text-sm">
            {e.reviews.map((r) => (
              <li key={r.label} className="flex justify-between gap-2"><span>{r.label}</span><span className="font-medium text-brass">{fmt(r.due)}</span></li>
            ))}
          </ul>
        </Card>
        <Card title="Key dates">
          <ul className="space-y-2 text-sm">
            {e.keyDates.map((d) => (
              <li key={d.label} className="flex justify-between gap-2"><span className="text-muted-foreground">{d.label}</span><span>{fmt(d.date)}</span></li>
            ))}
          </ul>
        </Card>
        <div className="md:col-span-2"><Relationships id={e.id} open={open} /></div>
        <Card title="Recent documents" className="md:col-span-2">
          <ul className="divide-y divide-border">
            {e.documents.map((d) => (
              <li key={d.name} className="flex justify-between gap-3 py-2 text-sm">
                <span className="text-foreground">{d.name} <span className="text-xs text-muted-foreground">· {d.kind}</span></span>
                <span className="shrink-0 text-xs text-muted-foreground">{fmt(d.date)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </article>
  );
}
