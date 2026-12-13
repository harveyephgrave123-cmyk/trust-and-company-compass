import { Children, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { fmt, type Risk } from "@/lib/entities";
import { useWorkspace, workspaceQueryOptions } from "@/lib/workspace-query";
import { cddAlerts } from "@/lib/cdd";
import { activity, boardMeetings, splitReviews } from "@/lib/dashboard";
import { relevantEntities, relevantEntityIds } from "@/lib/relevance";

export const Route = createFileRoute("/_authenticated/dashboard")({
  loader: ({ context }) => context.queryClient.ensureQueryData(workspaceQueryOptions),
  head: () => ({
    meta: [
      { title: "Lighter — Dashboard" },
      { name: "description", content: "Overdue and upcoming reviews, outstanding actions, board meetings and recent activity." },
      { property: "og:title", content: "Lighter — Dashboard" },
      { property: "og:description", content: "Everything needing attention across trusts and companies, on one screen." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});

const TODAY = "2026-11-27";
const riskClass: Record<Risk, string> = { Low: "bg-risk-low/15 text-risk-low", Medium: "bg-risk-med/15 text-risk-med", High: "bg-risk-high/15 text-risk-high" };
function EntityLink({ id }: { id: string }) {
  const { entities } = useWorkspace();
  return <Link to="/" search={{ q: "", id, tab: "overview" }} className="text-xs text-muted-foreground hover:text-brass">{entities.find((entity) => entity.id === id)?.name ?? id}</Link>;
}

const PREVIEW = 3;

function Panel({ title, count, tone = "", children }: { title: string; count: number; tone?: string; children: React.ReactNode }) {
  const [all, setAll] = useState(false);
  const items = Children.toArray(children);
  return (
    <section className="rounded-lg border border-border bg-card p-4">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{title}</h2>
        <span className={`font-display text-2xl ${tone}`}>{count}</span>
      </div>
      {count === 0 ? <p className="text-sm text-muted-foreground">Nothing here</p> : <>
        <ul className="divide-y divide-border">{all ? items : items.slice(0, PREVIEW)}</ul>
        {items.length > PREVIEW && <button type="button" onClick={() => setAll((v) => !v)} aria-expanded={all} className="mt-2 text-xs text-muted-foreground hover:text-brass">{all ? "Show less" : `Show all ${items.length}`}</button>}
      </>}
    </section>
  );
}

function Dashboard() {
  const workspace = useWorkspace();
  const entities = relevantEntities(workspace);
  const relevantIds = relevantEntityIds(workspace);
  const { overdue, upcoming } = splitReviews(TODAY, entities);
  const actions = entities.flatMap((e) => e.actions.map((a) => ({ ...a, id: e.id }))).sort((a, b) => a.due.localeCompare(b.due));
  const meetings = boardMeetings.filter((m) => relevantIds.has(m.entityId) && m.date >= TODAY).sort((a, b) => a.date.localeCompare(b.date));
  const alerts = cddAlerts(TODAY).filter((a) => relevantIds.has(a.subject.id) || entities.some((e) => e.name === a.subject.name));
  const recentActivity = activity.filter((x) => relevantIds.has(x.entityId));
  const tone: Record<string, string> = { Missing: "text-risk-high", Expired: "text-risk-high", Rejected: "text-risk-high", Expiring: "text-risk-med", "Pending review": "text-risk-med" };
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-ink text-ink-foreground">
        <div className="mx-auto flex max-w-7xl items-baseline gap-6 px-5 py-5">
          <span className="font-display text-2xl">Lighter</span>
          <nav className="flex gap-4 text-sm">
            <Link to="/" search={{ q: "", id: "" }} className="text-ink-foreground/70 hover:text-brass">Search</Link>
            <span className="text-brass">Dashboard</span>
            <Link to="/documents" search={{ q: "", cat: "", tag: "" }} className="text-ink-foreground/70 hover:text-brass">Documents</Link>
            <Link to="/cdd" search={{ view: "all", q: "" }} className="text-ink-foreground/70 hover:text-brass">CDD</Link>
            <Link to="/ledger" search={{ q: "", entity: "" }} className="text-ink-foreground/70 hover:text-brass">Ledger</Link>
          </nav>
          <span className="ml-auto text-xs text-ink-foreground/60">Today · {fmt(TODAY)}</span>
        </div>
      </header>
      <main className="mx-auto grid max-w-7xl gap-5 px-5 py-5 md:grid-cols-2 xl:grid-cols-3">
        <div className="md:col-span-2 xl:col-span-3 rounded-lg border border-border bg-card p-4">
          <p className="text-sm">Showing work relevant to <span className="font-medium">{workspace.currentUser.name}</span> ({workspace.currentUser.role}).</p>
          <p className="text-xs text-muted-foreground">Entities and actions are filtered to those you are responsible for.</p>
        </div>
        <div className="md:col-span-2 xl:col-span-3">
          <Panel title="Compliance alerts" count={alerts.length} tone="text-risk-high">
            {alerts.map((a) => (
              <li key={a.subject.id + a.type + a.kind} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-2 text-sm">
                <div className="min-w-0"><p>{a.type} — {a.subject.name}</p><Link to="/cdd" search={{ view: "all", q: a.subject.name }} className="text-xs text-muted-foreground hover:text-brass">{a.subject.kind} · open CDD</Link></div>
                <span className={`text-xs font-semibold ${tone[a.kind]}`}>{a.kind}{a.date ? ` · ${fmt(a.date)}` : ""}</span>
              </li>
            ))}
          </Panel>
        </div>
        <Panel title="Overdue reviews" count={overdue.length} tone="text-risk-high">
          {overdue.map((r) => (
            <li key={r.entity.id + r.label} className="py-2 text-sm">
              <p>{r.label}</p>
              <div className="flex justify-between gap-2"><EntityLink id={r.entity.id} /><span className="text-xs font-semibold text-risk-high">{fmt(r.due)}</span></div>
            </li>
          ))}
        </Panel>
        <Panel title="Upcoming reviews" count={upcoming.length} tone="text-brass">
          {upcoming.map((r) => (
            <li key={r.entity.id + r.label} className="py-2 text-sm">
              <p>{r.label}</p>
              <div className="flex justify-between gap-2"><EntityLink id={r.entity.id} /><span className="text-xs text-brass">{fmt(r.due)}</span></div>
            </li>
          ))}
        </Panel>
        <Panel title="Board meetings" count={meetings.length}>
          {meetings.map((m) => (
            <li key={m.entityId + m.date} className="py-2 text-sm">
              <p>{m.title}</p>
              <div className="flex justify-between gap-2"><EntityLink id={m.entityId} /><span className="text-xs text-muted-foreground">{fmt(m.date)} · {m.location}</span></div>
            </li>
          ))}
        </Panel>
        <div className="md:col-span-2">
          <Panel title="Outstanding actions" count={actions.length}>
            {actions.map((a) => (
              <li key={a.id + a.title} className="flex items-center justify-between gap-3 py-2 text-sm">
                <div>
                  <p>{a.title}</p>
                  <p className="text-xs text-muted-foreground"><EntityLink id={a.id} /> · {a.owner} · due <span className={a.due < TODAY ? "font-semibold text-risk-high" : ""}>{fmt(a.due)}{a.due < TODAY ? " (overdue)" : ""}</span></p>
                </div>
                <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${riskClass[a.priority]}`}>{a.priority}</span>
              </li>
            ))}
          </Panel>
        </div>
        <Panel title="Recent activity" count={recentActivity.length}>
          {recentActivity.map((x) => (
            <li key={x.text} className="py-2 text-sm">
              <p>{x.text}</p>
              <p className="text-xs text-muted-foreground"><EntityLink id={x.entityId} /> · {x.by} · {fmt(x.date)}</p>
            </li>
          ))}
        </Panel>
      </main>
    </div>
  );
}
