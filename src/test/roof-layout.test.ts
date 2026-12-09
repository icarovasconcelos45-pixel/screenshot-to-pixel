import { describe, expect, it } from "vitest";
import {
  createRoofLayout,
  moduleCorners,
  moveModule,
  updateRoofModule,
} from "@/lib/solarflow/roof-layout";

describe("individual roof modules", () => {
  const center = { lat: -26.3044, lng: -48.8487, rotation: 0 };

  it("moves one module without moving its neighbors or changing orientation", () => {
    const layout = createRoofLayout(13, 5, center);
    const first = layout[0];
    if (!first) throw new Error("Missing module");
    const moved = moveModule(first, 1, 2);
    const updated = updateRoofModule(layout, 0, moved);
    expect(updated).toHaveLength(13);
    expect(updated[0]?.lat).toBeCloseTo(first.lat + 2 / 111320, 10);
    expect(updated[0]?.lng).toBeGreaterThan(first.lng);
    expect(updated[0]?.rotation).toBe(0);
    expect(updated.slice(1)).toEqual(layout.slice(1));
    expect(layout[0]).toEqual(first);
  });

  it("rotates only the chosen module, keeping its center", () => {
    const layout = createRoofLayout(3, 3, center);
    const rotated = updateRoofModule(layout, 1, { rotation: 90 });
    expect(rotated[1]).toEqual({ ...layout[1], rotation: 90 });
    expect(rotated[0]).toEqual(layout[0]);
    expect(rotated[2]).toEqual(layout[2]);
  });

  it("preserves the 2.278 by 1.134 meter footprint after rotation", () => {
    for (const rotation of [0, 45, 90, -120]) {
      const corners = moduleCorners({ ...center, rotation });
      const distances = corners.map((corner, index) => {
        const next = corners[(index + 1) % corners.length];
        if (!next) throw new Error("Missing corner");
        return Math.hypot(
          (corner[0] - next[0]) * 111320,
          (corner[1] - next[1]) * 111320 * Math.cos((center.lat * Math.PI) / 180),
        );
      });
      expect(distances[0]).toBeCloseTo(1.134, 6);
      expect(distances[1]).toBeCloseTo(2.278, 6);
    }
  });
});
