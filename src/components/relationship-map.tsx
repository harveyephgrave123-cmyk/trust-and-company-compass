import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { select } from "d3-selection";
import { zoom, zoomIdentity, type ZoomBehavior, type ZoomTransform } from "d3-zoom";
import { ArrowUpRight, Download, Minus, Plus, Printer, Scan } from "lucide-react";
import { Button } from "@/components/ui/button";
import { type NodeKind, type RecordNode } from "@/lib/relationships";
import { buildRelationshipMap, type MapDepth } from "@/lib/relationship-map";
import type { WorkspaceRelationship } from "@/lib/workspace";
import { RelationshipManager } from "@/components/relationship-manager";

const kindColour: Record<NodeKind, string> = {
  Trust: "text-brass",
  Company: "text-ink",
  Foundation: "text-risk-low",
  Partnership: "text-risk-med",
  Individual: "text-muted-foreground",
};

const kinds: NodeKind[] = ["Trust", "Company", "Foundation", "Partnership", "Individual"];

function nameLines(name: string) {
  const words = name.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length > 27 && current) {
      lines.push(current);
      current = word;
    } else current = candidate;
  }
  if (current) lines.push(current);
  if (lines.length <= 2) return lines;
  return [lines[0]!, `${lines.slice(1).join(" ").slice(0, 25)}…`];
}

