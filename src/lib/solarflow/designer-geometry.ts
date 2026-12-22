import { PANEL_COLUMNS, PANEL_ROWS } from "./panel-renderer";
import { moduleSpec } from "./module-catalog";
import {
  distance,
  panelCorners,
  panelFits,
  polygonsTouch,
  roofAreas,
  roofPlanes,
  targetModules,
  validRoof,
  type Point,
  type SolarLayout,
} from "./layout-builder";

export function dragRectangle(a: Point, b: Point): Point[] {
  return [
    { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y) },
    { x: Math.max(a.x, b.x), y: Math.min(a.y, b.y) },
    { x: Math.max(a.x, b.x), y: Math.max(a.y, b.y) },
    { x: Math.min(a.x, b.x), y: Math.max(a.y, b.y) },
  ];
}
export function roofAngle(roof: Point[]) {
  let angle = 0,
    longest = 0;
  roof.forEach((a, i) => {
    const b = roof[(i + 1) % roof.length];
    if (b && distance(a, b) > longest) {
      longest = distance(a, b);
      angle = Math.atan2(b.y - a.y, b.x - a.x);
    }
  });
  return angle;
}
const rotate = (p: Point, angle: number): Point => ({
  x: p.x * Math.cos(angle) - p.y * Math.sin(angle),
  y: p.x * Math.sin(angle) + p.y * Math.cos(angle),
});
export function fillDraggedArea(layout: SolarLayout, a: Point, b: Point, limit = 500): SolarLayout {
  const area = dragRectangle(a, b),
    panels = [...layout.panels];
  const { width, length } = moduleSpec(layout.moduleWatts);
  const dx = width + layout.spacing,
    dy = length + layout.spacing;
  for (const plane of roofPlanes(layout)) {
    const angle = roofAngle(plane),
      local = area.map((p) => rotate(p, -angle)),
      bounds = plane.map((p) => rotate(p, -angle));
    const minX = Math.max(Math.min(...local.map((p) => p.x)), Math.min(...bounds.map((p) => p.x)));
    const maxX = Math.min(Math.max(...local.map((p) => p.x)), Math.max(...bounds.map((p) => p.x)));
    const minY = Math.max(Math.min(...local.map((p) => p.y)), Math.min(...bounds.map((p) => p.y)));
    const maxY = Math.min(Math.max(...local.map((p) => p.y)), Math.max(...bounds.map((p) => p.y)));
    for (let y = minY + length / 2; y <= maxY - length / 2 + 1e-7; y += dy) {
      for (let x = minX + width / 2; x <= maxX - width / 2 + 1e-7; x += dx) {
        if (panels.length >= Math.min(limit, 500)) return { ...layout, panels };
        const p = rotate({ x, y }, angle),
          panel = {
            ...p,
            id: crypto.randomUUID(),
            ...(layout.moduleWatts ? { watts: layout.moduleWatts } : {}),
            angle: (angle * 180) / Math.PI,
          };
        if (
          panelCorners(panel).every(
            (c) =>
              c.x >= Math.min(a.x, b.x) - 1e-7 &&
              c.x <= Math.max(a.x, b.x) + 1e-7 &&
              c.y >= Math.min(a.y, b.y) - 1e-7 &&
              c.y <= Math.max(a.y, b.y) + 1e-7,
          ) &&
          panelFits(panel, { ...layout, roof: plane, ridge: [], additionalRoofs: [], panels })
        )
          panels.push(panel);
      }
    }
  }
  return { ...layout, panels };
}
export function addObstacle(layout: SolarLayout, a: Point, b: Point): SolarLayout {
  if (Math.abs(a.x - b.x) < 0.2 || Math.abs(a.y - b.y) < 0.2 || layout.obstacles.length >= 100)
    return layout;
  const points = dragRectangle(a, b);
  if (points.some((p) => Math.abs(p.x) > 200 || Math.abs(p.y) > 200)) return layout;
  return {
    ...layout,
    obstacles: [...layout.obstacles, { id: crypto.randomUUID(), points }],
    panels: layout.panels.filter((p) => !polygonsTouch(panelCorners(p), points)),
  };
}
export function panelCellLines(panel: SolarLayout["panels"][number]): Point[][] {
  const angle = (panel.angle * Math.PI) / 180;
  const { width, length } = moduleSpec(panel.watts);
  const transform = (x: number, y: number) => {
    const p = rotate({ x, y }, angle);
    return { x: p.x + panel.x, y: p.y + panel.y };
  };
  const lines: Point[][] = [];
  for (let i = 1; i < PANEL_COLUMNS; i++)
    lines.push([
      transform(-width / 2 + (i * width) / PANEL_COLUMNS, -length / 2),
      transform(-width / 2 + (i * width) / PANEL_COLUMNS, length / 2),
    ]);
  for (let i = 1; i < PANEL_ROWS; i++)
    lines.push([
      transform(-width / 2, -length / 2 + (i * length) / PANEL_ROWS),
      transform(width / 2, -length / 2 + (i * length) / PANEL_ROWS),
    ]);
  return lines;
}
export function fillEntireRoof(layout: SolarLayout): SolarLayout {
  const points = roofAreas(layout).flat();
  if (!points.length) return layout;
  const xs = points.map((p) => p.x),
    ys = points.map((p) => p.y);
  const limit = Math.min(targetModules(layout) ?? 500, 500);
  const current = { ...layout, panels: layout.panels.slice(0, limit) };
  return fillDraggedArea(
    current,
    { x: Math.min(...xs), y: Math.min(...ys) },
    { x: Math.max(...xs), y: Math.max(...ys) },
    limit,
  );
}
export function changeModule(layout: SolarLayout, watts: SolarLayout["moduleWatts"]): SolarLayout {
  const candidates = layout.panels.map((panel) => ({ ...panel, ...(watts ? { watts } : {}) }));
  const panels: SolarLayout["panels"] = [];
  const next = { ...layout, ...(watts ? { moduleWatts: watts } : {}), panels };
  for (const panel of candidates) if (panelFits(panel, next)) panels.push(panel);
  return next;
}

export function addRoofArea(layout: SolarLayout, points: Point[]): SolarLayout {
  if (!validRoof(points) || roofAreas(layout).length >= 80) return layout;
  return validRoof(layout.roof)
    ? { ...layout, additionalRoofs: [...layout.additionalRoofs, points] }
    : { ...layout, roof: points, ridge: [] };
}
export function removeRoofArea(layout: SolarLayout, index: number): SolarLayout {
  const next =
    index === 0
      ? { ...layout, roof: [], ridge: [] }
      : { ...layout, additionalRoofs: layout.additionalRoofs.filter((_, i) => i !== index - 1) };
  return { ...next, panels: next.panels.filter((panel) => panelFits(panel, next)) };
}
