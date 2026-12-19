import { test } from "node:test";
import assert from "node:assert/strict";
import { start, step } from "../src/game.ts";
test("clock starts on movement and stops at the last target", () => {
  const run = start(),
    route = [{ x: 1, y: 0 }];
  step(run, 0, 0, 1, route);
  assert.equal(run.seconds, 0);
  step(run, 1, 0, 1 / 60, route);
  assert.equal(run.index, 1);
  step(run, 1, 0, 1, route);
  assert.equal(run.seconds, 1 / 60);
});
test("diagonal movement respects speed and arena boundary", () => {
  const run = start(),
    route = [{ x: -3, y: 0 }];
  for (const distance of [6, 9]) {
    step(run, 1, 1, 1, route);
    assert.ok(Math.abs(Math.hypot(run.x, run.y) - distance) < 1e-6);
  }
});
