import { graph, type RecordNode } from "./relationships";

const normalize = (value: string) => value.trim().toLowerCase().replace(/\s+/g, " ");

/** Match a record's own identity, never its parties or connected records.
 * Empty query returns every record, sorted by name. */
export function searchRecords(query: string, availableRecords?: RecordNode[]): RecordNode[] {
  const term = normalize(query);
  const records = availableRecords ?? [...graph.nodes.values()];
  if (!term) return [...records].sort((a, b) => a.name.localeCompare(b.name));
  const exact = records.filter((record) =>
    normalize(record.name) === term || (record.ref !== "—" && normalize(record.ref) === term),
  );
  if (exact.length) return exact;
  return records.filter((record) =>
    normalize(record.name).includes(term) || (record.ref !== "—" && normalize(record.ref).includes(term)),
  ).sort((a, b) => a.name.localeCompare(b.name));
}