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
  { id: "x-3", name: "Annual Trust Review 2026", category: "Review", date: "2026-05-20", tags: ["review", "governance"], entityIds: ["t-ashworth"] },
  { id: "x-4", name: "Annual Company Review 2026", category: "Review", date: "2026-04-08", tags: ["review"], entityIds: ["c-sarnia"] },
  { id: "x-2", name: "Ashworth Family CDD Pack", category: "Compliance", date: "2026-08-14", tags: ["cdd", "confidential"], entityIds: ["t-ashworth", "c-sarnia"] },
];

export const categories = [...new Set(documents.map((d) => d.category))].sort();
export const tags = [...new Set(documents.flatMap((d) => d.tags))].sort();

export function documentsFor(records = entities): Doc[] {
  const shared = documents.filter((doc) => doc.id.startsWith("x-")).map((doc) => ({ ...doc, entityIds: doc.entityIds.filter((id) => records.some((entity) => entity.id === id)) }));
  return [...records.flatMap((entity) => entity.documents.map((doc, index) => ({ id: `${entity.id}-${index}`, name: doc.name, category: doc.kind, date: doc.date, tags: tagMap[doc.kind] ?? [], entityIds: [entity.id] }))), ...shared];
}

export function filterDocs(q: string, cat: string, tag: string, list: Doc[] = documents, records = entities) {
  const s = q.trim().toLowerCase();
  return list
    .filter((d) => (!cat || d.category === cat) && (!tag || d.tags.includes(tag)))
    .filter((d) => !s || [d.name, d.category, ...d.tags, ...d.entityIds.map((id) => records.find((e) => e.id === id)?.name ?? "")].some((v) => v.toLowerCase().includes(s)))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export const KEY_SLOTS = [
  ["Trust Deed", "Deed"], ["Letter of Wishes", "Wishes"], ["Latest Review", "Review"], ["Latest Board Minutes", "Minutes"],
] as const;

/** Newest document of each key category, optionally limited to one entity. */
export function keyDocuments(entityId = "", list: Doc[] = documents): { label: string; doc: Doc | undefined }[] {
  const scoped = list.filter((d) => !entityId || d.entityIds.includes(entityId)).sort((a, b) => b.date.localeCompare(a.date));
  return KEY_SLOTS.map(([label, cat]) => ({ label, doc: scoped.find((d) => d.category === cat) }));
}

export const RECENT_LIMIT = 5;
export function recentDocuments(entityId = "", list: Doc[] = documents): Doc[] {
  return list.filter((d) => !entityId || d.entityIds.includes(entityId)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, RECENT_LIMIT);
}
