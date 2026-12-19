import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { run, withFixtures } from "./fixtures.mjs";

const packageManager = process.env.npm_execpath?.includes("bun") ? "bun" : "npm";
const stage = process.argv[2] ?? "code";
if (!["code", "security"].includes(stage)) throw new Error(`Unknown fixture stage: ${stage}`);
try {
  if (stage === "code") {
    await run(packageManager, ["run", "check"]);
    const playwright = fileURLToPath(
      new URL("../node_modules/@playwright/test/cli.js", import.meta.url),
    );
    await run(process.execPath, [
      playwright,
      "install",
      ...(process.env.CI ? ["--with-deps"] : []),
      "chromium",
    ]);
  }
  await withFixtures(
    ["--offline", ...(stage === "security" ? ["--security-only"] : [])],
    async (fixtures) => {
      if (stage !== "code") return;
      await run(packageManager, ["run", "test:e2e"], {
        ...process.env,
        CI: "1",
        STARTER_SMOKE_FIXTURES: fixtures,
        STARTER_VINEXT_FIXTURE: join(fixtures, "vinext-nav"),
        STARTER_TANSTACK_FIXTURE: join(fixtures, "tanstack-start-nav"),
      });
      await run("npm", ["pack", "--dry-run"]);
    },
  );
  console.log(`Fixture ${stage} gate passed.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = error.exitCode ?? 1;
}
