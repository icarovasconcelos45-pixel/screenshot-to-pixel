import {
  distance,
  panelCorners,
  panelFits,
  pointInPolygon,
  segmentDistance,
  toGeo,
  toLocal,
  roofAreas,
  validRoof,
  type Point,
} from "@/lib/solarflow/layout-builder";
import { bearingDelta, normalizeBearing } from "@/lib/solarflow/module-catalog";
import {
  addObstacle,
  dragRectangle,
  fillDraggedArea,
  removeRoofArea,
} from "@/lib/solarflow/designer-geometry";
import type { LayoutMapProps } from "./layout-map";
import type { DesignerOverlay } from "./designer-map-overlay";
function stop(event: PointerEvent) {
  event.preventDefault();
  event.stopPropagation();
}
export function attachDesignerInteractions(
  host: HTMLDivElement,
  map: google.maps.Map,
  overlay: DesignerOverlay,
  getProps: () => LayoutMapProps,
) {
  let start: Point | null = null,
    downPixel: Point | null = null,
    rotation: number | null = null;
  let vertex: { area: number; index: number } | null = null;
  const pixel = (event: PointerEvent) => {
    const rect = host.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };
  const geoAt = (event: PointerEvent) => {
    const p = pixel(event);
    return overlay.getProjection()?.fromContainerPixelToLatLng(new google.maps.Point(p.x, p.y));
  };
  const local = (event: PointerEvent) => {
    const geo = geoAt(event);
    return geo ? toLocal(getProps().layout.origin, geo.lat(), geo.lng()) : null;
  };
  const angle = (event: PointerEvent) => {
    const p = pixel(event);
    return (Math.atan2(p.y - host.clientHeight / 2, p.x - host.clientWidth / 2) * 180) / Math.PI;
  };
  const reset = (event: PointerEvent) => {
    start = null;
    downPixel = null;
    rotation = null;
    vertex = null;
    overlay.preview = [];
    overlay.repaint();
    if (host.hasPointerCapture(event.pointerId)) host.releasePointerCapture(event.pointerId);
  };
  const down = (event: PointerEvent) => {
    if (event.button !== 0) return;
    const data = getProps(),
      p = local(event);
    if (!p) return;
    downPixel = pixel(event);
    if (data.mode === "rotate") {
      if (map.getRenderingType() !== "VECTOR") {
        data.onWarning("Este dispositivo não suporta rotação do Google Maps.");
        return;
      }
      rotation = angle(event);
      host.setPointerCapture(event.pointerId);
      stop(event);
      return;
    }
    if (data.mode === "select" && data.outlinesVisible) {
      const projection = overlay.getProjection();
      [data.layout.roof, ...data.layout.additionalRoofs].some((roof, area) =>
        roof.some((v, index) => {
          const [lat, lng] = toGeo(data.layout.origin, v),
            pos = projection.fromLatLngToContainerPixel(new google.maps.LatLng(lat, lng));
          if (pos && distance(pos, pixel(event)) <= 8) {
            vertex = { area, index };
            return true;
          }
          return false;
        }),
      );
    }
    if (vertex || data.mode === "panels" || data.mode === "obstacle") {
      start = p;
      host.setPointerCapture(event.pointerId);
      stop(event);
    }
  };
  const move = (event: PointerEvent) => {
    if (rotation !== null) {
      const next = angle(event);
      map.setHeading(normalizeBearing((map.getHeading() ?? 0) - bearingDelta(rotation, next)));
      rotation = next;
      stop(event);
      return;
    }
    if (!start) return;
    const p = local(event);
    if (!p) return;
    if (vertex) {
      const roof = [getProps().layout.roof, ...getProps().layout.additionalRoofs][vertex.area];
      overlay.preview = roof?.map((v, i) => (i === vertex?.index ? p : v)) ?? [];
    } else overlay.preview = dragRectangle(start, p);
    overlay.repaint();
    stop(event);
  };
  const click = (event: PointerEvent, p: Point) => {
    const data = getProps(),
      { layout } = data;
    if (data.mode === "draw") {
      const first = data.drawing[0];
      if (first) {
        const [lat, lng] = toGeo(layout.origin, first),
          pos = overlay
            .getProjection()
            .fromLatLngToContainerPixel(new google.maps.LatLng(lat, lng));
        if (pos && distance(pos, pixel(event)) <= 8) {
          data.onFinish();
          return;
        }
      }
      if (!roofAreas(layout).length && !data.drawing.length) {
        const geo = geoAt(event);
        if (geo) {
          data.onChange({ ...layout, origin: { lat: geo.lat(), lng: geo.lng() } });
          data.onDrawing([{ x: 0, y: 0 }]);
        }
        return;
      }
      if (Math.abs(p.x) > 200 || Math.abs(p.y) > 200) {
        data.onWarning("Desenhe próximo ao centro do projeto.");
        return;
      }
      if (data.drawing.length < 80) data.onDrawing([...data.drawing, p]);
      return;
    }
    const panel = layout.panels.toReversed().find((v) => pointInPolygon(p, panelCorners(v)));
    const obstacle = layout.obstacles.find((v) => pointInPolygon(p, v.points));
    const area = [layout.roof, ...layout.additionalRoofs].findIndex(
      (roof) =>
        pointInPolygon(p, roof) ||
        roof.some((a, i) => segmentDistance(p, a, roof[(i + 1) % roof.length] ?? a) < 0.15),
    );
    if (data.mode === "erase") {
      if (panel)
        data.onChange({ ...layout, panels: layout.panels.filter((v) => v.id !== panel.id) });
      else if (obstacle)
        data.onChange({
          ...layout,
          obstacles: layout.obstacles.filter((v) => v.id !== obstacle.id),
        });
      else if (area >= 0) data.onChange(removeRoofArea(layout, area));
    } else {
      data.onOutlinesVisible(area >= 0);
      data.onSelect(panel?.id ?? "");
    }
  };
  const up = (event: PointerEvent) => {
    const p = local(event),
      data = getProps();
    if (rotation !== null) {
      reset(event);
      stop(event);
      return;
    }
    if (p && start) {
      if (vertex) {
        const { area, index } = vertex,
          points = [data.layout.roof, ...data.layout.additionalRoofs][area],
          roof = points?.map((v, i) => (i === index ? p : v)) ?? [];
        if (validRoof(roof)) {
          const next =
            area === 0
              ? { ...data.layout, roof }
              : {
                  ...data.layout,
                  additionalRoofs: data.layout.additionalRoofs.map((r, i) =>
                    i === area - 1 ? roof : r,
                  ),
                };
          data.onChange({ ...next, panels: next.panels.filter((v) => panelFits(v, next)) });
        } else data.onWarning("Esse ajuste deixa a área inválida.");
      } else if (roofAreas(data.layout).length) {
        data.onChange(
          data.mode === "obstacle"
            ? addObstacle(data.layout, start, p)
            : fillDraggedArea(data.layout, start, p),
        );
      } else data.onWarning("Desenhe um telhado antes de adicionar placas.");
      stop(event);
    } else if (p && downPixel && distance(downPixel, pixel(event)) <= 5) click(event, p);
    reset(event);
  };
  host.addEventListener("pointerdown", down, true);
  host.addEventListener("pointermove", move, true);
  host.addEventListener("pointerup", up, true);
  host.addEventListener("pointercancel", reset, true);
  return () => {
    host.removeEventListener("pointerdown", down, true);
    host.removeEventListener("pointermove", move, true);
    host.removeEventListener("pointerup", up, true);
    host.removeEventListener("pointercancel", reset, true);
  };
}
