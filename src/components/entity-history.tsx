import { useState } from "react";
import { LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "@/lib/workspace-query";

const filters = [
  ["all", "All"],
  ["changes", "Changes"],
  ["review_completed", "Reviews completed"],
  ["document_uploaded", "Documents uploaded"],
  ["relationships", "Relationships"],
] as const;

const eventLabels: Record<string, string> = {
  change: "Change",
  approval_completed: "Approval",
  review_completed: "Review completed",
  document_uploaded: "Document uploaded",
  relationship_added: "Relationship added",
  relationship_removed: "Relationship removed",
  relationship_changed: "Relationship changed",
};

function displayValue(value: string | null) {
  if (!value) return "—";
  if (value.length <= 180) return value;
  return `${value.slice(0, 177)}…`;
}

export function EntityHistory({ entityId }: { entityId: string }) {
  const { audit, changes, nodes } = useWorkspace();
  const [filter, setFilter] = useState<(typeof filters)[number][0]>("all");
  const [showAll, setShowAll] = useState(false);
  const name = nodes.find((node) => node.id === entityId)?.name ?? "Record";
  const records = audit.filter((entry) => entry.entityId === entityId).filter((entry) => {
    if (filter === "all") return true;
    if (filter === "changes") return ["change", "approval_completed", "relationship_changed"].includes(entry.eventType);
    if (filter === "relationships") return entry.eventType.startsWith("relationship_");
    return entry.eventType === filter;
  });

  return (
    <section className="mx-auto max-w-4xl rounded-xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-5">
        <div><h2 className="font-display text-3xl">Entity History</h2><p className="mt-1 text-sm text-muted-foreground">{name} · permanent, read-only history</p></div>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground"><LockKeyhole className="h-3.5 w-3.5" aria-hidden /> Audit entries cannot be deleted</span>
      </div>
      <div className="flex flex-wrap gap-2 py-4" aria-label="History filters">
        {filters.map(([id, label]) => <Button key={id} variant={filter === id ? "secondary" : "ghost"} size="sm" aria-pressed={filter === id} onClick={() => { setFilter(id); setShowAll(false); }}>{label}</Button>)}
      </div>
      {records.length === 0 ? <p className="py-8 text-sm text-muted-foreground">No history in this category.</p> : (
        <ol className="divide-y divide-border">
          {(showAll ? records : records.slice(0, 10)).map((entry) => {
            const request = changes.find((change) => change.id === entry.changeRequestId);
            return (
              <li key={entry.id} className="py-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium">{eventLabels[entry.eventType] ?? entry.eventType}</span>
                  <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">{entry.fieldName}</span>
                  {request && <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${request.status === "approved" ? "bg-risk-low/15 text-risk-low" : request.status === "rejected" ? "bg-risk-high/15 text-risk-high" : "bg-risk-med/15 text-risk-med"}`}>{request.status}</span>}
                  <time className="ml-auto text-xs text-muted-foreground" dateTime={entry.createdAt}>{new Date(entry.createdAt).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</time>
                </div>
                <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                  <div className="rounded-md bg-background p-3"><p className="mb-1 text-[10px] uppercase tracking-widest text-muted-foreground">Old value</p><p className="break-words text-muted-foreground">{displayValue(entry.oldValue)}</p></div>
                  <div className="rounded-md bg-background p-3"><p className="mb-1 text-[10px] uppercase tracking-widest text-muted-foreground">New value</p><p className="break-words">{displayValue(entry.newValue)}</p></div>
                </div>
                <p className="mt-2 text-sm"><span className="font-medium">{entry.actorName}</span><span className="text-muted-foreground"> · {entry.reason}</span></p>
                {request?.reviewedByName && <p className="mt-1 text-xs text-muted-foreground">Reviewed by {request.reviewedByName}{request.reviewedAt ? ` · ${new Date(request.reviewedAt).toLocaleString("en-GB")}` : ""}</p>}
              </li>
            );
          })}
        </ol>
      )}
      {records.length > 10 && <Button variant="ghost" size="sm" className="mt-3" onClick={() => setShowAll((value) => !value)}>{showAll ? "Show less" : `Show all ${records.length} entries`}</Button>}
    </section>
  );
}
