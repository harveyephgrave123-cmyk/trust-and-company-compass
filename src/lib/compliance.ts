import type { Risk } from "./entities";

export type Check = "Clear" | "Pending" | "Match" | "Verified" | "Outstanding";
export interface ComplianceProfile {
  riskRating: Risk;
  riskScore: number; // 0–100
  classification: string;
  pep: string;
  sanctions: Check;
  sourceOfWealth: Check;
  sourceOfFunds: Check;
  lastReview: string;
  frequencyMonths: number;
  officer: string;
}

const profiles: Record<string, ComplianceProfile> = {
  "t-ashworth": { riskRating: "Medium", riskScore: 54, classification: "Private client — family trust", pep: "Not a PEP", sanctions: "Clear", sourceOfWealth: "Verified", sourceOfFunds: "Verified", lastReview: "2025-11-05", frequencyMonths: 12, officer: "Anna Robilliard" },
  "c-sarnia": { riskRating: "High", riskScore: 78, classification: "Corporate — holding company", pep: "Linked PEP (UBO, cleared)", sanctions: "Clear", sourceOfWealth: "Verified", sourceOfFunds: "Outstanding", lastReview: "2026-04-28", frequencyMonths: 6, officer: "Anna Robilliard" },
  "t-lemarchant": { riskRating: "Low", riskScore: 22, classification: "Charitable trust", pep: "Not a PEP", sanctions: "Clear", sourceOfWealth: "Verified", sourceOfFunds: "Verified", lastReview: "2024-03-01", frequencyMonths: 36, officer: "Mark Duquemin" },
  "c-havelet": { riskRating: "Medium", riskScore: 48, classification: "Corporate — dormant SPV", pep: "Not a PEP", sanctions: "Clear", sourceOfWealth: "Verified", sourceOfFunds: "Pending", lastReview: "2024-11-18", frequencyMonths: 24, officer: "Mark Duquemin" },
  "p-margaret-ashworth": { riskRating: "High", riskScore: 71, classification: "Individual — UBO", pep: "Domestic PEP (former)", sanctions: "Clear", sourceOfWealth: "Verified", sourceOfFunds: "Verified", lastReview: "2026-05-12", frequencyMonths: 12, officer: "Anna Robilliard" },
  "p-james-ashworth": { riskRating: "Low", riskScore: 25, classification: "Individual — beneficiary", pep: "Not a PEP", sanctions: "Clear", sourceOfWealth: "Pending", sourceOfFunds: "Verified", lastReview: "2024-01-20", frequencyMonths: 36, officer: "Mark Duquemin" },
  "p-helen-brehaut": { riskRating: "Low", riskScore: 18, classification: "Individual — director", pep: "Not a PEP", sanctions: "Clear", sourceOfWealth: "Verified", sourceOfFunds: "Verified", lastReview: "2025-02-01", frequencyMonths: 36, officer: "Mark Duquemin" },
};

const fallbackProfile: ComplianceProfile = { riskRating: "Low", riskScore: 30, classification: "Individual — party on file", pep: "Not screened", sanctions: "Pending", sourceOfWealth: "Outstanding", sourceOfFunds: "Outstanding", lastReview: "2025-06-01", frequencyMonths: 36, officer: "Mark Duquemin" };

export const complianceFor = (id: string): ComplianceProfile => profiles[id] ?? fallbackProfile;

export function nextReview(p: ComplianceProfile): string {
  const d = new Date(p.lastReview + "T00:00:00Z");
  d.setUTCMonth(d.getUTCMonth() + p.frequencyMonths);
  return d.toISOString().slice(0, 10);
}

export const frequencyLabel = (m: number) => (m === 12 ? "Annual" : m < 12 ? `Every ${m} months` : `Every ${m / 12} years`);
