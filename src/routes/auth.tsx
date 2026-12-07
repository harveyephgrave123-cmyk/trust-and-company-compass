import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => ({ ...(typeof search["redirect"] === "string" ? { redirect: search["redirect"] } : {}) }),
  head: () => ({ meta: [
    { title: "Lighter — Secure sign in" },
    { name: "description", content: "Sign in securely to Lighter's fiduciary workspace." },
    { property: "og:title", content: "Lighter — Secure sign in" },
    { property: "og:description", content: "Secure access to fiduciary records, approvals and permanent history." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: AuthPage,
});

function AuthPage() {
  const [signedIn, setSignedIn] = useState(false);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState("");
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { redirect } = Route.useSearch();

  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => {
      setSignedIn(Boolean(data.user));
      setChecking(false);
    });
  }, []);

  const signIn = async (provider: "google" | "lovable") => {
    setBusy(provider);
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: `${window.location.origin}/auth` });
    setBusy("");
    if (result.error) toast.error(result.error.message || "Sign in could not be completed");
    else setSignedIn(true);
  };

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    setSignedIn(false);
    navigate({ to: "/auth", replace: true });
  };

  const destination = typeof redirect === "string" && redirect.startsWith("/") && !redirect.startsWith("//") ? redirect : "/";

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5">
      <section className="w-full max-w-sm rounded-xl border border-border bg-card p-8 text-center shadow-sm">
        <h1 className="font-display text-5xl text-foreground">Lighter</h1>
        <p className="mt-3 font-display text-lg italic text-muted-foreground">Making work lighter</p>
        {checking ? <LoaderCircle className="mx-auto mt-10 animate-spin text-muted-foreground" aria-label="Checking sign-in" /> : signedIn ? (
          <div className="mt-8 space-y-4">
            <p className="text-sm text-muted-foreground">You’re securely signed in.</p>
            <Button className="w-full gap-2" onClick={() => navigate({ to: destination })}>Continue to Lighter <ArrowRight aria-hidden /></Button>
            <Button variant="ghost" className="w-full" onClick={signOut}>Sign out</Button>
          </div>
        ) : (
          <div className="mt-8 space-y-3">
            <p className="mb-5 text-sm text-muted-foreground">Sign in to view records, submit changes and review approvals.</p>
            <Button className="w-full" disabled={Boolean(busy)} onClick={() => signIn("google")}>{busy === "google" ? "Connecting…" : "Continue with Google"}</Button>
            <Button variant="outline" className="w-full" disabled={Boolean(busy)} onClick={() => signIn("lovable")}>{busy === "lovable" ? "Connecting…" : "Continue with Lovable"}</Button>
            <p className="pt-3 text-xs leading-5 text-muted-foreground">The first account becomes Administrator for initial setup. Later accounts start as Directors.</p>
          </div>
        )}
        {signedIn && <Link to="/" className="mt-5 inline-block text-xs text-muted-foreground hover:text-foreground">Return to search</Link>}
      </section>
    </main>
  );
}
