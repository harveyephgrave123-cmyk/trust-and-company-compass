import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { WorkspaceNav } from "@/components/workspace-nav";
import { addUserRole, removeUserRole } from "@/lib/workspace.functions";
import { useWorkspace, workspaceQueryOptions } from "@/lib/workspace-query";
import { ROLES, type Role } from "@/lib/workspace";

export const Route = createFileRoute("/_authenticated/team")({
  loader: ({ context }) => context.queryClient.ensureQueryData(workspaceQueryOptions),
  head: () => ({ meta: [
    { title: "Lighter — Team roles" },
    { name: "description", content: "Manage Administrator, Manager, Compliance and Director access in Lighter." },
    { property: "og:title", content: "Lighter — Team roles" },
    { property: "og:description", content: "Role management for secure maker-checker approvals." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Team,
});

function Team() {
  const workspace = useWorkspace();
  const add = useServerFn(addUserRole);
  const remove = useServerFn(removeUserRole);
  const queryClient = useQueryClient();

  const changeRole = async (userId: string, role: Role, adding: boolean) => {
    try {
      await (adding ? add({ data: { userId, role } }) : remove({ data: { userId, role } }));
      await queryClient.invalidateQueries({ queryKey: workspaceQueryOptions.queryKey });
      toast.success(adding ? "Role added" : "Role removed");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Role change failed"); }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-ink px-5 py-5"><div className="mx-auto max-w-7xl"><WorkspaceNav active="Team" /></div></header>
      <main className="mx-auto max-w-4xl px-5 py-8">
        <h1 className="font-display text-3xl">Team roles</h1>
        <p className="mt-1 text-sm text-muted-foreground">God has ultimate control and can change any information without approval. Administrators manage access. Manager, Compliance and Director roles review changes.</p>
        {!workspace.currentUser.isAdministrator ? <p className="mt-6 rounded-lg border border-border bg-card p-5 text-sm">Administrator access is required to change roles.</p> : (
          <div className="mt-6 space-y-3">{workspace.team.map((member) => (
            <section key={member.id} className="rounded-lg border border-border bg-card p-4">
              <div className="flex flex-wrap items-center gap-3"><div className="min-w-0 flex-1"><h2 className="font-medium">{member.displayName}{member.id === workspace.currentUser.id ? " (you)" : ""}</h2><p className="text-xs text-muted-foreground">{member.roles.length ? member.roles.join(" · ") : "No roles"}</p></div><Select onValueChange={(role) => changeRole(member.id, role as Role, true)}><SelectTrigger aria-label={`Add role for ${member.displayName}`} className="w-44"><SelectValue placeholder="Add role" /></SelectTrigger><SelectContent>{ROLES.filter((role) => !member.roles.includes(role)).map((role) => <SelectItem key={role} value={role}><Plus className="mr-2 inline h-3 w-3" />{role}</SelectItem>)}</SelectContent></Select></div>
              <div className="mt-3 flex flex-wrap gap-2">{member.roles.map((role) => <Button key={role} variant="secondary" size="sm" onClick={() => changeRole(member.id, role, false)} title={`Remove ${role}`}>{role}<X aria-hidden /></Button>)}</div>
            </section>
          ))}</div>
        )}
      </main>
    </div>
  );
}
