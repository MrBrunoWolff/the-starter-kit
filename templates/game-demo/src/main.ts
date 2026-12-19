import { start, step, type Point } from "./game";
import { draw, route, instructions, worldY } from "./render";
const canvas = document.querySelector("canvas")!;
const guide = document.querySelector("#guide")!;
const stats = document.querySelector("#stats")!;
const pause = document.querySelector("#pause")!;
const run = start();
const others = new Map<string, Point>();
const keys = new Set<string>();
let pointer: Point | undefined;
let paused = false;
function clearControls() {
  keys.clear();
  pointer = undefined;
}
function setPaused(value: boolean) {
  paused = value;
  clearControls();
  pause.textContent = paused ? "Resume" : "Pause";
}
pause.addEventListener("click", () => setPaused(!paused));
document.querySelector("#reset")!.addEventListener("click", () => {
  Object.assign(run, start());
  setPaused(false);
});
window.addEventListener("blur", clearControls);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) setPaused(true);
});
window.addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key.startsWith("Arrow")) e.preventDefault();
  keys.add(e.key.toLowerCase());
});
window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
function aim(e: PointerEvent) {
  if (!canvas.hasPointerCapture(e.pointerId)) return;
  const rect = canvas.getBoundingClientRect();
  pointer = {
    x: 22 * ((e.clientX - rect.left) / rect.width - 0.5),
    y: worldY(22 * ((e.clientY - rect.top) / rect.height - 0.5)),
  };
}
canvas.onpointerdown = (e) => {
  if (e.button === 0 && e.isPrimary) {
    canvas.setPointerCapture(e.pointerId);
    aim(e);
  }
};
canvas.onpointermove = aim;
canvas.onlostpointercapture = () => (pointer = undefined);
const held = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
let last = performance.now(),
  debt = 0;
function frame(now: number) {
  debt += Math.min(0.1, (now - last) / 1000);
  last = now;
  while (debt >= 1 / 60) {
    if (!paused)
      step(
        run,
        pointer ? pointer.x - run.x : held("d", "arrowright") - held("a", "arrowleft"),
        pointer ? pointer.y - run.y : held("s", "arrowdown") - held("w", "arrowup"),
        1 / 60,
        route,
      );
    debt -= 1 / 60;
  }
  draw(run, others);
  stats.textContent = run.index + " / " + route.length + "   ·   " + run.seconds.toFixed(1) + " s";
  const text =
    run.index === route.length
      ? "Finished! Restart to beat your time."
      : paused
        ? "Paused"
        : instructions + " · WASD, arrows or drag";
  if (guide.textContent !== text) guide.textContent = text;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
const { VITE_GAME_URI: uri, VITE_GAME_DB: db } = import.meta.env;
if (uri && db)
  import("./room")
    .then(({ join }) => join(uri, db, run, others))
    .catch(() => (document.querySelector("#status")!.textContent = "Offline"));
