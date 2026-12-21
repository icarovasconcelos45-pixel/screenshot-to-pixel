import { distance, PANEL_LENGTH, PANEL_WIDTH, panelCorners, panelFits, polygonsTouch, validRoof, type Point, type SolarLayout } from "./layout-builder";

export function dragRectangle(a: Point, b: Point): Point[] {
  return [{ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y) }, { x: Math.max(a.x, b.x), y: Math.min(a.y, b.y) }, { x: Math.max(a.x, b.x), y: Math.max(a.y, b.y) }, { x: Math.min(a.x, b.x), y: Math.max(a.y, b.y) }];
}
export function roofAngle(roof: Point[]) {
  let angle = 0, longest = 0;
  roof.forEach((a, i) => { const b = roof[(i + 1) % roof.length]; if (b && distance(a, b) > longest) { longest = distance(a, b); angle = Math.atan2(b.y - a.y, b.x - a.x); } });
  return angle;
}
const rotate = (p: Point, angle: number): Point => ({ x: p.x * Math.cos(angle) - p.y * Math.sin(angle), y: p.x * Math.sin(angle) + p.y * Math.cos(angle) });
export function fillDraggedArea(layout: SolarLayout, a: Point, b: Point): SolarLayout {
  if (!validRoof(layout.roof)) return layout;
  const area = dragRectangle(a, b), angle = roofAngle(layout.roof), local = area.map((p) => rotate(p, -angle));
  const minX = Math.min(...local.map((p) => p.x)), maxX = Math.max(...local.map((p) => p.x));
  const minY = Math.min(...local.map((p) => p.y)), maxY = Math.max(...local.map((p) => p.y));
  const panels = [...layout.panels], dx = PANEL_WIDTH + layout.spacing, dy = PANEL_LENGTH + layout.spacing;
  for (let y = Math.ceil((minY + PANEL_LENGTH / 2) / dy) * dy; y <= maxY - PANEL_LENGTH / 2; y += dy) {
    for (let x = Math.ceil((minX + PANEL_WIDTH / 2) / dx) * dx; x <= maxX - PANEL_WIDTH / 2; x += dx) {
      if (panels.length >= 500) return { ...layout, panels };
      const p = rotate({ x, y }, angle), panel = { ...p, id: crypto.randomUUID(), angle: angle * 180 / Math.PI };
      if (panelCorners(panel).every((c) => c.x >= Math.min(a.x, b.x) && c.x <= Math.max(a.x, b.x) && c.y >= Math.min(a.y, b.y) && c.y <= Math.max(a.y, b.y)) && panelFits(panel, { ...layout, panels })) panels.push(panel);
    }
  }
  return { ...layout, panels };
}
export function addObstacle(layout: SolarLayout, a: Point, b: Point): SolarLayout {
  if (Math.abs(a.x - b.x) < 0.2 || Math.abs(a.y - b.y) < 0.2 || layout.obstacles.length >= 100) return layout;
  const points = dragRectangle(a, b);
  if (points.some((p) => Math.abs(p.x) > 200 || Math.abs(p.y) > 200)) return layout;
  return { ...layout, obstacles: [...layout.obstacles, { id: crypto.randomUUID(), points }], panels: layout.panels.filter((p) => !polygonsTouch(panelCorners(p), points)) };
}
export function panelCellLines(panel: SolarLayout["panels"][number]): Point[][] {
  const angle = panel.angle * Math.PI / 180;
  const transform = (x: number, y: number) => { const p = rotate({ x, y }, angle); return { x: p.x + panel.x, y: p.y + panel.y }; };
  const lines = [ [transform(0, -PANEL_LENGTH / 2), transform(0, PANEL_LENGTH / 2)] ];
  for (let i = 1; i < 6; i++) lines.push([transform(-PANEL_WIDTH / 2, -PANEL_LENGTH / 2 + i * PANEL_LENGTH / 6), transform(PANEL_WIDTH / 2, -PANEL_LENGTH / 2 + i * PANEL_LENGTH / 6)]);
  return lines;
}