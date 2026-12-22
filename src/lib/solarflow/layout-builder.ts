import { moduleSpec } from "./module-catalog";
import { z } from "zod";
import { createBlankDocument, createProposalFromTemplate, type ProposalDocument } from "./proposal-document";

export const PANEL_WIDTH = 1.13;
export const PANEL_LENGTH = 2.38;
export const PANEL_WATTS = 620;
export const EDGE_MARGIN = 0;
export type Point = { x: number; y: number };
const pointSchema = z.object({ x: z.number().finite().min(-200).max(200), y: z.number().finite().min(-200).max(200) });
export const layoutSchema = z.object({
  id: z.string().uuid(), leadKey: z.string().max(100), name: z.string().max(120), updatedAt: z.string(),
  origin: z.object({ lat: z.number().min(-80).max(80), lng: z.number().min(-180).max(180) }),
  address: z.string().max(300), roof: z.array(pointSchema).max(80),
  ridge: z.array(pointSchema).max(2),
  additionalRoofs: z.array(z.array(pointSchema).min(3).max(80)).max(79).default([]),
  obstacles: z.array(z.object({ id: z.string(), points: z.array(pointSchema).length(4) })).max(100).default([]),
  moduleWatts: z.union([z.literal(580), z.literal(600), z.literal(620), z.literal(630), z.literal(700)]).optional(),
  invoiceSystemPower: z.number().finite().positive().max(10000).optional(),
  requestedModules: z.number().int().min(1).max(500).optional(),
  panels: z.array(z.object({ watts: z.union([z.literal(580), z.literal(600), z.literal(620), z.literal(630), z.literal(700)]).optional(), id: z.string(), x: z.number().finite(), y: z.number().finite(), angle: z.number().finite() })).max(500),
  spacing: z.number().min(0.05).max(2), horizontal: z.boolean(), height: z.number().min(1).max(12), pitch: z.number().min(0).max(50),
  image2d: z.string().max(2000000), image3d: z.string().max(2000000),
});
export type SolarLayout = z.infer<typeof layoutSchema>;
export type LayoutPanel = SolarLayout["panels"][number];
export function recommendedModules(layout: Pick<SolarLayout, "invoiceSystemPower" | "moduleWatts">) {
  return layout.invoiceSystemPower ? Math.ceil(layout.invoiceSystemPower * 1000 / moduleSpec(layout.moduleWatts).watts) : undefined;
}
export function targetModules(layout: Pick<SolarLayout, "invoiceSystemPower" | "moduleWatts" | "requestedModules">) {
  return layout.requestedModules ?? recommendedModules(layout);
}
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export function toLocal(origin: SolarLayout["origin"], lat: number, lng: number): Point {
  return { x: (lng - origin.lng) * 111320 * Math.cos(origin.lat * Math.PI / 180), y: (lat - origin.lat) * 111320 };
}
export function toGeo(origin: SolarLayout["origin"], p: Point): [number, number] {
  return [origin.lat + p.y / 111320, origin.lng + p.x / (111320 * Math.cos(origin.lat * Math.PI / 180))];
}
export function polygonArea(points: Point[]) {
  return Math.abs(points.reduce((sum, p, i) => { const q = points[(i + 1) % points.length]; return q ? sum + p.x * q.y - q.x * p.y : sum; }, 0)) / 2;
}
export function pointInPolygon(p: Point, points: Point[]) {
  let inside = false;
  points.forEach((a, i) => { const b = points[(i + 1) % points.length]; if (b && (a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) inside = !inside; });
  return inside;
}
export function segmentDistance(p: Point, a: Point, b: Point) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
  return distance(p, { x: a.x + t * dx, y: a.y + t * dy });
}
const cross = (a: Point, b: Point, p: Point) => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
function intersects(a: Point, b: Point, c: Point, d: Point) {
  return cross(a, b, c) * cross(a, b, d) < -1e-8 && cross(c, d, a) * cross(c, d, b) < -1e-8;
}
export function validRoof(roof: Point[]) {
  if (roof.length < 3 || polygonArea(roof) < 4 || polygonArea(roof) > 10000) return false;
  if (roof.some((p) => Math.abs(p.x) > 200 || Math.abs(p.y) > 200)) return false;
  return !roof.some((a, i) => { const b = roof[(i + 1) % roof.length]; return !b || distance(a, b) < 0.2 || roof.some((c, j) => { const d = roof[(j + 1) % roof.length]; return d && i !== j && (i + 1) % roof.length !== j && (j + 1) % roof.length !== i && intersects(a, b, c, d); }); });
}
export function automaticRidge(roof: Point[]): Point[] {
  let edge = { x: 1, y: 0 }, length = 0;
  roof.forEach((a, i) => { const b = roof[(i + 1) % roof.length]; if (b && distance(a, b) > length) { length = distance(a, b); edge = { x: (b.x - a.x) / length, y: (b.y - a.y) / length }; } });
  const center = { x: roof.reduce((s, p) => s + p.x, 0) / roof.length, y: roof.reduce((s, p) => s + p.y, 0) / roof.length };
  const reach = Math.max(...roof.map((p) => distance(p, center))) + 2;
  return [{ x: center.x - edge.x * reach, y: center.y - edge.y * reach }, { x: center.x + edge.x * reach, y: center.y + edge.y * reach }];
}
function clipHalf(roof: Point[], a: Point, b: Point, sign: number) {
  const output: Point[] = [];
  roof.forEach((p, i) => {
    const q = roof[(i + 1) % roof.length]; if (!q) return;
    const cp = cross(a, b, p) * sign, cq = cross(a, b, q) * sign;
    if (cp >= -1e-8) output.push(p);
    if ((cp < 0) !== (cq < 0)) { const t = cp / (cp - cq); output.push({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t }); }
  });
  return output;
}
export function roofAreas(layout: Pick<SolarLayout, "roof"> & Partial<Pick<SolarLayout, "additionalRoofs">>): Point[][] {
  return [layout.roof, ...(layout.additionalRoofs ?? [])].filter((roof) => validRoof(roof));
}
export function roofPlanes(layout: Pick<SolarLayout, "roof" | "ridge"> & Partial<Pick<SolarLayout, "additionalRoofs">>): Point[][] {
  const [a, b] = layout.ridge;
  if (!a || !b || distance(a, b) < 0.2) return roofAreas(layout);
  return [clipHalf(layout.roof, a, b, 1), clipHalf(layout.roof, a, b, -1), ...(layout.additionalRoofs ?? [])].filter((p) => p.length >= 3 && polygonArea(p) > 0.1);
}
export function panelCorners(panel: Pick<LayoutPanel, "x" | "y" | "angle" | "watts">): Point[] {
  const angle = panel.angle * Math.PI / 180;
  const { width, length } = moduleSpec(panel.watts);
  return [[-width / 2, -length / 2], [width / 2, -length / 2], [width / 2, length / 2], [-width / 2, length / 2]].map(([x = 0, y = 0]) => ({ x: panel.x + x * Math.cos(angle) - y * Math.sin(angle), y: panel.y + x * Math.sin(angle) + y * Math.cos(angle) }));
}
export function panelsOverlap(a: LayoutPanel, b: LayoutPanel) {
  const ac = panelCorners(a), bc = panelCorners(b);
  return [...ac, ...bc].every((p, i) => {
    const group = i < 4 ? ac : bc;
    const q = group[(i + 1) % 4]; if (!q) return true;
    const axis = { x: -(q.y - p.y), y: q.x - p.x };
    const ap = ac.map((v) => v.x * axis.x + v.y * axis.y), bp = bc.map((v) => v.x * axis.x + v.y * axis.y);
    return Math.max(...ap) > Math.min(...bp) + 1e-6 && Math.max(...bp) > Math.min(...ap) + 1e-6;
  });
}
export function panelFits(panel: LayoutPanel, layout: Pick<SolarLayout, "roof" | "ridge" | "panels"> & Partial<Pick<SolarLayout, "obstacles" | "additionalRoofs">>) {
  const corners = panelCorners(panel);
  const planeFits = roofPlanes(layout).some((plane) => corners.every((p) => (pointInPolygon(p, plane) || plane.some((a, i) => segmentDistance(p, a, plane[(i + 1) % plane.length] ?? a) <= 1e-7)) && plane.every((a, i) => { const b = plane[(i + 1) % plane.length]; return b && segmentDistance(p, a, b) >= EDGE_MARGIN - 1e-6; })) && !corners.some((p, i) => { const q = corners[(i + 1) % 4]; return q && plane.some((a, j) => { const b = plane[(j + 1) % plane.length]; return b && intersects(p, q, a, b); }); }));
  return planeFits && !layout.panels.some((other) => other.id !== panel.id && panelsOverlap(panel, other)) && !(layout.obstacles ?? []).some((obstacle) => polygonsTouch(corners, obstacle.points));
}
export function polygonsTouch(a: Point[], b: Point[]) {
  return a.some((p) => pointInPolygon(p, b) || b.some((q, i) => segmentDistance(p, q, b[(i + 1) % b.length] ?? q) < 1e-6)) || b.some((p) => pointInPolygon(p, a)) || a.some((p, i) => b.some((q, j) => intersects(p, a[(i + 1) % a.length] ?? p, q, b[(j + 1) % b.length] ?? q)));
}
export function fillPanels(layout: SolarLayout): LayoutPanel[] {
  if (!roofAreas(layout).length) return [];
  const panels: LayoutPanel[] = [];
  const angle = layout.horizontal ? 90 : 0;
  const spec = moduleSpec(layout.moduleWatts);
  const width = layout.horizontal ? spec.length : spec.width, length = layout.horizontal ? spec.width : spec.length;
  for (const plane of roofPlanes(layout)) {
  const minX = Math.min(...plane.map((p) => p.x)), maxX = Math.max(...plane.map((p) => p.x));
  const minY = Math.min(...plane.map((p) => p.y)), maxY = Math.max(...plane.map((p) => p.y));
  for (let y = minY + length / 2 + EDGE_MARGIN; y <= maxY - length / 2 - EDGE_MARGIN; y += length + layout.spacing) {
    for (let x = minX + width / 2 + EDGE_MARGIN; x <= maxX - width / 2 - EDGE_MARGIN; x += width + layout.spacing) {
      const panel = { id: `panel-${panels.length + 1}`, x, y, angle, ...(layout.moduleWatts ? { watts: layout.moduleWatts } : {}) };
      if (panelFits(panel, { ...layout, panels })) panels.push(panel);
      if (panels.length >= 500) return panels;
    }
  }
  }
  return panels;
}
export function layoutSummary(layout: SolarLayout) {
  const area = roofAreas(layout).reduce((sum, roof) => sum + polygonArea(roof), 0), power = layout.panels.reduce((sum, panel) => sum + moduleSpec(panel.watts).watts, 0) / 1000;
  return { area, usefulArea: Math.max(0, roofPlanes(layout).reduce((sum, p) => { const perimeter = p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return b ? s + distance(a, b) : s; }, 0); return sum + Math.max(0, polygonArea(p) - perimeter * EDGE_MARGIN); }, 0)), power, generation: power * 110, occupied: layout.panels.reduce((sum, panel) => { const spec = moduleSpec(panel.watts); return sum + spec.width * spec.length; }, 0) };
}
export function createLayout(leadKey: string, address: string): SolarLayout {
  return { id: crypto.randomUUID(), leadKey, name: "Layout do telhado", address, updatedAt: "", origin: { lat: -26.3044, lng: -48.8487 }, roof: [], ridge: [], additionalRoofs: [], obstacles: [], panels: [], spacing: 0.2, horizontal: false, height: 3, pitch: 20, image2d: "", image3d: "" };
}
export function layoutToProposal(layout: SolarLayout, clientName: string, base?: ProposalDocument): ProposalDocument {
  const doc = base?.kind === "template" ? createProposalFromTemplate(base, clientName) : base ?? createBlankDocument("proposal", clientName);
  const summary = layoutSummary(layout);
  const spec = moduleSpec(layout.moduleWatts);
  const values = [layout.address, `${roofPlanes(layout).length} águas • ${layout.pitch}°`, `${layout.panels.length} × ${spec.watts} Wp • ${spec.length.toLocaleString("pt-BR")} × ${spec.width.toLocaleString("pt-BR")} m`, "", `${summary.power.toFixed(2)} kWp`, `${summary.generation.toFixed(0)} kWh/mês (estimativa)`, `${summary.occupied.toFixed(2)} m² de painéis`];
  return { ...doc, cover: { ...doc.cover, power: summary.power.toFixed(2) }, engineering: { ...doc.engineering, title: doc.engineering.title || "Engenharia do sistema", layoutImage2d: layout.image2d, layoutImage3d: layout.image3d, rows: doc.engineering.rows.map((r, i) => ({ ...r, value: values[i] || r.value })) } };
}
