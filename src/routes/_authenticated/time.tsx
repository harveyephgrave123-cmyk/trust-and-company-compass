import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { WorkspaceNav } from "@/components/workspace-nav";
import { useWorkspace, workspaceQueryOptions } from "@/lib/workspace-query";
import { fmt } from "@/lib/entities";

export const Route = createFileRoute("/_authenticated/time")({
  loader: ({ context }) => context.queryClient.ensureQueryData(workspaceQueryOptions),
  head: () => ({ meta: [{ title: "Lighter — My Time" }] }),
  component: TimePage,
});

type Entry = {
  id: string;
  entityId: string;
  entityName: string;
  date: string;
  hours: number;
  chargeable: boolean;
  description: string;
  submitted: boolean;
  approved: boolean;
};

function TimePage() {
  const workspace = useWorkspace();
  const [view, setView] = useState<"day" | "week" | "month">("day");
  const [filter, setFilter] = useState<"all" | "submitted" | "unsubmitted">("all");
  const [entries, setEntries] = useState<Entry[]>([
    { id: "1", entityId: "c1", entityName: "Havelet Property Co. Ltd", date: "2026-12-13", hours: 2.5, chargeable: true, description: "Board pack review", submitted: true, approved: false },
    { id: "2", entityId: "c1", entityName: "Havelet Property Co. Ltd", date: "2026-12-13", hours: 1, chargeable: false, description: "Internal training", submitted: false, approved: false },
    { id: "3", entityId: "t1", entityName: "Ashworth Family Trust", date: "2026-12-12", hours: 3, chargeable: true, description: "Beneficiary query", submitted: true, approved: true },
  ]);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState({ entityId: "", hours: "", chargeable: true, description: "", date: new Date().toISOString().slice(0, 10) });

  const today = new Date().toISOString().slice(0, 10);
  const filtered = useMemo(() => {
    const now = new Date();
    return entries.filter((e) => {
      const d = new Date(e.date);
      if (view === "day") return e.date === today;
      if (view === "week") {
        const start = new Date(now); start.setDate(now.getDate() - now.getDay());
        return d >= start;
      }
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).filter((e) => filter === "all" ? true : filter === "submitted" ? e.submitted : !e.submitted);
  }, [entries, view, filter, today]);

  const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri"];
  const weekBars = useMemo(() => {
    const now = new Date();
    const start = new Date(now); start.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    return weekDays.map((label, i) => {
      const d = new Date(start); d.setDate(start.getDate() + i);
      const key = d.toISOString().slice(0, 10);
      const dayEntries = entries.filter((e) => e.date === key);
      const ch = dayEntries.filter((e) => e.chargeable).reduce((s, e) => s + e.hours, 0);
      const tot = dayEntries.reduce((s, e) => s + e.hours, 0);
      return { label, pct: tot ? Math.round((ch / tot) * 100) : 0, hours: tot };
    });
  }, [entries]);
  const chargeable = entries.filter((e) => e.chargeable).reduce((s, e) => s + e.hours, 0);
  const total = entries.reduce((s, e) => s + e.hours, 0);
  const recoverability = total ? Math.round((chargeable / total) * 100) : 0;
  const target = 75;

  const addEntry = () => {
    const entity = workspace.nodes.find((n) => n.id === form.entityId);
    if (!entity || !form.hours) return;
    setEntries((prev) => [{
      id: crypto.randomUUID(),
      entityId: entity.id,
      entityName: entity.name,
      date: form.date,
      hours: Number(form.hours),
      chargeable: form.chargeable,
      description: form.description,
      submitted: false,
      approved: false,
    }, ...prev]);
    setAdding(false);
    setForm({ entityId: "", hours: "", chargeable: true, description: "", date: today });
  };

  const submit = (id: string) => setEntries((prev) => prev.map((e) => e.id === id ? { ...e, submitted: true } : e));

  const startEdit = (e: Entry) => {
    setEditing(e.id);
    setForm({ entityId: e.entityId, hours: String(e.hours), chargeable: e.chargeable, description: e.description, date: e.date });
  };

  const saveEdit = () => {
    if (!editing || !form.hours) return;
    const entity = workspace.nodes.find((n) => n.id === form.entityId);
    setEntries((prev) => prev.map((e) => e.id === editing ? {
      ...e,
      entityId: form.entityId,
      entityName: entity?.name ?? e.entityName,
      hours: Number(form.hours),
      chargeable: form.chargeable,
      description: form.description,
      date: form.date,
    } : e));
    setEditing(null);
    setForm({ entityId: "", hours: "", chargeable: true, description: "", date: today });
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-ink text-ink-foreground">
        <div className="mx-auto max-w-5xl px-5 py-5">
          <WorkspaceNav active="My Time" />
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-3xl">My Time</h1>
          <Button size="sm" onClick={() => setAdding((v) => !v)}>{adding ? "Cancel" : "Add time"}</Button>
        </div>

        <div className="mb-6 rounded-lg border border-border bg-card p-4">
          <div className="mb-2 flex justify-between text-sm">
            <span>Recoverability</span>
            <span className={recoverability >= target ? "text-risk-low" : "text-risk-med"}>{recoverability}% <span className="text-muted-foreground">(target {target}%)</span></span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full bg-brass" style={{ width: `${Math.min(recoverability, 100)}%` }} />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Chargeable {chargeable}h · Total {total}h</p>
        </div>

        <div className="mb-6 rounded-lg border border-border bg-card p-4">
          <p className="mb-3 text-sm font-medium">Recoverability this week</p>
          <div className="flex items-end justify-between gap-2 h-32">
            {weekBars.map((b) => (
              <div key={b.label} className="flex flex-1 flex-col items-center gap-1">
                <div className="relative w-full max-w-[48px] flex-1">
                  <div className="absolute bottom-0 left-0 right-0 rounded-t bg-brass" style={{ height: `${b.pct}%` }} />
                </div>
                <span className="text-[10px] text-muted-foreground">{b.label}</span>
                <span className="text-[10px] font-medium">{b.pct}%</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mb-4 flex flex-wrap gap-2">
          {(["day", "week", "month"] as const).map((v) => (
            <button key={v} onClick={() => setView(v)} className={`rounded-full px-3 py-1 text-xs ${view === v ? "bg-brass text-ink" : "bg-muted text-muted-foreground"}`}>{v[0].toUpperCase() + v.slice(1)}</button>
          ))}
          <span className="mx-2 text-muted-foreground">|</span>
          {(["all", "submitted", "unsubmitted"] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={`rounded-full px-3 py-1 text-xs ${filter === f ? "bg-brass text-ink" : "bg-muted text-muted-foreground"}`}>{f[0].toUpperCase() + f.slice(1)}</button>
          ))}
        </div>

        {editing && (
          <div className="mb-4 space-y-2 rounded-lg border border-border bg-card p-4">
            <p className="text-sm font-medium">Edit entry</p>
            <select value={form.entityId} onChange={(e) => setForm({ ...form, entityId: e.target.value })} className="w-full rounded border border-border bg-background px-3 py-2 text-sm">
              <option value="">Select entity</option>
              {workspace.nodes.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}
            </select>
            <div className="flex gap-2">
              <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="rounded border border-border bg-background px-3 py-2 text-sm" />
              <input type="number" step="0.25" placeholder="Hours" value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} className="w-24 rounded border border-border bg-background px-3 py-2 text-sm" />
            </div>
            <input placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded border border-border bg-background px-3 py-2 text-sm" />
            <div className="flex gap-2">
              <button type="button" onClick={() => setForm({ ...form, chargeable: true })} className={`rounded px-3 py-1 text-xs ${form.chargeable ? "bg-brass text-ink" : "bg-muted"}`}>Chargeable</button>
              <button type="button" onClick={() => setForm({ ...form, chargeable: false })} className={`rounded px-3 py-1 text-xs ${!form.chargeable ? "bg-brass text-ink" : "bg-muted"}`}>Non-chargeable</button>
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={saveEdit}>Save changes</Button>
              <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
            </div>
          </div>
        )}
        {adding && (
          <div className="mb-4 space-y-2 rounded-lg border border-border bg-card p-4">
            <select value={form.entityId} onChange={(e) => setForm({ ...form, entityId: e.target.value })} className="w-full rounded border border-border bg-background px-3 py-2 text-sm">
              <option value="">Select entity</option>
              {workspace.nodes.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}
            </select>
            <div className="flex gap-2">
              <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="rounded border border-border bg-background px-3 py-2 text-sm" />
              <input type="number" step="0.25" placeholder="Hours" value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} className="w-24 rounded border border-border bg-background px-3 py-2 text-sm" />
            </div>
            <input placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded border border-border bg-background px-3 py-2 text-sm" />
            <div className="flex gap-2">
              <button type="button" onClick={() => setForm({ ...form, chargeable: true })} className={`rounded px-3 py-1 text-xs ${form.chargeable ? "bg-brass text-ink" : "bg-muted"}`}>Chargeable</button>
              <button type="button" onClick={() => setForm({ ...form, chargeable: false })} className={`rounded px-3 py-1 text-xs ${!form.chargeable ? "bg-brass text-ink" : "bg-muted"}`}>Non-chargeable</button>
            </div>
            <Button size="sm" onClick={addEntry}>Save entry</Button>
          </div>
        )}

        {filtered.length === 0 ? (
          <p className="text-sm text-muted-foreground">No entries for this period.</p>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border bg-card">
            {filtered.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                <div>
                  <p className="font-medium">{e.entityName}</p>
                  <p className="text-xs text-muted-foreground">{e.description || "No description"} · {fmt(e.date)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-muted-foreground">{e.hours}h</span>
                  <span className={`rounded px-2 py-0.5 text-[10px] font-semibold ${e.chargeable ? "bg-risk-low/15 text-risk-low" : "bg-muted text-muted-foreground"}`}>{e.chargeable ? "Chargeable" : "Non-chargeable"}</span>
                  <span className={`rounded px-2 py-0.5 text-[10px] font-semibold ${e.submitted ? "bg-brass/15 text-brass" : "bg-risk-med/15 text-risk-med"}`}>{e.submitted ? (e.approved ? "Approved" : "Submitted") : "Unsubmitted"}</span>
                  {!e.submitted && (
                    <>
                      <Button size="sm" variant="outline" onClick={() => startEdit(e)}>Edit</Button>
                      <Button size="sm" variant="outline" onClick={() => submit(e.id)}>Submit</Button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        <p className="mt-6 text-xs text-muted-foreground">Submitted and approved time feeds into entity WIP and can be progressed to billing.</p>
      </main>
    </div>
  );
}
