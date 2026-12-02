import { describe, it, expect } from "vitest";
import { expiryState, missingFor, cddAlerts, type CddDoc, type CddSubject } from "./cdd";

const s: CddSubject = { id: "x", name: "X", kind: "Trust" };
const doc = (p: Partial<CddDoc>): CddDoc => ({ subjectId: "x", type: "Trust Deeds", ref: "", issued: "2020-01-01", review: "Approved", reviewer: "", ...p });

describe("cdd", () => {
  it("classifies expiry", () => {
    expect(expiryState(doc({ expiry: "2026-11-01" }), "2026-11-27")).toBe("Expired");
    expect(expiryState(doc({ expiry: "2027-01-15" }), "2026-11-27")).toBe("Expiring");
    expect(expiryState(doc({ expiry: "2028-01-01" }), "2026-11-27")).toBe("Valid");
    expect(expiryState(doc({}), "2026-11-27")).toBe("No expiry");
  });
  it("lists missing required types, treating rejected as missing", () => {
    expect(missingFor(s, [doc({}), doc({ type: "Source of Funds Documents", review: "Rejected" })])).toEqual(["Source of Wealth Documents", "Source of Funds Documents"]);
  });
  it("raises alerts for pending reviews", () => {
    const a = cddAlerts("2026-11-27", [s], [doc({ review: "Pending review" }), doc({ type: "Source of Wealth Documents" }), doc({ type: "Source of Funds Documents" })]);
    expect(a.map((x) => x.kind)).toEqual(["Pending review"]);
  });
});

import { alertText } from "./cdd";
describe("alertText", () => {
  it("phrases expiring and expired alerts with days", () => {
    expect(alertText({ subject: s, type: "Utility Bill", kind: "Expiring", date: "2026-12-12" }, "2026-11-27")).toBe("Utility Bill expiring in 15 days");
    expect(alertText({ subject: s, type: "Passport", kind: "Expired", date: "2026-11-26" }, "2026-11-27")).toBe("Passport expired 1 day ago");
  });
});
