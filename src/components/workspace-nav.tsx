import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/lib/workspace-query";

export function WorkspaceNav({ active = "Search", onNewRecord }: { active?: string; onNewRecord?: () => void }) {
  const workspace = useWorkspace();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const pending = workspace.changes.filter((change) => change.status === "pending").length;
  const links = ["Search", "Dashboard", "My Time", "Screening", "Documents", "CDD", "Ledger", "Approvals"];

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
      <Link to="/" search={{ q: "", id: "", tab: "overview" }} className="font-display text-2xl text-ink-foreground hover:text-brass">Lighter</Link>
      <span className="hidden text-xs uppercase tracking-[0.2em] text-ink-foreground/60 sm:inline">Fiduciary</span>
      <nav className="flex flex-wrap gap-x-4 gap-y-2 text-sm" aria-label="Main navigation">
        {links.map((label) => label === "Search" ? (
          <Link key={label} to="/" search={{ q: "", id: "", tab: "overview" }} className={active === label ? "text-brass" : "text-ink-foreground/70 hover:text-brass"}>{label}</Link>
        ) : label === "Documents" ? (
          <Link key={label} to="/documents" search={{ q: "", cat: "", tag: "" }} className={active === label ? "text-brass" : "text-ink-foreground/70 hover:text-brass"}>{label}</Link>
        ) : label === "My Time" ? (
          <Link key={label} to="/time" className={active === label ? "text-brass" : "text-ink-foreground/70 hover:text-brass"}>{label}</Link>
        ) : label === "Screening" ? (
          <Link key={label} to="/screening" className={active === label ? "text-brass" : "text-ink-foreground/70 hover:text-brass"}>{label}</Link>
        ) : label === "CDD" ? (
          <Link key={label} to="/cdd" search={{ view: "all", q: "" }} className={active === label ? "text-brass" : "text-ink-foreground/70 hover:text-brass"}>{label}</Link>
        ) : label === "Ledger" ? (
          <Link key={label} to="/ledger" search={{ q: "", entity: "" }} className={active === label ? "text-brass" : "text-ink-foreground/70 hover:text-brass"}>{label}</Link>
        ) : (
          <Link key={label} to={label === "Dashboard" ? "/dashboard" : "/approvals"} className={active === label ? "text-brass" : "text-ink-foreground/70 hover:text-brass"}>
            {label}{label === "Approvals" && pending > 0 ? ` (${pending})` : ""}
          </Link>
        ))}
        {workspace.currentUser.isAdministrator && <Link to="/team" className={active === "Team" ? "text-brass" : "text-ink-foreground/70 hover:text-brass"}>Team</Link>}
        <Link to="/reminders" className={active === "Reminders" ? "text-brass" : "text-ink-foreground/70 hover:text-brass"}>Reminders</Link>
      </nav>
      <div className="ml-auto flex items-center gap-2">
        {onNewRecord && <Button variant="outline" size="sm" onClick={onNewRecord} className="border-ink-foreground/20 bg-transparent text-ink-foreground hover:bg-ink-foreground/10 hover:text-ink-foreground"><Plus aria-hidden /> New record</Button>}
        <span className="hidden text-xs text-ink-foreground/60 xl:inline" title={workspace.currentUser.roles.join(", ")}>{workspace.currentUser.displayName}</span>
        <Button variant="ghost" size="icon" aria-label="Sign out" onClick={signOut} className="text-ink-foreground/70 hover:bg-ink-foreground/10 hover:text-ink-foreground"><LogOut aria-hidden /></Button>
      </div>
    </div>
  );
}
