import { useEffect, useRef, useState } from "react";
import type * as Leaflet from "leaflet";
import { panelCorners, panelFits, toGeo, toLocal, validRoof, type Point, type SolarLayout } from "@/lib/solarflow/layout-builder";
import { bearingDelta, normalizeBearing } from "@/lib/solarflow/module-catalog";
import { satelliteZoom } from "@/lib/solarflow/layout-images";
import { addObstacle, dragRectangle, fillDraggedArea, panelCellLines } from "@/lib/solarflow/designer-geometry";
export type LayoutMode = "rotate" | "select" | "draw" | "panels" | "obstacle" | "erase";
type Props = { layout: SolarLayout; mode: LayoutMode; selected: string; onChange: (layout: SolarLayout) => void; onSelect: (id: string) => void; onWarning: (message: string) => void };
export function LayoutMap(props: Props) {
  const host = useRef<HTMLDivElement>(null), map = useRef<Leaflet.Map | null>(null), lib = useRef<typeof Leaflet | null>(null), layer = useRef<Leaflet.LayerGroup | null>(null), tiles = useRef<Leaflet.TileLayer | null>(null), latest = useRef(props);
  const [ready, setReady] = useState(false), [bearing, setBearing] = useState(0);
  useEffect(() => { latest.current = props; }, [props]);
  useEffect(() => {
    let cancelled = false;
    async function mount() {
      const L = await import("leaflet"); if (!host.current || cancelled) return;
      Object.assign(globalThis, { L });
      await import("leaflet-rotate");
      if (cancelled || !host.current) return;
      lib.current = L;
      const current = latest.current;
      const m = L.map(host.current, { rotate: true, rotateControl: false, touchRotate: true, shiftKeyRotate: false, maxZoom: 22, fadeAnimation: false, zoomControl: false, doubleClickZoom: false, scrollWheelZoom: true, zoomSnap: 0.25, wheelPxPerZoomLevel: 180 }).setView([current.layout.origin.lat, current.layout.origin.lng], 21);
      map.current = m;
      tiles.current = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", { maxNativeZoom: 19, maxZoom: 22, attribution: "Imagem © Esri" }).addTo(m);
      layer.current = L.layerGroup().addTo(m);
      let rotationAngle: number | null = null;
      m.on("rotate", () => setBearing(normalizeBearing(m.getBearing())));
      const cursorAngle = (event: PointerEvent) => { const center = m.latLngToContainerPoint(m.getCenter()), rect = host.current?.getBoundingClientRect(); return Math.atan2(event.clientY - (rect?.top ?? 0) - center.y, event.clientX - (rect?.left ?? 0) - center.x) * 180 / Math.PI; };
      let start: Point | null = null, preview: Leaflet.Polygon | null = null;
      const localPoint = (event: PointerEvent) => { const geo = m.mouseEventToLatLng(event); return toLocal(latest.current.layout.origin, geo.lat, geo.lng); };
      const down = (event: PointerEvent) => {
        if (latest.current.mode === "rotate" && event.button === 0) { rotationAngle = cursorAngle(event); host.current?.setPointerCapture(event.pointerId); event.preventDefault(); return; }
        if ((latest.current.mode !== "panels" && latest.current.mode !== "obstacle") || event.button !== 0) return;
        if (!validRoof(latest.current.layout.roof)) { latest.current.onWarning("Desenhe um telhado com pelo menos três vértices antes de adicionar placas."); return; }
        start = localPoint(event); host.current?.setPointerCapture(event.pointerId); event.preventDefault();
      };
      const move = (event: PointerEvent) => {
        if (rotationAngle !== null) { const next = cursorAngle(event); m.setBearing(normalizeBearing(m.getBearing() + bearingDelta(rotationAngle, next))); rotationAngle = next; return; }
        if (!start) return;
        preview?.remove(); preview = L.polygon(dragRectangle(start, localPoint(event)).map((p) => toGeo(latest.current.layout.origin, p)), { color: "#00AFFF", fillColor: "#00AFFF", fillOpacity: 0.12, weight: 1, interactive: false }).addTo(m);
      };
      const up = (event: PointerEvent) => {
        if (rotationAngle !== null) { rotationAngle = null; host.current?.releasePointerCapture(event.pointerId); return; }
        if (!start) return;
        const end = localPoint(event), data = latest.current;
        const next = data.mode === "obstacle" ? addObstacle(data.layout, start, end) : fillDraggedArea(data.layout, start, end);
        start = null; preview?.remove(); preview = null;
        if (next !== data.layout) data.onChange(next);
      };
      const cancel = () => { rotationAngle = null; start = null; preview?.remove(); preview = null; };
      host.current.addEventListener("pointerdown", down); host.current.addEventListener("pointermove", move); host.current.addEventListener("pointerup", up); host.current.addEventListener("pointercancel", cancel);
      m.on("click", (event: Leaflet.LeafletMouseEvent) => {
        const data = latest.current; if (data.mode !== "draw") return;
        const p = toLocal(data.layout.origin, event.latlng.lat, event.latlng.lng);
        if (!data.layout.roof.length) { data.onChange({ ...data.layout, origin: { lat: event.latlng.lat, lng: event.latlng.lng }, roof: [{ x: 0, y: 0 }], ridge: [], obstacles: [], panels: [] }); return; }
        if (Math.abs(p.x) > 200 || Math.abs(p.y) > 200) { data.onWarning("Desenhe próximo ao centro do projeto."); return; }
        if (data.layout.roof.length >= 80) return;
        data.onChange({ ...data.layout, roof: [...data.layout.roof, p], ridge: [], panels: [] });
      });
      const observer = new ResizeObserver(() => m.invalidateSize()); observer.observe(host.current);
      const element = host.current;
      m.on("unload", () => { observer.disconnect(); element.removeEventListener("pointerdown", down); element.removeEventListener("pointermove", move); element.removeEventListener("pointerup", up); element.removeEventListener("pointercancel", cancel); });
      setReady(true);
    }
    mount().catch(() => latest.current.onWarning("Não foi possível abrir o mapa."));
    return () => { cancelled = true; map.current?.remove(); map.current = null; };
  }, []);
  useEffect(() => {
    const m = map.current; if (!m || !ready) return;
    const center: [number, number] = [props.layout.origin.lat, props.layout.origin.lng];
    if (!m.getBounds().contains(center)) m.setView(center, (tiles.current?.options.maxNativeZoom ?? 19) + 2);
    let active = true;
    satelliteZoom({ lat: center[0], lng: center[1] }).then((zoom) => {
      const tileLayer = tiles.current; if (!active || !tileLayer || tileLayer.options.maxNativeZoom === zoom) return;
      tileLayer.options.maxNativeZoom = zoom; tileLayer.redraw(); if (!latest.current.layout.roof.length) m.setZoom(zoom + 2);
    }).catch(() => undefined);
    return () => { active = false; };
  }, [ready, props.layout.origin.lat, props.layout.origin.lng]);
  useEffect(() => {
    const m = map.current; if (!m || !ready) return;
    if (props.mode === "rotate" && props.layout.roof.length >= 3) { const roof = props.layout.roof; const center = { x: roof.reduce((sum, p) => sum + p.x, 0) / roof.length, y: roof.reduce((sum, p) => sum + p.y, 0) / roof.length }; m.panTo(toGeo(props.layout.origin, center), { animate: false }); }
    if (props.mode === "rotate" || props.mode === "panels" || props.mode === "obstacle") m.dragging.disable(); else m.dragging.enable();
  }, [props.mode, ready, props.layout.origin, props.layout.roof]);
  useEffect(() => {
    const L = lib.current, group = layer.current; if (!ready || !L || !group) return;
    group.clearLayers(); const { layout, mode } = props;
    if (layout.roof.length >= 3) {
      const roof = L.polygon(layout.roof.map((p) => toGeo(layout.origin, p)), { color: "#FFD700", fill: false, weight: 1.5, interactive: mode === "erase" }).addTo(group);
      roof.on("click", (event) => { L.DomEvent.stopPropagation(event); if (latest.current.mode === "erase") latest.current.onChange({ ...latest.current.layout, roof: [], ridge: [], panels: [] }); });
    } else if (layout.roof.length > 1) L.polyline(layout.roof.map((p) => toGeo(layout.origin, p)), { color: "#FFD700", weight: 1.5, interactive: false }).addTo(group);
    if (mode === "draw" || mode === "select") layout.roof.forEach((p, index) => {
      const marker = L.marker(toGeo(layout.origin, p), { draggable: mode === "select", title: `Vértice do telhado ${index + 1}`, icon: L.divIcon({ className: "designer-vertex", iconSize: [8, 8] }) }).addTo(group);
      marker.on("click", (event) => L.DomEvent.stopPropagation(event));
      marker.on("dragend", () => { const data = latest.current, geo = marker.getLatLng(), point = toLocal(data.layout.origin, geo.lat, geo.lng), roof = data.layout.roof.map((v, i) => i === index ? point : v); if (!validRoof(roof)) { marker.setLatLng(toGeo(data.layout.origin, p)); data.onWarning("Esse ajuste deixa o telhado inválido."); return; } const next = { ...data.layout, roof }; data.onChange({ ...next, panels: next.panels.filter((panel) => panelFits(panel, next)) }); });
    });
    layout.obstacles.forEach((obstacle) => {
      const shape = L.polygon(obstacle.points.map((p) => toGeo(layout.origin, p)), { color: "#777777", fillColor: "#929292", fillOpacity: 0.8, weight: 1, interactive: mode === "erase" }).addTo(group);
      shape.on("click", (event) => { L.DomEvent.stopPropagation(event); const data = latest.current; if (data.mode === "erase") data.onChange({ ...data.layout, obstacles: data.layout.obstacles.filter((o) => o.id !== obstacle.id) }); });
    });
    layout.panels.forEach((panel) => {
      const polygon = L.polygon(panelCorners(panel).map((p) => toGeo(layout.origin, p)), { color: panel.id === props.selected ? "#00AFFF" : "#122E6B", fillColor: "#122E6B", fillOpacity: 1, weight: panel.id === props.selected ? 2 : 0.5, interactive: mode === "select" || mode === "erase" }).addTo(group);
      panelCellLines(panel).forEach((line) => L.polyline(line.map((p) => toGeo(layout.origin, p)), { color: "#ffffff", opacity: 0.65, weight: 0.5, interactive: false }).addTo(group));
      polygon.on("click", (event) => { L.DomEvent.stopPropagation(event); const data = latest.current; if (data.mode === "erase") data.onChange({ ...data.layout, panels: data.layout.panels.filter((p) => p.id !== panel.id) }); else data.onSelect(panel.id); });
    });
  }, [props, ready]);
  // The mode class lives on a wrapper: Leaflet owns the classes of its own container.
  return <div className={`designer-stage designer-mode-${props.mode}`}><div className="layout-map designer-map" ref={host} role="application" aria-label="Mapa de montagem do telhado" data-map-ready={ready ? "true" : undefined} data-bearing={bearing.toFixed(1)} /><div className="designer-compass"><button aria-label="Restaurar norte do mapa" onClick={() => map.current?.setBearing(0)}>N ↑ · {Math.round(bearing)}°</button>{props.mode === "rotate" && <span>Arraste ao redor do telhado para girar</span>}</div></div>;
}
