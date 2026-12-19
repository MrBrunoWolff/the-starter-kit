import * as T from "three";
import type { Run, Point } from "./game";
export const instructions = "Race through the gold checkpoints";
export const route = [
  { x: 0, y: -7 },
  { x: 6, y: -3 },
  { x: 4, y: 5 },
  { x: -5, y: 5 },
  { x: -6, y: -3 },
  { x: 0, y: 0 },
];
const canvas = document.querySelector("canvas")!;
if (!canvas.getContext("webgl2", { alpha: true, antialias: true })) {
  document.querySelector("main")!.textContent =
    "This course needs WebGL 2. Try a browser with hardware acceleration enabled.";
  throw new Error("WebGL 2 unavailable");
}
const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
const scene = new T.Scene();
const camera = new T.OrthographicCamera(-11, 11, 11, -11, 0.1, 100);
camera.position.set(0, 24, 10);
camera.lookAt(0, 0, 0);
export function worldY(y: number) {
  // Undo foreshortening on the course plane.
  return (y * camera.position.length()) / camera.position.y;
}
const light = new T.DirectionalLight(0xffedce, 3);
light.position.set(-5, 10, 4);
scene.add(light, new T.HemisphereLight(0xe4f9ff, 0x829ade, 1.8));
function mesh(shape: T.BufferGeometry, color: number) {
  const item = new T.Mesh(shape, new T.MeshStandardMaterial({ color }));
  scene.add(item);
  return item;
}
mesh(new T.CylinderGeometry(10, 9.5, 0.9, 64), 0x244058).position.y = -0.45;
for (let i = 0; i < 48; i++) {
  const a = (i * Math.PI) / 24;
  const block = mesh(new T.BoxGeometry(0.85, 0.35, 0.35), i % 2 ? 0xf27868 : 0xfff6df);
  block.position.set(9.7 * Math.sin(a), 0.18, 9.7 * Math.cos(a));
  block.rotation.y = a;
}
const path = new T.CatmullRomCurve3(
  route.map((p) => new T.Vector3(p.x, 0.04, p.y)),
  true,
);
mesh(new T.TubeGeometry(path, 120, 0.055, 5), 0x91b7d1);
const ring = mesh(new T.TorusGeometry(0.94, 0.18, 10, 32), 0xffb412);
ring.rotation.x = Math.PI / 2;
const runner = mesh(new T.IcosahedronGeometry(0.62, 1), 0x16afff);
const peers = new Map<string, T.Mesh>();
export function draw(run: Run, others: Map<string, Point>) {
  const size = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2));
  if (canvas.width !== size || canvas.height !== size) renderer.setSize(size, size, false);
  runner.position.set(run.x, 0.6, run.y);
  runner.rotation.set(run.y, 0, -run.x);
  const target = route[run.index];
  ring.visible = !!target;
  if (target) ring.position.set(target.x, 0.2, target.y);
  peers.forEach((item, key) => {
    if (!others.has(key)) {
      scene.remove(item);
      item.geometry.dispose();
      (item.material as T.Material).dispose();
      peers.delete(key);
    }
  });
  others.forEach((p, key) => {
    if (!peers.has(key)) peers.set(key, mesh(new T.IcosahedronGeometry(0.55, 1), 0xff83ac));
    peers.get(key)!.position.set(p.x, 0.55, p.y);
  });
  renderer.render(scene, camera);
}
