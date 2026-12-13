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
import { submitEntityChange, reviewChange, submitRelationshipChange } from "@/lib/workspace.functions";
import { useWorkspace, workspaceQueryOptions } from "@/lib/workspace-query";

const kinds: NodeKind[] = ["Trust", "Company", "Foundation", "Partnership", "Individual", "ConnectedParty"];
const fieldLabels: Record<string, string> = { name: "Name", ref: "Reference", detail: "Summary", jurisdiction: "Jurisdiction", status: "Status", administrator: "Administrator" };

function PartyList({ label, value, onChange }: { label: string; value: { name: string; role: string; detail?: string; from?: string }[]; onChange: (v: { name: string; role: string; detail?: string; from?: string }[]) => void }) {
  const add = () => onChange([...value, { name: "", role: label.slice(0, -1), detail: "", from: "" }]);
  const update = (i: number, patch: Partial<{ name: string; role: string; detail?: string; from?: string }>) => onChange(value.map((p, idx) => idx === i ? { ...p, ...patch } : p));
  const remove = (i: number) => onChange(value.filter((_, idx) => idx !== i));
  return (
    <div className="space-y-2 sm:col-span-2">
      <div className="flex items-center justify-between"><Label>{label}</Label><Button type="button" variant="outline" size="sm" onClick={add}>Add</Button></div>
      {value.length === 0 && <p className="text-xs text-muted-foreground">None yet</p>}
      {value.map((party, i) => (
        <div key={i} className="grid grid-cols-[1fr_1fr_auto_auto] gap-2">
          <Input placeholder="Name" value={party.name} onChange={(e) => update(i, { name: e.target.value })} />
          <Input placeholder="Role / detail" value={party.detail ?? party.role} onChange={(e) => update(i, { detail: e.target.value })} />
          <Input type="date" aria-label="Date became" value={party.from ?? ""} onChange={(e) => update(i, { from: e.target.value })} title="Date they became this" />
          <Button type="button" variant="ghost" size="sm" onClick={() => remove(i)}>Remove</Button>
        </div>
      ))}
    </div>
  );
}

