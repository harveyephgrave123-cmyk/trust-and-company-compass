import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { routeTree } from "@/routeTree.gen";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth: {
    getUser: vi.fn().mockResolvedValue({ data: { user: { id: "test-user" } }, error: null }),
    onAuthStateChange: vi.fn().mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } }),
  } },
}));

vi.mock("@/lib/workspace.functions", async () => {
  const { entities } = await import("@/lib/entities");
  const { graph } = await import("@/lib/relationships");
  const workspace = {
    nodes: [...graph.nodes.values()],
    entities,
    relationships: graph.rels.map((relationship, index) => ({ ...relationship, id: `test-rel-${index}` })),
    audit: [], changes: [], team: [],
    currentUser: { id: "test-user", displayName: "Test User", roles: ["Director"], canReview: true, isAdministrator: false },
  };
  return {
    getWorkspace: vi.fn().mockResolvedValue(workspace),
    submitEntityChange: vi.fn(), submitRelationshipChange: vi.fn(), reviewChange: vi.fn(), addUserRole: vi.fn(), removeUserRole: vi.fn(),
  };
});

async function renderAt(path: string) {
  const router = createRouter({
    routeTree,
    context: { queryClient: new QueryClient() },
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  await router.load();
  return render(<RouterProvider router={router} />);
}

const searchBox = () => screen.getByPlaceholderText(/Search trusts, companies/);

describe("Search landing page", () => {
  it("shows only the logo, the search bar and the tagline before a search", async () => {
    await renderAt("/");

    await waitFor(() => expect(screen.getByText("Lighter")).toBeInTheDocument());
    expect(screen.getByText("Making work lighter")).toBeInTheDocument();
    expect(searchBox()).toBeInTheDocument();

    // nothing is revealed until the user starts typing
    expect(screen.queryByText(/\d+ results/)).not.toBeInTheDocument();
    expect(screen.queryByText("The Ashworth Family Trust")).not.toBeInTheDocument();
    expect(screen.queryByText(/^\d+ trusts$/)).not.toBeInTheDocument();
    expect(screen.queryByText(/^\d+ companies$/)).not.toBeInTheDocument();
    expect(screen.queryByText(/^\d+ open actions$/)).not.toBeInTheDocument();
  });

  it("shows matching records once the user types", async () => {
    await renderAt("/");
    await waitFor(() => expect(searchBox()).toBeInTheDocument());

    fireEvent.change(searchBox(), { target: { value: "ashworth" } });

    await waitFor(() =>
      expect(screen.getAllByText("The Ashworth Family Trust").length).toBeGreaterThan(0),
    );
    expect(screen.getAllByText(/results/).length).toBeGreaterThan(0);
  });

  it("offers a relationship map for every searched record", async () => {
    await renderAt("/?q=Margaret%20Ashworth&tab=map");
    expect(await screen.findByRole("heading", { name: "Relationship map" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Direct" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /Margaret Ashworth, Individual\. Centre map/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Helen Brehaut, Individual\. Centre map/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Extended" }));
    expect(await screen.findByRole("button", { name: /Helen Brehaut, Individual\. Centre map/ })).toBeInTheDocument();
  });

  it("reveals connected records only when the user expands them", async () => {
    await renderAt("/?q=Margaret%20Ashworth");
    const related = await screen.findByRole("button", { name: "Related Records" });
    expect(screen.queryByText("Sarnia Holdings Limited")).not.toBeInTheDocument();
    expect(screen.queryByText("The Ashworth Family Trust")).not.toBeInTheDocument();
    fireEvent.click(related);
    await waitFor(() => expect(screen.getAllByText("Sarnia Holdings Limited").length).toBeGreaterThan(0));
    fireEvent.click(related);
    expect(screen.queryByText("Sarnia Holdings Limited")).not.toBeInTheDocument();
  });
});
