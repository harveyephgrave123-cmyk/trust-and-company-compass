import type { Entity } from "./entities";
import type { Workspace } from "./workspace";

/** Entities relevant to the current user.
 * God and Administrators see everything.
 * Others see entities where they are the named administrator or appear as a party. */
export function relevantEntities(workspace: Workspace): Entity[] {
  const user = workspace.currentUser;
  if (user.isGod || user.isAdministrator) return workspace.entities;
  const name = user.displayName.toLowerCase();
  return workspace.entities.filter((entity) => {
    if (entity.administrator.toLowerCase().includes(name)) return true;
    const parties = [
      ...(entity.settlor ? [entity.settlor] : []),
      ...(entity.beneficiaries ?? []),
      ...(entity.trustees ?? []),
      ...(entity.directors ?? []),
      ...(entity.shareholders ?? []),
      ...(entity.ubos ?? []),
    ];
    return parties.some((p) => p.name.toLowerCase().includes(name));
  });
}

export function relevantEntityIds(workspace: Workspace): Set<string> {
  return new Set(relevantEntities(workspace).map((e) => e.id));
}
