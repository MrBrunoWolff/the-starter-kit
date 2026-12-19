import { mkdtemp, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { scaffold } from "../lib/scaffold.mjs";

const runDirectory = await mkdtemp(resolve(tmpdir(), "starter-smoke-"));
console.log(`Smoke fixtures: ${runDirectory}`);
// Register ownership before installing anything, so the CI gate can clean up
// even when a dependency install or a build fails halfway through.
if (process.env.STARTER_SMOKE_FIXTURES_OUTPUT) {
  await writeFile(process.env.STARTER_SMOKE_FIXTURES_OUTPUT, runDirectory);
}
for (const framework of ["vinext", "tanstack-start"]) {
  for (const navigation of [true, false]) {
    const directory = resolve(runDirectory, `${framework}-${navigation ? "nav" : "bare"}`);
    const packageManager = navigation ? "bun" : "npm";
    await scaffold({
      directory,
      framework,
      navigation,
      packageManager,
      install: true,
      offline: process.argv.includes("--offline"),
    });
    for (const script of process.argv.includes("--security-only")
      ? ["audit"]
      : ["check", "deploy:check", "doctor:ci"]) {
      const result = spawnSync(packageManager, ["run", script], {
        cwd: directory,
        stdio: "inherit",
      });
      if (result.status !== 0)
        throw new Error(`${framework} navigation=${navigation}: ${script} failed`);
    }
  }
}

for (const template of ["game-2d", "game-3d"]) {
  for (const blank of [false, true]) {
    const directory = resolve(runDirectory, template + (blank ? "-blank" : ""));
    const packageManager = template === "game-2d" ? "npm" : "bun";
    await scaffold({
      directory,
      template,
      blank,
      packageManager,
      offline: process.argv.includes("--offline"),
    });
    for (const script of process.argv.includes("--security-only")
      ? ["audit"]
      : ["check", "deploy:check"]) {
      const result = spawnSync(packageManager, ["run", script], {
        cwd: directory,
        stdio: "inherit",
      });
      if (result.status !== 0) throw new Error(template + " " + script + " failed");
    }
  }
}
