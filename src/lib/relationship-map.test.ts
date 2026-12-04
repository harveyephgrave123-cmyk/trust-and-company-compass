import { describe, expect, it } from "vitest";
import { graph } from "./relationships";
import { buildRelationshipMap } from "./relationship-map";

describe("relationship map", () => {
  it("shows only the focus and its direct connections by default", () => {
    const map = buildRelationshipMap("p-margaret-ashworth");
    expect(map.nodes.find((node) => node.id === map.focusId)?.name).toBe("Margaret Ashworth");
    expect(map.nodes.some((node) => node.id === "t-ashworth")).toBe(true);
    expect(map.nodes.some((node) => node.id === "c-sarnia")).toBe(true);
    expect(map.nodes.some((node) => node.id === "f-sarnia")).toBe(true);
    expect(map.nodes.some((node) => node.id === "p-helen-brehaut")).toBe(false);
    expect(map.nodes.every((node) => node.depth <= 1)).toBe(true);
  });

  it("adds indirect connections only in the extended view", () => {
    const map = buildRelationshipMap("p-margaret-ashworth", 2);
    expect(map.nodes.some((node) => node.id === "p-helen-brehaut")).toBe(true);
    expect(map.nodes.some((node) => node.depth === 2)).toBe(true);
  });

  it("draws only relationships whose two records are visible", () => {
    const map = buildRelationshipMap("t-lemarchant");
    const ids = new Set(map.nodes.map((node) => node.id));
    expect(map.edges.length).toBeGreaterThan(0);
    expect(map.edges.every((edge) => ids.has(edge.from) && ids.has(edge.to))).toBe(true);
    expect(map.edges.every((edge) => edge.path.startsWith("M "))).toBe(true);
  });

  it("provides a positioned map for every searchable record", () => {
    for (const id of graph.nodes.keys()) {
      const map = buildRelationshipMap(id);
      const focus = map.nodes.find((node) => node.id === id);
      expect(focus).toBeDefined();
      expect(Number.isFinite(focus!.x)).toBe(true);
      expect(Number.isFinite(focus!.y)).toBe(true);
      expect(map.nodes.filter((node) => node.id === id)).toHaveLength(1);
    }
  });
});
