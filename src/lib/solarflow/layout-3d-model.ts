import * as THREE from "three";
import { panelCorners, roofAreas, roofPlanes, segmentDistance, type Point, type SolarLayout } from "./layout-builder";
const material = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.82, side: THREE.DoubleSide });
export function buildRoofScene(layout: SolarLayout) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#d9e6e1"); scene.fog = new THREE.Fog("#d9e6e1", 250, 400);
  const areas = roofAreas(layout), points = areas.flat();
  const xs = points.map((p) => p.x), ys = points.map((p) => p.y);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const span = Math.max(12, Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const a = layout.ridge[0], b = layout.ridge[1];
  const maxDistance = a && b ? Math.max(...layout.roof.map((p) => segmentDistance(p, a, b))) : 0;
  const elevation = (p: Point) => layout.height + (a && b ? Math.max(0, maxDistance - segmentDistance(p, a, b)) * Math.tan(layout.pitch * Math.PI / 180) : 0);
  const vector = (p: Point, y: number) => new THREE.Vector3(p.x - cx, y, -(p.y - cy));
  const wall = material("#e2e5e3"), roofMaterial = material("#ffffff"), panelMaterial = material("#174d89");
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(span * 6, span * 6), material("#274635")); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  areas.forEach((roof) => {
  const shape = new THREE.Shape(); roof.forEach((p, i) => { if (i === 0) shape.moveTo(p.x - cx, p.y - cy); else shape.lineTo(p.x - cx, p.y - cy); }); shape.closePath();
  const house = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: layout.height, bevelEnabled: false }), wall); house.rotation.x = -Math.PI / 2; house.castShadow = true; house.receiveShadow = true; scene.add(house);
  });
  function surface(polygons: Point[][], color: THREE.MeshStandardMaterial, lift: number) {
    const vertices = polygons.flatMap((points) => {
      const triangles = THREE.ShapeUtils.triangulateShape(points.map((p) => new THREE.Vector2(p.x, p.y)), []);
      return triangles.flatMap((triangle) => triangle.flatMap((index) => { const p = points[index]; return p ? vector(p, elevation(p) + lift).toArray() : []; }));
    });
    const geometry = new THREE.BufferGeometry(); geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3)); geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, color); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geometry), new THREE.LineBasicMaterial({ color: "#98a8ad" })); scene.add(edges);
  }
  roofPlanes(layout).forEach((plane) => surface([plane], roofMaterial, 0.02));
  // Close the gable wall up to each roof edge.
  areas.forEach((roof) => roof.forEach((p, i) => { const q = roof[(i + 1) % roof.length]; if (!q) return; const verts = [vector(p, layout.height), vector(q, layout.height), vector(q, elevation(q)), vector(p, layout.height), vector(q, elevation(q)), vector(p, elevation(p))]; const geom = new THREE.BufferGeometry(); geom.setAttribute("position", new THREE.Float32BufferAttribute(verts.flatMap((v) => v.toArray()), 3)); geom.computeVertexNormals(); scene.add(new THREE.Mesh(geom, wall)); }));
  if (layout.panels.length) surface(layout.panels.map(panelCorners), panelMaterial, 0.15);
  const chimneyPoint = layout.roof[0]; if (chimneyPoint) { const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.1, 0.65), material("#a94c40")); chimney.position.copy(vector({ x: chimneyPoint.x * 0.8 + cx * 0.2, y: chimneyPoint.y * 0.8 + cy * 0.2 }, elevation(chimneyPoint) + 0.65)); chimney.castShadow = true; scene.add(chimney); }
  for (let i = 0; i < 3; i++) { const x = (i === 0 ? -1 : 1) * span * 0.8, z = (i - 1) * span * 0.65; const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.23, 2, 8), material("#806043")); trunk.position.set(x, 1, z); const crown = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 12), material(i === 1 ? "#549c49" : "#377c3c")); crown.position.set(x, 3, z); crown.castShadow = true; scene.add(trunk, crown); }
  scene.add(new THREE.HemisphereLight("#f3fbff", "#51634c", 2));
  const sun = new THREE.DirectionalLight("#fff4dc", 3); sun.position.set(-span, span * 2, span); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.camera.left = -span * 2; sun.shadow.camera.right = span * 2; sun.shadow.camera.top = span * 2; sun.shadow.camera.bottom = -span * 2; sun.shadow.normalBias = 0.06; scene.add(sun);
  const camera = new THREE.PerspectiveCamera(40, 5 / 3, 0.5, 200); camera.position.set(span * 1.4, span * 1.2, span * 1.5); const target = new THREE.Vector3(0, layout.height, 0); camera.lookAt(target);
  return { scene, camera, target, span };
}
export function disposeScene(scene: THREE.Scene) {
  const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>();
  scene.traverse((object) => { if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments) { geometries.add(object.geometry); if (Array.isArray(object.material)) object.material.forEach((m) => materials.add(m)); else materials.add(object.material); } });
  geometries.forEach((g) => g.dispose()); materials.forEach((m) => m.dispose());
}
export function captureLayout3d(layout: SolarLayout) {
  const { scene, camera } = buildRoofScene(layout); const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setSize(1000, 600); renderer.setPixelRatio(1); renderer.shadowMap.enabled = true; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  try { renderer.render(scene, camera); return renderer.domElement.toDataURL("image/jpeg", 0.85); } finally { disposeScene(scene); renderer.dispose(); renderer.forceContextLoss(); }
}
