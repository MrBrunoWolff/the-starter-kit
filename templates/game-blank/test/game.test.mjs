import { test } from "node:test";
import assert from "node:assert/strict";
import { advance, createGame } from "../src/game.ts";
test("two half ticks advance the simulation once", () => {
  const game = createGame();
  const ticks = [];
  const tick = (_, dt) => ticks.push(dt);
  const remainder = advance(game, 1 / 120, tick);
  assert.equal(ticks.length, 0);
  advance(game, remainder + 1 / 120, tick);
  assert.deepEqual(ticks, [1 / 60]);
});
test("a long stall only catches up six ticks", () => {
  let count = 0;
  advance(createGame(), 60, () => count++);
  assert.equal(count, 6);
});
