import { useEffect, useRef, useState } from "react";
import { toGeo, roofAreas, type Point, type SolarLayout } from "@/lib/solarflow/layout-builder";
import {
  GOOGLE_MAPS_API_KEY,
  googleSatelliteOptions,
  loadGoogleMaps,
} from "@/lib/solarflow/google-maps";
import { normalizeBearing } from "@/lib/solarflow/module-catalog";
import { createDesignerOverlay, type DesignerOverlay } from "./designer-map-overlay";
import { attachDesignerInteractions } from "./designer-map-interactions";
export type LayoutMode = "rotate" | "select" | "draw" | "panels" | "obstacle" | "erase";
export type LayoutMapProps = {
  layout: SolarLayout;
  drawing: Point[];
  onDrawing: (points: Point[]) => void;
  onFinish: () => boolean;
  mode: LayoutMode;
  selected: string;
  outlinesVisible: boolean;
  onOutlinesVisible: (visible: boolean) => void;
  onChange: (layout: SolarLayout) => void;
  onSelect: (id: string) => void;
  onWarning: (message: string) => void;
};
export function LayoutMap(props: LayoutMapProps) {
  const host = useRef<HTMLDivElement>(null),
    map = useRef<google.maps.Map | null>(null),
    overlay = useRef<DesignerOverlay | null>(null),
    latest = useRef(props);
  const [ready, setReady] = useState(false),
    [bearing, setBearing] = useState(0),
    [error, setError] = useState("");
  useEffect(() => {
    latest.current = props;
    overlay.current?.repaint();
  }, [props]);
  useEffect(() => {
    if (!GOOGLE_MAPS_API_KEY) {
      setError(
        "Google Maps não conectado. Configure a conexão Google Maps para abrir o satélite. O Esri foi removido.",
      );
      return;
    }
    let cancelled = false,
      cleanup = () => {};
    async function mount() {
      await loadGoogleMaps();
      const element = host.current;
      if (cancelled || !element) return;
      const m = new google.maps.Map(element, googleSatelliteOptions(latest.current.layout.origin));
      map.current = m;
      const layer = createDesignerOverlay(element, () => latest.current);
      overlay.current = layer;
      layer.setMap(m);
      const detach = attachDesignerInteractions(element, m, layer, () => latest.current);
      const heading = m.addListener("heading_changed", () =>
        setBearing(normalizeBearing(m.getHeading() ?? 0)),
      );
      const observer = new ResizeObserver(() => {
        google.maps.event.trigger(m, "resize");
        layer.repaint();
      });
      observer.observe(element);
      cleanup = () => {
        detach();
        heading.remove();
        observer.disconnect();
        layer.setMap(null);
        google.maps.event.clearInstanceListeners(m);
        element.replaceChildren();
        map.current = null;
        overlay.current = null;
      };
      setReady(true);
    }
    mount().catch((reason: unknown) => {
      if (!cancelled)
        setError(
          reason instanceof Error ? reason.message : "Não foi possível abrir o Google Maps.",
        );
    });
    return () => {
      cancelled = true;
      cleanup();
    };
  }, []);
  useEffect(() => {
    const m = map.current;
    if (!m || !ready) return;
    const center = { lat: props.layout.origin.lat, lng: props.layout.origin.lng };
    if (!m.getBounds()?.contains(center)) m.setCenter(center);
  }, [ready, props.layout.origin.lat, props.layout.origin.lng]);
  useEffect(() => {
    const m = map.current;
    if (!m || !ready) return;
    m.setOptions({
      draggable: props.mode !== "rotate" && props.mode !== "panels" && props.mode !== "obstacle",
    });
    if (props.mode === "rotate") {
      const points = roofAreas(latest.current.layout).flat();
      if (points.length) {
        const center = {
          x: points.reduce((s, p) => s + p.x, 0) / points.length,
          y: points.reduce((s, p) => s + p.y, 0) / points.length,
        };
        const [lat, lng] = toGeo(latest.current.layout.origin, center);
        m.setCenter({ lat, lng });
      }
    }
  }, [props.mode, ready]);
  return (
    <div className={`designer-stage designer-mode-${props.mode}`}>
      <div
        className="layout-map designer-map"
        ref={host}
        role="application"
        aria-label="Mapa de montagem do telhado"
        data-map-provider="google"
        data-map-ready={ready ? "true" : undefined}
        data-bearing={bearing.toFixed(1)}
        data-roof-count={roofAreas(props.layout).length}
        data-drawing-count={props.drawing.length}
      />
      {error && (
        <div className="designer-map-message" role="status">
          <strong>Google Maps Satélite</strong>
          <p>{error}</p>
          <small>O desenho permanece preservado. Nenhum mapa alternativo será carregado.</small>
        </div>
      )}
      <div className="designer-compass">
        <span>{roofAreas(props.layout).length} áreas demarcadas</span>
        {props.mode === "draw" && (
          <>
            <span>Clique nos vértices. Feche no primeiro ponto ou conclua a área.</span>
            <button disabled={props.drawing.length < 3} onClick={props.onFinish}>
              Concluir área
            </button>
          </>
        )}
        {props.mode === "rotate" && <span>Arraste ao redor do telhado para girar</span>}
      </div>
      <button
        className="designer-north"
        aria-label="Restaurar norte do mapa"
        title="Bússola geográfica — clique para restaurar o norte"
        onClick={() => map.current?.setHeading(0)}
      >
        <svg
          viewBox="0 0 80 80"
          role="img"
          aria-label="Bússola geográfica"
          style={{ transform: `rotate(${-bearing}deg)` }}
        >
          <circle cx="40" cy="40" r="37" fill="white" stroke="#d8dce0" />
          <text x="40" y="15" textAnchor="middle">
            N
          </text>
          <text x="66" y="44" textAnchor="middle">
            L
          </text>
          <text x="40" y="73" textAnchor="middle">
            S
          </text>
          <text x="14" y="44" textAnchor="middle">
            O
          </text>
          <path d="M40 21 L47 45 L40 40 L33 45 Z" fill="#e14545" />
          <path d="M40 59 L33 35 L40 40 L47 35 Z" fill="#0A1A3A" />
        </svg>
        <span>{Math.round(bearing)}°</span>
      </button>
    </div>
  );
}
