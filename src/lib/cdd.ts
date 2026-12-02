export const CDD_TYPES = ["Passport", "Driving Licence", "Utility Bill", "Bank Statement", "Source of Wealth Documents", "Source of Funds Documents", "Trust Deeds", "Corporate Documents"] as const;
export type CddType = (typeof CDD_TYPES)[number];
export type ReviewStatus = "Approved" | "Pending review" | "Rejected";
export type SubjectKind = "Individual" | "Trust" | "Company";
export interface CddSubject { id: string; name: string; kind: SubjectKind }
export interface CddDoc { subjectId: string; type: CddType; ref: string; issued: string; expiry?: string; review: ReviewStatus; reviewer: string }

export const REQUIRED: Record<SubjectKind, CddType[]> = {
  Individual: ["Passport", "Driving Licence", "Utility Bill", "Bank Statement", "Source of Wealth Documents", "Source of Funds Documents"],
  Trust: ["Trust Deeds", "Source of Wealth Documents", "Source of Funds Documents"],
  Company: ["Corporate Documents", "Bank Statement", "Source of Funds Documents"],
};

/** Documents expiring within this many days count as "expiring". */
export const EXPIRING_DAYS = 90;

export const subjects: CddSubject[] = [
  { id: "p-margaret-ashworth", name: "Margaret Ashworth", kind: "Individual" },
  { id: "p-james-ashworth", name: "James Ashworth", kind: "Individual" },
  { id: "p-sophie-ashworth", name: "Sophie Ashworth", kind: "Individual" },
  { id: "p-helen-brehaut", name: "Helen Brehaut", kind: "Individual" },
  { id: "t-ashworth", name: "The Ashworth Family Trust", kind: "Trust" },
  { id: "t-lemarchant", name: "Le Marchant Charitable Trust", kind: "Trust" },
  { id: "c-sarnia", name: "Sarnia Holdings Limited", kind: "Company" },
  { id: "c-havelet", name: "Havelet Property Co. Ltd", kind: "Company" },
];

export const cddDocs: CddDoc[] = [
  { subjectId: "p-margaret-ashworth", type: "Passport", ref: "UK 5123…", issued: "2017-01-10", expiry: "2027-01-10", review: "Approved", reviewer: "A. Robilliard" },
  { subjectId: "p-margaret-ashworth", type: "Driving Licence", ref: "ASHWO 6…", issued: "2019-04-02", expiry: "2029-04-02", review: "Approved", reviewer: "A. Robilliard" },
  { subjectId: "p-margaret-ashworth", type: "Utility Bill", ref: "Guernsey Electricity", issued: "2026-09-14", expiry: "2026-12-14", review: "Approved", reviewer: "A. Robilliard" },
  { subjectId: "p-margaret-ashworth", type: "Bank Statement", ref: "Butterfield ****21", issued: "2026-10-01", expiry: "2027-01-01", review: "Approved", reviewer: "A. Robilliard" },
  { subjectId: "p-margaret-ashworth", type: "Source of Wealth Documents", ref: "Inheritance — probate", issued: "2021-08-11", review: "Approved", reviewer: "A. Robilliard" },
  { subjectId: "p-margaret-ashworth", type: "Source of Funds Documents", ref: "Trust distribution letters", issued: "2026-06-30", review: "Approved", reviewer: "A. Robilliard" },
  { subjectId: "p-james-ashworth", type: "Passport", ref: "UK 5498…", issued: "2016-07-03", expiry: "2026-07-03", review: "Approved", reviewer: "M. Duquemin" },
  { subjectId: "p-james-ashworth", type: "Utility Bill", ref: "Thames Water", issued: "2025-03-02", expiry: "2025-06-02", review: "Approved", reviewer: "M. Duquemin" },
  { subjectId: "p-james-ashworth", type: "Bank Statement", ref: "Barclays ****88", issued: "2026-10-12", expiry: "2027-01-12", review: "Pending review", reviewer: "M. Duquemin" },
  { subjectId: "p-james-ashworth", type: "Source of Funds Documents", ref: "Employment payslips", issued: "2026-09-30", review: "Approved", reviewer: "M. Duquemin" },
  { subjectId: "p-sophie-ashworth", type: "Passport", ref: "UK 5502…", issued: "2022-02-18", expiry: "2032-02-18", review: "Approved", reviewer: "M. Duquemin" },
  { subjectId: "p-sophie-ashworth", type: "Driving Licence", ref: "ASHWO 9…", issued: "2020-05-05", expiry: "2030-05-05", review: "Approved", reviewer: "M. Duquemin" },
  { subjectId: "p-sophie-ashworth", type: "Utility Bill", ref: "BT broadband", issued: "2026-11-01", expiry: "2027-02-01", review: "Rejected", reviewer: "M. Duquemin" },
  { subjectId: "p-helen-brehaut", type: "Passport", ref: "GY 1022…", issued: "2018-03-20", expiry: "2028-03-20", review: "Approved", reviewer: "M. Duquemin" },
  { subjectId: "p-helen-brehaut", type: "Driving Licence", ref: "GY DL 4471", issued: "2016-12-19", expiry: "2026-12-19", review: "Approved", reviewer: "M. Duquemin" },
  { subjectId: "p-helen-brehaut", type: "Utility Bill", ref: "Guernsey Water", issued: "2026-10-05", expiry: "2027-01-05", review: "Approved", reviewer: "M. Duquemin" },
  { subjectId: "p-helen-brehaut", type: "Bank Statement", ref: "HSBC ****09", issued: "2026-10-01", expiry: "2027-01-01", review: "Approved", reviewer: "M. Duquemin" },
  { subjectId: "p-helen-brehaut", type: "Source of Wealth Documents", ref: "Career history & pension", issued: "2025-02-01", review: "Approved", reviewer: "M. Duquemin" },
  { subjectId: "p-helen-brehaut", type: "Source of Funds Documents", ref: "Director fee statements", issued: "2025-02-01", review: "Approved", reviewer: "M. Duquemin" },
  { subjectId: "t-ashworth", type: "Trust Deeds", ref: "Restated deed 2019", issued: "2019-02-11", review: "Approved", reviewer: "A. Robilliard" },
  { subjectId: "t-ashworth", type: "Source of Wealth Documents", ref: "Settlor estate summary", issued: "2009-04-14", review: "Approved", reviewer: "A. Robilliard" },
  { subjectId: "t-ashworth", type: "Source of Funds Documents", ref: "Initial settlement transfer", issued: "2009-04-20", review: "Approved", reviewer: "A. Robilliard" },
  { subjectId: "t-lemarchant", type: "Trust Deeds", ref: "Trust deed 2015", issued: "2015-11-20", review: "Approved", reviewer: "M. Duquemin" },
  { subjectId: "t-lemarchant", type: "Source of Wealth Documents", ref: "Settlor wealth statement", issued: "2015-11-01", review: "Pending review", reviewer: "M. Duquemin" },
  { subjectId: "c-sarnia", type: "Corporate Documents", ref: "M&A, registers, certificate", issued: "2026-03-10", review: "Approved", reviewer: "A. Robilliard" },
  { subjectId: "c-sarnia", type: "Bank Statement", ref: "RBSI ****40", issued: "2026-08-31", expiry: "2026-11-30", review: "Approved", reviewer: "A. Robilliard" },
  { subjectId: "c-havelet", type: "Corporate Documents", ref: "BVI certificate of good standing", issued: "2025-11-30", expiry: "2026-11-30", review: "Pending review", reviewer: "M. Duquemin" },
];

