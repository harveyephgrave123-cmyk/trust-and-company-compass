import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { WorkspaceNav } from "@/components/workspace-nav";
import { useWorkspace, workspaceQueryOptions } from "@/lib/workspace-query";
import { fmt } from "@/lib/entities";

export const Route = createFileRoute("/_authenticated/screening")({
  loader: ({ context }) => context.queryClient.ensureQueryData(workspaceQueryOptions),
  head: () => ({ meta: [{ title: "Lighter — Screening" }] }),
  component: ScreeningPage,
});

type Hit = { id: string; name: string; kind: string; match: string; status: "Open" | "Cleared" | "Escalated"; date: string };

function ScreeningPage() {
  const workspace = useWorkspace();
  const [hits, setHits] = useState<Hit[]>([
    { id: "1", name: "Fyodor Dostovesky", kind: "Connected party", match: "Possible PEP match", status: "Open", date: "2026-12-13" },
    { id: "2", name: "Havelet Property Co. Ltd", kind: "Company", match: "Adverse media mention", status: "Open", date: "2026-12-12" },
  ]);

  const setStatus = (id: string, status: Hit["status"]) => setHits((prev) => prev.map((h) => h.id === id ? { ...h, status } : h));

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-ink text-ink-foreground">
        <div className="mx-auto max-w-5xl px-5 py-5">
          <WorkspaceNav active="Screening" />
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-6">
        <h1 className="mb-4 font-display text-3xl">Screening results</h1>
        <p className="mb-4 text-sm text-muted-foreground">Overnight screening hits against entities and connected parties.</p>
        {hits.length === 0 ? <p className="text-sm text-muted-foreground">No open hits.</p> : (
          <ul className="divide-y divide-border rounded-lg border border-border bg-card">
            {hits.map((h) => (
              <li key={h.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                <div>
                  <p className="font-medium">{h.name}</p>
                  <p className="text-xs text-muted-foreground">{h.kind} · {h.match} · {fmt(h.date)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`rounded px-2 py-0.5 text-[10px] font-semibold ${h.status === "Open" ? "bg-risk-high/15 text-risk-high" : h.status === "Escalated" ? "bg-risk-med/15 text-risk-med" : "bg-risk-low/15 text-risk-low"}`}>{h.status}</span>
                  {h.status === "Open" && (
                    <>
                      <Button size="sm" variant="outline" onClick={() => setStatus(h.id, "Cleared")}>Clear</Button>
                      <Button size="sm" variant="outline" onClick={() => setStatus(h.id, "Escalated")}>Escalate</Button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
