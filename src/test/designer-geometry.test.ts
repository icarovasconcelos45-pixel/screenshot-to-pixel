import { describe, expect, it } from "vitest";
import { createLayout, layoutSchema, panelFits, panelCorners, layoutSummary, layoutToProposal, roofAreas } from "@/lib/solarflow/layout-builder";
import { addObstacle, fillDraggedArea, panelCellLines, fillEntireRoof, changeModule, addRoofArea, removeRoofArea } from "@/lib/solarflow/designer-geometry";
import { MODULE_CATALOG, normalizeBearing, bearingDelta } from "@/lib/solarflow/module-catalog";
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
  it("divides the metric panel into six columns and 24 rows at every orientation", () => {
    const panel = { id: "p", x: 3, y: 4, angle: 0, watts: 620 as const };
    const lines = panelCellLines(panel);
    expect(lines).toHaveLength(28);
    expect(lines.slice(0, 5).every(([a,b]) => a && b && a.x === b.x)).toBe(true);
    expect(lines.slice(5).every(([a,b]) => a && b && a.y === b.y)).toBe(true);
    expect(lines[0]?.[0]?.x).toBeCloseTo(3 - 1.134 / 2 + 1.134 / 6);
    expect(lines[5]?.[0]?.y).toBeCloseTo(4 - 2.382 / 2 + 2.382 / 24);
    const rotated = panelCellLines({ ...panel, angle: 90 });
    expect(rotated[0]?.[0]?.x).toBeCloseTo(3 + 2.382 / 2);
    expect(rotated[0]?.[0]?.y).toBeCloseTo(4 - 1.134 / 2 + 1.134 / 6);
  });
});
describe("module size and map rotation rules", () => {
  it.each([{ watts: 580, length: 2.278, width: 1.134 }, { watts: 600, length: 2.382, width: 1.134 }, { watts: 620, length: 2.382, width: 1.134 }, { watts: 630, length: 2.465, width: 1.134 }, { watts: 700, length: 2.384, width: 1.303 }])("uses reference dimensions for $watts W", ({ watts, length, width }) => {
    const spec = MODULE_CATALOG.find((item) => item.watts === watts); expect(spec?.length).toBe(length); expect(spec?.width).toBe(width);
  });
  it("changes real geometry, watts and proposal together and keeps obstacles clear", () => {
    const initial = roof(); const small = fillEntireRoof(changeModule(initial, 580));
    const large = fillEntireRoof(changeModule(initial, 700));
    expect(small.panels.length).toBeGreaterThan(large.panels.length);
    const panel = large.panels[0]; if (!panel) throw new Error("panel expected");
    const corners = panelCorners({ ...panel, angle: 0 });
    expect(Math.abs((corners[1]?.x ?? 0) - (corners[0]?.x ?? 0))).toBeCloseTo(1.303);
    expect(layoutSchema.parse(large).panels[0]?.watts).toBe(700);
    expect(layoutSchema.parse(large).moduleWatts).toBe(700);
    expect(layoutSummary(large).power).toBeCloseTo(large.panels.length * 0.7);
    expect(layoutToProposal(large, "Cliente").engineering.rows[2]?.value).toContain("700 Wp");
    expect(large.panels.every((p) => panelFits(p, large))).toBe(true);
    const blocked = addObstacle(large, { x: -5, y: -5 }, { x: 5, y: 5 });
    expect(fillEntireRoof(blocked).panels.every((p) => panelFits(p, blocked))).toBe(true);
  });
  it("rotates a full turn continuously across the angle boundary", () => {
    expect(normalizeBearing(360)).toBe(0); expect(normalizeBearing(-90)).toBe(270);
    expect(bearingDelta(179, -179)).toBe(2); expect(bearingDelta(-179, 179)).toBe(-2);
  });
});

