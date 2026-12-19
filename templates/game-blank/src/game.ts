// The optional room uses two coordinates. Map your world to these when needed.
export type Point = { x: number; y: number };
export function createGame() {
  return { position: { x: 0, y: 0 }, others: new Map<string, Point>() };
}
export type Game = ReturnType<typeof createGame>;
export function update(_game: Game, _seconds: number) {
  // Advance your simulation here. Each tick is 1/60 second.
}
export function advance(game: Game, elapsed: number, tick = update) {
  const step = 1 / 60;
  // Bound catch-up after a slow frame.
  let remaining = Math.min(elapsed, 0.1);
  while (remaining >= step) {
    tick(game, step);
    remaining -= step;
  }
  return remaining;
}
