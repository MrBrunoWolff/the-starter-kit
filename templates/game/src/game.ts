export type Point = { x: number; y: number };
export function start() {
  return { x: 0, y: 0, index: 0, seconds: 0 };
}
export type Run = ReturnType<typeof start>;
export function step(run: Run, dx: number, dy: number, dt: number, route: Point[]) {
  const target = route[run.index];
  if (!target || (!run.seconds && !dx && !dy)) return;
  run.seconds += dt;
  const speed = (6 * dt) / Math.max(1, Math.hypot(dx, dy));
  run.x += dx * speed;
  run.y += dy * speed;
  const scale = Math.max(1, Math.hypot(run.x, run.y) / 9);
  run.x /= scale;
  run.y /= scale;
  if (Math.hypot(run.x - target.x, run.y - target.y) < 0.95) run.index++;
}
