import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { WorkspaceNav } from "@/components/workspace-nav";
import { useWorkspace, workspaceQueryOptions } from "@/lib/workspace-query";
import { reviewChange } from "@/lib/workspace.functions";
import type { ChangeRequest } from "@/lib/workspace";

export const Route = createFileRoute("/_authenticated/approvals")({
  loader: ({ context }) => context.queryClient.ensureQueryData(workspaceQueryOptions),
  head: () => ({ meta: [
    { title: "Lighter — Approvals" },
    { name: "description", content: "Review pending entity and relationship changes with their complete reasons and field history." },
    { property: "og:title", content: "Lighter — Approvals" },
    { property: "og:description", content: "Maker-checker review for every record and relationship change." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Approvals,
});

function ChangeCard({ change }: { change: ChangeRequest }) {
  const workspace = useWorkspace();
  const review = useServerFn(reviewChange);
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const own = change.submittedBy === workspace.currentUser.id;
  const canReview = (workspace.currentUser.canReview || workspace.currentUser.isGod) && change.status === "pending" && (!own || workspace.currentUser.isGod);
  const target = workspace.nodes.find((node) => node.id === change.entityId)?.name
    ?? (change.proposedData["name"] as string)
    ?? "New record";
  const fields = workspace.audit.filter((entry) => entry.changeRequestId === change.id && entry.eventType !== "approval_completed");

  const pretty = (value: string | null) => {
    if (!value || value === "—") return "—";
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => typeof item === "object" && item ? (item.name || item.id || JSON.stringify(item)) : String(item)).join(", ") || "—";
      }
      if (typeof parsed === "object") return parsed.name || JSON.stringify(parsed);
    } catch { /* plain string */ }
    return value;
  };

  const label = (key: string) => key.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase()).replace("Id", "").trim();

  const decide = async (decision: "approved" | "rejected") => {
    setBusy(true);
    try {
      await review({ data: { changeId: change.id, decision } });
      await queryClient.invalidateQueries({ queryKey: workspaceQueryOptions.queryKey });
      toast.success(decision === "approved" ? "Change approved and applied" : "Change rejected; approved data is unchanged");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The review could not be completed");
    } finally { setBusy(false); }
  };

  return (
    <article className="rounded-xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1"><p className="text-xs uppercase tracking-widest text-brass">{change.targetType} · {change.operation}</p><h2 className="mt-1 font-display text-2xl">{target}</h2><p className="mt-1 text-xs text-muted-foreground">Submitted by {change.submittedByName} · {new Date(change.submittedAt).toLocaleString("en-GB")}</p></div>
        <span className={`rounded px-2 py-1 text-xs font-semibold ${change.status === "approved" ? "bg-risk-low/15 text-risk-low" : change.status === "rejected" ? "bg-risk-high/15 text-risk-high" : "bg-risk-med/15 text-risk-med"}`}>{change.status}</span>
      </div>
      <p className="mt-4 border-l-2 border-brass pl-3 text-sm"><span className="text-muted-foreground">Reason:</span> {change.reason}</p>
      <div className="mt-4 space-y-2">
        {fields.filter((entry, index, all) => all.findIndex((item) => item.fieldName === entry.fieldName && item.oldValue === entry.oldValue && item.newValue === entry.newValue) === index).map((entry) => (
          <div key={entry.id} className="grid gap-2 rounded-md bg-background p-3 text-sm sm:grid-cols-[160px_minmax(0,1fr)_minmax(0,1fr)]">
            <p className="font-medium text-foreground">{label(entry.fieldName)}</p>
            <p className="break-words text-muted-foreground"><span className="mr-2 text-[10px] uppercase">Old</span>{pretty(entry.oldValue)}</p>
            <p className="break-words"><span className="mr-2 text-[10px] uppercase text-muted-foreground">New</span>{pretty(entry.newValue)}</p>
          </div>
        ))}
      </div>
      {change.reviewedByName && <p className="mt-3 text-xs text-muted-foreground">Reviewed by {change.reviewedByName}{change.reviewedAt ? ` · ${new Date(change.reviewedAt).toLocaleString("en-GB")}` : ""}</p>}
      {change.status === "pending" && <div className="mt-5 flex flex-wrap items-center gap-2">
        {canReview ? <><Button size="sm" disabled={busy} onClick={() => decide("approved")}><Check aria-hidden /> Approve</Button><Button size="sm" variant="outline" disabled={busy} onClick={() => decide("rejected")}><X aria-hidden /> Reject</Button></> : <p className="text-xs text-muted-foreground">{own ? "You cannot review your own change; another authorised user is required." : workspace.currentUser.canReview ? "Review unavailable." : "Your role can submit changes but cannot review them."}</p>}
      </div>}
    </article>
  );
}

function Approvals() {
  const { changes } = useWorkspace();
  const [view, setView] = useState<"pending" | "history">("pending");
  const visible = changes.filter((change) => view === "history" ? change.status !== "pending" : change.status === "pending");
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-ink px-5 py-5"><div className="mx-auto max-w-7xl"><WorkspaceNav active="Approvals" /></div></header>
      <main className="mx-auto max-w-4xl px-5 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4"><div><h1 className="font-display text-3xl">Approvals</h1><p className="mt-1 text-sm text-muted-foreground">Approved data changes only after review by a different authorised user.</p></div><div className="flex gap-1 rounded-lg border border-border bg-card p-1"><Button size="sm" variant={view === "pending" ? "secondary" : "ghost"} onClick={() => setView("pending")}>Pending</Button><Button size="sm" variant={view === "history" ? "secondary" : "ghost"} onClick={() => setView("history")}>Reviewed</Button></div></div>
        <div className="mt-6 space-y-4">{visible.map((change) => <ChangeCard key={change.id} change={change} />)}{!visible.length && <p className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">{view === "pending" ? "No changes are waiting for review." : "No reviewed changes yet."}</p>}</div>
      </main>
    </div>
  );
}
