import { entities } from "./entities";

export const boardMeetings = [
  { entityId: "c-sarnia", title: "Q4 board meeting", date: "2026-12-04", location: "St Peter Port" },
  { entityId: "c-havelet", title: "Strike-off decision meeting", date: "2026-12-10", location: "Video call" },
  { entityId: "c-sarnia", title: "Annual general meeting", date: "2027-01-22", location: "St Peter Port" },
  { entityId: "c-sarnia", title: "September board meeting", date: "2026-09-18", location: "St Peter Port" },
];

export const activity = [
  { entityId: "t-ashworth", text: "Distribution of £40,000 approved", by: "R. Mauger", date: "2026-11-26" },
  { entityId: "c-sarnia", text: "Source of funds evidence uploaded", by: "Compliance", date: "2026-11-25" },
  { entityId: "t-lemarchant", text: "Grant schedule draft started", by: "C. Le Page", date: "2026-11-24" },
  { entityId: "c-havelet", text: "Registered agent renewal invoice received", by: "T. Ozanne", date: "2026-11-20" },
  { entityId: "t-ashworth", text: "Q3 investment report received", by: "C. Le Page", date: "2026-11-18" },
];

export function splitReviews(today: string, records = entities) {
  const all = records.flatMap((e) => e.reviews.map((r) => ({ ...r, entity: e }))).sort((a, b) => a.due.localeCompare(b.due));
  return { overdue: all.filter((r) => r.due < today), upcoming: all.filter((r) => r.due >= today) };
}
