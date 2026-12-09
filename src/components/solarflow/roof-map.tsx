import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  RotateCcw,
  RotateCw,
  Grid2X2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  MODULE_LENGTH,
  MODULE_WIDTH,
  createRoofLayout,
  moduleCorners,
  moveModule,
  updateRoofModule,
  type RoofModule,
} from "@/lib/solarflow/roof-layout";

type Props = { address: string; modules: number };
type MapApi = {
  select: (index: number) => void;
  rotate: (rotation: number) => void;
  move: (east: number, north: number) => void;
  arrange: (columns: number) => void;
};

export default function RoofMap({ address, modules }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const api = useRef<MapApi | null>(null);
  const [selected, setSelected] = useState<{ index: number; rotation: number } | null>(null);
  const [columns, setColumns] = useState(Math.min(modules, Math.ceil(Math.sqrt(modules * 2))));
  const [status, setStatus] = useState("Localizando o telhado...");

  useEffect(() => {
    let cancelled = false;
    let dispose = () => {};
    setSelected(null);
    setStatus("Localizando o telhado...");
    const run = async () => {
      const L = await import("leaflet");
      let lat = -26.3044;
      let lng = -48.8487;
      let located = false;
      try {
        const query = new URLSearchParams({ format: "json", limit: "1", q: address });
        const response = await fetch(
          `https://nominatim.openstreetmap.org/search?${query.toString()}`,
        );
        const found: unknown = await response.json();
        const first: unknown = Array.isArray(found) ? found[0] : undefined;
        if (first && typeof first === "object" && "lat" in first && "lon" in first) {
          const latitude = Number(first.lat);
          const longitude = Number(first.lon);
          if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
            lat = latitude;
            lng = longitude;
            located = true;
          }
        }
      } catch {
        /* Keep the map usable when address lookup is unavailable. */
      }
      if (cancelled || !ref.current) return;
      setStatus(
        located
          ? ""
          : "Endereço não localizado. Mapa aberto em Joinville; confirme o telhado do cliente.",
      );
      const map = L.map(ref.current, { maxZoom: 21 }).setView([lat, lng], 20);
      L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        { attribution: "Imagem de satélite © Esri", maxNativeZoom: 19, maxZoom: 21 },
      ).addTo(map);
      let layout = createRoofLayout(modules, Math.ceil(Math.sqrt(modules * 2)), {
        lat,
        lng,
        rotation: 0,
      });
      let active = 0;
      const polygons = layout.map((module, index) =>
        L.polygon(moduleCorners(module), {
          className: "roof-map-module",
          weight: 2,
          fillOpacity: 0.7,
        })
          .addTo(map)
          .bindTooltip(String(index + 1), {
            permanent: true,
            direction: "center",
            className: "roof-module-number",
          }),
      );
      const select = (index: number) => {
        const module = layout[index];
        if (!module) return;
        active = index;
        polygons.forEach((polygon, current) => {
          const element = polygon.getElement();
          element?.classList.toggle("is-selected", current === active);
          element?.setAttribute("aria-pressed", String(current === active));
        });
        setSelected({ index, rotation: module.rotation });
      };
      const update = (index: number, changes: Partial<RoofModule>) => {
        layout = updateRoofModule(layout, index, changes);
        const module = layout[index];
        const polygon = polygons[index];
        if (!module || !polygon) return;
        polygon.setLatLngs(moduleCorners(module));
        polygon.setTooltipContent(String(index + 1));
        polygon.getTooltip()?.setLatLng(L.latLng(module.lat, module.lng));
        if (index === active) setSelected({ index, rotation: module.rotation });
      };
      let drag: {
        index: number;
        pointerId: number;
        start: RoofModule;
        lat: number;
        lng: number;
      } | null = null;
      const pointerMove = (event: PointerEvent) => {
        if (!drag || drag.pointerId !== event.pointerId) return;
        event.preventDefault();
        const position = map.mouseEventToLatLng(event);
        update(drag.index, {
          lat: drag.start.lat + position.lat - drag.lat,
          lng: drag.start.lng + position.lng - drag.lng,
        });
      };
      const pointerUp = (event: PointerEvent) => {
        if (!drag || drag.pointerId !== event.pointerId) return;
        drag = null;
        map.dragging.enable();
      };
      polygons.forEach((polygon, index) => {
        const element = polygon.getElement();
        if (!element) return;
        element.setAttribute("role", "button");
        element.setAttribute("tabindex", "0");
        element.setAttribute("aria-label", `Módulo ${index + 1}`);
        element.addEventListener("pointerdown", (event) => {
          if (!(event instanceof PointerEvent)) return;
          if (event.button !== 0) return;
          const start = layout[index];
          if (!start) return;
          event.preventDefault();
          event.stopPropagation();
          select(index);
          const position = map.mouseEventToLatLng(event);
          drag = { index, pointerId: event.pointerId, start, lat: position.lat, lng: position.lng };
          element.setPointerCapture(event.pointerId);
          map.dragging.disable();
        });
        element.addEventListener("keydown", (event) => {
          if (!(event instanceof KeyboardEvent)) return;
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            select(index);
          }
        });
      });
      window.addEventListener("pointermove", pointerMove, { passive: false });
      window.addEventListener("pointerup", pointerUp);
      window.addEventListener("pointercancel", pointerUp);
      api.current = {
        select,
        rotate: (rotation) => update(active, { rotation: Math.max(-180, Math.min(180, rotation)) }),
        move: (east, north) => {
          const module = layout[active];
          if (module) update(active, moveModule(module, east, north));
        },
        arrange: (cols) => {
          const center = map.getCenter();
          layout = createRoofLayout(modules, cols, { lat: center.lat, lng: center.lng, rotation: 0 });
          layout.forEach((module, index) => update(index, module));
          select(active);
        },
      };
      select(0);
      const observer = new ResizeObserver(() => map.invalidateSize());
      observer.observe(ref.current);
      dispose = () => {
        observer.disconnect();
        window.removeEventListener("pointermove", pointerMove);
        window.removeEventListener("pointerup", pointerUp);
        window.removeEventListener("pointercancel", pointerUp);
        map.remove();
      };
    };
    run().catch(() => {
      if (!cancelled) setStatus("Não foi possível carregar a imagem de satélite.");
    });
    return () => {
      cancelled = true;
      api.current = null;
      dispose();
    };
  }, [address, modules]);

  return (
    <div className="grid gap-3 min-w-0">
      <div ref={ref} className="smart-map" aria-label={`${modules} módulos sobre o telhado`} />
      {status && (
        <p className="subtle text-sm" role="status">
          {status}
        </p>
      )}
      <div className="flex flex-wrap items-end gap-3">
        <label>
          Módulo selecionado
          <select
            aria-label="Módulo selecionado"
            value={selected?.index ?? 0}
            disabled={!selected}
            onChange={(event) => api.current?.select(Number(event.target.value))}
          >
            {Array.from({ length: modules }, (_, index) => (
              <option key={index} value={index}>
                Módulo {index + 1}
              </option>
            ))}
          </select>
        </label>
        <label className="min-w-0 flex-1">
          Rotação individual: {selected?.rotation ?? 0}°
          <input
            type="range"
            min="-180"
            max="180"
            step="1"
            value={selected?.rotation ?? 0}
            disabled={!selected}
            onChange={(event) => api.current?.rotate(Number(event.target.value))}
          />
        </label>
        <label>
          Ângulo (°)
          <input
            className="w-24"
            type="number"
            min="-180"
            max="180"
            value={selected?.rotation ?? 0}
            disabled={!selected}
            onChange={(event) => api.current?.rotate(Number(event.target.value))}
          />
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          size="icon"
          variant="outline"
          disabled={!selected}
          title="Girar 15° à esquerda"
          aria-label="Girar 15° à esquerda"
          onClick={() => api.current?.rotate((selected?.rotation ?? 0) - 15)}
        >
          <RotateCcw />
        </Button>
        <Button
          size="icon"
          variant="outline"
          disabled={!selected}
          title="Girar 15° à direita"
          aria-label="Girar 15° à direita"
          onClick={() => api.current?.rotate((selected?.rotation ?? 0) + 15)}
        >
          <RotateCw />
        </Button>
        <Button
          size="icon"
          variant="outline"
          disabled={!selected}
          title="Mover 25 cm para oeste"
          aria-label="Mover 25 cm para oeste"
          onClick={() => api.current?.move(-0.25, 0)}
        >
          <ArrowLeft />
        </Button>
        <Button
          size="icon"
          variant="outline"
          disabled={!selected}
          title="Mover 25 cm para norte"
          aria-label="Mover 25 cm para norte"
          onClick={() => api.current?.move(0, 0.25)}
        >
          <ArrowUp />
        </Button>
        <Button
          size="icon"
          variant="outline"
          disabled={!selected}
          title="Mover 25 cm para sul"
          aria-label="Mover 25 cm para sul"
          onClick={() => api.current?.move(0, -0.25)}
        >
          <ArrowDown />
        </Button>
        <Button
          size="icon"
          variant="outline"
          disabled={!selected}
          title="Mover 25 cm para leste"
          aria-label="Mover 25 cm para leste"
          onClick={() => api.current?.move(0.25, 0)}
        >
          <ArrowRight />
        </Button>
      </div>
      <div className="flex flex-wrap items-end gap-3 border-t border-border pt-3">
        <label>
          Módulos por fileira
          <input
            className="w-24"
            type="number"
            min="1"
            max={modules}
            value={columns}
            onChange={(event) =>
              setColumns(
                Math.max(1, Math.min(modules, Math.floor(Number(event.target.value)) || 1)),
              )
            }
          />
        </label>
        <Button
          variant="outline"
          disabled={!selected}
          onClick={() => api.current?.arrange(columns)}
        >
          <Grid2X2 />
          Reorganizar todos
        </Button>
      </div>
      <p className="subtle text-sm">
        Cada módulo: {MODULE_LENGTH.toLocaleString("pt-BR")} m ×{" "}
        {MODULE_WIDTH.toLocaleString("pt-BR")} m.
      </p>
    </div>
  );
}
