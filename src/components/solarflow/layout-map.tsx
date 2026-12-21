import { useEffect, useRef, useState } from "react";
import type * as Leaflet from "leaflet";
import { distance, panelCorners, panelFits, roofPlanes, toGeo, toLocal, validRoof, type Point, type SolarLayout } from "@/lib/solarflow/layout-builder";
export type LayoutMode = "draw" | "edit" | "divide" | "panels";
type Props = { layout: SolarLayout; mode: LayoutMode; selected: string; onChange: (layout: SolarLayout) => void; onSelect: (id: string) => void; onWarning: (message: string) => void };
export function LayoutMap(props: Props) {
  const host = useRef<HTMLDivElement>(null), map = useRef<Leaflet.Map | null>(null), lib = useRef<typeof Leaflet | null>(null), layer = useRef<Leaflet.LayerGroup | null>(null), latest = useRef(props);
  const [ready, setReady] = useState(false);
  useEffect(() => { latest.current = props; }, [props]);
  useEffect(() => {
    let cancelled = false;
    async function mount() {
      const L = await import("leaflet"); if (!host.current || cancelled) return;
      lib.current = L;
      const current = latest.current;
      const m = L.map(host.current, { maxZoom: 22, scrollWheelZoom: true, zoomSnap: 0.25, wheelPxPerZoomLevel: 180 }).setView([current.layout.origin.lat, current.layout.origin.lng], 20);
      map.current = m;
      L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", { maxNativeZoom: 19, maxZoom: 22, attribution: "Imagem © Esri" }).addTo(m);
      L.control.scale({ imperial: false }).addTo(m); layer.current = L.layerGroup().addTo(m);
      m.on("click", (event: Leaflet.LeafletMouseEvent) => {
        const { layout, mode, onChange } = latest.current;
        if (mode !== "draw" && mode !== "divide") return;
        const p = toLocal(layout.origin, event.latlng.lat, event.latlng.lng);
        if (Math.abs(p.x) > 200 || Math.abs(p.y) > 200) { latest.current.onWarning("Use Buscar para centralizar o imóvel antes de desenhar."); return; }
        if (mode === "draw") { if (layout.roof.length >= 80) return; onChange({ ...layout, roof: [...layout.roof, p], ridge: [], panels: [] }); }
        else { const ridge = layout.ridge.length < 2 ? [...layout.ridge, p] : [p]; const next = { ...layout, ridge, panels: [] }; if (ridge.length === 2 && roofPlanes(next).length !== 2) { latest.current.onWarning("A linha precisa atravessar o telhado. Clique em dois pontos de lados opostos."); return; } onChange(next); }
      });
      const observer = new ResizeObserver(() => m.invalidateSize()); observer.observe(host.current); m.on("unload", () => observer.disconnect());
      setReady(true);
    }
    mount().catch(() => latest.current.onWarning("Não foi possível abrir o mapa."));
    return () => { cancelled = true; map.current?.remove(); map.current = null; };
  }, []);
  useEffect(() => {
    if (!ready || !map.current) return;
    map.current.setView([props.layout.origin.lat, props.layout.origin.lng], 20);
  }, [ready, props.layout.origin.lat, props.layout.origin.lng]);
  useEffect(() => {
    const L = lib.current, group = layer.current; if (!ready || !L || !group) return;
    group.clearLayers(); const { layout, mode } = props;
    if (layout.roof.length >= 3 && mode !== "draw") roofPlanes(layout).forEach((plane, index) => L.polygon(plane.map((p) => toGeo(layout.origin, p)), { color: "#ffffff", fillColor: "#0F1E2E", fillOpacity: 0.5, weight: 2 }).bindTooltip(`Água ${index + 1}`, { permanent: true, direction: "center", className: "layout-water-label" }).addTo(group));
    else if (layout.roof.length > 1) L.polyline(layout.roof.map((p) => toGeo(layout.origin, p)), { color: "white", weight: 2 }).addTo(group);
    layout.roof.forEach((p, i) => {
      const q = layout.roof[(i + 1) % layout.roof.length];
      if (q && layout.roof.length >= 3) L.marker(toGeo(layout.origin, { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }), { interactive: false, icon: L.divIcon({ className: "layout-measure", html: `<span>${distance(p, q).toFixed(1)} m</span>`, iconSize: [65, 22] }) }).addTo(group);
      if (mode === "draw" || mode === "edit") {
        const marker = L.marker(toGeo(layout.origin, p), { draggable: mode === "edit", title: `Canto ${i + 1} do telhado`, icon: L.divIcon({ className: "layout-vertex", html: `<span>${i + 1}</span>`, iconSize: [24, 24] }) }).addTo(group);
        marker.on("dragend", () => { const data = latest.current; const position = marker.getLatLng(); const point = toLocal(data.layout.origin, position.lat, position.lng); const roof = data.layout.roof.map((v, j) => i === j ? point : v); if (!validRoof(roof)) { data.onWarning("Este ajuste cruza as bordas ou deixa o telhado inválido."); marker.setLatLng(toGeo(data.layout.origin, p)); return; } data.onChange({ ...data.layout, roof, panels: [] }); });
      }
    });
    const [a, b] = layout.ridge; if (a && b) L.polyline([toGeo(layout.origin, a), toGeo(layout.origin, b)], { color: "#7ee787", weight: 3, dashArray: "6 5", interactive: false }).addTo(group);
    layout.panels.forEach((panel, i) => {
      const selected = panel.id === props.selected;
      const polygon = L.polygon(panelCorners(panel).map((p) => toGeo(layout.origin, p)), { color: selected ? "#FFC400" : "#bddcff", fillColor: "#1f5c9e", fillOpacity: 0.9, weight: selected ? 3 : 1 }).bindTooltip(String(i + 1), { permanent: true, direction: "center", className: "layout-panel-label" }).addTo(group);
      polygon.on("click", (event) => { L.DomEvent.stopPropagation(event); latest.current.onSelect(panel.id); });
      if (selected && mode === "panels") {
        const marker = L.marker(toGeo(layout.origin, panel), { draggable: true, title: `Mover painel ${i + 1}`, icon: L.divIcon({ className: "layout-panel-handle", html: "↔", iconSize: [24, 24] }) }).addTo(group);
        marker.on("dragend", () => { const data = latest.current, p = marker.getLatLng(); const changed = { ...panel, ...toLocal(data.layout.origin, p.lat, p.lng) }; if (!panelFits(changed, data.layout)) { data.onWarning("O painel precisa ficar dentro de uma água, sem tocar bordas ou outros painéis."); marker.setLatLng(toGeo(data.layout.origin, panel)); return; } data.onChange({ ...data.layout, panels: data.layout.panels.map((v) => v.id === panel.id ? changed : v) }); });
      }
    });
  }, [props.layout, props.mode, props.selected, ready]);
  return <div className="layout-map" ref={host} role="application" aria-label="Mapa de montagem do telhado" data-map-ready={ready ? "true" : undefined} />;
}
