import { useEffect, useRef, useState } from "react";
import { MODULE_LENGTH, MODULE_WIDTH, alignModules, createRoofLayout, measureDistance,
  moduleCorners, moduleOffset, moveModule, snapModule, type RoofModule } from "@/lib/solarflow/roof-layout";
import { RoofTools, type RoofApi, type RoofMode, type RoofSelection } from "./roof-tools";

type Props = { address: string; modules: number; onLayoutChange?: (layout: RoofModule[]) => void };
type MapApi = RoofApi & { showGrid: (visible: boolean) => void };

export default function RoofMap({ address, modules, onLayoutChange }: Props) {
  const layoutListener = useRef(onLayoutChange);
  useEffect(() => { layoutListener.current = onLayoutChange; }, [onLayoutChange]);
  const ref = useRef<HTMLDivElement>(null);
  const api = useRef<MapApi | null>(null);
  const [toolsApi, setToolsApi] = useState<RoofApi | null>(null);
  const [selected, setSelected] = useState<RoofSelection | null>(null);
  const [columns, setColumns] = useState(Math.min(modules, Math.ceil(Math.sqrt(modules * 2))));
  const [status, setStatus] = useState("Localizando o telhado...");
  const [mode, setMode] = useState<RoofMode>("move");
  const [snap, setSnap] = useState(false);
  const [ortho, setOrtho] = useState(false);
  const [grid, setGrid] = useState(false);
  const [step, setStep] = useState(0.25);
  const [expanded, setExpanded] = useState(false);
  const [measurement, setMeasurement] = useState<number | null>(null);
  const [history, setHistory] = useState({ undo: false, redo: false });
  const settings = useRef({ mode, snap, ortho, step, grid });

  useEffect(() => {
    settings.current = { mode, snap, ortho, step, grid };
    api.current?.showGrid(grid);
  }, [mode, snap, ortho, step, grid]);

  useEffect(() => {
    let cancelled = false;
    let dispose = () => {};
    setSelected(null);
    setToolsApi(null);
    setHistory({ undo: false, redo: false });
    setMeasurement(null);
    setStatus("Localizando o telhado...");
    const run = async () => {
      const L = await import("leaflet");
      let lat = -26.3044;
      let lng = -48.8487;
      let located = false;
      try {
        const query = new URLSearchParams({ format: "json", limit: "1", q: address });
        const response = await fetch(`https://nominatim.openstreetmap.org/search?${query.toString()}`);
        const found: unknown = await response.json();
        const first: unknown = Array.isArray(found) ? found[0] : undefined;
        if (first && typeof first === "object" && "lat" in first && "lon" in first) {
          const latitude = Number(first.lat);
          const longitude = Number(first.lon);
          if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
            lat = latitude; lng = longitude; located = true;
          }
        }
      } catch { /* The fallback is explicitly identified below. */ }
      const container = ref.current;
      if (cancelled || !container) return;
      setStatus(located ? "" : "Endereço não localizado. Mapa aberto em Joinville; confirme o telhado do cliente.");
      const origin = { lat, lng, rotation: 0 };
      const map = L.map(container, { maxZoom: 22 }).setView([lat, lng], 21);
      L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        { attribution: "Imagem de satélite © Esri", maxNativeZoom: 19, maxZoom: 22 }).addTo(map);
      L.control.scale({ imperial: false }).addTo(map);
      let layout = createRoofLayout(modules, Math.ceil(Math.sqrt(modules * 2)), origin);
      let chosen = [0];
      let undo: RoofModule[][] = [];
      let redo: RoofModule[][] = [];
      const dimensions = L.layerGroup().addTo(map);
      const ruler = L.layerGroup().addTo(map);
      const gridLayer = L.layerGroup();
      for (let i = -20; i <= 20; i++) {
        for (const vertical of [true, false]) {
          const a = moveModule(origin, vertical ? i : -20, vertical ? -20 : i);
          const b = moveModule(origin, vertical ? i : 20, vertical ? 20 : i);
          L.polyline([[a.lat, a.lng], [b.lat, b.lng]], { className: "roof-grid-line", weight: i === 0 ? 2 : 1, interactive: false }).addTo(gridLayer);
        }
      }
      const showGrid = (visible: boolean) => { if (visible) gridLayer.addTo(map); else gridLayer.remove(); };
      showGrid(settings.current.grid);
      const polygons = layout.map((module, index) => L.polygon(moduleCorners(module), {
        className: "roof-map-module", weight: 2, fillOpacity: 0.6,
      }).addTo(map).bindTooltip(String(index + 1), { permanent: true, direction: "center", className: "roof-module-number" }));
      const syncHistory = () => setHistory({ undo: undo.length > 0, redo: redo.length > 0 });
      const remember = () => { undo = [...undo.slice(-49), layout]; redo = []; syncHistory(); };
      const render = () => {
        layoutListener.current?.(layout);
        layout.forEach((module, index) => {
          const polygon = polygons[index];
          if (!polygon) return;
          polygon.setLatLngs(moduleCorners(module));
          polygon.getTooltip()?.setLatLng(L.latLng(module.lat, module.lng));
          const element = polygon.getElement();
          element?.classList.toggle("is-selected", chosen.includes(index));
          element?.setAttribute("aria-pressed", String(chosen.includes(index)));
          element?.setAttribute("data-east", String(moduleOffset(origin, module).east));
          element?.setAttribute("data-north", String(moduleOffset(origin, module).north));
          element?.setAttribute("data-rotation", String(module.rotation));
        });
        dimensions.clearLayers();
        const index = chosen[0];
        const module = index === undefined ? undefined : layout[index];
        if (!module || index === undefined) { setSelected(null); return; }
        const offset = moduleOffset(origin, module);
        setSelected({ index, rotation: module.rotation, east: Number(offset.east.toFixed(2)), north: Number(offset.north.toFixed(2)), count: chosen.length });
        const corners = moduleCorners(module);
        for (const [from, to, label] of [[0, 1, "1,134 m"], [1, 2, "2,278 m"]] as const) {
          const a = corners[from]; const b = corners[to];
          if (!a || !b) continue;
          L.polyline([a, b], { className: "roof-dimension-line", weight: 1, interactive: false })
            .bindTooltip(label, { permanent: true, direction: from === 0 ? "top" : "right", offset: from === 0 ? L.point(0, -12) : L.point(12, 0), className: "roof-dimension-label" }).addTo(dimensions);
        }
      };
      const select = (index: number) => { if (layout[index]) { chosen = [index]; render(); } };
      const change = (next: RoofModule[]) => { remember(); layout = next; render(); };
      const translate = (east: number, north: number) => change(layout.map((module, index) => chosen.includes(index) ? moveModule(module, east, north) : module));
      const rotate = (rotation: number) => {
        const anchor = layout[chosen[0] ?? -1];
        if (!anchor || !Number.isFinite(rotation)) return;
        const delta = Math.max(-180, Math.min(180, rotation)) - anchor.rotation;
        change(layout.map((module, index) => chosen.includes(index) ? { ...module, rotation: ((module.rotation + delta + 540) % 360) - 180 } : module));
      };
      const restore = (direction: "undo" | "redo") => {
        const source = direction === "undo" ? undo : redo;
        const previous = source.at(-1);
        if (!previous) return;
        if (direction === "undo") { undo = undo.slice(0, -1); redo = [...redo, layout]; }
        else { redo = redo.slice(0, -1); undo = [...undo, layout]; }
        layout = previous; render(); syncHistory();
      };
      let drag: { pointerId: number; start: RoofModule[]; indices: number[]; lat: number; lng: number; changed: boolean } | null = null;
      const pointerMove = (event: PointerEvent) => {
        if (!drag || drag.pointerId !== event.pointerId) return;
        event.preventDefault();
        const position = map.mouseEventToLatLng(event);
        const anchorIndex = drag.indices[0] ?? -1;
        const anchor = drag.start[anchorIndex];
        if (!anchor) return;
        let target = { ...anchor, lat: anchor.lat + position.lat - drag.lat, lng: anchor.lng + position.lng - drag.lng };
        let delta = moduleOffset(anchor, target);
        if (settings.current.ortho) {
          delta = Math.abs(delta.east) >= Math.abs(delta.north) ? { east: delta.east, north: 0 } : { east: 0, north: delta.north };
          target = moveModule(anchor, delta.east, delta.north);
        }
        if (settings.current.snap) {
          target = snapModule(origin, target, settings.current.step);
          delta = moduleOffset(anchor, target);
          if (settings.current.ortho) delta = Math.abs(delta.east) >= Math.abs(delta.north) ? { east: delta.east, north: 0 } : { east: 0, north: delta.north };
        }
        if (Math.hypot(delta.east, delta.north) < 0.001) return;
        drag.changed = true;
        const indices = drag.indices;
        layout = drag.start.map((module, index) => indices.includes(index) ? moveModule(module, delta.east, delta.north) : module);
        render();
      };
      const pointerUp = (event: PointerEvent) => {
        if (!drag || drag.pointerId !== event.pointerId) return;
        if (drag.changed) { undo = [...undo.slice(-49), drag.start]; redo = []; syncHistory(); }
        drag = null; map.dragging.enable();
      };
      polygons.forEach((polygon, index) => {
        const element = polygon.getElement();
        if (!element) return;
        element.setAttribute("role", "button"); element.setAttribute("tabindex", "0");
        element.setAttribute("aria-label", `Módulo ${index + 1}`);
        element.addEventListener("pointerdown", event => {
          if (!(event instanceof PointerEvent) || event.button !== 0 || settings.current.mode === "measure") return;
          event.preventDefault(); event.stopPropagation();
          if (settings.current.mode === "select" || event.ctrlKey || event.metaKey || event.shiftKey) {
            chosen = chosen.includes(index) ? chosen.filter(current => current !== index) : [...chosen, index];
            render(); return;
          }
          if (!chosen.includes(index)) select(index);
          const position = map.mouseEventToLatLng(event);
          drag = { pointerId: event.pointerId, start: layout, indices: [...chosen], lat: position.lat, lng: position.lng, changed: false };
          element.setPointerCapture(event.pointerId); map.dragging.disable();
        });
        element.addEventListener("keydown", event => {
          if (!(event instanceof KeyboardEvent)) return;
          if (event.key === "Enter" || event.key === " ") { event.preventDefault(); select(index); }
        });
      });
      let measureStart: RoofModule | null = null;
      map.on("click", event => {
        if (settings.current.mode !== "measure") return;
        const point = { lat: event.latlng.lat, lng: event.latlng.lng, rotation: 0 };
        if (!measureStart) {
          ruler.clearLayers(); setMeasurement(null); measureStart = point;
          L.circleMarker(event.latlng, { radius: 4, className: "roof-ruler-point" }).addTo(ruler);
        } else {
          const distance = measureDistance(measureStart, point);
          L.polyline([[measureStart.lat, measureStart.lng], [point.lat, point.lng]], { className: "roof-ruler-line", weight: 2 })
            .bindTooltip(`${distance.toFixed(2).replace(".", ",")} m`, { permanent: true, className: "roof-dimension-label" }).addTo(ruler);
          setMeasurement(distance); measureStart = null;
        }
      });
      api.current = {
        select, rotate, move: translate, showGrid,
        selectAll: () => { chosen = layout.map((_, index) => index); render(); },
        position: (axis, value) => {
          const anchor = layout[chosen[0] ?? -1];
          if (!anchor || !Number.isFinite(value)) return;
          const offset = moduleOffset(origin, anchor);
          translate(axis === "east" ? value - offset.east : 0, axis === "north" ? value - offset.north : 0);
        },
        align: axis => change(alignModules(layout, chosen, axis)),
        arrange: cols => { const center = map.getCenter(); change(createRoofLayout(modules, cols, { lat: center.lat, lng: center.lng, rotation: 0 })); },
        undo: () => restore("undo"), redo: () => restore("redo"),
        fit: () => map.fitBounds(L.latLngBounds(layout.flatMap(moduleCorners)), { padding: [45, 45], maxZoom: 22 }),
      };
      setToolsApi(api.current);
      const keyboard = (event: KeyboardEvent) => {
        if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) return;
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") { event.preventDefault(); restore(event.shiftKey ? "redo" : "undo"); }
        else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "y") { event.preventDefault(); restore("redo"); }
        else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "a") { event.preventDefault(); api.current?.selectAll(); }
        else if (event.key.startsWith("Arrow") && chosen.length) {
          event.preventDefault(); const amount = settings.current.step;
          translate(event.key === "ArrowRight" ? amount : event.key === "ArrowLeft" ? -amount : 0, event.key === "ArrowUp" ? amount : event.key === "ArrowDown" ? -amount : 0);
        }
      };
      container.addEventListener("keydown", keyboard);
      window.addEventListener("pointermove", pointerMove, { passive: false });
      window.addEventListener("pointerup", pointerUp); window.addEventListener("pointercancel", pointerUp);
      render();
      const observer = new ResizeObserver(() => map.invalidateSize()); observer.observe(container);
      dispose = () => {
        observer.disconnect(); container.removeEventListener("keydown", keyboard);
        window.removeEventListener("pointermove", pointerMove); window.removeEventListener("pointerup", pointerUp);
        window.removeEventListener("pointercancel", pointerUp); map.remove();
      };
    };
    run().catch(() => { if (!cancelled) setStatus("Não foi possível carregar a imagem de satélite."); });
    return () => { cancelled = true; api.current = null; dispose(); };
  }, [address, modules]);

  return <div className={`roof-editor${expanded ? " roof-editor-expanded" : ""}`}>
    <div className="roof-editor-heading"><strong>Layout do telhado</strong><span className="subtle">{modules} módulos · {MODULE_LENGTH.toLocaleString("pt-BR")} × {MODULE_WIDTH.toLocaleString("pt-BR")} m</span></div>
    <RoofTools api={toolsApi} selected={selected} modules={modules} mode={mode} setMode={setMode}
      snap={snap} setSnap={setSnap} ortho={ortho} setOrtho={setOrtho} grid={grid} setGrid={setGrid}
      expanded={expanded} setExpanded={setExpanded} history={history} step={step} setStep={setStep} columns={columns} setColumns={setColumns} />
    <div className={`roof-map-stage roof-mode-${mode}`}>
      <div ref={ref} className="smart-map" aria-label={`${modules} módulos sobre o telhado`} />
      <div className="roof-north" aria-label="Norte">↑ N</div>
    </div>
    <div className="roof-status" role="status">
      <span>{selected ? `${selected.count} selecionado${selected.count > 1 ? "s" : ""}` : "Nenhum módulo selecionado"}</span>
      <span>{mode === "measure" ? measurement === null ? "Régua · selecione dois pontos" : `Distância: ${measurement.toFixed(2).replace(".", ",")} m` : `X ${selected?.east ?? "—"} · Y ${selected?.north ?? "—"} m`}</span>
      <span>Dimensões em metros · {snap ? "Encaixe ativo" : "Posição livre"}</span>
    </div>
    {status && <p className="subtle text-sm" role="status">{status}</p>}
  </div>;
}
