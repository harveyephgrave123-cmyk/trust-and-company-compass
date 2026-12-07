import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { RecordNode } from "@/lib/relationships";
import type { WorkspaceRelationship } from "@/lib/workspace";
import { submitRelationshipChange } from "@/lib/workspace.functions";
import { workspaceQueryOptions } from "@/lib/workspace-query";

type Mode = "list" | "add" | "edit" | "remove";

export function RelationshipManager({ focusId, nodes, relationships }: { focusId: string; nodes: RecordNode[]; relationships: WorkspaceRelationship[] }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("list");
  const [selected, setSelected] = useState<WorkspaceRelationship>();
  const [form, setForm] = useState({ from: focusId, to: "", role: "", detail: "", reason: "" });
  const [saving, setSaving] = useState(false);
  const submit = useServerFn(submitRelationshipChange);
  const queryClient = useQueryClient();
  const direct = relationships.filter((relationship) => relationship.from === focusId || relationship.to === focusId);
  const name = (id: string) => nodes.find((node) => node.id === id)?.name ?? id;

  const start = (nextMode: Mode, relationship?: WorkspaceRelationship) => {
    setSelected(relationship);
    setMode(nextMode);
    setForm(relationship ? { from: relationship.from, to: relationship.to, role: relationship.role, detail: relationship.detail ?? "", reason: "" } : { from: focusId, to: "", role: "", detail: "", reason: "" });
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (form.reason.trim().length < 3) { toast.error("Explain the reason for this change"); return; }
    if (mode !== "remove" && (!form.from || !form.to || !form.role.trim())) { toast.error("Both records and a relationship role are required"); return; }
    if (form.from === form.to) { toast.error("A record cannot relate to itself"); return; }
    setSaving(true);
    try {
      const operation = mode === "add" ? "create" : mode === "edit" ? "update" : "remove";
      await submit({ data: {
        relationshipId: selected?.id ?? crypto.randomUUID(),
        operation,
        changes: operation === "remove" ? {} : { from: form.from, to: form.to, role: form.role.trim(), detail: form.detail.trim() },
        reason: form.reason.trim(),
      } });
      await queryClient.invalidateQueries({ queryKey: workspaceQueryOptions.queryKey });
      toast.success("Relationship change submitted for approval");
      setMode("list");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The relationship could not be changed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => { setOpen(true); setMode("list"); }}>Manage relationships</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{mode === "list" ? "Relationships" : mode === "add" ? "Add a relationship" : mode === "edit" ? "Edit relationship" : "Remove relationship"}</DialogTitle>
            <DialogDescription>Approved maps change only after another authorised user approves the request.</DialogDescription>
          </DialogHeader>
          {mode === "list" ? (
            <div>
              <Button size="sm" onClick={() => start("add")}><Plus aria-hidden /> Add relationship</Button>
              <ul className="mt-4 divide-y divide-border">
                {direct.map((relationship) => (
                  <li key={relationship.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                    <div className="min-w-0 flex-1"><p className="font-medium">{name(relationship.from)} <span className="text-muted-foreground">→</span> {name(relationship.to)}</p><p className="text-xs text-muted-foreground">{relationship.role}{relationship.detail ? ` · ${relationship.detail}` : ""}</p></div>
                    <Button variant="ghost" size="icon" aria-label={`Edit ${relationship.role} relationship`} onClick={() => start("edit", relationship)}><Pencil aria-hidden /></Button>
                    <Button variant="ghost" size="icon" aria-label={`Remove ${relationship.role} relationship`} onClick={() => start("remove", relationship)}><Trash2 aria-hidden /></Button>
                  </li>
                ))}
              </ul>
              {!direct.length && <p className="py-6 text-sm text-muted-foreground">No approved relationships yet.</p>}
            </div>
          ) : (
            <form id="relationship-editor-form" onSubmit={save} className="space-y-4">
              {mode !== "remove" ? <>
                <div className="grid gap-4 sm:grid-cols-2">
                  {(["from", "to"] as const).map((key) => <div key={key} className="space-y-2"><Label>{key === "from" ? "From record" : "To record"}</Label><Select value={form[key]} onValueChange={(value) => setForm((current) => ({ ...current, [key]: value }))}><SelectTrigger aria-label={key === "from" ? "From record" : "To record"}><SelectValue placeholder="Select a record" /></SelectTrigger><SelectContent>{nodes.map((node) => <SelectItem key={node.id} value={node.id}>{node.name} · {node.kind}</SelectItem>)}</SelectContent></Select></div>)}
                </div>
                <div className="space-y-2"><Label htmlFor="relationship-role">Relationship role</Label><Input id="relationship-role" value={form.role} onChange={(event) => setForm((current) => ({ ...current, role: event.target.value }))} placeholder="Trustee, Director, Shareholder…" /></div>
                <div className="space-y-2"><Label htmlFor="relationship-detail">Detail (optional)</Label><Input id="relationship-detail" value={form.detail} onChange={(event) => setForm((current) => ({ ...current, detail: event.target.value }))} placeholder="60% interest" /></div>
              </> : <p className="rounded-md bg-background p-4 text-sm">{selected && `${name(selected.from)} → ${name(selected.to)} · ${selected.role}`}</p>}
              <div className="space-y-2"><Label htmlFor="relationship-reason">Reason for change</Label><Textarea id="relationship-reason" value={form.reason} onChange={(event) => setForm((current) => ({ ...current, reason: event.target.value }))} required /></div>
              <p className="text-xs text-muted-foreground">The request and its reason will appear permanently in both records’ Entity History.</p>
            </form>
          )}
          <DialogFooter>
            {mode === "list" ? <Button variant="outline" onClick={() => setOpen(false)}>Done</Button> : <><Button variant="outline" onClick={() => setMode("list")}>Back</Button><Button type="submit" form="relationship-editor-form" variant={mode === "remove" ? "destructive" : "default"} disabled={saving}>{saving ? "Submitting…" : "Submit for approval"}</Button></>}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
