import { PerspectiveCamera, Scene, WebGLRenderer } from "three";
import type { Game } from "./game";
const canvas = document.querySelector("canvas")!;
const context = canvas.getContext("webgl2", { antialias: true });
if (!context) {
  canvas.replaceWith("This game needs WebGL 2. Check browser hardware acceleration.");
  throw new Error("WebGL 2 unavailable");
}
const renderer = new WebGLRenderer({ canvas, context });
renderer.setClearColor(0x101827);
const scene = new Scene();
// Replace this neutral view with a camera suited to your game.
const camera = new PerspectiveCamera(60, 1, 0.1, 1000);
camera.position.z = 5;
export function resize(width: number, height: number) {
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}
export function draw(_game: Game) {
  // Add persistent scene objects outside the frame loop.
  renderer.render(scene, camera);
}
