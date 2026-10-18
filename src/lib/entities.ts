export type EntityType = "Trust" | "Company" | "Foundation";
export type Risk = "Low" | "Medium" | "High";
export interface Party { name: string; role: string; detail?: string }
export interface Entity {
  id: string;
  name: string;
  type: EntityType;
  ref: string;
  jurisdiction: string;
  status: string;
  risk: Risk;
  administrator: string;
  settlor?: Party;
  beneficiaries?: Party[];
  trustees?: Party[];
  directors?: Party[];
  shareholders?: Party[];
  ubos?: Party[];
  keyDates: { label: string; date: string }[];
  reviews: { label: string; due: string }[];
  actions: { title: string; owner: string; due: string; priority: Risk }[];
  documents: { name: string; kind: string; date: string }[];
}

export const entities: Entity[] = [
  {
    id: "t-ashworth", name: "The Ashworth Family Trust", type: "Trust", ref: "TR-00412",
    jurisdiction: "Guernsey", status: "Active", risk: "Medium", administrator: "Claire Le Page",
    settlor: { name: "Edward Ashworth", role: "Settlor", detail: "UK resident · Deceased 2021" },
    beneficiaries: [
      { name: "Margaret Ashworth", role: "Life tenant", detail: "Discretionary" },
      { name: "James Ashworth", role: "Remainderman", detail: "Age 34" },
      { name: "Sophie Ashworth", role: "Remainderman", detail: "Age 29" },
    ],
    trustees: [
      { name: "Lighter Trustees Ltd", role: "Corporate trustee" },
      { name: "Robert Mauger", role: "Individual trustee" },
    ],
    keyDates: [
      { label: "Settled", date: "2009-04-14" },
      { label: "Perpetuity date", date: "2109-04-13" },
      { label: "Last distribution", date: "2026-06-30" },
    ],
    reviews: [{ label: "Annual trust review", due: "2026-11-05" }, { label: "CDD refresh", due: "2027-01-20" }],
    actions: [
      { title: "Obtain updated address proof — J. Ashworth", owner: "C. Le Page", due: "2026-10-24", priority: "High" },
      { title: "Approve Q3 investment report", owner: "R. Mauger", due: "2026-10-31", priority: "Medium" },
    ],
    documents: [
      { name: "Trust Deed (restated)", kind: "Deed", date: "2019-02-11" },
      { name: "Letter of Wishes", kind: "Wishes", date: "2020-08-03" },
      { name: "Q2 Investment Report", kind: "Report", date: "2026-07-15" },
    ],
  },
  {
    id: "c-sarnia", name: "Sarnia Holdings Limited", type: "Company", ref: "CO-01187",
    jurisdiction: "Guernsey", status: "Active", risk: "High", administrator: "Tom Ozanne",
    directors: [
      { name: "Lighter Directors Ltd", role: "Corporate director" },
      { name: "Helen Brehaut", role: "Director" },
    ],
    shareholders: [{ name: "The Ashworth Family Trust", role: "Shareholder", detail: "100% ordinary" }],
    ubos: [{ name: "Margaret Ashworth", role: "UBO", detail: "Via trust · PEP check clear" }],
    keyDates: [
      { label: "Incorporated", date: "2011-09-02" },
      { label: "Annual validation", date: "2027-01-31" },
      { label: "Financial year end", date: "2026-12-31" },
    ],
    reviews: [{ label: "Enhanced due diligence review", due: "2026-10-28" }],
    actions: [
      { title: "File annual validation", owner: "T. Ozanne", due: "2027-01-15", priority: "Medium" },
      { title: "Source of funds — new property acquisition", owner: "Compliance", due: "2026-10-21", priority: "High" },
      { title: "Board minutes for September meeting", owner: "H. Brehaut", due: "2026-10-22", priority: "Low" },
    ],
    documents: [
      { name: "Memorandum & Articles", kind: "Constitution", date: "2011-09-02" },
      { name: "Register of Members", kind: "Register", date: "2026-03-10" },
      { name: "Board Minutes — Sep 2026", kind: "Minutes", date: "2026-09-18" },
    ],
  },
  {
    id: "t-lemarchant", name: "Le Marchant Charitable Trust", type: "Trust", ref: "TR-00508",
    jurisdiction: "Jersey", status: "Active", risk: "Low", administrator: "Claire Le Page",
    settlor: { name: "Philippa Le Marchant", role: "Settlor", detail: "Guernsey resident" },
    beneficiaries: [{ name: "Island Hospice Foundation", role: "Charitable object" }, { name: "Sark Heritage Society", role: "Charitable object" }],
    trustees: [{ name: "Lighter Trustees Ltd", role: "Corporate trustee" }],
    keyDates: [{ label: "Settled", date: "2015-11-20" }, { label: "Last grant", date: "2026-05-01" }],
    reviews: [{ label: "Annual trust review", due: "2027-03-01" }],
    actions: [{ title: "Prepare 2026 grant schedule", owner: "C. Le Page", due: "2026-12-01", priority: "Low" }],
    documents: [{ name: "Trust Deed", kind: "Deed", date: "2015-11-20" }, { name: "Grant Report 2025", kind: "Report", date: "2026-02-14" }],
  },
  {
    id: "c-havelet", name: "Havelet Property Co. Ltd", type: "Company", ref: "CO-01302",
    jurisdiction: "BVI", status: "Dormant", risk: "Medium", administrator: "Tom Ozanne",
    directors: [{ name: "Lighter Directors Ltd", role: "Corporate director" }],
    shareholders: [{ name: "Sarnia Holdings Limited", role: "Shareholder", detail: "100%" }],
    ubos: [{ name: "Margaret Ashworth", role: "UBO", detail: "Indirect" }],
    keyDates: [{ label: "Incorporated", date: "2017-06-12" }, { label: "Registered agent renewal", date: "2026-11-30" }],
    reviews: [{ label: "Periodic CDD review", due: "2026-11-18" }],
    actions: [{ title: "Confirm strike-off or reactivation", owner: "T. Ozanne", due: "2026-11-10", priority: "Medium" }],
    documents: [{ name: "Certificate of Incorporation", kind: "Certificate", date: "2017-06-12" }],
  },
];

export function searchEntities(q: string): Entity[] {
  const s = q.trim().toLowerCase();
  if (!s) return entities;
  return entities.filter((e) => {
    const parties = [e.settlor, ...(e.beneficiaries ?? []), ...(e.trustees ?? []), ...(e.directors ?? []), ...(e.shareholders ?? []), ...(e.ubos ?? [])];
    return [e.name, e.ref, e.jurisdiction, e.type, e.administrator, ...parties.map((p) => p?.name ?? "")]
      .some((v) => v.toLowerCase().includes(s));
  });
}

export const fmt = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
