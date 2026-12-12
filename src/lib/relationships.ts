import { entities, type Entity } from "./entities";

export type NodeKind = "Individual" | "Trust" | "Company" | "Foundation" | "Partnership" | "ConnectedParty";
export interface RecordNode { id: string; name: string; kind: NodeKind; ref: string; detail: string }
export interface Relationship { from: string; to: string; role: string; detail?: string }

const slug = (s: string) => "p-" + s.toLowerCase().replace(/[^a-z0-9]+/g, "-");

const extraNodes: RecordNode[] = [
  { id: "f-sarnia", name: "Sarnia Heritage Foundation", kind: "Foundation", ref: "FD-00031", detail: "Guernsey foundation" },
  { id: "lp-havelet", name: "Havelet Ventures LP", kind: "Partnership", ref: "LP-00077", detail: "Guernsey limited partnership" },
];

const extraRels: Relationship[] = [
  { from: slug("Margaret Ashworth"), to: "f-sarnia", role: "Founder" },
  { from: slug("Helen Brehaut"), to: "f-sarnia", role: "Council member" },
  { from: slug("James Ashworth"), to: "f-sarnia", role: "Beneficiary" },
  { from: "c-sarnia", to: "lp-havelet", role: "General partner" },
  { from: "t-ashworth", to: "lp-havelet", role: "Limited partner", detail: "60% interest" },
  { from: "f-sarnia", to: "lp-havelet", role: "Limited partner", detail: "40% interest" },
];

function build() {
  const nodes = new Map<string, RecordNode>();
  const rels: Relationship[] = [];
  const nameToId = new Map(entities.map((e) => [e.name, e.id]));
  for (const n of extraNodes) nameToId.set(n.name, n.id);
  for (const e of entities) nodes.set(e.id, { id: e.id, name: e.name, kind: e.type, ref: e.ref, detail: `${e.jurisdiction} · ${e.status}` });
  for (const n of extraNodes) nodes.set(n.id, n);
  const add = (e: Entity, list: Entity["trustees"], role?: string) => {
    for (const p of list ?? []) {
      let id = nameToId.get(p.name);
      if (!id) {
        id = slug(p.name);
        if (!nodes.has(id)) nodes.set(id, { id, name: p.name, kind: /Ltd|Limited|Foundation|Society/.test(p.name) ? "Company" : "Individual", ref: "—", detail: "Party on file" });
      }
      rels.push({ from: id, to: e.id, role: role ?? p.role, ...(p.detail ? { detail: p.detail } : {}) });
    }
  };
  for (const e of entities) {
    add(e, e.settlor ? [e.settlor] : []);
    add(e, e.beneficiaries); add(e, e.trustees); add(e, e.directors); add(e, e.shareholders); add(e, e.ubos);
  }
  for (const r of extraRels) {
    for (const id of [r.from, r.to]) if (!nodes.has(id)) nodes.set(id, { id, name: id.slice(2).replace(/-/g, " "), kind: "Individual", ref: "—", detail: "Party on file" });
    rels.push(r);
  }
  return { nodes, rels };
}

export const graph = build();

export function relationshipsFor(id: string, nodes = graph.nodes, relationships = graph.rels) {
  return relationships
    .filter((r) => r.from === id || r.to === id)
    .flatMap((r) => {
      const outgoing = r.from === id;
      const other = nodes.get(outgoing ? r.to : r.from);
      return other ? [{ ...r, other, outgoing }] : [];
    });
}

export function searchNodes(q: string) {
  const s = q.trim().toLowerCase();
  const all = [...graph.nodes.values()].filter((n) => !entities.some((e) => e.id === n.id));
  return s ? all.filter((n) => [n.name, n.ref, n.kind].some((v) => v.toLowerCase().includes(s))) : all;
}
