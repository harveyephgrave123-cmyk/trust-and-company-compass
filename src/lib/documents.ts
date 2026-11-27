import { entities } from "./entities";

export interface Doc { id: string; name: string; category: string; date: string; tags: string[]; entityIds: string[] }

const tagMap: Record<string, string[]> = {
  Deed: ["constitutional", "original"], Wishes: ["confidential"], Report: ["investment", "quarterly"],
  Constitution: ["constitutional"], Register: ["statutory"], Minutes: ["board", "governance"], Certificate: ["statutory", "original"],
};

export const documents: Doc[] = [
  ...entities.flatMap((e) => e.documents.map((d, i) => ({
    id: `${e.id}-${i}`, name: d.name, category: d.kind, date: d.date, tags: tagMap[d.kind] ?? [], entityIds: [e.id],
  }))),
  { id: "x-1", name: "Group Structure Chart 2026", category: "Report", date: "2026-10-02", tags: ["structure", "governance"], entityIds: ["t-ashworth", "c-sarnia", "c-havelet"] },
  { id: "x-2", name: "Ashworth Family CDD Pack", category: "Compliance", date: "2026-08-14", tags: ["cdd", "confidential"], entityIds: ["t-ashworth", "c-sarnia"] },
];

export const categories = [...new Set(documents.map((d) => d.category))].sort();
export const tags = [...new Set(documents.flatMap((d) => d.tags))].sort();

export function filterDocs(q: string, cat: string, tag: string) {
  const s = q.trim().toLowerCase();
  return documents
    .filter((d) => (!cat || d.category === cat) && (!tag || d.tags.includes(tag)))
    .filter((d) => !s || [d.name, d.category, ...d.tags, ...d.entityIds.map((id) => entities.find((e) => e.id === id)?.name ?? "")].some((v) => v.toLowerCase().includes(s)))
    .sort((a, b) => b.date.localeCompare(a.date));
}