export function EntityEditor({ open, onOpenChange, node, entity }: { open: boolean; onOpenChange: (open: boolean) => void; node?: RecordNode | undefined; entity?: Entity | undefined }) {
  const [form, setForm] = useState<Record<string, unknown>>({});
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const submit = useServerFn(submitEntityChange);
  const review = useServerFn(reviewChange);
  const submitRel = useServerFn(submitRelationshipChange);
  const queryClient = useQueryClient();
  const workspace = useWorkspace();
  const isGod = workspace.currentUser.isGod;

  useEffect(() => {
    if (!open) return;
    const base = { ...recordFromNode(node), ...(entity ? {
      jurisdiction: entity.jurisdiction,
      status: entity.status,
      risk: entity.risk,
      administrator: entity.administrator,
    } : {}) };
    // Pre-fill type-specific fields when editing
    if (entity) {
      if ((entity as any).connections) base["connections"] = (entity as any).connections;
      if ((entity as any).connectionNature) base["connectionNature"] = (entity as any).connectionNature;
      if ((entity as any).relevance) base["relevance"] = (entity as any).relevance;
      if ((entity as any).connectionFrom) base["connectionFrom"] = (entity as any).connectionFrom;
      if ((entity as any).partyType) base["partyType"] = (entity as any).partyType;
      if ((entity as any).lastScreened) base["lastScreened"] = (entity as any).lastScreened;
      if ((entity as any).nextScreening) base["nextScreening"] = (entity as any).nextScreening;
    }
    setForm(base);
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
    if (!node && !after["ref"]) {
      const prefix = kind === "Trust" ? "TR" : kind === "Company" ? "CO" : kind === "Foundation" ? "FD" : kind === "Partnership" ? "LP" : kind === "ConnectedParty" ? "CP" : "ID";
      after["ref"] = `${prefix}-${Date.now().toString().slice(-6)}`;
    }
    const changes = node ? changedFields(before, after) : after;
    if (!Object.keys(changes).length) { toast.error("No fields have changed"); return; }
    setSaving(true);
    try {
      const result = await submit({ data: { entityId: node?.id ?? crypto.randomUUID(), operation: node ? "update" : "create", changes, reason: isGod ? (reason.trim() || "Applied by God") : reason.trim() } });
      if (isGod && result?.id) {
        await review({ data: { changeId: result.id, decision: "approved" } });
      }
      // Write formal relationships for ConnectedParty connections
      if (kind === "ConnectedParty" && Array.isArray(after["connections"])) {
        const partyId = node?.id ?? (result as any)?.entityId;
        for (const conn of after["connections"] as { id: string; name: string }[]) {
          if (!conn.id || !partyId) continue;
          try {
            await submitRel({ data: { relationshipId: crypto.randomUUID(), operation: "create", changes: { from: partyId, to: conn.id, role: String(after["connectionNature"] || "Connected"), detail: String(after["relevance"] || "") }, reason: isGod ? "Applied by God" : reason.trim() } });
          } catch { /* relationship may already exist */ }
        }
      }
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
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{node ? `Edit ${node.name}` : "Create a record"}</DialogTitle>
          <DialogDescription>{isGod ? "God can apply changes immediately with no approval required." : "Nothing changes in the approved record until another authorised user approves it."}</DialogDescription>
        </DialogHeader>
        <form id="entity-editor-form" onSubmit={save} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2"><Label htmlFor="record-name">Name</Label><Input id="record-name" value={String(form["name"] ?? "")} onChange={(event) => set("name", event.target.value)} autoFocus /></div>
            <div className="space-y-2"><Label>Record type</Label><Select value={kind} onValueChange={(value) => set("kind", value)} disabled={Boolean(node)}><SelectTrigger aria-label="Record type"><SelectValue /></SelectTrigger><SelectContent>{kinds.map((item) => <SelectItem key={item} value={item}>{item === "ConnectedParty" ? "Connected third party" : item}</SelectItem>)}</SelectContent></Select></div>
            <div className="space-y-2"><Label>Reference</Label><Input value={node ? String(form["ref"] ?? "") : "Assigned automatically"} disabled className="bg-muted" /></div>
            {Object.entries(fieldLabels).filter(([key]) => !["name", "ref"].includes(key) && (kind !== "Individual" || key === "detail") && !(kind === "ConnectedParty" && key === "administrator")).map(([key, label]) => (
              <div key={key} className={`space-y-2 ${key === "detail" ? "sm:col-span-2" : ""}`}><Label htmlFor={`record-${key}`}>{label}</Label><Input id={`record-${key}`} value={String(form[key] ?? "")} onChange={(event) => set(key, event.target.value)} /></div>
            ))}
            {kind !== "Individual" && kind !== "Partnership" && <div className="space-y-2"><Label>Risk rating</Label><Select value={String(form["risk"] ?? "Low")} onValueChange={(value) => set("risk", value)}><SelectTrigger aria-label="Risk rating"><SelectValue /></SelectTrigger><SelectContent>{["Low", "Medium", "High"].map((risk) => <SelectItem key={risk} value={risk}>{risk}</SelectItem>)}</SelectContent></Select></div>}

            {kind === "Trust" && <>
              <div className="space-y-2"><Label>Date settled</Label><Input type="date" value={String(form["settled"] ?? "")} onChange={(e) => set("settled", e.target.value)} /></div>
              <div className="space-y-2"><Label>Perpetuity date</Label><Input type="date" value={String(form["perpetuity"] ?? "")} onChange={(e) => set("perpetuity", e.target.value)} /></div>
              <div className="space-y-2 sm:col-span-2"><Label>Purpose / type of trust</Label><Input value={String(form["purpose"] ?? "")} onChange={(e) => set("purpose", e.target.value)} placeholder="Discretionary family trust, charitable, etc." /></div>
              <PartyList label="Settlor" value={(form["settlor"] as any[]) ?? []} onChange={(v) => set("settlor", v)} />
              <PartyList label="Trustees" value={(form["trustees"] as any[]) ?? []} onChange={(v) => set("trustees", v)} />
              <PartyList label="Beneficiaries" value={(form["beneficiaries"] as any[]) ?? []} onChange={(v) => set("beneficiaries", v)} />
            </>}

            {kind === "Company" && <>
              <div className="space-y-2"><Label>Incorporation date</Label><Input type="date" value={String(form["incorporated"] ?? "")} onChange={(e) => set("incorporated", e.target.value)} /></div>
              <div className="space-y-2"><Label>Company number</Label><Input value={String(form["companyNumber"] ?? "")} onChange={(e) => set("companyNumber", e.target.value)} /></div>
              <div className="space-y-2 sm:col-span-2"><Label>Registered office</Label><Input value={String(form["registeredOffice"] ?? "")} onChange={(e) => set("registeredOffice", e.target.value)} /></div>
              <PartyList label="Directors" value={(form["directors"] as any[]) ?? []} onChange={(v) => set("directors", v)} />
              <PartyList label="Shareholders" value={(form["shareholders"] as any[]) ?? []} onChange={(v) => set("shareholders", v)} />
              <PartyList label="Beneficial owners" value={(form["ubos"] as any[]) ?? []} onChange={(v) => set("ubos", v)} />
            </>}

            {kind === "Individual" && <>
              <div className="space-y-2"><Label>Date of birth</Label><Input type="date" value={String(form["dob"] ?? "")} onChange={(e) => set("dob", e.target.value)} /></div>
              <div className="space-y-2"><Label>Nationality</Label><Input value={String(form["nationality"] ?? "")} onChange={(e) => set("nationality", e.target.value)} /></div>
              <div className="space-y-2 sm:col-span-2"><Label>Address</Label><Input value={String(form["address"] ?? "")} onChange={(e) => set("address", e.target.value)} /></div>
              <div className="space-y-2"><Label>ID type</Label><Input value={String(form["idType"] ?? "")} onChange={(e) => set("idType", e.target.value)} placeholder="Passport, Driving licence…" /></div>
              <div className="space-y-2"><Label>ID number</Label><Input value={String(form["idNumber"] ?? "")} onChange={(e) => set("idNumber", e.target.value)} /></div>
              <div className="space-y-2"><Label>Last screened</Label><Input type="date" value={String(form["lastScreened"] ?? "")} onChange={(e) => set("lastScreened", e.target.value)} /></div>
              <div className="space-y-2"><Label>Next screening due</Label><Input type="date" value={String(form["nextScreening"] ?? "")} onChange={(e) => set("nextScreening", e.target.value)} /></div>
            </>}

            {(kind === "Foundation" || kind === "Partnership") && <>
              <div className="space-y-2"><Label>Established / formed</Label><Input type="date" value={String(form["established"] ?? "")} onChange={(e) => set("established", e.target.value)} /></div>
              <div className="space-y-2 sm:col-span-2"><Label>Purpose</Label><Input value={String(form["purpose"] ?? "")} onChange={(e) => set("purpose", e.target.value)} /></div>
              <PartyList label="Key parties" value={(form["parties"] as any[]) ?? []} onChange={(v) => set("parties", v)} />
            </>}

            {kind === "ConnectedParty" && <>
              <div className="space-y-2"><Label>Type</Label><Select value={String(form["partyType"] ?? "Firm")} onValueChange={(v) => set("partyType", v)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Firm">Firm</SelectItem><SelectItem value="Individual">Individual</SelectItem></SelectContent></Select></div>
              <div className="space-y-2 sm:col-span-2">
                <div className="flex items-center justify-between"><Label>Connection to</Label><Button type="button" variant="outline" size="sm" onClick={() => set("connections", [...((form["connections"] as any[]) ?? []), { id: "", name: "" }])}>Add connection</Button></div>
                {((form["connections"] as any[]) ?? []).length === 0 && <p className="text-xs text-muted-foreground">None yet — add as many as needed</p>}
                {((form["connections"] as { id: string; name: string }[]) ?? []).map((conn, i) => (
                  <div key={i} className="flex gap-2">
                    <Select value={conn.id} onValueChange={(id) => {
                      const record = workspace.nodes.find((n) => n.id === id);
                      const next = [...((form["connections"] as any[]) ?? [])];
                      next[i] = { id, name: record?.name ?? "" };
                      set("connections", next);
                    }}>
                      <SelectTrigger className="flex-1"><SelectValue placeholder="Select an existing record" /></SelectTrigger>
                      <SelectContent>
                        {workspace.nodes.filter((n) => n.kind !== "ConnectedParty").map((n) => (
                          <SelectItem key={n.id} value={n.id}>{n.name} · {n.kind}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button type="button" variant="ghost" size="sm" onClick={() => set("connections", ((form["connections"] as any[]) ?? []).filter((_, idx) => idx !== i))}>Remove</Button>
                  </div>
                ))}
              </div>
              <div className="space-y-2 sm:col-span-2"><Label>Nature of connection</Label><Input value={String(form["connectionNature"] ?? "")} onChange={(e) => set("connectionNature", e.target.value)} placeholder="Advisor, introducer, related party, counterparty…" /></div>
              <div className="space-y-2 sm:col-span-2"><Label>Relevance</Label><Textarea value={String(form["relevance"] ?? "")} onChange={(e) => set("relevance", e.target.value)} placeholder="Why this party is relevant to us even though we do not administer them" /></div>
              <div className="space-y-2"><Label>Date connection established</Label><Input type="date" value={String(form["connectionFrom"] ?? "")} onChange={(e) => set("connectionFrom", e.target.value)} /></div>
              <div className="space-y-2"><Label>Jurisdiction</Label><Input value={String(form["jurisdiction"] ?? "")} onChange={(e) => set("jurisdiction", e.target.value)} /></div>
              <div className="space-y-2"><Label>Last screened</Label><Input type="date" value={String(form["lastScreened"] ?? "")} onChange={(e) => set("lastScreened", e.target.value)} /></div>
              <div className="space-y-2"><Label>Next screening due</Label><Input type="date" value={String(form["nextScreening"] ?? "")} onChange={(e) => set("nextScreening", e.target.value)} /></div>
            </>}
          </div>
          {isGod ? null : <div className="space-y-2"><Label htmlFor="change-reason">Reason for change</Label><Textarea id="change-reason" value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Why is this change needed?" required /></div>}
          <p className="text-xs text-muted-foreground">{isGod ? "Applied immediately by God." : "Your name, the date and time, every changed field and this reason will be kept permanently in Entity History."}</p>
        </form>
        <DialogFooter><Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button><Button type="submit" form="entity-editor-form" disabled={saving}>{saving ? (isGod ? "Applying…" : "Submitting…") : (isGod ? "Apply directly" : "Submit for approval")}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
