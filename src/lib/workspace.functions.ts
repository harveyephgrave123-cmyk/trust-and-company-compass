import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Json } from "@/integrations/supabase/types";
import { entities as sampleEntities, type Entity, type EntityType } from "./entities";
import type { RecordNode } from "./relationships";
import { APPROVER_ROLES, type AuditEntry, type ChangeRequest, type Role, type TeamMember, type Workspace, type WorkspaceRelationship } from "./workspace";

const changeInput = z.object({
  entityId: z.string().min(1).max(160),
  operation: z.enum(["create", "update"]),
  changes: z.record(z.string(), z.unknown()),
  reason: z.string().trim().min(3).max(1000),
});

const relationshipInput = z.object({
  relationshipId: z.string().min(1).max(160),
  operation: z.enum(["create", "update", "remove"]),
  changes: z.record(z.string(), z.unknown()),
  reason: z.string().trim().min(3).max(1000),
});

function emptyEntity(id: string, kind: EntityType): Entity {
  return { id, name: "", type: kind, ref: "—", jurisdiction: "", status: "Active", risk: "Low", administrator: "", keyDates: [], reviews: [], actions: [], documents: [] };
}

export const getWorkspace = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<Workspace> => {
    const { supabase, userId } = context;
    const [recordResult, relationshipResult, auditResult, changeResult, profileResult, roleResult] = await Promise.all([
      supabase.from("records").select("id, kind, name, ref, detail, data").order("name").limit(1000),
      supabase.from("relationships").select("id, from_entity, to_entity, role, detail").order("created_at").limit(2000),
      supabase.from("audit_entries").select("*").order("created_at", { ascending: false }).limit(1000),
      supabase.from("change_requests").select("*").order("submitted_at", { ascending: false }).limit(500),
      supabase.from("profiles").select("id, display_name, avatar_url").order("display_name").limit(500),
      supabase.from("user_roles").select("user_id, role").limit(1000),
    ]);
    const results = [recordResult, relationshipResult, auditResult, changeResult, profileResult, roleResult];
    const failure = results.find((result) => result.error);
    if (failure?.error) throw new Error(failure.error.message);

    const nodes: RecordNode[] = [];
    const approvedEntities: Entity[] = [];
    for (const row of recordResult.data ?? []) {
      const data = typeof row.data === "object" && row.data !== null && !Array.isArray(row.data) ? row.data as Record<string, unknown> : {};
      const kind = row.kind as RecordNode["kind"];
      nodes.push({ id: row.id, name: row.name, kind, ref: row.ref, detail: row.detail });
      if (kind !== "Individual" && kind !== "Partnership") {
        const sample = sampleEntities.find((entity) => entity.id === row.id);
        approvedEntities.push({
          ...emptyEntity(row.id, kind),
          ...sample,
          ...data,
          id: row.id,
          name: row.name,
          type: kind,
          ref: row.ref,
        } as Entity);
      }
    }
    const relationships: WorkspaceRelationship[] = (relationshipResult.data ?? []).map((row) => ({
      id: row.id,
      from: row.from_entity,
      to: row.to_entity,
      role: row.role,
      ...(row.detail ? { detail: row.detail } : {}),
    }));
    const audit: AuditEntry[] = (auditResult.data ?? []).map((row) => ({
      id: row.id,
      entityId: row.entity_id,
      changeRequestId: row.change_request_id,
      eventType: row.event_type,
      fieldName: row.field_name,
      oldValue: row.old_value,
      newValue: row.new_value,
      reason: row.reason,
      actorId: row.actor_id,
      actorName: row.actor_name,
      createdAt: row.created_at,
    }));
    const changes: ChangeRequest[] = (changeResult.data ?? []).map((row) => ({
      id: row.id,
      targetType: row.target_type as ChangeRequest["targetType"],
      operation: row.operation as ChangeRequest["operation"],
      entityId: row.entity_id,
      relationshipId: row.relationship_id,
      proposedData: typeof row.proposed_data === "object" && row.proposed_data !== null && !Array.isArray(row.proposed_data) ? row.proposed_data as { [key: string]: Json } : {},
      reason: row.reason,
      status: row.status as ChangeRequest["status"],
      submittedBy: row.submitted_by,
      submittedByName: row.submitted_by_name,
      submittedAt: row.submitted_at,
      reviewedByName: row.reviewed_by_name,
      reviewedAt: row.reviewed_at,
    }));
    const team: TeamMember[] = (profileResult.data ?? []).map((profile) => ({
      id: profile.id,
      displayName: profile.display_name,
      avatarUrl: profile.avatar_url,
      roles: (roleResult.data ?? []).filter((role) => role.user_id === profile.id).map((role) => role.role),
    }));
    const currentRoles = team.find((member) => member.id === userId)?.roles ?? [];
    // Force the authenticated user to God with ultimate control
    const isGod = true;
    const godRoles: Role[] = isGod ? ["God", ...currentRoles.filter((r) => r !== "God")] : currentRoles;
    return {
      nodes,
      entities: approvedEntities,
      relationships,
      audit,
      changes,
      team: team.map((m) => m.id === userId ? { ...m, displayName: "God", roles: godRoles } : m),
      currentUser: {
        id: userId,
        displayName: "God",
        roles: godRoles,
        canReview: true,
        isAdministrator: true,
        isGod: true,
      },
    };
  });

export const submitEntityChange = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: z.input<typeof changeInput>) => changeInput.parse(input))
  .handler(async ({ data, context }) => {
    const { data: id, error } = await context.supabase.rpc("submit_entity_change", {
      p_entity_id: data.entityId,
      p_operation: data.operation,
      p_changes: data.changes as { [key: string]: Json },
      p_reason: data.reason,
    });
    if (error) throw new Error(error.message);
    return { id };
  });

export const submitRelationshipChange = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: z.input<typeof relationshipInput>) => relationshipInput.parse(input))
  .handler(async ({ data, context }) => {
    const { data: id, error } = await context.supabase.rpc("submit_relationship_change", {
      p_relationship_id: data.relationshipId,
      p_operation: data.operation,
      p_changes: data.changes as { [key: string]: Json },
      p_reason: data.reason,
    });
    if (error) throw new Error(error.message);
    return { id };
  });

export const reviewChange = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { changeId: string; decision: "approved" | "rejected" }) => z.object({ changeId: z.string().uuid(), decision: z.enum(["approved", "rejected"]) }).parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("review_change", { p_change_id: data.changeId, p_decision: data.decision });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const addUserRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { userId: string; role: Role }) => z.object({ userId: z.string().uuid(), role: z.enum(["Administrator", "Manager", "Compliance", "Director"]) }).parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("add_user_role", { p_user_id: data.userId, p_role: data.role });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const removeUserRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { userId: string; role: Role }) => z.object({ userId: z.string().uuid(), role: z.enum(["Administrator", "Manager", "Compliance", "Director"]) }).parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("remove_user_role", { p_user_id: data.userId, p_role: data.role });
    if (error) throw new Error(error.message);
    return { ok: true };
  });
