import { describe, expect, it } from "vitest";
import { createLayout, layoutSchema, panelFits } from "@/lib/solarflow/layout-builder";
import { addObstacle, fillDraggedArea, panelCellLines } from "@/lib/solarflow/designer-geometry";
function roof() { const layout = createLayout("1", "Rua"); layout.roof = [{ x: -12, y: -10 }, { x: 12, y: -10 }, { x: 12, y: 10 }, { x: -12, y: 10 }]; return layout; }
describe("Designer direct manipulation", () => {
  it("fills only the dragged area, aligned and without duplicate panels", () => {
    const layout = fillDraggedArea(roof(), { x: -6, y: -5 }, { x: 6, y: 5 });
    expect(layout.panels.length).toBeGreaterThan(0);
    expect(layout.panels.every((p) => p.angle === 0 && panelFits(p, layout))).toBe(true);
    expect(fillDraggedArea(layout, { x: -6, y: -5 }, { x: 6, y: 5 }).panels).toHaveLength(layout.panels.length);
  });
  it("removes intersecting panels on obstacle creation and prevents refilling there", () => {
    const layout = fillDraggedArea(roof(), { x: -6, y: -5 }, { x: 6, y: 5 });
    const panel = layout.panels[0]; if (!panel) throw new Error("panel expected");
    const a = { x: panel.x - 0.8, y: panel.y - 1.4 }, b = { x: panel.x + 0.8, y: panel.y + 1.4 };
    const blocked = addObstacle(layout, a, b);
    expect(blocked.obstacles).toHaveLength(1);
    expect(blocked.panels.some((p) => p.id === panel.id)).toBe(false);
    expect(panelFits(panel, blocked)).toBe(false);
    expect(fillDraggedArea(blocked, a, b).panels).toHaveLength(blocked.panels.length);
    expect(layout.panels.some((p) => p.id === panel.id)).toBe(true);
    expect(layout.obstacles).toHaveLength(0);
  });
  it("keeps old saved documents readable with an empty obstacle collection", () => {
    const { obstacles: _obstacles, ...old } = roof();
    expect(layoutSchema.parse(old).obstacles).toEqual([]);
  });
  it("provides white cell dividers without labels", () => { expect(panelCellLines({ id: "p", x: 0, y: 0, angle: 0 })).toHaveLength(6); });
});