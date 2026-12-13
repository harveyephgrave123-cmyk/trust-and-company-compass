import { createFileRoute, Link } from "@tanstack/react-router";
import { fmt } from "@/lib/entities";
import { useWorkspace, workspaceQueryOptions } from "@/lib/workspace-query";
import { cddAlerts } from "@/lib/cdd";
import { splitReviews } from "@/lib/dashboard";
import { WorkspaceNav } from "@/components/workspace-nav";

export const Route = createFileRoute("/_authenticated/reminders")({
  loader: ({ context }) => context.queryClient.ensureQueryData(workspaceQueryOptions),
  head: () => ({ meta: [{ title: "Lighter — Reminders" }] }),
  component: Reminders,
});

const TODAY = "2026-11-27";

function Reminders() {
  const workspace = useWorkspace();
  const { overdue, upcoming } = splitReviews(TODAY, workspace.entities);
  const alerts = cddAlerts(TODAY);
  const screeningDue = workspace.entities.filter((e) => (e as any).nextScreening && (e as any).nextScreening <= TODAY);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-ink px-5 py-5"><div className="mx-auto max-w-7xl"><WorkspaceNav active="Reminders" /></div></header>
      <main className="mx-auto max-w-4xl px-5 py-8">
        <h1 className="font-display text-3xl">Reminders</h1>
        <p className="mt-1 text-sm text-muted-foreground">Items that would be emailed overnight. Production will send these automatically.</p>

        <section className="mt-6 rounded-lg border border-border bg-card p-5">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">Overdue reviews ({overdue.length})</h2>
          <ul className="mt-3 divide-y divide-border">
            {overdue.map((r) => (
              <li key={r.entity.id + r.label} className="flex justify-between py-2 text-sm">
                <Link to="/" search={{ q: r.entity.name, id: r.entity.id, tab: "overview" }} className="hover:text-brass">{r.entity.name} — {r.label}</Link>
                <span className="text-risk-high">{fmt(r.due)}</span>
              </li>
            ))}
            {!overdue.length && <li className="py-2 text-sm text-muted-foreground">None</li>}
          </ul>
        </section>

        <section className="mt-4 rounded-lg border border-border bg-card p-5">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">CDD alerts ({alerts.length})</h2>
          <ul className="mt-3 divide-y divide-border">
            {alerts.slice(0, 10).map((a) => (
              <li key={a.subject.id + a.type + a.kind} className="flex justify-between py-2 text-sm">
                <span>{a.subject.name} — {a.type}</span>
                <span className="text-muted-foreground">{a.kind}</span>
              </li>
            ))}
            {!alerts.length && <li className="py-2 text-sm text-muted-foreground">None</li>}
          </ul>
        </section>

        <section className="mt-4 rounded-lg border border-border bg-card p-5">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">Screening due ({screeningDue.length})</h2>
          <ul className="mt-3 divide-y divide-border">
            {screeningDue.map((e) => (
              <li key={e.id} className="flex justify-between py-2 text-sm">
                <Link to="/" search={{ q: e.name, id: e.id, tab: "overview" }} className="hover:text-brass">{e.name}</Link>
                <span className="text-muted-foreground">Next {(e as any).nextScreening}</span>
              </li>
            ))}
            {!screeningDue.length && <li className="py-2 text-sm text-muted-foreground">None scheduled</li>}
          </ul>
        </section>
      </main>
    </div>
  );
}