const addDays = (d: string, n: number) => { const x = new Date(d + "T00:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };

export type ExpiryState = "Expired" | "Expiring" | "Valid" | "No expiry";
export function expiryState(doc: CddDoc, today: string): ExpiryState {
  if (!doc.expiry) return "No expiry";
  if (doc.expiry < today) return "Expired";
  if (doc.expiry <= addDays(today, EXPIRING_DAYS)) return "Expiring";
  return "Valid";
}

export function missingFor(s: CddSubject, docs: CddDoc[] = cddDocs): CddType[] {
  const have = new Set(docs.filter((d) => d.subjectId === s.id && d.review !== "Rejected").map((d) => d.type));
  return REQUIRED[s.kind].filter((t) => !have.has(t));
}

export interface CddAlert { subject: CddSubject; type: CddType; kind: "Missing" | "Expired" | "Expiring" | "Pending review" | "Rejected"; date?: string }
export function cddAlerts(today: string, list: CddSubject[] = subjects, docs: CddDoc[] = cddDocs): CddAlert[] {
  const out: CddAlert[] = [];
  for (const s of list) {
    for (const t of missingFor(s, docs)) out.push({ subject: s, type: t, kind: "Missing" });
    for (const d of docs.filter((x) => x.subjectId === s.id)) {
      const e = expiryState(d, today);
      if (e === "Expired" || e === "Expiring") out.push({ subject: s, type: d.type, kind: e, ...(d.expiry ? { date: d.expiry } : {}) });
      if (d.review !== "Approved") out.push({ subject: s, type: d.type, kind: d.review });
    }
  }
  const order = { Expired: 0, Missing: 1, Rejected: 2, Expiring: 3, "Pending review": 4 };
  return out.sort((a, b) => order[a.kind] - order[b.kind] || (a.date ?? "").localeCompare(b.date ?? ""));
}

export function daysUntil(date: string, today: string): number {
  return Math.round((Date.parse(date + "T00:00:00Z") - Date.parse(today + "T00:00:00Z")) / 86400000);
}

/** Plain-English line for one alert, e.g. "Utility Bill expiring in 15 days". */
export function alertText(a: CddAlert, today: string): string {
  if (a.kind === "Missing") return `${a.type} missing`;
  if (a.kind === "Rejected") return `${a.type} rejected`;
  if (a.kind === "Pending review") return `${a.type} awaiting review`;
  const d = a.date ? daysUntil(a.date, today) : 0;
  if (a.kind === "Expired") return `${a.type} expired${d < 0 ? ` ${-d} day${d === -1 ? "" : "s"} ago` : ""}`;
  return `${a.type} expiring in ${d} day${d === 1 ? "" : "s"}`;
}
