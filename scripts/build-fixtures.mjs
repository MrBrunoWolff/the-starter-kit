import { readdir, stat } from "node:fs/promises";
import { resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { availableParallelism } from "node:os";
import { once } from "node:events";
import { Worker, isMainThread, workerData } from "node:worker_threads";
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
const security = process.argv.includes("--security-only");
const offline = process.argv.includes("--offline");

async function build({ name, packageManager, options }) {
  const directory = resolve(runDirectory, name);
  await scaffold({ directory, packageManager, install: true, offline, ...options });
  const scripts = security
    ? ["audit"]
    : options.framework
      ? ["check", "deploy:check", "doctor:ci"]
      : ["check", "deploy:check"];
  for (const script of scripts) {
    const result = spawnSync(packageManager, ["run", script], { cwd: directory, stdio: "inherit" });
    if (result.status !== 0) throw new Error(`${name} ${script} failed`, { cause: result.error });
    if (options.template === "game-3d" && script === "check") await checkGameChunks(directory);
  }
  console.log(`Verified fixture ${name} (${packageManager}): ${scripts.join(", ")}`);
}

if (isMainThread) {
  const pending = [];
  for (const framework of ["vinext", "tanstack-start"]) {
    for (const navigation of [true, false]) {
      pending.push({
        name: `${framework}-${navigation ? "nav" : "bare"}`,
        packageManager: navigation ? "bun" : "npm",
        options: { framework, navigation },
      });
    }
  }
  for (const template of ["game-2d", "game-3d"]) {
    for (const blank of [false, true]) {
      pending.push({
        name: template + (blank ? "-blank" : ""),
        packageManager: template === "game-2d" ? "npm" : "bun",
        options: { template, blank },
      });
    }
  }

  // Each scaffold and its checks block synchronously. Keep their order within
  // a fixture and wait for active workers before the owner removes the tree.
  const limit = Math.min(4, Math.max(1, Math.floor(availableParallelism() / 2)));
  const errors = [];
  async function consume() {
    while (!errors.length && pending.length) {
      const job = pending.shift();
      try {
        const worker = new Worker(new URL(import.meta.url), {
          workerData: job,
          argv: process.argv.slice(2),
        });
        const [code] = await once(worker, "exit");
        if (code !== 0) throw new Error(`${job.name} worker exited with ${code}`);
      } catch (error) {
        errors.push(error);
      }
    }
  }
  await Promise.all(Array.from({ length: limit }, consume));
  if (errors.length) throw new AggregateError(errors, "Fixture verification failed");
} else {
  await build(workerData);
}
