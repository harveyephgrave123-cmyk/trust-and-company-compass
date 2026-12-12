import type { Json } from "@/integrations/supabase/types";
import type { Entity } from "./entities";
import type { NodeKind, RecordNode } from "./relationships";

export type Role = "Administrator" | "Manager" | "Compliance" | "Director" | "God";
export const APPROVER_ROLES: Role[] = ["Manager", "Compliance", "Director", "God"];
export const ROLES: Role[] = ["Administrator", "Manager", "Compliance", "Director", "God"];

export interface WorkspaceRelationship {
  id: string;
  from: string;
  to: string;
  role: string;
  detail?: string;
}

export interface AuditEntry {
  id: string;
  entityId: string;
  changeRequestId: string | null;
  eventType: string;
  fieldName: string;
  oldValue: string | null;
  newValue: string | null;
  reason: string;
  actorId: string | null;
  actorName: string;
  createdAt: string;
}

export interface ChangeRequest {
  id: string;
  targetType: "entity" | "relationship";
  operation: "create" | "update" | "remove";
  entityId: string | null;
  relationshipId: string | null;
  proposedData: { [key: string]: Json };
  reason: string;
  status: "pending" | "approved" | "rejected";
  submittedBy: string;
  submittedByName: string;
  submittedAt: string;
  reviewedByName: string | null;
  reviewedAt: string | null;
}

export interface TeamMember {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  roles: Role[];
}

export interface Workspace {
  nodes: RecordNode[];
  entities: Entity[];
  relationships: WorkspaceRelationship[];
  audit: AuditEntry[];
  changes: ChangeRequest[];
  team: TeamMember[];
  currentUser: {
    id: string;
    displayName: string;
    roles: Role[];
    canReview: boolean;
    isAdministrator: boolean;
    isGod: boolean;
  };
}

export function nodeKindLabel(kind: NodeKind) {
  return kind === "Individual" ? "Individual" : kind;
}
