import { ClientOnly, createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { searchRecords } from "@/lib/search";
import { relationshipsFor, type RecordNode } from "@/lib/relationships";
import { RelationshipMap } from "@/components/relationship-map";
import { EntityEditor } from "@/components/entity-editor";
import { EntityHistory } from "@/components/entity-history";
import { WorkspaceNav } from "@/components/workspace-nav";
import { useWorkspace, workspaceQueryOptions } from "@/lib/workspace-query";
import { complianceFor, nextReview, frequencyLabel, type Check } from "@/lib/compliance";
import { fmt, type Entity, type Party, type Risk } from "@/lib/entities";

export const Route = createFileRoute("/_authenticated/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(workspaceQueryOptions),
  validateSearch: zodValidator(z.object({
    q: fallback(z.string(), "").default(""),
    id: fallback(z.string(), "").default(""),
    tab: fallback(z.enum(["overview", "compliance", "fees", "actions", "map", "history"]), "overview").default("overview"),
  })),
  head: () => ({
    meta: [
      { title: "Lighter — Making work lighter" },
      { name: "description", content: "One search for trusts, companies and people, with the full record in a single view." },
      { property: "og:title", content: "Lighter — Making work lighter" },
      { property: "og:description", content: "One search for trusts, companies and people, with the full record in a single view." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const riskClass: Record<Risk, string> = {
  Low: "bg-risk-low/15 text-risk-low",
  Medium: "bg-risk-med/15 text-risk-med",
  High: "bg-risk-high/15 text-risk-high",
};

const checkClass: Record<Check, string> = {
  Clear: "bg-risk-low/15 text-risk-low", Verified: "bg-risk-low/15 text-risk-low",
  Pending: "bg-risk-med/15 text-risk-med", Outstanding: "bg-risk-high/15 text-risk-high", Match: "bg-risk-high/15 text-risk-high",
};
const TODAY = "2026-11-27";

type Search = { q: string; id: string; tab: "overview" | "compliance" | "fees" | "actions" | "map" | "history" };
type SearchProps = { q: string; onQuery: (v: string) => void; onClear: () => void };

function Index() {
  const { q, id, tab } = Route.useSearch() as Search;
  const navigate = useNavigate({ from: "/" });

  const onQuery = (value: string) =>
    navigate({ search: (p) => ({ ...p, q: value, id: "" }), replace: true });
  const onClear = () =>
    navigate({ search: () => ({ q: "", id: "", tab: "overview" as const }), replace: true });
  const onEmptySearch = () =>
    navigate({ search: { q: "*", id: "", tab: "overview" as const }, replace: true });

  const [creating, setCreating] = useState(false);
  // Original centered landing unless the user has explicitly searched (including empty search via Enter)
  if (!q.trim()) return <><Landing q={q} onQuery={onQuery} onClear={onClear} onEmptySearch={onEmptySearch} onNewRecord={() => setCreating(true)} /><EntityEditor open={creating} onOpenChange={setCreating} /></>;
  return <Results q={q} id={id} tab={tab} onQuery={onQuery} onClear={onClear} onEmptySearch={onEmptySearch} />;
}

function SearchField({ value, onChange, onClear, onEmptySearch, tone, className = "" }: {
  value: string; onChange: (v: string) => void; onClear: () => void; onEmptySearch?: () => void;
  tone: "light" | "dark"; className?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  // The field is re-mounted when the page switches between the landing and the
  // results layout, so re-take focus and put the caret back at the end of the text.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.focus();
    const end = el.value.length;
    el.setSelectionRange(end, end);
  }, []);

  const toneClass = tone === "dark"
    ? "border-ink-foreground/15 bg-ink-foreground/10 text-ink-foreground placeholder:text-ink-foreground/50"
    : "border-border bg-card text-foreground placeholder:text-muted-foreground shadow-sm";

  return (
    <div className={`relative ${className}`}>
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.6} aria-hidden
        className={`pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 ${tone === "dark" ? "text-ink-foreground/50" : "text-muted-foreground"}`}>
        <circle cx="9" cy="9" r="5.5" />
        <path d="m13.5 13.5 3.5 3.5" strokeLinecap="round" />
      </svg>
      <input
        ref={ref}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") onClear();
          if (e.key === "Enter" && !value.trim()) { e.preventDefault(); onEmptySearch?.(); }
        }}
        placeholder="Search trusts, companies, people, references…"
        className={`w-full rounded-full border py-3.5 pl-12 pr-5 text-base outline-none transition focus:border-brass ${toneClass}`}
      />
    </div>
  );
}

function Landing({ q, onQuery, onClear, onEmptySearch, onNewRecord }: SearchProps & { onNewRecord: () => void; onEmptySearch: () => void }) {
  const workspace = useWorkspace();
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <main className="flex flex-1 flex-col items-center justify-center px-5">
        <h1 className="font-display text-5xl tracking-tight text-foreground sm:text-6xl">Lighter</h1>
        <nav className="mt-3 flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
          <Link to="/dashboard" className="transition-colors hover:text-foreground">Dashboard</Link>
          <Link to="/time" className="transition-colors hover:text-foreground">My Time</Link>
          <Link to="/screening" className="transition-colors hover:text-foreground">Screening</Link>
          <Link to="/documents" search={{ q: "", cat: "", tag: "" }} className="transition-colors hover:text-foreground">Documents</Link>
          <Link to="/cdd" search={{ view: "all", q: "" }} className="transition-colors hover:text-foreground">CDD</Link>
          <Link to="/ledger" search={{ q: "", entity: "" }} className="transition-colors hover:text-foreground">Ledger</Link>
          <Link to="/approvals" className="transition-colors hover:text-foreground">Approvals</Link>
          {workspace.currentUser.isAdministrator && <Link to="/team" className="transition-colors hover:text-foreground">Team</Link>}
          <button onClick={onNewRecord} className="transition-colors hover:text-foreground">New record</button>
          <Link to="/auth" className="transition-colors hover:text-foreground">Account</Link>
        </nav>
        <SearchField value={q} onChange={onQuery} onClear={onClear} onEmptySearch={onEmptySearch} tone="light" className="mt-9 w-full max-w-xl" />
        <p className="mt-6 font-display text-lg italic text-muted-foreground">Making work lighter</p>
      </main>
    </div>
  );
}

function Results({ q, id, tab, onQuery, onClear, onEmptySearch }: SearchProps & { id: string; tab: Search["tab"]; onEmptySearch: () => void }) {
  const navigate = useNavigate({ from: "/" });
  const workspace = useWorkspace();
  const [editing, setEditing] = useState(false);
  const [creating, setCreating] = useState(false);
  const nodeMap = new Map(workspace.nodes.map((record) => [record.id, record]));
  const results = searchRecords(q === "*" ? "" : q, workspace.nodes);
  const node = results.find((record) => record.id === id) ?? results[0];
  const bestId = node?.id ?? "";
  const selected = workspace.entities.find((e) => e.id === bestId);
  const open = (nid: string) => {
    const record = nodeMap.get(nid);
    if (!record) return;
    return navigate({ search: { q: record.name, id: nid, tab: "overview" } });
  };
  const setTab = (t: Search["tab"]) => navigate({ search: (p) => ({ ...p, tab: t }) });

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-ink text-ink-foreground">
        <div className="mx-auto max-w-7xl px-5 py-5">
          <WorkspaceNav active="Search" onNewRecord={() => setCreating(true)} />
          <SearchField value={q === "*" ? "" : q} onChange={onQuery} onClear={onClear} onEmptySearch={onEmptySearch} tone="dark" className="mt-4" />
        </div>
      </header>

      <main className={`mx-auto grid max-w-7xl gap-5 px-5 py-5 ${results.length > 1 ? "lg:grid-cols-[320px_1fr]" : ""}`}>
        {results.length > 1 && <aside className="space-y-2">
          <p className="text-xs uppercase tracking-widest text-muted-foreground">{results.length} results</p>
          {results.map((e) => (
            <button
              key={e.id}
              onClick={() => navigate({ search: (p) => ({ ...p, id: e.id, tab: "overview" }) })}
              className={`w-full rounded-lg border p-3 text-left transition-colors ${bestId === e.id ? "border-brass bg-card shadow-sm" : "border-border bg-card/60 hover:bg-card"}`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-medium text-foreground">{e.name}</span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{e.kind} · {e.ref}</p>
            </button>
          ))}
        </aside>}
        {results.length === 0 && <p className="text-sm text-muted-foreground">No matching records.</p>}
        {node ? (
          <div key={`${node.id}:${q}`} className="space-y-3">
            <div role="tablist" className="flex gap-1 border-b border-border">
              {([{ id: "overview", label: "Overview" }, { id: "compliance", label: "Compliance" }, { id: "fees", label: "Fees" }, { id: "actions", label: "Actions" }, { id: "map", label: "Relationship map" }, { id: "history", label: "Entity History" }] as const)
                .filter((t) => t.id !== "fees" || (node.kind !== "Individual" && node.kind !== "ConnectedParty"))
                .map((t) => (
                <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={`-mb-px border-b-2 px-4 py-2 text-sm ${tab === t.id ? "border-brass text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}>{t.label}</button>
              ))}
              <Button variant="outline" size="sm" className="ml-auto mb-1" onClick={() => setEditing(true)}>Edit record</Button>
            </div>
            {tab === "history" ? <EntityHistory entityId={node.id} /> : tab === "map" ? <ClientOnly fallback={<div className="flex h-[520px] items-center justify-center rounded-xl border border-border bg-card text-sm text-muted-foreground">Preparing relationship map…</div>}><RelationshipMap recordId={node.id} nodes={workspace.nodes} relationships={workspace.relationships} onOpenRecord={open} /></ClientOnly> : tab === "compliance" ? <ComplianceTab id={node.id} name={node.name} kind={node.kind} /> : tab === "fees" ? <FeesSection entity={selected ?? { id: node.id, name: node.name, type: node.kind } as any} /> : tab === "actions" ? <ActionsTab entity={selected} /> : selected ? <Summary e={selected} open={open} onCompliance={() => setTab("compliance")} /> : <NodeSummary n={node} open={open} onCompliance={() => setTab("compliance")} />}
          </div>
        ) : null}
        <EntityEditor open={editing && Boolean(node)} onOpenChange={setEditing} node={node} entity={selected} />
        <EntityEditor open={creating} onOpenChange={setCreating} />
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
  const workspace = useWorkspace();
  const rels = relationshipsFor(id, new Map(workspace.nodes.map((node) => [node.id, node])), workspace.relationships);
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

function RelatedRecords({ id, open, children }: { id: string; open: (id: string) => void; children?: React.ReactNode }) {
  return (
    <section className="border-y border-border py-4">
      <h3 className="mb-3 text-sm font-semibold">Related records</h3>
      <div id={`related-${id}`} className="space-y-4">
        {children}
        <Relationships id={id} open={open} />
        <LinkedOverview id={id} open={open} />
      </div>
    </section>
  );
}

function ConnectedThirdParties({ entityId, open }: { entityId: string; open: (id: string) => void }) {
  const workspace = useWorkspace();
  const nodeMap = new Map(workspace.nodes.map((n) => [n.id, n]));
  // From formal relationships
  const fromRels = workspace.relationships
    .filter((r) => r.from === entityId || r.to === entityId)
    .map((r) => {
      const otherId = r.from === entityId ? r.to : r.from;
      const other = nodeMap.get(otherId);
      return other && other.kind === "ConnectedParty" ? { other, role: r.role, detail: r.detail } : null;
    })
    .filter((x): x is NonNullable<typeof x> => !!x);
  // From ConnectedParty records whose stored connections include this entity
  const fromData = workspace.entities
    .filter((e) => e.type === "ConnectedParty" && Array.isArray((e as any).connections))
    .flatMap((e) => {
      const conns = (e as any).connections as { id: string; name: string }[];
      return conns.some((c) => c.id === entityId) ? [{ other: nodeMap.get(e.id), role: (e as any).connectionNature || "Connected", detail: (e as any).relevance }] : [];
    })
    .filter((x) => x.other);
  const all = [...fromRels, ...fromData].filter((x, i, arr) => x.other && arr.findIndex((y) => y.other!.id === x.other!.id) === i);
  return (
    <section className="border-b border-border py-5">
      <h3 className="mb-2 text-sm font-semibold">Connected third parties</h3>
      {all.length === 0 ? (
        <p className="text-sm text-muted-foreground">None linked</p>
      ) : (
        <ul className="divide-y divide-border">
          {all.map((item) => (
            <li key={item.other!.id} className="flex items-center justify-between gap-3 py-2 text-sm">
              <button onClick={() => open(item.other!.id)} className="text-left font-medium hover:text-brass">{item.other!.name}</button>
              <span className="text-xs text-muted-foreground">{item.role || "Connected"}{item.detail ? ` · ${item.detail}` : ""}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ConnectionsFromParty({ partyId, open }: { partyId: string; open: (id: string) => void }) {
  const workspace = useWorkspace();
  const entity = workspace.entities.find((e) => e.id === partyId);
  const conns = (entity as any)?.connections as { id: string; name: string }[] | undefined;
  if (!conns?.length) return null;
  const nodeMap = new Map(workspace.nodes.map((n) => [n.id, n]));
  const nature = (entity as any)?.connectionNature || "Connected";
  const relevance = (entity as any)?.relevance;
  const from = (entity as any)?.connectionFrom;
  return (
    <section className="rounded-lg border border-border bg-card p-5">
      <h3 className="mb-3 font-display text-xl">Connected to</h3>
      <ul className="divide-y divide-border">
        {conns.map((c) => {
          const node = nodeMap.get(c.id);
          return (
            <li key={c.id}>
              <button onClick={() => node && open(node.id)} className="block w-full py-3 text-left hover:text-brass">
                <p className="font-medium">{c.name || node?.name || c.id}</p>
                <p className="text-sm text-muted-foreground">{nature}{relevance ? ` · ${relevance}` : ""}</p>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function LinkedOverview({ id, open }: { id: string; open: (id: string) => void }) {
  const workspace = useWorkspace();
  const linked = relationshipsFor(id, new Map(workspace.nodes.map((node) => [node.id, node])), workspace.relationships).map((r) => workspace.entities.find((e) => e.id === r.other.id)).filter((e): e is Entity => !!e);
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
  const downloadProfile = () => {
    const text = [
      `Risk profile — ${name}`,
      `Type: ${kind}`,
      `Risk rating: ${c.riskRating}`,
      `Risk score: ${c.riskScore} / 100`,
      `Client classification: ${c.classification}`,
      `PEP status: ${c.pep}`,
      `Sanctions: ${c.sanctions}`,
      `Source of wealth: ${c.sourceOfWealth}`,
      `Source of funds: ${c.sourceOfFunds}`,
      `Last review: ${fmt(c.lastReview)}`,
      `Next review: ${fmt(next)}`,
      `Compliance officer: ${c.officer}`,
      `Review frequency: ${frequencyLabel(c.frequencyMonths)}`,
    ].join("\n");
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${name}-risk-profile.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <article className="space-y-4">
      <div className="rounded-lg border border-border bg-card p-5">
        <div className="flex items-start justify-between">
          <div>
            <span className="rounded bg-brass/15 px-2 py-0.5 text-xs font-semibold text-brass">{kind}</span>
            <h2 className="mt-2 font-display text-3xl text-foreground">{name}</h2>
            <p className="mt-1 text-sm text-muted-foreground">Compliance profile</p>
          </div>
          <Button size="sm" variant="outline" onClick={downloadProfile}>Download risk profile</Button>
        </div>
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
      <ConnectionsFromParty partyId={n.id} open={open} />
      <ConnectedThirdParties entityId={n.id} open={open} />
      <RelatedRecords id={n.id} open={open} />
    </article>
  );
}

function TrustDisclosure({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <section className="border-b border-border py-1">
      <Button variant="ghost" onClick={() => setExpanded((value) => !value)} aria-expanded={expanded}
        aria-controls={id} className="w-full justify-between text-foreground">
        {title}
        <ChevronDown aria-hidden className={`transition-transform motion-reduce:transition-none ${expanded ? "rotate-180" : ""}`} />
      </Button>
      {expanded && <div id={id} className="px-3 pt-3 pb-5">{children}</div>}
    </section>
  );
}

function KeyDocuments({ entity }: { entity: Entity }) {
  const standards: Record<string, string[]> = {
    Company: ["Register of Directors", "Register of Members", "Certificate of Incorporation", "Memorandum and Articles"],
    Trust: ["Trust Deed", "Letter of Wishes", "Latest Accounts"],
    Foundation: ["Charter", "Regulations", "Register of Council Members"],
    Partnership: ["Partnership Agreement", "Register of Partners"],
  };
  const needed = standards[entity.type] ?? [];
  const [received, setReceived] = useState<string[]>([]);
  const docs = needed.map((name) => {
    const match = entity.documents.find((d) => d.name.toLowerCase().includes(name.toLowerCase().split(" ")[0]) || name.toLowerCase().includes(d.name.toLowerCase().split(" ")[0]));
    const onFile = !!match || received.includes(name);
    return { name, date: match?.date, onFile };
  });
  if (!docs.length) return null;
  return (
    <section className="border-b border-border py-5">
      <h3 className="mb-3 text-sm font-semibold">Key documents</h3>
      <ul className="grid gap-2 sm:grid-cols-2">
        {docs.map((doc) => (
          <li key={doc.name} className="flex items-center justify-between rounded-md border border-border bg-card px-3 py-2 text-sm">
            <span className={doc.onFile ? "text-foreground" : "text-muted-foreground"}>{doc.name}</span>
            <span className="flex items-center gap-2">
              <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${doc.onFile ? "bg-risk-low/15 text-risk-low" : "bg-risk-med/15 text-risk-med"}`}>{doc.onFile ? "On file" : "Missing"}</span>
              {!doc.onFile && <button type="button" onClick={() => setReceived((prev) => [...prev, doc.name])} className="text-[10px] text-brass hover:underline">Mark received</button>}
              {doc.onFile && doc.date && <span className="text-xs text-muted-foreground">{fmt(doc.date)}</span>}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function MinutesSection() {
  return (
    <section className="border-b border-border py-5">
      <h3 className="mb-2 text-sm font-semibold">Minutes</h3>
      <p className="text-sm text-muted-foreground">Board and meeting minutes will appear here once linked to the document store.</p>
    </section>
  );
}

function ActionsTab({ entity }: { entity?: Entity }) {
  type Update = { id: string; text: string; date: string };
  type Action = { id: string; title: string; description: string; status: string; updates: Update[] };
  const [actions, setActions] = useState<Action[]>(() =>
    (entity?.actions ?? []).map((a, i) => ({
      id: `existing-${i}`,
      title: a.title,
      description: a.owner ? `Owner: ${a.owner}` : "",
      status: a.priority === "High" ? "Open" : "In progress",
      updates: [],
    }))
  );
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("Open");
  const [openId, setOpenId] = useState<string | null>(null);
  const [updateText, setUpdateText] = useState("");

  const addAction = () => {
    if (!title.trim()) return;
    setActions((prev) => [{ id: crypto.randomUUID(), title: title.trim(), description: description.trim(), status, updates: [] }, ...prev]);
    setTitle(""); setDescription(""); setStatus("Open"); setAdding(false);
  };

  const addUpdate = (id: string) => {
    if (!updateText.trim()) return;
    setActions((prev) => prev.map((a) => a.id === id ? { ...a, updates: [{ id: crypto.randomUUID(), text: updateText.trim(), date: new Date().toISOString().slice(0, 10) }, ...a.updates] } : a));
    setUpdateText("");
  };

  if (!entity) return <p className="text-sm text-muted-foreground">No actions recorded.</p>;

  return (
    <article className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-2xl">Outstanding actions</h2>
        <Button size="sm" onClick={() => setAdding((v) => !v)}>{adding ? "Cancel" : "Add action"}</Button>
      </div>
      {adding && (
        <div className="space-y-2 rounded-lg border border-border bg-card p-4">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" className="w-full rounded border border-border bg-background px-3 py-2 text-sm" />
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description" rows={2} className="w-full rounded border border-border bg-background px-3 py-2 text-sm" />
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded border border-border bg-background px-2 py-1.5 text-sm">
            {["Open", "In progress", "Waiting", "Done"].map((s) => <option key={s}>{s}</option>)}
          </select>
          <Button size="sm" onClick={addAction}>Save action</Button>
        </div>
      )}
      {actions.length ? (
        <ul className="space-y-2">
          {actions.map((action) => {
            const open = openId === action.id;
            return (
              <li key={action.id} className="rounded-lg border border-border bg-card">
                <button type="button" onClick={() => setOpenId(open ? null : action.id)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left">
                  <div>
                    <p className="text-sm font-medium">{action.title}</p>
                    <p className="text-xs text-muted-foreground">{action.description || "No description"}</p>
                  </div>
                  <span className="flex items-center gap-2">
                    <span className="rounded bg-brass/15 px-2 py-0.5 text-[10px] font-semibold text-brass">{action.status}</span>
                    <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
                  </span>
                </button>
                {open && (
                  <div className="border-t border-border px-4 py-3">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Updates</p>
                    {action.updates.length ? (
                      <ul className="mb-3 space-y-2">
                        {action.updates.map((u) => (
                          <li key={u.id} className="text-sm">
                            <span className="text-xs text-muted-foreground">{fmt(u.date)}</span>
                            <p>{u.text}</p>
                          </li>
                        ))}
                      </ul>
                    ) : <p className="mb-3 text-sm text-muted-foreground">No updates yet</p>}
                    <div className="flex gap-2">
                      <input value={openId === action.id ? updateText : ""} onChange={(e) => setUpdateText(e.target.value)} placeholder="Add an update" className="flex-1 rounded border border-border bg-background px-3 py-1.5 text-sm" />
                      <Button size="sm" onClick={() => addUpdate(action.id)}>Add</Button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : <p className="text-sm text-muted-foreground">No outstanding actions</p>}
    </article>
  );
}

function FeesSection({ entity }: { entity: Entity }) {
  const years = [2026, 2025, 2024];
  const quarters = ["Q1", "Q2", "Q3", "Q4"];
  const feeData = (entity as any).fees ?? {};
  const basis = feeData.basis ?? "Not set";
  const agreement = feeData.agreement;
  const specials = (feeData.special as { label: string; amount: string; date: string }[]) ?? [];
  const discounts = (feeData.discounts as { label: string; amount: string }[]) ?? [];
  const [selected, setSelected] = useState<{ year: number; q: string; kind: "Charged" | "WIP"; amount: string; pct?: number | null } | null>(null);
  const [viewAgreement, setViewAgreement] = useState(false);
  const [openYears, setOpenYears] = useState<number[]>([2026]);

  const downloadAgreement = () => {
    const text = `Fee agreement — ${entity.name}\n${agreement || "No fee agreement on file"}\nBasis: ${basis}\n`;
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${entity.name}-fee-agreement.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const num = (v: unknown) => {
    if (typeof v !== "string") return 0;
    const n = Number(v.replace(/[^0-9.]/g, ""));
    return Number.isFinite(n) ? n : 0;
  };

  const yearStats = years.map((year) => {
    let wip = 0, charged = 0;
    quarters.forEach((q) => {
      charged += num(feeData[year]?.[q]);
      wip += num(feeData[year]?.[q + "_wip"]);
    });
    return { year, charged, wip, pct: wip ? Math.round((charged / wip) * 100) : null };
  });
  const totalWip = yearStats.reduce((s, y) => s + y.wip, 0);
  const totalCharged = yearStats.reduce((s, y) => s + y.charged, 0);
  const overallPct = totalWip ? Math.round((totalCharged / totalWip) * 100) : null;

  const download = (item: NonNullable<typeof selected>) => {
    const text = `${entity.name}\n${item.kind} — ${item.year} ${item.q}\nAmount: ${item.amount}${item.pct != null ? `\nRecoverability: ${item.pct}%` : ""}\nBasis: ${basis}\n`;
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${entity.name}-${item.kind}-${item.year}-${item.q}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const printItem = (item: NonNullable<typeof selected>) => {
    const w = window.open("", "_blank", "width=600,height=400");
    if (!w) return;
    w.document.write(`<html><head><title>${item.kind} ${item.year} ${item.q}</title></head><body style="font-family:sans-serif;padding:24px"><h2>${entity.name}</h2><p>${item.kind} — ${item.year} ${item.q}</p><p><strong>${item.amount}</strong></p>${item.pct != null ? `<p>Recoverability: ${item.pct}%</p>` : ""}<p>Basis: ${basis}</p></body></html>`);
    w.document.close();
    w.print();
  };

  return (
    <section className="border-b border-border py-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">Fees</h3>
        <span className="rounded bg-brass/15 px-2 py-0.5 text-xs font-semibold text-brass">{basis}</span>
      </div>
      <p className="mb-4 text-xs text-muted-foreground">
        Basis: {basis} · Fee agreement: {agreement ? <span className="text-foreground">{agreement}</span> : "Not linked"}
        {agreement && (
          <span className="ml-2 inline-flex gap-1">
            <button type="button" onClick={() => setViewAgreement(true)} className="text-brass hover:underline">View</button>
            <span>·</span>
            <button type="button" onClick={downloadAgreement} className="text-brass hover:underline">Download</button>
          </span>
        )}
        {overallPct !== null && <> · Overall recoverability: <span className="text-foreground">{overallPct}%</span></>}
      </p>
      <p className="mb-4 text-xs text-muted-foreground">Submitted and approved time from My Time appears here as WIP for review before billing.</p>
      {viewAgreement && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setViewAgreement(false)}>
          <div className="w-full max-w-md rounded-lg border border-border bg-card p-5 shadow-lg" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display text-xl">Fee agreement</h3>
            <p className="mt-1 text-sm text-muted-foreground">{entity.name}</p>
            <p className="mt-4 text-sm">{agreement}</p>
            <p className="mt-2 text-xs text-muted-foreground">Basis: {basis}</p>
            <div className="mt-5 flex gap-2">
              <Button size="sm" onClick={downloadAgreement}>Download</Button>
              <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setViewAgreement(false)}>Close</Button>
            </div>
          </div>
        </div>
      )}
      {overallPct !== null && (
        <div className="mb-5">
          <div className="mb-1 flex justify-between text-xs text-muted-foreground"><span>Recoverability</span><span>{overallPct}%</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full bg-brass" style={{ width: `${Math.min(overallPct, 100)}%` }} />
          </div>
        </div>
      )}
      <div className="space-y-2">
        {years.map((year) => {
          const stats = yearStats.find((y) => y.year === year);
          const open = openYears.includes(year);
          return (
            <div key={year} className="rounded-md border border-border">
              <button type="button" onClick={() => setOpenYears((prev) => open ? prev.filter((y) => y !== year) : [...prev, year])} className="flex w-full items-center justify-between px-3 py-2 text-left">
                <span className="text-sm font-semibold">{year}</span>
                <span className="flex items-center gap-2 text-xs text-muted-foreground">
                  {stats?.pct != null && <span>Recoverability {stats.pct}%</span>}
                  <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
                </span>
              </button>
              {open && (
                <div className="space-y-3 border-t border-border px-3 pb-3 pt-2">
                  <div>
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Charged</p>
                    <div className="grid grid-cols-4 gap-2 text-sm">
                      {quarters.map((q) => {
                        const amount = feeData[year]?.[q];
                        const wipAmt = num(feeData[year]?.[q + "_wip"]);
                        const chAmt = num(amount);
                        const qPct = wipAmt ? Math.round((chAmt / wipAmt) * 100) : null;
                        return (
                          <button key={q} type="button" onClick={() => amount && setSelected({ year, q, kind: "Charged", amount, pct: qPct })} className="rounded border border-border bg-card px-2 py-1.5 text-center hover:border-brass">
                            <p className="text-[10px] text-muted-foreground">{q}</p>
                            <p className={amount ? "font-medium" : "text-muted-foreground"}>{amount || "—"}</p>
                            {qPct != null && <p className="mt-0.5 text-[11px] font-semibold text-brass">{qPct}%</p>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="rounded-md border border-dashed border-border bg-muted/30 p-3">
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">WIP</p>
                    <div className="grid grid-cols-4 gap-2 text-sm">
                      {quarters.map((q) => {
                        const amount = feeData[year]?.[q + "_wip"];
                        return (
                          <button key={q} type="button" onClick={() => amount && setSelected({ year, q, kind: "WIP", amount })} className="rounded border border-border bg-background px-2 py-1.5 text-center hover:border-brass">
                            <p className="text-[10px] text-muted-foreground">{q}</p>
                            <p className={amount ? "font-medium" : "text-muted-foreground"}>{amount || "—"}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setSelected(null)}>
          <div className="w-full max-w-sm rounded-lg border border-border bg-card p-5 shadow-lg" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display text-xl">{selected.kind} — {selected.year} {selected.q}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{entity.name}</p>
            <p className="mt-4 text-2xl font-medium">{selected.amount}</p>
            {selected.pct != null && <p className="mt-1 text-sm text-brass">Recoverability {selected.pct}%</p>}
            <div className="mt-5 flex gap-2">
              <Button size="sm" onClick={() => download(selected)}>Download</Button>
              <Button size="sm" variant="outline" onClick={() => printItem(selected)}>Print</Button>
              <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setSelected(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}
      {specials.length > 0 && (
        <div className="mt-4">
          <h4 className="mb-1 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Special fees</h4>
          <ul className="divide-y divide-border">
            {specials.map((s) => (
              <li key={s.label} className="flex justify-between py-1.5 text-sm">
                <span>{s.label}</span>
                <span>{s.amount} · {fmt(s.date)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {discounts.length > 0 && (
        <div className="mt-4">
          <h4 className="mb-1 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Discounts applied</h4>
          <ul className="divide-y divide-border">
            {discounts.map((d) => (
              <li key={d.label} className="flex justify-between py-1.5 text-sm">
                <span>{d.label}</span>
                <span className="text-risk-low">-{d.amount}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {!specials.length && !discounts.length && <p className="mt-3 text-xs text-muted-foreground">No special fees or discounts</p>}
    </section>
  );
}

function TrustSummary({ e, open, onCompliance }: { e: Entity; open: (id: string) => void; onCompliance: () => void }) {
  const review = nextReview(complianceFor(e.id));
  const parties: { title: string; list: Party[] }[] = e.type === "Company" ? [
    { title: "Directors", list: e.directors ?? [] },
    { title: "Shareholders", list: e.shareholders ?? [] },
    { title: "Beneficial Owners", list: e.ubos ?? [] },
  ] : [
    { title: "Settlor", list: e.settlor ? [e.settlor] : [] },
    { title: "Beneficiaries", list: e.beneficiaries ?? [] },
    { title: "Trustees", list: e.trustees ?? [] },
  ];
  const workspace = useWorkspace();
  const relationships = relationshipsFor(e.id, new Map(workspace.nodes.map((node) => [node.id, node])), workspace.relationships);
  return (
    <article className="mx-auto w-full max-w-4xl text-foreground">
      <header className="border-b border-border pt-3 pb-6">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="break-words font-display text-3xl sm:text-4xl">{e.name}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{e.ref}</p>
          </div>
          <Button size="sm" variant="outline" onClick={() => {
            const text = `${e.name}\n${e.ref}\n${e.type} · ${e.jurisdiction}\nStatus: ${e.status}\nRisk: ${e.risk}\nAdministrator: ${e.administrator}\n\nKey parties:\n${parties.flatMap(p => p.list.map(x => `${p.title}: ${x.name}`)).join("\n")}\n\nOpen actions:\n${e.actions.map(a => `${a.title} · ${a.priority} · due ${fmt(a.due)}`).join("\n") || "None"}\n`;
            const blob = new Blob([text], { type: "text/plain" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url; a.download = `${e.name}-snapshot.txt`; a.click();
            URL.revokeObjectURL(url);
          }}>Download snapshot</Button>
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
          <div><dt className="mb-1.5 text-xs text-muted-foreground">Risk Rating</dt><dd><span className={`rounded px-2 py-1 text-sm font-medium ${riskClass[e.risk]}`}>{e.risk}</span></dd></div>
          <div><dt className="mb-1.5 text-xs text-muted-foreground">Status</dt><dd className="text-sm font-medium">{e.status}</dd></div>
          <div><dt className="mb-1.5 text-xs text-muted-foreground">Next Review Date</dt><dd className="text-sm font-medium">{fmt(review)}</dd></div>
        </dl>
      </header>

      <KeyDocuments entity={e} />

      <div className="grid gap-6 border-b border-border py-6 sm:grid-cols-3">
        {parties.map(({ title, list }) => (
          <section key={title} className="min-w-0">
            <h3 className="mb-3 text-sm font-semibold">{title}</h3>
            {list.length ? <ul className="space-y-2">
              {list.map((party) => {
                const record = relationships.find((relationship) => relationship.other.name === party.name)?.other;
                return <li key={party.name + party.role} className="break-words text-sm">
                  {record ? <Button variant="link" onClick={() => open(record.id)} className="h-auto max-w-full justify-start whitespace-normal p-0 text-left font-normal text-foreground decoration-brass">{party.name}</Button> : party.name}
                </li>;
              })}
            </ul> : <p className="text-sm text-muted-foreground">None recorded</p>}
          </section>
        ))}
      </div>

      <section className="border-b border-border py-5">
        <h3 className="mb-3 text-sm font-semibold">{e.type} details & key dates</h3>
        <dl className="mb-4 grid gap-4 text-sm sm:grid-cols-3">
          <div><dt className="text-xs text-muted-foreground">Reference</dt><dd>{e.ref}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Jurisdiction</dt><dd>{e.jurisdiction}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Administrator</dt><dd>{e.administrator}</dd></div>
        </dl>
        <dl className="space-y-2 text-sm">
          {[...e.keyDates, ...e.reviews.map((item) => ({ label: item.label, date: item.due }))].map((item) => (
            <div key={item.label} className="flex flex-wrap justify-between gap-2"><dt className="text-muted-foreground">{item.label}</dt><dd>{fmt(item.date)}</dd></div>
          ))}
        </dl>
      </section>

      <section className="border-b border-border py-5">
        <h3 className="mb-2 text-sm font-semibold">Recent Documents</h3>
        {e.documents.length ? <ul className="divide-y divide-border">
          {e.documents.map((document) => <li key={document.name} className="flex justify-between gap-3 py-3 text-sm">
            <span className="text-foreground">{document.name} <span className="text-xs text-muted-foreground">· {document.kind}</span></span>
            <span className="shrink-0 text-xs text-muted-foreground">{fmt(document.date)}</span>
          </li>)}
        </ul> : <p className="py-2 text-sm text-muted-foreground">No documents recorded</p>}
      </section>

      <MinutesSection />

      <div className="pt-3">
        <ConnectedThirdParties entityId={e.id} open={open} />
        <RelatedRecords id={e.id} open={open} />
      </div>
    </article>
  );
}

function Summary({ e, open, onCompliance }: { e: Entity; open: (id: string) => void; onCompliance: () => void }) {
  if (e.type === "Trust" || e.type === "Company") return <TrustSummary e={e} open={open} onCompliance={onCompliance} />;
  const isCo = ["Company"].includes(e.type);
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

      <ConnectionsFromParty partyId={e.id} open={open} />
      <ConnectedThirdParties entityId={e.id} open={open} />
      <RelatedRecords id={e.id} open={open}>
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

      </RelatedRecords>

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
