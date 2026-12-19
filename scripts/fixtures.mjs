import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { constants, tmpdir } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const cwd = fileURLToPath(new URL("..", import.meta.url));

// Keep the owner responsive while scaffold and package managers run synchronous commands.
export async function run(command, args, env = process.env) {
  const group = process.platform !== "win32";
  const child = spawn(command, args, { cwd, env, stdio: "inherit", detached: group });
  let interrupted;
  function forward(signal) {
    interrupted = signal;
    if (!child.pid) return;
    try {
      process.kill(group ? -child.pid : child.pid, signal);
    } catch (error) {
      if (error.code !== "ESRCH") throw error;
    }
  }
  const signals = ["SIGINT", "SIGTERM", "SIGHUP"];
  for (const signal of signals) process.on(signal, forward);
  try {
    const [code, signal] = await new Promise((done, reject) => {
      child.once("error", reject);
      child.once("close", (...args) => done(args));
    });
    const reason = interrupted ?? signal;
    if (reason || code !== 0)
      throw Object.assign(new Error(`${command} ${args.join(" ")} failed.`), {
        exitCode: reason ? 128 + constants.signals[reason] : code,
      });
  } finally {
    for (const signal of signals) process.off(signal, forward);
  }
}

export async function withFixtures(args, use) {
  const directory = await mkdtemp(resolve(tmpdir(), "starter-smoke-"));
  try {
    console.log(`Smoke fixtures: ${directory}`);
    // Keep build tools' own scratch files with the generated projects.
    await run(process.execPath, [resolve(cwd, "scripts/build-fixtures.mjs"), directory, ...args], {
      ...process.env,
      TMPDIR: directory,
      TMP: directory,
      TEMP: directory,
    });
    await use?.(directory);
  } finally {
    if (process.env.STARTER_KEEP_FIXTURES === "1")
      console.log(`Retained smoke fixtures: ${directory}`);
    else await rm(directory, { recursive: true, force: true, maxRetries: 3 });
  }
}
