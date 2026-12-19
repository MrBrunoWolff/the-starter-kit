import type { Game } from "./game";
const canvas = document.querySelector("canvas")!;
const context = canvas.getContext("2d")!;
export function resize(width: number, height: number) {
  canvas.width = width;
  canvas.height = height;
}
export function draw(_game: Game) {
  context.clearRect(0, 0, canvas.width, canvas.height);
  // Draw in backing-store pixels, or set a transform for world coordinates.
}
