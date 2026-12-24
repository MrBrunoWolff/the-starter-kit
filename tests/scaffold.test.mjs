import { after, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, readFile, writeFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { scaffold } from "../lib/scaffold.mjs";
import { resolveDependencies, testedCompatibilityDate } from "../lib/dependencies.mjs";

const cli = new URL("../bin/the-starter-kit.mjs", import.meta.url);
async function fixture() {
  const directory = await mkdtemp(join(tmpdir(), "starter-kit-"));
  after(() => rm(directory, { recursive: true, force: true }));
  return join(directory, "my-app");
}
const options = {
  framework: "vinext",
  navigation: true,
  packageManager: "npm",
  install: false,
  offline: true,
};

test("default compatibility date stays with the tested runtime snapshot", async () => {
  for (const framework of ["vinext", "tanstack-start"]) {
    const directory = await fixture();
    await scaffold({ ...options, directory, framework });
    const config = await readFile(
      join(directory, framework === "vinext" ? "cloudflare.config.ts" : "wrangler.jsonc"),
      "utf8",
    );
    assert.ok(config.includes(testedCompatibilityDate));
  }
});

for (const framework of ["vinext", "tanstack-start"]) {
  for (const navigation of [true, false]) {
    test(`${framework}: navigation=${navigation} creates a portable app with skills`, async () => {
      const directory = await fixture();
      await scaffold({ ...options, directory, framework, navigation, date: "2026-10-01" });
      const pkg = JSON.parse(await readFile(join(directory, "package.json"), "utf8"));
      assert.equal(pkg.private, true);
      assert.ok(pkg.devDependencies["react-doctor"]);
      assert.ok(
        pkg.scripts.deploy.includes(framework === "vinext" ? "cf deploy" : "wrangler deploy"),
      );
      assert.equal((await readdir(join(directory, ".agents/skills"))).length, 10);
      const fixturePath = "examples/sparse-checkout/create-fixture.sh";
      const bundled = join("skills/security-audit", fixturePath);
      assert.deepEqual(
        await readFile(join(directory, ".agents", bundled)),
        await readFile(join(directory, ".claude", bundled)),
      );
      for (const agent of [".agents", ".claude"]) {
        await assert.rejects(readFile(join(directory, agent, fixturePath)), { code: "ENOENT" });
      }
      assert.match(
        await readFile(join(directory, "licenses/security-audit.txt"), "utf8"),
        /Cloudflare/,
      );
      const auditSkill = ".agents/skills/security-audit/SKILL.md";
      assert.equal(
        await readFile(join(directory, auditSkill), "utf8"),
        await readFile(join(directory, ".claude/skills/security-audit/SKILL.md"), "utf8"),
      );
      const skillsLock = JSON.parse(await readFile(join(directory, "skills-lock.json"), "utf8"));
      assert.equal(skillsLock.skills["security-audit"].source, "cloudflare/security-audit-skill");
      for (const skill of Object.keys(skillsLock.skills)) {
        assert.equal(
          await readFile(join(directory, ".agents/skills", skill, "SKILL.md"), "utf8"),
          await readFile(join(directory, ".claude/skills", skill, "SKILL.md"), "utf8"),
        );
      }
      assert.equal(
        skillsLock.skills["modern-web-guidance"].source,
        "GoogleChrome/modern-web-guidance",
      );
      assert.equal(skillsLock.skills["code-review"].source, "mattpocock/skills");
      const pages = await readFile(join(directory, "src/components/sample-pages.tsx"), "utf8");
      assert.equal(pages.includes("Page2"), navigation);
      const files = await readdir(join(directory, "src/components"));
      assert.equal(files.includes("navigation.tsx"), navigation);
      assert.equal(files.includes("base-shell.tsx"), !navigation);
      assert.equal(pkg.dependencies["react-dom"], pkg.dependencies.react);
      assert.equal(pkg.overrides.undici, "7.30.1");
      assert.equal(pkg.overrides.seroval, "1.8.0");
      assert.equal(pkg.overrides["solid-js"]["seroval-plugins"], "1.8.0");
      assert.equal(pkg.overrides.eslint.minimatch, "11.0.10");
      assert.equal(pkg.overrides["@eslint/config-array"].minimatch, "11.0.10");
      assert.equal(pkg.overrides.eslint["cross-spawn"], "7.1.2");
      assert.equal(pkg.overrides["@cloudflare/vite-plugin"].ws, "8.23.1");
      assert.equal(pkg.overrides.miniflare.ws, "8.23.1");
      assert.equal(pkg.overrides.satori?.fflate, framework === "vinext" ? "0.7.5" : undefined);
      assert.equal(
        pkg.overrides["@shuding/opentype.js"]?.fflate,
        framework === "vinext" ? "0.7.5" : undefined,
      );
      assert.ok((await readFile(join(directory, ".gitignore"), "utf8")).includes("node_modules"));
      const manifest = JSON.parse(
        await readFile(join(directory, "public/manifest.webmanifest"), "utf8"),
      );
      assert.equal(manifest.display, "standalone");
      assert.ok(manifest.icons.some((icon) => icon.purpose === "maskable"));
    });
  }
}
test("both frameworks receive byte-identical UI and styles", async () => {
  const a = await fixture();
  const b = await fixture();
  await scaffold({ ...options, directory: a });
  await scaffold({ ...options, directory: b, framework: "tanstack-start" });
  for (const path of [
    "src/components/navigation.tsx",
    "src/components/page-transition.tsx",
    "src/components/sample-pages.tsx",
    "src/styles/globals.css",
    "src/styles/tokens.css",
    "src/styles/navigation.css",
  ])
    assert.equal(await readFile(join(a, path), "utf8"), await readFile(join(b, path), "utf8"));
});
test("non-empty destination remains untouched", async () => {
  const directory = await fixture();
  await scaffold({ ...options, directory });
  await writeFile(join(directory, "keep.txt"), "keep");
  await assert.rejects(scaffold({ ...options, directory }), /new or empty/);
  assert.equal(await readFile(join(directory, "keep.txt"), "utf8"), "keep");
});
test("bad options fail before writing", async () => {
  await assert.rejects(
    scaffold({ ...options, directory: await fixture(), framework: "next" }),
    /Framework/,
  );
  await assert.rejects(
    scaffold({ ...options, directory: await fixture(), packageManager: "pnpm" }),
    /Package manager/,
  );
});
test("only Cloudflare exceptions accept aged prereleases; React stays stable", async () => {
  const urls = [];
  const result = await resolveDependencies("vinext", false, async (url) => {
    urls.push(url);
    return {
      ok: true,
      json: async () => ({
        "dist-tags": { latest: "2.0.0-beta.1", beta: "2.0.0-beta.1" },
        versions: { "1.0.2": {}, "1.0.3": {}, "2.0.0-beta.1": {} },
        time: {
          "1.0.2": "2025-01-01T00:00:00Z",
          "1.0.3": new Date().toISOString(),
          "2.0.0-beta.1": "2025-02-01T00:00:00Z",
        },
      }),
    };
  });
  assert.ok(urls.includes("https://registry.npmjs.org/@cloudflare/vite-plugin"));
  assert.ok(urls.every((url) => !url.endsWith("/beta")));
  assert.equal(result.devDependencies["@cloudflare/vite-plugin"], "2.0.0-beta.1");
  assert.equal(result.dependencies["react-server-dom-webpack"], "1.0.2");
  assert.equal(result.dependencies["react-dom"], "1.0.2");
  assert.equal(result.devDependencies.cf, "2.0.0-beta.1");
});
test("age validation fails closed and cannot be disabled", async () => {
  await assert.rejects(resolveDependencies("vinext", true, undefined, 0), /at least 259200/);
  await assert.rejects(
    resolveDependencies("vinext", false, async () => ({
      ok: true,
      json: async () => ({ "dist-tags": { latest: "1.0.0" }, versions: { "1.0.0": {} }, time: {} }),
    })),
    /No stable/,
  );
});
test("registry errors leave the app unwritten", async () => {
  const directory = await fixture();
  await assert.rejects(
    scaffold({
      ...options,
      directory,
      offline: false,
      fetcher: async () => ({ ok: false, status: 503 }),
    }),
    /HTTP 503/,
  );
  await assert.rejects(readdir(directory), /ENOENT/);
});
test("release-age policy also excludes fresh framework releases", async () => {
  const now = Date.now();
  const result = await resolveDependencies("tanstack-start", false, async () => ({
    ok: true,
    json: async () => ({
      "dist-tags": { latest: "2.1.1" },
      versions: { "1.9.9": {}, "2.1.0": {}, "2.1.1": {} },
      time: {
        "1.9.9": new Date(now - 300001000).toISOString(),
        "2.1.0": new Date(now - 400000000).toISOString(),
        "2.1.1": new Date(now - 1000).toISOString(),
      },
    }),
  }));
  assert.equal(result.devDependencies.vite, "2.1.0");
  assert.equal(result.dependencies["@tanstack/react-start"], "2.1.0");
});
test("CLI works through Node with flags and exits nonzero for ambiguous unattended use", async () => {
  const directory = await fixture();
  const result = spawnSync(
    process.execPath,
    [
      cli.pathname,
      directory,
      "--framework",
      "tanstack-start",
      "--no-navigation",
      "--no-install",
      "--offline",
    ],
    { encoding: "utf8" },
  );
  assert.equal(result.status, 0, result.stderr);
  assert.equal(
    spawnSync(process.execPath, [cli.pathname, "--framework", "wrong", "--yes"], {
      encoding: "utf8",
    }).status,
    1,
  );
  assert.equal(spawnSync(process.execPath, [cli.pathname], { encoding: "utf8" }).status, 1);
});

for (const template of ["game-2d", "game-3d"]) {
  test(template + " CLI creates a standalone playable template", async () => {
    const directory = await fixture();
    const result = spawnSync(
      process.execPath,
      [
        cli.pathname,
        directory,
        "--template",
        template,
        "--offline",
        "--no-install",
        "--package-manager",
        "npm",
      ],
      { encoding: "utf8" },
    );
    assert.equal(result.status, 0, result.stderr);
    const pkg = JSON.parse(await readFile(join(directory, "package.json"), "utf8"));
    assert.equal(Boolean(pkg.dependencies.three), template === "game-3d");
    assert.ok(pkg.dependencies.spacetimedb);
    assert.ok(!pkg.dependencies.react);
    for (const file of [
      ".env.example",
      ".gitignore",
      "src/render.ts",
      "src/bindings/index.ts",
      "spacetimedb/src/index.ts",
      ".agents/skills/web-game/SKILL.md",
      ".claude/skills/web-game/SKILL.md",
    ])
      await readFile(join(directory, file));
    const tests = spawnSync(
      process.execPath,
      ["--experimental-strip-types", "--test", "test/game.test.mjs"],
      { cwd: directory, encoding: "utf8" },
    );
    assert.equal(tests.status, 0, tests.stdout + tests.stderr);
  });
}
test("reject unsafe template paths and incompatible flags", async () => {
  for (const args of [
    ["--template", "../common"],
    ["--blank", "--yes"],
    ["--template", "game-2d", "--navigation"],
  ]) {
    const result = spawnSync(process.execPath, [
      cli.pathname,
      await fixture(),
      ...args,
      "--offline",
      "--no-install",
    ]);
    assert.equal(result.status, 1);
  }
});

test("--no-install generates check-ready files for all eight starters with npm and Bun", async () => {
  const result = spawnSync(process.execPath, [cli.pathname, "--list-templates"], {
    encoding: "utf8",
  });
  assert.equal(result.status, 0, result.stderr);
  const { templates, engines } = JSON.parse(result.stdout);
  const kit = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
  assert.deepEqual(engines, kit.engines);
  assert.equal(new Set(templates.map((t) => t.args.join(" "))).size, 8);
  for (const recipe of templates) {
    async function generate(manager) {
      const directory = await fixture();
      const run = spawnSync(
        process.execPath,
        [
          cli.pathname,
          directory,
          "--yes",
          "--package-manager",
          manager,
          "--offline",
          "--no-install",
          ...recipe.args,
        ],
        { encoding: "utf8" },
      );
      assert.equal(run.status, 0, run.stderr);
      assert.ok(!(await readdir(directory)).includes("node_modules"));
      // Check the emitted files before any install can rewrite them. Bun's
      // bundled formatter can also check npm web apps without installing Oxfmt.
      const game = recipe.mode === "game";
      if (!game || manager === "bun") {
        const check = spawnSync(
          "bun",
          ["fmt", "--no-script", "--check", ...(game ? ["src", "test"] : ["."])],
          {
            cwd: directory,
            encoding: "utf8",
          },
        );
        assert.equal(
          check.status,
          0,
          `${manager} ${recipe.args.join(" ")}\n${check.stdout}${check.stderr}`,
        );
      }
      return directory;
    }
    await generate("bun");
    const directory = await generate("npm");
    const pkg = JSON.parse(await readFile(join(directory, "package.json"), "utf8"));
    assert.deepEqual(pkg.engines, engines);
    assert.ok(pkg.devDependencies.typescript);
    assert.ok(pkg.devDependencies.knip && pkg.devDependencies.oxlint);
    assert.match(pkg.scripts.check, /run lint .*run knip/);
    if (recipe.mode !== "game") {
      assert.ok(pkg.devDependencies.oxlint && pkg.devDependencies.oxfmt);
      assert.equal(pkg.scripts["typecheck:only"], "tsc --noEmit");
    }
    const workflows = join(directory, ".github/workflows");
    assert.deepEqual((await readdir(workflows)).sort(), ["ci.yml", "workflow-security.yml"]);
    for (const file of await readdir(workflows)) {
      const yaml = await readFile(join(workflows, file), "utf8");
      assert.match(yaml, /^on:\n  pull_request:\n\n?permissions:/m);
    }
    const ci = await readFile(join(workflows, "ci.yml"), "utf8");
    assert.ok(ci.includes("node .github/scripts/check-dependency-releases.mjs"));
    await readFile(join(directory, ".github/scripts/check-dependency-releases.mjs"));
    if (recipe.mode === "game") {
      assert.ok(ci.includes("run: npm run check:ci"));
      assert.ok(ci.includes("run: npm run audit"));
    } else {
      assert.ok(ci.includes("run: node scripts/quality.mjs code"));
      assert.ok(ci.includes("run: node scripts/quality.mjs security"));
    }
    if (recipe.mode === "game") {
      const server = JSON.parse(
        await readFile(join(directory, "spacetimedb/package.json"), "utf8"),
      );
      assert.deepEqual(server.engines, engines);
      for (const f of [
        "src/room.ts",
        "src/bindings/index.ts",
        ".env.example",
        "MULTIPLAYER.md",
        ".agents/skills/web-game/SKILL.md",
      ])
        await readFile(join(directory, f));
      const html = await readFile(join(directory, "index.html"), "utf8");
      assert.equal(html.includes("Glow Run"), recipe.example);
      if (!recipe.example) {
        assert.doesNotMatch(html, /reset|pause|stats/);
        assert.doesNotMatch(
          await readFile(join(directory, "src/render.ts"), "utf8"),
          /route|checkpoint|runner/i,
        );
        const tests = spawnSync(process.execPath, ["--test", "test/game.test.mjs"], {
          cwd: directory,
          encoding: "utf8",
        });
        assert.equal(tests.status, 0, tests.stdout + tests.stderr);
      }
    }
    for (const file of recipe.edit) await readFile(join(directory, file));
    for (const script of recipe.verify) assert.ok(pkg.scripts[script]);
    const guidance = await readFile(join(directory, "AGENTS.md"), "utf8");
    assert.ok(guidance.includes(recipe.stack.at(-1)));
    assert.ok(guidance.includes(recipe.hosting));
    const readme = await readFile(join(directory, "README.md"), "utf8");
    const hostingGuide =
      recipe.mode === "game" ? await readFile(join(directory, "MULTIPLAYER.md"), "utf8") : readme;
    assert.ok(hostingGuide.includes("https://developers.cloudflare.com/workers/"));
    if (recipe.args.includes("game-3d") && !recipe.example) {
      assert.ok(readme.includes("(CAMERA.md)"));
      await readFile(join(directory, "CAMERA.md"));
    }
  }
});

test("stable Cloudflare tags work without beta and preserve Wrangler's v1 plugin", async () => {
  const registry = async () => ({
    ok: true,
    json: async () => ({
      "dist-tags": { latest: "2.2.0", "latest-1": "1.72.3" },
      versions: { "1.72.3": {}, "2.2.0": {}, "2.2.0-rc.1": {} },
      time: { "1.72.3": "2025-02-02", "2.2.0": "2025-02-01", "2.2.0-rc.1": "2025-02-03" },
    }),
  });
  const vinext = await resolveDependencies("vinext", false, registry);
  const tanstack = await resolveDependencies("tanstack-start", false, registry);
  assert.equal(vinext.devDependencies["@cloudflare/vite-plugin"], "2.2.0");
  assert.equal(vinext.devDependencies.cf, "2.2.0");
  assert.equal(tanstack.devDependencies["@cloudflare/vite-plugin"], "1.72.3");
});

for (const variant of ["vinext", "tanstack-start", "game-2d", "game-3d"]) {
  test(`${variant} uses Bun 1.5 checks without standalone tooling`, async () => {
    const directory = await fixture();
    const game = variant.startsWith("game-");
    await scaffold({
      directory,
      install: false,
      offline: true,
      packageManager: "bun",
      ...(game ? { template: variant } : { framework: variant, navigation: true }),
    });
    const pkg = JSON.parse(await readFile(join(directory, "package.json"), "utf8"));
    for (const dep of ["oxlint", "oxfmt", "typescript"]) {
      assert.ok(!(dep in pkg.devDependencies));
    }
    assert.equal(pkg.packageManager, "bun@1.5.0");
    assert.match(pkg.scripts.lint, /^bun lint --no-script --type-aware --deny-warnings/);
    assert.ok(pkg.devDependencies.knip);
    assert.match(pkg.scripts.check, /run lint .*run knip/);
    assert.match(pkg.scripts["format:check"], /^bun fmt --no-script --check/);
    assert.equal(pkg.scripts[game ? "typecheck" : "typecheck:only"], "bun check --no-script");
    if (game) assert.equal(pkg.scripts.test, "bun test ./test/");
    for (const config of [".oxlintrc.json", ".oxfmtrc.json"]) {
      JSON.parse(await readFile(join(directory, config), "utf8"));
    }
  });
}
