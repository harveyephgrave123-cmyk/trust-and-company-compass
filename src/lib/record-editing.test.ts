import { describe, expect, it } from "vitest";
import { changedFields, validateRecord } from "./record-editing";
import { APPROVER_ROLES } from "./workspace";

describe("editable records", () => {
  it("submits only fields whose values changed", () => {
    expect(changedFields<Record<string, unknown>>({ name: "Old", ref: "TR-1", risk: "Low" }, { name: "New", ref: "TR-1", risk: "Low" })).toEqual({ name: "New" });
  });

  it("requires a name and an entity reference", () => {
    expect(validateRecord({ kind: "Trust", name: "", ref: "" })).toBe("Name is required");
    expect(validateRecord({ kind: "Trust", name: "New Trust", ref: "" })).toBe("Reference is required for entities");
    expect(validateRecord({ kind: "Individual", name: "James Smith", ref: "—" })).toBeNull();
  });

  it("authorises only Manager, Compliance and Director as approvers", () => {
    expect(APPROVER_ROLES).toEqual(["Manager", "Compliance", "Director"]);
    expect(APPROVER_ROLES).not.toContain("Administrator");
  });
});
