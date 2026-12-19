import { advance, createGame } from "./game";
import { draw, resize } from "./render";
const canvas = document.querySelector("canvas")!;
const game = createGame();
let last = performance.now();
let remainder = 0;
function frame(now: number) {
  const width = Math.max(1, canvas.clientWidth);
  const height = Math.max(1, canvas.clientHeight);
  const density = Math.min(devicePixelRatio, 2);
  const w = Math.round(width * density),
    h = Math.round(height * density);
  if (canvas.width !== w || canvas.height !== h) resize(w, h);
  remainder = advance(game, remainder + (now - last) / 1000);
  last = now;
  draw(game);
  requestAnimationFrame(frame);
}
document.addEventListener("visibilitychange", () => {
  last = performance.now();
  remainder = 0;
});
requestAnimationFrame(frame);

const { VITE_GAME_URI: uri, VITE_GAME_DB: db } = import.meta.env;
if (uri && db) {
  document.querySelector("aside")!.hidden = false;
  import("./room")
    .then(({ join }) => join(uri, db, game.position, game.others))
    .catch(() => (document.querySelector("#status")!.textContent = "Offline"));
}
