import { useEffect, useRef, useState } from "react";
import type { SolarLayout } from "@/lib/solarflow/layout-builder";
export function Layout3d({ layout }: { layout: SolarLayout }) {
  const element = useRef<HTMLDivElement>(null); const [error, setError] = useState(""); const [ready, setReady] = useState(false);
  useEffect(() => {
    const host = element.current; if (!host) return;
    let disposed = false, cleanup = () => {}; setReady(false);
    async function mount() {
      const [THREE, { OrbitControls }, { buildRoofScene, disposeScene }] = await Promise.all([import("three"), import("three/addons/controls/OrbitControls.js"), import("@/lib/solarflow/layout-3d-model")]);
      if (disposed || !host) return;
      const { scene, camera, target, span } = buildRoofScene(layout);
      const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.shadowMap.enabled = true; renderer.toneMapping = THREE.ACESFilmicToneMapping; host.append(renderer.domElement);
      const controls = new OrbitControls(camera, renderer.domElement); controls.target.copy(target); controls.minDistance = 5; controls.maxDistance = span * 5; controls.maxPolarAngle = Math.PI / 2.05; controls.zoomSpeed = 0.65; controls.update();
      const render = () => renderer.render(scene, camera); controls.addEventListener("change", render);
      const resize = () => { const width = host.clientWidth, height = host.clientHeight; renderer.setSize(width, height); camera.aspect = width / height; const factor = Math.max(1, 1.5 / camera.aspect); camera.position.set(span * 1.4 * factor, span * 1.2 * factor, span * 1.5 * factor); camera.updateProjectionMatrix(); controls.update(); render(); };
      const observer = new ResizeObserver(resize); observer.observe(host); resize(); setReady(true);
      cleanup = () => { observer.disconnect(); controls.dispose(); disposeScene(scene); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove(); };
    }
    mount().catch(() => setError("A visualização 3D não está disponível neste dispositivo. Use o modo 2D."));
    return () => { disposed = true; cleanup(); };
  }, [layout]);
  return <div className="layout-3d" ref={element} data-scene-ready={ready ? "true" : undefined} aria-label="Modelo 3D do telhado">{error && <p role="alert">{error}</p>}</div>;
}
