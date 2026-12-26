import assert from "node:assert/strict";
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { test } from "node:test";

test("fixture workers retain every build, audit and chunk limit", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "fixture-workers-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  for (const folder of ["lib", "scripts", "bin"]) await mkdir(join(root, folder));
  const script = join(root, "scripts/build-fixtures.mjs");
  await copyFile(new URL("../scripts/build-fixtures.mjs", import.meta.url), script);
  await writeFile(
    join(root, "lib/scaffold.mjs"),
    `
    import { mkdirSync, writeFileSync } from "node:fs";
    export function scaffold({directory, install, offline}) {
      if (!install || !offline) throw Error("missing options");
      mkdirSync(directory + "/dist/assets", {recursive:true});
      writeFileSync(directory + "/dist/assets/game.js", Buffer.alloc(Number(process.env.CHUNK_SIZE)));
    }`,
  );
  for (const manager of ["npm", "bun"]) {
    await writeFile(join(root, "bin", manager), `#!/bin/sh\necho "${manager} $*" >> calls\n`, {
      mode: 0o755,
    });
  }
  const run = (phase, size, ...args) =>
    spawnSync(process.execPath, [script, join(root, phase), "--offline", ...args], {
      encoding: "utf8",
      env: {
        ...process.env,
        PATH: join(root, "bin") + ":" + process.env.PATH,
        CHUNK_SIZE: String(size),
      },
    });
  const matrix = {
    "vinext-nav": "bun",
    "vinext-bare": "npm",
    "tanstack-start-nav": "bun",
    "tanstack-start-bare": "npm",
    "game-2d": "npm",
    "game-2d-blank": "npm",
    "game-3d": "bun",
    "game-3d-blank": "bun",
  };
  for (const phase of ["code", "security"]) {
    const result = run(phase, 500000, ...(phase === "code" ? [] : ["--security-only"]));
    assert.equal(result.status, 0, result.stderr);
    for (const [name, manager] of Object.entries(matrix)) {
      const steps =
        phase === "security"
          ? ["audit"]
          : name.startsWith("game-")
            ? ["check", "deploy:check"]
            : ["check", "deploy:check", "doctor:ci"];
      const log = await readFile(join(root, phase, name, "calls"), "utf8");
      assert.deepEqual(
        log.trim().split("\n"),
        steps.map((step) => manager + " run " + step),
      );
    }
  }
  const failure = run("oversize", 500001);
  assert.notEqual(failure.status, 0);
  assert.match(failure.stderr, /exceeds Vite/);
});
