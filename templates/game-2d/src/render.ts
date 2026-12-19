import type { Run, Point } from "./game";
export const instructions = "Collect the gold stars";
export const route = [
  { x: 4, y: -4 },
  { x: -6, y: -2 },
  { x: 0, y: 7 },
  { x: 6, y: 2 },
  { x: -2, y: -7 },
];
const canvas = document.querySelector("canvas")!;
const ctx = canvas.getContext("2d")!;
function dot(p: Point, color: string, r: number) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, 2 * Math.PI);
  ctx.fill();
}
export function draw(run: Run, others: Map<string, Point>) {
  const size = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2));
  if (canvas.width !== size || canvas.height !== size) canvas.width = canvas.height = size;
  ctx.setTransform(size / 22, 0, 0, size / 22, size / 2, size / 2);
  ctx.clearRect(-11, -11, 22, 22);
  dot({ x: 0, y: 0 }, "#35506c", 10);
  dot({ x: 0, y: 0 }, "#101e33", 9.88);
  for (let x = -9; x <= 9; x++)
    for (let y = -9; y <= 9; y++) if (x * x + y * y < 94) dot({ x, y }, "#537394", 0.045);
  const target = route[run.index];
  if (target) {
    ctx.fillStyle = "#ffda70";
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 0.4 : 0.95,
        a = (i * Math.PI) / 5;
      ctx.lineTo(target.x + r * Math.sin(a), target.y - r * Math.cos(a));
    }
    ctx.fill();
  }
  others.forEach((p) => dot(p, "#ff83ac", 0.5));
  dot(run, "#59cbff", 0.65);
  dot(run, "#e5faff", 0.32);
}

export function worldY(y: number) {
  return y;
}
