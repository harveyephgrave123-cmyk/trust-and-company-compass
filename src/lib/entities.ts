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
  fees?: {
    basis?: string;
    agreement?: string;
    special?: { label: string; amount: string; date: string }[];
    discounts?: { label: string; amount: string }[];
    [year: number]: { [quarter: string]: string };
  };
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
    fees: {
      basis: "Fixed",
      agreement: "Fee agreement 2024",
      2024: { Q1: "£2,500", Q1_wip: "£2,800", Q2: "£2,500", Q2_wip: "£2,400", Q3: "£2,500", Q3_wip: "£2,900", Q4: "£2,500", Q4_wip: "£2,600" },
      2025: { Q1: "£2,750", Q1_wip: "£3,100", Q2: "£2,750", Q2_wip: "£2,600", Q3: "£2,750", Q3_wip: "£2,800", Q4: "£2,750", Q4_wip: "£3,000" },
      2026: { Q1: "£3,000", Q1_wip: "£3,200", Q2: "£3,000", Q2_wip: "£2,900", Q3: "£3,000", Q3_wip: "£3,400", Q4: "—" },
      special: [{ label: "Distribution advice", amount: "£850", date: "2026-06-30" }],
      discounts: [{ label: "Loyalty", amount: "£200" }],
    },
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
    fees: {
      basis: "Time spent",
      agreement: "Engagement letter 2023",
      2024: { Q1: "£4,200", Q1_wip: "£5,100", Q2: "£3,800", Q2_wip: "£4,200", Q3: "£5,100", Q3_wip: "£5,800", Q4: "£4,600", Q4_wip: "£4,900" },
      2025: { Q1: "£4,800", Q1_wip: "£5,400", Q2: "£5,200", Q2_wip: "£6,100", Q3: "£4,900", Q3_wip: "£5,200", Q4: "£5,500", Q4_wip: "£5,800" },
      2026: { Q1: "£5,100", Q1_wip: "£5,600", Q2: "£4,700", Q2_wip: "£5,100", Q3: "£5,400", Q3_wip: "£6,200", Q4: "—" },
      special: [{ label: "Property acquisition", amount: "£2,200", date: "2026-08-12" }],
      discounts: [{ label: "Volume", amount: "£400" }],
    },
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
    fees: {
      basis: "Charged in advance",
      agreement: "Charitable fee schedule",
      2024: { Q1: "£1,200", Q1_wip: "£1,100", Q2: "£1,200", Q2_wip: "£1,300", Q3: "£1,200", Q3_wip: "£1,150", Q4: "£1,200", Q4_wip: "£1,250" },
      2025: { Q1: "£1,250", Q1_wip: "£1,200", Q2: "£1,250", Q2_wip: "£1,400", Q3: "£1,250", Q3_wip: "£1,200", Q4: "£1,250", Q4_wip: "£1,300" },
      2026: { Q1: "£1,300", Q1_wip: "£1,250", Q2: "£1,300", Q2_wip: "£1,350", Q3: "£1,300", Q3_wip: "£1,400", Q4: "—" },
    },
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
    fees: {
      basis: "Fixed",
      agreement: "Dormant company rate",
      2024: { Q1: "£750", Q1_wip: "£600", Q2: "£750", Q2_wip: "£700", Q3: "£750", Q3_wip: "£650", Q4: "£750", Q4_wip: "£800" },
      2025: { Q1: "£800", Q1_wip: "£700", Q2: "£800", Q2_wip: "£750", Q3: "£800", Q3_wip: "£850", Q4: "£800", Q4_wip: "£700" },
      2026: { Q1: "£850", Q1_wip: "£800", Q2: "£850", Q2_wip: "£900", Q3: "—", Q4: "—" },
    },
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
