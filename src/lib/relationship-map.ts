import dagre from "@dagrejs/dagre";
import { graph, type RecordNode, type Relationship } from "./relationships";

export type MapDepth = 1 | 2;

export interface RelationshipMapNode extends RecordNode {
  x: number;
  y: number;
  width: number;
  height: number;
  depth: number;
}

export interface RelationshipMapEdge extends Relationship {
  id: string;
  path: string;
  labelX: number;
  labelY: number;
}

export interface RelationshipMapLayout {
  focusId: string;
  nodes: RelationshipMapNode[];
  edges: RelationshipMapEdge[];
  width: number;
  height: number;
}

type Point = { x: number; y: number };

function nodeSize(name: string) {
  return { width: Math.max(176, Math.min(236, name.length * 7 + 42)), height: 88 };
}

function connectionIds(focusId: string, maxDepth: MapDepth, relationships: Relationship[]) {
  const depths = new Map<string, number>([[focusId, 0]]);
  const queue = [focusId];
  for (let index = 0; index < queue.length; index += 1) {
    const id = queue[index]!;
    const depth = depths.get(id)!;
    if (depth >= maxDepth) continue;
    for (const relationship of relationships) {
      if (relationship.from !== id && relationship.to !== id) continue;
      const other = relationship.from === id ? relationship.to : relationship.from;
      if (depths.has(other)) continue;
      depths.set(other, depth + 1);
      queue.push(other);
    }
    }
  return depths;
}

function edgePath(points: Point[]) {
  const first = points[0];
  const last = points.at(-1);
  if (!first || !last) return "";
  if (points.length > 2) return `M ${first.x} ${first.y} ${points.slice(1).map((point) => `L ${point.x} ${point.y}`).join(" ")}`;
  const distance = Math.max(32, Math.abs(last.y - first.y) * 0.45);
  const direction = last.y >= first.y ? 1 : -1;
  return `M ${first.x} ${first.y} C ${first.x} ${first.y + distance * direction}, ${last.x} ${last.y - distance * direction}, ${last.x} ${last.y}`;
}

/** Build a focused, layered chart without exposing unrelated search records. */
export function buildRelationshipMap(focusId: string, maxDepth: MapDepth = 1, nodeMap = graph.nodes, relationshipList = graph.rels): RelationshipMapLayout {
  const depths = connectionIds(focusId, maxDepth, relationshipList);
  const chart = new dagre.graphlib.Graph({ multigraph: true });
  chart.setGraph({ rankdir: "TB", nodesep: 34, ranksep: 92, marginx: 28, marginy: 28 });
  chart.setDefaultEdgeLabel(() => ({}));

  for (const id of depths.keys()) {
    const node = nodeMap.get(id);
    if (!node) continue;
    chart.setNode(id, { ...nodeSize(node.name) });
  }
  const relationships = relationshipList.filter((relationship) => depths.has(relationship.from) && depths.has(relationship.to));
  relationships.forEach((relationship, index) => {
    chart.setEdge(relationship.from, relationship.to, {
      width: Math.max(48, relationship.role.length * 5.5),
      height: 16,
      labelpos: "c",
      labeloffset: 6,
    }, `${relationship.from}-${relationship.to}-${index}`);
  });
  dagre.layout(chart);

  const nodes: RelationshipMapNode[] = [];
  for (const [id, depth] of depths) {
    const record = nodeMap.get(id);
    const position = chart.node(id) as (Point & { width: number; height: number }) | undefined;
    if (!record || !position) continue;
    nodes.push({ ...record, ...position, depth });
  }

  const positions = new Map(nodes.map((node) => [node.id, node]));
  const edges = relationships.flatMap((relationship, index): RelationshipMapEdge[] => {
    const key = `${relationship.from}-${relationship.to}-${index}`;
    const edge = chart.edge({ v: relationship.from, w: relationship.to, name: key }) as (Point & { points?: Point[] }) | undefined;
    const source = positions.get(relationship.from);
    const target = positions.get(relationship.to);
    if (!source || !target) return [];
    const points = edge?.points?.length ? edge.points : [
      { x: source.x, y: source.y + source.height / 2 },
      { x: target.x, y: target.y - target.height / 2 },
    ];
    const middle = points[Math.floor(points.length / 2)]!;
    return [{
      ...relationship,
      id: key,
      path: edgePath(points),
      labelX: edge?.x ?? middle.x,
      labelY: (edge?.y ?? middle.y) - 7,
    }];
  });

  return {
    focusId,
    nodes,
    edges,
    width: Math.max(360, Number(chart.graph().width) || 360),
    height: Math.max(260, Number(chart.graph().height) || 260),
  };
}
