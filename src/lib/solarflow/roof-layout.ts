/** Module footprint in meters, kept independent of the map's zoom. */
export const MODULE_LENGTH = 2.278;
export const MODULE_WIDTH = 1.134;
const GAP = 0.02;
const METERS_PER_DEGREE = 111_320;

export type RoofModule = { lat: number; lng: number; rotation: number };

export function moduleOffset(origin: RoofModule, point: Pick<RoofModule, "lat" | "lng">) {
  return {
    east: (point.lng - origin.lng) * METERS_PER_DEGREE * Math.cos((origin.lat * Math.PI) / 180),
    north: (point.lat - origin.lat) * METERS_PER_DEGREE,
  };
}

export function snapModule(origin: RoofModule, module: RoofModule, step: number) {
  if (step <= 0) return module;
  const offset = moduleOffset(origin, module);
  return { ...moveModule(origin, Math.round(offset.east / step) * step,
    Math.round(offset.north / step) * step), rotation: module.rotation };
}

export function alignModules(layout: RoofModule[], selected: number[], axis: "east" | "north") {
  const anchor = layout[selected[0] ?? -1];
  if (!anchor) return layout;
  return layout.map((module, index) => selected.includes(index)
    ? { ...module, ...(axis === "east" ? { lng: anchor.lng } : { lat: anchor.lat }) }
    : module);
}

export function measureDistance(origin: RoofModule, point: Pick<RoofModule, "lat" | "lng">) {
  const { east, north } = moduleOffset(origin, point);
  return Math.hypot(east, north);
}

export function moveModule(module: RoofModule, east: number, north: number): RoofModule {
  return {
    ...module,
    lat: module.lat + north / METERS_PER_DEGREE,
    lng: module.lng + east / (METERS_PER_DEGREE * Math.cos((module.lat * Math.PI) / 180)),
  };
}

export function createRoofLayout(count: number, columns: number, center: RoofModule) {
  const cols = Math.max(1, Math.min(count, Math.floor(columns) || 1));
  const rows = Math.ceil(count / cols);
  return Array.from({ length: count }, (_, index) =>
    moveModule(
      { ...center, rotation: 0 },
      ((index % cols) - (cols - 1) / 2) * (MODULE_WIDTH + GAP),
      ((rows - 1) / 2 - Math.floor(index / cols)) * (MODULE_LENGTH + GAP),
    ),
  );
}

export function moduleCorners(module: RoofModule): [number, number][] {
  const radians = (module.rotation * Math.PI) / 180;
  return [
    [-MODULE_WIDTH / 2, MODULE_LENGTH / 2],
    [MODULE_WIDTH / 2, MODULE_LENGTH / 2],
    [MODULE_WIDTH / 2, -MODULE_LENGTH / 2],
    [-MODULE_WIDTH / 2, -MODULE_LENGTH / 2],
  ].map(([x = 0, y = 0]) => {
    const corner = moveModule(
      module,
      x * Math.cos(radians) - y * Math.sin(radians),
      x * Math.sin(radians) + y * Math.cos(radians),
    );
    return [corner.lat, corner.lng];
  });
}

export function updateRoofModule(
  layout: RoofModule[],
  index: number,
  changes: Partial<RoofModule>,
) {
  return layout.map((module, current) => (current === index ? { ...module, ...changes } : module));
}