describe("independent roof demarcations", () => {
  it("uses the exact perimeter with no setback and never extends a panel beyond it", () => {
    const layout = createLayout("1", "Rua");
    layout.roof = [{ x: 0, y: 0 }, { x: 2.46, y: 0 }, { x: 2.46, y: 2.38 }, { x: 0, y: 2.38 }];
    const filled = fillEntireRoof(layout);
    expect(filled.panels).toHaveLength(2);
    const corners = filled.panels.flatMap(panelCorners);
    expect(Math.min(...corners.map((p) => p.x))).toBeCloseTo(0);
    expect(Math.max(...corners.map((p) => p.x))).toBeCloseTo(2.46);
    expect(Math.min(...corners.map((p) => p.y))).toBeCloseTo(0);
    expect(Math.max(...corners.map((p) => p.y))).toBeCloseTo(2.38);
    const first = filled.panels[0]; if (!first) throw new Error("panel expected");
    expect(panelFits({ ...first, x: first.x - 0.001 }, filled)).toBe(false);
    expect(fillDraggedArea(layout, { x: 0, y: 0 }, { x: 2.46, y: 2.38 }).panels).toHaveLength(2);
  });
  it("keeps earlier triangles and panels when drawing and filling another area", () => {
    const first = [{ x: 0, y: 0 }, { x: 12, y: 0 }, { x: 0, y: 10 }];
    const second = [{ x: 20, y: 0 }, { x: 32, y: 0 }, { x: 20, y: 10 }];
    const initial = fillEntireRoof(addRoofArea(createLayout("1", "Rua"), first));
    expect(initial.panels.length).toBeGreaterThan(0);
    const added = addRoofArea(initial, second);
    expect(added.roof).toEqual(first); expect(added.additionalRoofs).toEqual([second]);
    expect(added.panels).toEqual(initial.panels);
    const filled = fillEntireRoof(added);
    expect(filled.panels.length).toBeGreaterThan(initial.panels.length);
    expect(filled.panels.slice(0, initial.panels.length)).toEqual(initial.panels);
    expect(filled.panels.every((panel) => panelFits(panel, filled))).toBe(true);
    expect(layoutSummary(filled).area).toBe(120);
    expect(layoutToProposal(filled, "Cliente").engineering.rows[1]?.value).toContain("2 águas");
    const restored = layoutSchema.parse(JSON.parse(JSON.stringify(filled)));
    expect(roofAreas(restored)).toEqual([first, second]); expect(restored.panels).toEqual(filled.panels);
    expect(addRoofArea(filled, [{ x: 0, y: 0 }, { x: 1, y: 1 }])).toBe(filled);
    const removed = removeRoofArea(filled, 1);
    expect(removed.roof).toEqual(first); expect(removed.additionalRoofs).toEqual([]);
    expect(removed.panels).toEqual(initial.panels);
    const onlySecond = removeRoofArea(filled, 0);
    expect(roofAreas(onlySecond)).toEqual([second]);
    expect(onlySecond.panels.length).toBeGreaterThan(0);
    expect(onlySecond.panels.every((panel) => panelFits(panel, onlySecond))).toBe(true);
  });
  it("keeps older saved layouts compatible without additional areas", () => {
    const { additionalRoofs: _areas, ...old } = roof();
    expect(layoutSchema.parse(old).additionalRoofs).toEqual([]);
  });
});

describe("invoice-sized automatic filling", () => {
  it("places exactly the invoice quantity rather than filling all available space", () => {
    const layout = { ...roof(), invoiceSystemPower: 7.5, moduleWatts: 580 as const };
    const filled = fillEntireRoof(layout);
    expect(filled.panels).toHaveLength(13);
    expect(fillEntireRoof(filled).panels).toEqual(filled.panels);
    expect(filled.panels.every((panel) => panelFits(panel, filled))).toBe(true);
  });
  it("allows a larger manual total, persists it and trims excess on the next automatic fill", () => {
    const layout = { ...roof(), invoiceSystemPower: 7.5, moduleWatts: 580 as const, requestedModules: 20 };
    const filled = fillEntireRoof(layout);
    expect(filled.panels).toHaveLength(20);
    expect(layoutSchema.parse(JSON.parse(JSON.stringify(filled))).requestedModules).toBe(20);
    const reduced = fillEntireRoof({ ...filled, requestedModules: 13 });
    expect(reduced.panels).toHaveLength(13);
    expect(reduced.panels).toEqual(filled.panels.slice(0, 13));
  });
  it("recalculates the invoice quantity for the selected wattage", () => {
    const layout = { ...roof(), invoiceSystemPower: 7.5, moduleWatts: 580 as const };
    expect(fillEntireRoof(changeModule(layout, 700)).panels).toHaveLength(11);
  });
  it("never exceeds the available roof area or obstacles to meet a requested total", () => {
    const layout = { ...createLayout("1", "Rua"), invoiceSystemPower: 7.5, roof: [{ x: 0, y: 0 }, { x: 2.46, y: 0 }, { x: 2.46, y: 2.38 }, { x: 0, y: 2.38 }] };
    expect(fillEntireRoof(layout).panels).toHaveLength(2);
    const blocked = addObstacle(layout, { x: 0, y: 0 }, { x: 2.46, y: 2.38 });
    expect(fillEntireRoof(blocked).panels).toHaveLength(0);
  });
  it("sums metric triangle areas and updates the total after moving a vertex", () => {
    const first = [{ x: 0, y: 0 }, { x: 12, y: 0 }, { x: 0, y: 10 }];
    const second = [{ x: 20, y: 0 }, { x: 32, y: 0 }, { x: 20, y: 10 }];
    const layout = addRoofArea(addRoofArea(createLayout("1", "Rua"), first), second);
    expect(layoutSummary(layout).area).toBe(120);
    expect(layoutSummary({ ...layout, roof: [{ x: 0, y: 0 }, { x: 12, y: 0 }, { x: 0, y: 20 }] }).area).toBe(180);
  });
});
