import { useEffect, useRef } from "react";
import { cities } from "@/lib/solarflow/data";
export default function SolarMap({ large = false }: { large?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let dispose = () => {};
    let cancelled = false;
    import("leaflet")
      .then((L) => {
        if (cancelled || !ref.current) return;
        const map = L.map(ref.current, { scrollWheelZoom: large, zoomControl: large }).setView(
          [-26.23, -48.84],
          large ? 10 : 9,
        );
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: "© OpenStreetMap contributors",
          maxZoom: 19,
        }).addTo(map);
        const css = getComputedStyle(document.documentElement);
        cities.forEach((c) => {
          const color = css
            .getPropertyValue(
              c.growth > 125 ? "--map-high" : c.growth > 85 ? "--map-medium" : "--map-low",
            )
            .trim();
          L.circle([c.lat, c.lon], {
            radius: large ? c.growth * 25 : c.growth * 35,
            color,
            fillColor: color,
            fillOpacity: 0.38,
            weight: 1,
          })
            .addTo(map)
            .bindPopup(`<b>${c.name}</b><br>Buscas +${c.growth}%<br>Dados demonstrativos`);
        });
        dispose = () => map.remove();
      })
      .catch(() => {
        if (ref.current) ref.current.textContent = "Não foi possível carregar o mapa.";
      });
    return () => {
      cancelled = true;
      dispose();
    };
  }, [large]);
  return (
    <div
      ref={ref}
      className={large ? "map-large" : "h-[170px]"}
      aria-label="Mapa do Radar Solar de Santa Catarina"
    />
  );
}
