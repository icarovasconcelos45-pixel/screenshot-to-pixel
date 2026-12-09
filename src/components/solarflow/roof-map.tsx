import { useEffect, useRef, useState } from "react";

/** Real 580 W module footprint in meters. */
export const MODULE_LENGTH = 2.278;
export const MODULE_WIDTH = 1.134;
const GAP = 0.02;

type Props = { address: string; modules: number };

export default function RoofMap({ address, modules }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [rotation, setRotation] = useState(0);
  const [columns, setColumns] = useState(Math.min(modules, Math.ceil(Math.sqrt(modules * 2))));
  const [status, setStatus] = useState("Localizando o telhado...");
  const api = useRef<{ draw: (rot: number, cols: number) => void } | null>(null);

  useEffect(() => {
    let cancelled = false;
    let dispose = () => {};
    const run = async () => {
      const L = await import("leaflet");
      const query = new URLSearchParams({ format: "json", limit: "1", q: address });
      const res = await fetch(`https://nominatim.openstreetmap.org/search?${query.toString()}`);
      const found: unknown = await res.json();
      let lat = -26.3044;
      let lon = -48.8487;
      const first = Array.isArray(found) ? (found[0] as unknown) : undefined;
      if (first && typeof first === "object" && "lat" in first && "lon" in first) {
        lat = Number(first.lat);
        lon = Number(first.lon);
        setStatus("Arraste o ponto laranja para posicionar os módulos sobre o telhado.");
      } else {
        setStatus("Endereço não localizado: arraste o ponto até o telhado do cliente.");
      }
      if (cancelled || !ref.current) return;
      const map = L.map(ref.current, { maxZoom: 21 }).setView([lat, lon], 20);
      L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        { attribution: "Imagem de satélite © Esri", maxNativeZoom: 19, maxZoom: 21 },
      ).addTo(map);
      const layer = L.layerGroup().addTo(map);
      const handle = L.marker([lat, lon], { draggable: true }).addTo(map);
      let rot = 0;
      let cols = 1;
      const draw = (r: number, c: number) => {
        rot = r;
        cols = Math.max(1, c);
        layer.clearLayers();
        const center = handle.getLatLng();
        const mLat = 111_320;
        const mLon = 111_320 * Math.cos((center.lat * Math.PI) / 180);
        const rows = Math.ceil(modules / cols);
        const w = MODULE_WIDTH + GAP;
        const h = MODULE_LENGTH + GAP;
        const rad = (rot * Math.PI) / 180;
        const toLatLng = (x: number, y: number): [number, number] => {
          const rx = x * Math.cos(rad) - y * Math.sin(rad);
          const ry = x * Math.sin(rad) + y * Math.cos(rad);
          return [center.lat + ry / mLat, center.lng + rx / mLon];
        };
        for (let i = 0; i < modules; i++) {
          const x0 = (i % cols) * w - (cols * w) / 2;
          const y0 = (rows * h) / 2 - Math.floor(i / cols) * h;
          L.polygon(
            [
              toLatLng(x0, y0),
              toLatLng(x0 + MODULE_WIDTH, y0),
              toLatLng(x0 + MODULE_WIDTH, y0 - MODULE_LENGTH),
              toLatLng(x0, y0 - MODULE_LENGTH),
            ],
            { color: "#f97316", weight: 1, fillColor: "#1e3a8a", fillOpacity: 0.85 },
          ).addTo(layer);
        }
      };
      handle.on("drag", () => draw(rot, cols));
      api.current = { draw };
      dispose = () => map.remove();
    };
    run().catch(() => setStatus("Não foi possível carregar a imagem de satélite."));
    return () => {
      cancelled = true;
      api.current = null;
      dispose();
    };
  }, [address, modules]);

  useEffect(() => {
    api.current?.draw(rotation, columns);
  });

  return (
    <div className="grid gap-2">
      <div ref={ref} className="smart-map" aria-label={`${modules} módulos sobre o telhado`} />
      <p className="subtle text-sm">{status}</p>
      <div className="flex flex-wrap gap-3">
        <label>
          Girar módulos: {rotation}°
          <input
            type="range"
            min="-180"
            max="180"
            value={rotation}
            onChange={(e) => setRotation(Number(e.target.value))}
          />
        </label>
        <label>
          Módulos por fileira
          <input
            type="number"
            min="1"
            max={modules}
            value={columns}
            onChange={(e) => setColumns(Number(e.target.value))}
          />
        </label>
      </div>
      <p className="subtle text-sm">
        Cada módulo em escala real: {MODULE_LENGTH.toLocaleString("pt-BR")} m ×{" "}
        {MODULE_WIDTH.toLocaleString("pt-BR")} m.
      </p>
    </div>
  );
}
