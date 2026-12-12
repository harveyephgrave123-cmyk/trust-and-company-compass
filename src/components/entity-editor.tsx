import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { Entity } from "@/lib/entities";
import type { NodeKind, RecordNode } from "@/lib/relationships";
import { changedFields, recordFromNode, validateRecord } from "@/lib/record-editing";
import { submitEntityChange } from "@/lib/workspace.functions";
import { useWorkspace } from "@/lib/workspace-query";

const kinds: NodeKind[] = ["Trust", "Company", "Foundation", "Partnership", "Individual"];
const fieldLabels: Record<string, string> = { name: "Name", ref: "Reference", detail: "Summary", jurisdiction: "Jurisdiction", status: "Status", administrator: "Administrator" };

export function EntityEditor({ open, onOpenChange, node, entity }: { open: boolean; onOpenChange: (open: boolean) => void; node?: RecordNode | undefined; entity?: Entity | undefined }) {
  const [form, setForm] = useState<Record<string, unknown>>({});
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const submit = useServerFn(submitEntityChange);
  const queryClient = useQueryClient();
  const workspace = useWorkspace();
  const isGod = workspace.currentUser.isGod;

  useEffect(() => {
    if (!open) return;
    setForm({ ...recordFromNode(node), ...(entity ? {
      jurisdiction: entity.jurisdiction,
      status: entity.status,
      risk: entity.risk,
      administrator: entity.administrator,
    } : {}) });
    setReason("");
  }, [open, node, entity]);

  const set = (key: string, value: unknown) => setForm((current) => ({ ...current, [key]: value }));
  const kind = String(form["kind"] ?? "Trust");

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const validation = validateRecord(form);
    if (validation) { toast.error(validation); return; }
    if (!isGod && reason.trim().length < 3) { toast.error("Explain the reason for this change"); return; }
    const before = { ...recordFromNode(node), ...(entity ? { jurisdiction: entity.jurisdiction, status: entity.status, risk: entity.risk, administrator: entity.administrator } : {}) };
    const after: Record<string, unknown> = { ...form };
    if (kind !== "Individual" && kind !== "Partnership") after["type"] = kind;
    const changes = node ? changedFields(before, after) : after;
    if (!Object.keys(changes).length) { toast.error("No fields have changed"); return; }
    setSaving(true);
    try {
      await submit({ data: { entityId: node?.id ?? crypto.randomUUID(), operation: node ? "update" : "create", changes, reason: reason.trim() } });
      await queryClient.invalidateQueries({ queryKey: workspaceQueryOptions.queryKey });
      toast.success(node ? "Change submitted for approval" : "New record submitted for approval");
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The change could not be submitted");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{node ? `Edit ${node.name}` : "Create a record"}</DialogTitle>
          <DialogDescription>{isGod ? "God can apply changes immediately with no approval required." : "Nothing changes in the approved record until another authorised user approves it."}</DialogDescription>
        </DialogHeader>
        <form id="entity-editor-form" onSubmit={save} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2"><Label htmlFor="record-name">Name</Label><Input id="record-name" value={String(form["name"] ?? "")} onChange={(event) => set("name", event.target.value)} autoFocus /></div>
            <div className="space-y-2"><Label>Record type</Label><Select value={kind} onValueChange={(value) => set("kind", value)} disabled={Boolean(node)}><SelectTrigger aria-label="Record type"><SelectValue /></SelectTrigger><SelectContent>{kinds.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select></div>
            <div className="space-y-2"><Label htmlFor="record-ref">Reference</Label><Input id="record-ref" value={String(form["ref"] ?? "")} onChange={(event) => set("ref", event.target.value)} placeholder={kind === "Individual" ? "—" : "TR-00001"} /></div>
            {Object.entries(fieldLabels).filter(([key]) => !["name", "ref"].includes(key) && (kind !== "Individual" || key === "detail")).map(([key, label]) => (
              <div key={key} className={`space-y-2 ${key === "detail" ? "sm:col-span-2" : ""}`}><Label htmlFor={`record-${key}`}>{label}</Label><Input id={`record-${key}`} value={String(form[key] ?? "")} onChange={(event) => set(key, event.target.value)} /></div>
            ))}
            {kind !== "Individual" && kind !== "Partnership" && <div className="space-y-2"><Label>Risk rating</Label><Select value={String(form["risk"] ?? "Low")} onValueChange={(value) => set("risk", value)}><SelectTrigger aria-label="Risk rating"><SelectValue /></SelectTrigger><SelectContent>{["Low", "Medium", "High"].map((risk) => <SelectItem key={risk} value={risk}>{risk}</SelectItem>)}</SelectContent></Select></div>}
          </div>
          {isGod ? null : <div className="space-y-2"><Label htmlFor="change-reason">Reason for change</Label><Textarea id="change-reason" value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Why is this change needed?" required /></div>}
          <p className="text-xs text-muted-foreground">{isGod ? "Applied immediately by God." : "Your name, the date and time, every changed field and this reason will be kept permanently in Entity History."}</p>
        </form>
        <DialogFooter><Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button><Button type="submit" form="entity-editor-form" disabled={saving}>{saving ? (isGod ? "Applying…" : "Submitting…") : (isGod ? "Apply directly" : "Submit for approval")}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
