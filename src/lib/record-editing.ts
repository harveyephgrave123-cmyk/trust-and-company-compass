import type { RecordNode } from "./relationships";

export const EDITABLE_FIELDS = ["name", "ref", "detail", "jurisdiction", "status", "risk", "administrator"] as const;
export type EditableField = typeof EDITABLE_FIELDS[number];

/** Only changed fields are submitted, producing one permanent audit entry per field. */
export function changedFields<T extends Record<string, unknown>>(before: T, after: T) {
  return Object.fromEntries(Object.entries(after).filter(([key, value]) => JSON.stringify(before[key]) !== JSON.stringify(value)));
}

export function validateRecord(record: Record<string, unknown>) {
  if (typeof record["name"] !== "string" || !record["name"].trim()) return "Name is required";
  if (typeof record["kind"] !== "string" || !record["kind"].trim()) return "Record type is required";
  if (record["kind"] !== "Individual" && record["kind"] !== "ConnectedParty" && (typeof record["ref"] !== "string" || !record["ref"].trim())) return "Reference is required for entities";
  return null;
}

export function recordFromNode(node?: RecordNode): Record<string, unknown> {
  return node ? { ...node } : { kind: "Trust", name: "", ref: "", detail: "", jurisdiction: "", status: "Active", risk: "Low", administrator: "" };
}