export function RelationshipMap({ recordId, nodes, relationships, onOpenRecord }: { recordId: string; nodes: RecordNode[]; relationships: WorkspaceRelationship[]; onOpenRecord: (id: string) => void }) {
  const [focusId, setFocusId] = useState(recordId);
  const [depth, setDepth] = useState<MapDepth>(1);
  const [transform, setTransform] = useState<ZoomTransform>(zoomIdentity);
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const zoomRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const markerId = `relationship-arrow-${useId().replace(/:/g, "")}`;
  const nodeMap = useMemo(() => new Map(nodes.map((node) => [node.id, node])), [nodes]);
  const focus = nodeMap.get(focusId) ?? nodeMap.get(recordId) ?? nodes[0]!;
  const layout = useMemo(() => buildRelationshipMap(focusId, depth, nodeMap, relationships), [focusId, depth, nodeMap, relationships]);

  const downloadMap = () => {
    const lines = layout.nodes.map((n) => `${n.name} (${n.kind})`);
    const edges = layout.edges.map((e) => `${e.source} → ${e.target} (${e.role})`);
    const text = `Relationship map — ${focus.name}\n\nRecords:\n${lines.join("\n")}\n\nLinks:\n${edges.join("\n")}\n`;
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${focus.name}-relationship-map.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const printMap = () => {
    const w = window.open("", "_blank", "width=800,height=600");
    if (!w) return;
    const rows = layout.nodes.map((n) => `<li>${n.name} <small>(${n.kind})</small></li>`).join("");
    const links = layout.edges.map((e) => `<li>${e.source} → ${e.target} (${e.role})</li>`).join("");
    w.document.write(`<html><head><title>Relationship map — ${focus.name}</title></head><body style="font-family:sans-serif;padding:24px"><h2>${focus.name}</h2><h3>Records</h3><ul>${rows}</ul><h3>Links</h3><ul>${links}</ul></body></html>`);
    w.document.close();
    w.print();
  };

  useEffect(() => {
    setFocusId(recordId);
    setDepth(1);
  }, [recordId]);

  const fit = useCallback(() => {
    const svg = svgRef.current;
    const container = containerRef.current;
    const behaviour = zoomRef.current;
    if (!svg || !container || !behaviour) return;
    const bounds = container.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const compact = bounds.width < 640;
    const scale = compact
      ? 0.65
      : Math.max(0.2, Math.min(1, (bounds.width - 32) / layout.width, (bounds.height - 32) / layout.height));
    const focusNode = layout.nodes.find((node) => node.id === focusId);
    const next = compact && focusNode
      ? zoomIdentity.translate(bounds.width / 2 - focusNode.x * scale, bounds.height / 2 - focusNode.y * scale).scale(scale)
      : zoomIdentity.translate((bounds.width - layout.width * scale) / 2, (bounds.height - layout.height * scale) / 2).scale(scale);
    select(svg).call(behaviour.transform, next);
  }, [layout]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const behaviour = zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.2, 2.5])
      .on("zoom", (event) => setTransform(event.transform));
    zoomRef.current = behaviour;
    const selection = select(svg);
    selection.call(behaviour).on("dblclick.zoom", null);
    return () => {
      selection.on(".zoom", null);
      zoomRef.current = null;
    };
  }, []);

  useEffect(() => {
    const frame = requestAnimationFrame(fit);
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(fit);
    if (containerRef.current) observer?.observe(containerRef.current);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, [fit]);

  const zoomBy = (factor: number) => {
    const svg = svgRef.current;
    if (svg && zoomRef.current) select(svg).call(zoomRef.current.scaleBy, factor);
  };

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm" aria-labelledby="relationship-map-title">
      <header className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-4 sm:px-5">
        <div className="min-w-0 flex-1 basis-56">
          <h2 id="relationship-map-title" className="font-display text-2xl text-foreground">Relationship map</h2>
          <p className="mt-1 truncate text-sm text-muted-foreground">Centred on {focus.name}</p>
        </div>
        <div className="flex rounded-lg border border-border bg-background p-1" aria-label="Connection depth">
          <button aria-pressed={depth === 1} onClick={() => setDepth(1)} className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${depth === 1 ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>Direct</button>
          <button aria-pressed={depth === 2} onClick={() => setDepth(2)} className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${depth === 2 ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>Extended</button>
        </div>
        <RelationshipManager focusId={focusId} nodes={nodes} relationships={relationships} />
        <Button variant="outline" size="sm" onClick={() => onOpenRecord(focusId)} className="gap-1.5">
          Open record <ArrowUpRight aria-hidden />
        </Button>
      </header>

      <div ref={containerRef} className="relative h-[520px] bg-card sm:h-[580px]">
        <svg
          ref={svgRef}
          className="h-full w-full cursor-grab touch-none active:cursor-grabbing"
          role="img"
          aria-labelledby="relationship-map-title relationship-map-description"
        >
          <desc id="relationship-map-description">Interactive chart of {focus.name} and its {depth === 1 ? "direct" : "direct and indirect"} relationships. Select a record to recentre the map.</desc>
          <defs>
            <marker id={markerId} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" className="fill-muted-foreground/60" />
            </marker>
          </defs>
          <g transform={transform.toString()}>
            <rect x="-5000" y="-5000" width="10000" height="10000" fill="transparent" />
            {layout.edges.map((edge) => (
              <g key={edge.id} aria-hidden>
                <path d={edge.path} fill="none" className="stroke-muted-foreground/45" strokeWidth={1.4 / transform.k} markerEnd={`url(#${markerId})`} />
                <text x={edge.labelX} y={edge.labelY} textAnchor="middle" className="fill-muted-foreground stroke-card text-[10px]" strokeWidth={4 / transform.k} paintOrder="stroke" style={{ fontSize: 10 / transform.k }}>
                  {edge.role}
                </text>
              </g>
            ))}
            {layout.nodes.map((node) => {
              const selected = node.id === focusId;
              const lines = nameLines(node.name);
              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  role="button"
                  tabIndex={0}
                  aria-label={`${node.name}, ${node.kind}. Centre map on this record.`}
                  aria-pressed={selected}
                  onClick={() => setFocusId(node.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setFocusId(node.id);
                    }
                  }}
                  className="cursor-pointer outline-none focus-visible:opacity-80"
                >
                  <title>{node.name} · {node.kind}</title>
                  <rect
                    x={-node.width / 2}
                    y={-node.height / 2}
                    width={node.width}
                    height={node.height}
                    rx={12}
                    className={`${selected ? "fill-primary stroke-brass" : "fill-card stroke-border hover:stroke-brass"} transition-colors`}
                    strokeWidth={selected ? 2 : 1}
                  />
                  <text y={-19} textAnchor="middle" className={`text-[10px] font-semibold uppercase tracking-[0.16em] ${selected ? "fill-primary-foreground/70" : `fill-current ${kindColour[node.kind]}`}`}>
                    {node.kind}
                  </text>
                  <text textAnchor="middle" className={`text-sm font-medium ${selected ? "fill-primary-foreground" : "fill-foreground"}`}>
                    {lines.map((line, index) => <tspan key={line} x={0} y={5 + index * 18}>{line}</tspan>)}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>

        <div className="absolute right-3 top-3 flex gap-1 rounded-lg border border-border bg-card p-1 shadow-sm">
          <Button variant="ghost" size="icon" aria-label="Zoom out" onClick={() => zoomBy(0.8)}><Minus aria-hidden /></Button>
          <Button variant="ghost" size="icon" aria-label="Zoom in" onClick={() => zoomBy(1.25)}><Plus aria-hidden /></Button>
          <Button variant="ghost" size="icon" aria-label="Download map" onClick={downloadMap}><Download aria-hidden /></Button>
          <Button variant="ghost" size="icon" aria-label="Print map" onClick={printMap}><Printer aria-hidden /></Button>
          <Button variant="ghost" size="icon" aria-label="Centre selected record" onClick={fit}><Scan aria-hidden /></Button>
        </div>
        <p className="pointer-events-none absolute bottom-3 left-1/2 w-max max-w-[calc(100%-1.5rem)] -translate-x-1/2 rounded-full border border-border bg-card/95 px-3 py-1.5 text-center text-[11px] text-muted-foreground shadow-sm">
          Select a record to recentre · drag to pan · scroll to zoom
        </p>
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 sm:px-5">
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          {kinds.map((kind) => <span key={kind} className={`text-[11px] ${kindColour[kind]}`}>{kind}</span>)}
        </div>
        <p className="text-xs text-muted-foreground">{layout.nodes.length} records · {layout.edges.length} relationships</p>
      </footer>
    </section>
  );
}
