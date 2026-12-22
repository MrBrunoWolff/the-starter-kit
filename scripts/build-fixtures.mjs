import { readdir, stat } from "node:fs/promises";
import { resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { scaffold } from "../lib/scaffold.mjs";

async function checkGameChunks(directory) {
  const assets = resolve(directory, "dist/assets");
  const chunks = (await readdir(assets)).filter((file) => file.endsWith(".js"));
  if (!chunks.length) throw new Error(`No JavaScript chunks found in ${assets}`);
  for (const file of chunks) {
    const path = resolve(assets, file);
    const { size } = await stat(path);
    if (size > 500_000)
      throw new Error(`${path} exceeds Vite's 500 kB warning threshold (${size} bytes)`);
  }
}

const runDirectory = process.argv[2];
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
      if (template === "game-3d" && script === "check") await checkGameChunks(directory);
    }
  }
}
