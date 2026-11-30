import { graph, type RecordNode } from "./relationships";

const normalize = (value: string) => value.trim().toLowerCase().replace(/\s+/g, " ");

/** Match a record's own identity, never its parties or connected records. */
export function searchRecords(query: string): RecordNode[] {
  const term = normalize(query);
  if (!term) return [];
  const records = [...graph.nodes.values()];
  const exact = records.filter((record) =>
    normalize(record.name) === term || (record.ref !== "—" && normalize(record.ref) === term),
  );
  if (exact.length) return exact;
  return records.filter((record) =>
    normalize(record.name).includes(term) || (record.ref !== "—" && normalize(record.ref).includes(term)),
  ).sort((a, b) => a.name.localeCompare(b.name));
}