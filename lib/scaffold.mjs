import kit from "../package.json" with { type: "json" };
import { qualityConfig, qualityWorkflow } from "./quality.mjs";
import { cp, lstat, mkdir, readFile, readdir, rename, writeFile } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { resolveDependencies, testedCompatibilityDate } from "./dependencies.mjs";
import { frameworkFiles } from "./frameworks.mjs";

const templates = fileURLToPath(new URL("../templates/", import.meta.url));
const json = (value) => JSON.stringify(value, null, 2) + "\n";

// Render the short string lists and command arrays in web configs inline,
// even when no project formatter has been installed yet.
function configJson(config) {
  function render(value, indent) {
    if (value === null || typeof value !== "object") return JSON.stringify(value);
    const nested = indent + "  ";
    const array = Array.isArray(value);
    const items = array
      ? value.map((item) => render(item, nested))
      : Object.entries(value).map(
          ([key, item]) => `${JSON.stringify(key)}: ${render(item, nested)}`,
        );
    if (array && items.join(", ").length <= 80) return `[${items.join(", ")}]`;
    const [open, close] = array ? "[]" : "{}";
    return open + "\n" + nested + items.join(",\n" + nested) + "\n" + indent + close;
  }
  return render(config, "") + "\n";
}

export async function scaffold({
  directory,
  template,
  blank = false,
  framework,
  navigation,
  packageManager,
  install = true,
  offline = false,
  minimumReleaseAge = 259200,
  fetcher,
  date = testedCompatibilityDate,
}) {
  if (blank && !template) throw new Error("Blank mode requires a game template.");
  if (template !== undefined && !["game-2d", "game-3d"].includes(template))
    throw new Error("Unknown template. Choose game-2d or game-3d.");
  if (!template && !["vinext", "tanstack-start"].includes(framework))
    throw new Error("Framework must be vinext or tanstack-start.");
  if (!["bun", "npm"].includes(packageManager))
    throw new Error("Package manager must be bun or npm.");
  if (!template && typeof navigation !== "boolean")
    throw new Error("Navigation must be true or false.");
  if (!Number.isSafeInteger(minimumReleaseAge) || minimumReleaseAge < 259200)
    throw new Error("Release age must be at least 259200 seconds (three days).");
  const destination = resolve(directory);
  const name = basename(destination);
  if (!/^[a-z0-9][a-z0-9-]{0,62}$/.test(name))
    throw new Error("Use a directory name with 1–63 lowercase letters, numbers, or hyphens.");
  try {
    const stat = await lstat(destination);
    if (!stat.isDirectory() || stat.isSymbolicLink() || (await readdir(destination)).length)
      throw new Error("Destination must be a new or empty directory, without a symlink.");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  if (
    install &&
    spawnSync(packageManager, ["--version"], {
      stdio: "ignore",
      shell: process.platform === "win32",
    }).status !== 0
  )
    throw new Error(`${packageManager} is required to install. Use --no-install to scaffold only.`);
  console.log(
    offline ? "Using the tested dependency snapshot…" : "Resolving current npm versions…",
  );
  const dependencies = await resolveDependencies(
    template ?? framework,
    offline,
    fetcher,
    minimumReleaseAge,
    packageManager,
  );
  // Resolve dependencies before creating files so failed registry requests leave no partial app.
  await mkdir(destination, { recursive: true });
  if (template) {
    await writeGame({
      template,
      blank,
      destination,
      name,
      dependencies,
      minimumReleaseAge,
      date,
      packageManager,
    });
  } else {
    await writeWeb({
      destination,
      framework,
      navigation,
      packageManager,
      name,
      date,
      minimumReleaseAge,
      dependencies,
    });
  }
  await writeFile(
    join(destination, ".github/workflows/ci.yml"),
    qualityWorkflow(packageManager, { game: Boolean(template) }),
  );
  if (install) {
    const result = spawnSync(packageManager, ["install"], {
      cwd: destination,
      stdio: "inherit",
      shell: process.platform === "win32",
    });
    if (result.status !== 0)
      throw new Error(
        `Files are ready in ${destination}, but ${packageManager} install failed. Fix the error and rerun it there.`,
      );
  }
  return { directory: destination, name, installed: install };
}

function bunScripts(scope = ".") {
  const lint = "bun lint --no-script --type-aware";
  const format = "bun fmt --no-script";
  return {
    lint: `${lint} --deny-warnings ${scope}`,
    "lint:fix": `${lint} --fix ${scope}`,
    format: `${format} ${scope}`,
    "format:check": `${format} --check ${scope}`,
  };
}

async function writeWeb({
  destination,
  framework,
  navigation,
  packageManager,
  name,
  date,
  minimumReleaseAge,
  dependencies,
}) {
  await cp(join(templates, "common"), destination, {
    recursive: true,
    force: true,
    errorOnExist: false,
    filter: (source) => !navigation || !source.endsWith("/base-shell.tsx"),
  });
  if (navigation)
    await cp(join(templates, "navigation"), destination, {
      recursive: true,
      force: true,
      errorOnExist: false,
    });
  await rename(join(destination, "gitignore"), join(destination, ".gitignore"));
  await mkdir(join(destination, ".claude"), { recursive: true });
  await cp(join(destination, ".agents", "skills"), join(destination, ".claude", "skills"), {
    recursive: true,
  });
  const run = `${packageManager} run`;
  const isVinext = framework === "vinext";
  const bun = packageManager === "bun";
  const scripts = {
    dev: "vite dev",
    build: "vite build",
    start: "vite preview",
    deploy: `${run} build && ${isVinext ? "cf deploy --prebuilt" : "wrangler deploy"}`,
    "deploy:check": `${run} build && ${isVinext ? "cf deploy --prebuilt --dry-run" : "wrangler deploy --dry-run"}`,
    typegen: isVinext ? "vinext typegen" : "vite build",
    "cf:typegen": isVinext ? "cf workers types" : "wrangler types",
    "wrangler:whoami": "wrangler whoami",
    typecheck: `${run} typegen && ${run} typecheck:only`,
    "typecheck:only": bun ? "bun check --no-script" : "tsc --noEmit",
    ...(bun
      ? bunScripts()
      : {
          lint: "oxlint --deny-warnings",
          "lint:fix": "oxlint --fix",
          format: "oxfmt --ignore-path .gitignore --write .",
          "format:check": "oxfmt --ignore-path .gitignore --check .",
        }),
    knip: "knip --treat-config-hints-as-errors",
    doctor: "react-doctor -y . --verbose",
    "doctor:ci": "node scripts/check-doctor.mjs",
    lighthouse: "node scripts/lighthouse.mjs",
    check: `${run} typegen && ${run} lint && ${run} format:check && ${run} typecheck:only && ${run} knip`,
    "check:ci": "node scripts/quality.mjs",
    "check:code": "node scripts/quality.mjs code",
    "check:security": "node scripts/quality.mjs security",
    audit:
      packageManager === "bun"
        ? `bun audit --audit-level=high${isVinext ? " --ignore GHSA-vfj7-8cjw-p6xm" : ""}`
        : isVinext
          ? "node scripts/audit.mjs"
          : "npm audit --audit-level=high",
    ...(isVinext
      ? {
          "check:compat": "vinext check",
        }
      : {}),
  };
  const files = {
    "quality.config.json": configJson(qualityConfig(packageManager, isVinext)),
    "bunfig.toml": `[install]\nminimumReleaseAge = ${minimumReleaseAge}\nignoreScripts = true\n`,
    ...frameworkFiles(framework, name, navigation, date),
    "public/manifest.webmanifest": json({
      name,
      short_name: name.slice(0, 12),
      id: "/",
      start_url: "/",
      scope: "/",
      display: "standalone",
      background_color: "#fafafa",
      theme_color: "#fafafa",
      description: "Built for the web. Ready for the edge.",
      icons: [
        { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
        { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
        {
          src: "/icons/maskable-512.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "maskable",
        },
      ],
    }),
    "package.json": json({
      name,
      version: "0.1.0",
      private: true,
      type: "module",
      scripts,
      ...dependencies,
      overrides: {
        "@cloudflare/vite-plugin": { ws: "8.23.1" },
        "@eslint/config-array": { minimatch: "11.0.10" },
        ...(isVinext ? { "@shuding/opentype.js": { fflate: "0.7.5" } } : {}),
        eslint: { "cross-spawn": "7.1.2", minimatch: "11.0.10" },
        miniflare: { sharp: "0.35.5", ws: "8.23.1" },
        ...(isVinext ? { satori: { fflate: "0.7.5" } } : {}),
        seroval: "1.8.0",
        "solid-js": { "seroval-plugins": "1.8.0" },
        undici: "7.30.1",
        zod: "4.6.7",
      },
      engines: kit.engines,
      packageManager: packageManager === "bun" ? "bun@1.5.0" : "npm@11.19.0",
    }),
    "tsconfig.json": configJson({
      compilerOptions: {
        target: "ES2022",
        lib: ["DOM", "DOM.Iterable", "ES2022"],
        module: "ESNext",
        moduleResolution: "Bundler",
        jsx: "react-jsx",
        strict: true,
        skipLibCheck: true,
        noEmit: true,
        esModuleInterop: true,
        resolveJsonModule: true,
        types: ["vite/client", "node"],
      },
      include: [
        "src",
        "vite.config.ts",
        ...(isVinext ? ["next.config.ts", "cloudflare.config.ts", ".vinext/types/**/*.ts"] : []),
      ],
    }),
    "knip.json": configJson({
      $schema: "https://unpkg.com/knip@6/schema.json",
      entry: isVinext ? ["src/app/**/page.tsx", "src/app/**/layout.tsx"] : ["src/routes/**/*.tsx"],
      project: ["src/**/*.{ts,tsx,css}", "*config.ts"],
      ...(bun ? { typescript: true } : {}),
      ignoreDependencies: isVinext ? ["@vinext/cloudflare"] : [],
    }),
    "AGENTS.md": `# ${name}\n\nWeb app mode. Use Node.js ${kit.engines.node}. React, TypeScript, Tailwind CSS and ${framework} on Cloudflare Workers using ${packageManager}. Read package.json before running commands. Start with src/components/sample-pages.tsx and ${isVinext ? "src/app/page.tsx" : "src/routes/index.tsx"}.\n\nUse the bundled skills in .agents/skills for modern web guidance, accessibility, React composition, quality checks, Cloudflare, web performance, Lighthouse, PWA readiness, change reviews, and security audits.\n\nRun \`${run} check:ci\` before committing or opening a PR; CI runs its code and security stages independently. Run \`${run} cf:typegen\` after binding changes. ${isVinext ? "Run check:compat after framework upgrades. vinext implements the Next.js API on Vite; consult installed types and current vinext docs, and keep next/* imports." : "TanStack Start APIs change; consult installed types and current TanStack docs. routeTree.gen.ts is generated by Vite."}\n\nPreserve the shared tokens, Space Grotesk, 768px mobile navigation breakpoint, background-matched bar, and reduced-motion behavior. Navigation and theme controls stay outside the animated content. The opaque navigation background uses the page token. Verify keyboard access, modified link clicks, direct URLs and browser Back at both widths.\n\nBrowser support: Baseline widely available; newer APIs require feature detection and graceful fallback.\n\nComplete authorized work. Do not commit, push, publish, or deploy unless the user asks. Never copy credentials, account IDs, or production resource bindings from reference apps.\n`,
    "CLAUDE.md": "@AGENTS.md\n",
    "README.md": `# ${name}\n\nUse Node.js ${kit.engines.node}.\n\n${framework} on Cloudflare Workers. ${navigation ? "Page 1, Page 2, and Page 3 with desktop/mobile navigation, gradient underline, fade and swipe transitions." : "A single-page starting point with the shared fleet theme."}\n\n\`\`\`sh\n${packageManager} install\n${run} dev\n${run} check\n${run} doctor\n${run} deploy:check\n${run} deploy\n\`\`\`\n\nTailwind CSS 4, Space Grotesk, light/dark/system theme, Oxlint, Oxfmt, Knip, React Doctor, strict TypeScript, and skills, Chrome DevTools MCP, Lighthouse budgets, and PWA support are included. Versions are pinned when generated; commit the generated lockfile. Undici is overridden to 7.30.1 to patch the Cloudflare development tooling, and Zod is pinned to patched version 4.6.7 for transitive validators. All packages retain the three-day publication-age baseline. The release policy permits exact transitive Chromium BiDi and Miniflare versions required by the tested Lighthouse and Cloudflare toolchains. Remove overrides and exceptions when upstream tooling no longer needs them.${isVinext ? " Audit temporarily exempts only GHSA-vfj7-8cjw-p6xm in braces, an unpatched build-time glob dependency. This accepts its nested-pattern denial-of-service risk; avoid untrusted glob patterns. Bun uses --ignore; npm uses scripts/audit.mjs. Other high/critical findings and audit errors still fail. Remove the exception once upstream publishes a fix." : ""}\n\n${isVinext ? "cloudflare.config.ts is the deployment source of truth. cf deploy uses Cloudflare Build Output; cf and the Cloudflare Vite plugin are the only allowed direct prereleases; all prereleases still wait three days." : "wrangler.jsonc is the deployment source of truth. The Cloudflare Vite plugin runs server code in workerd."}\n\nSee [${isVinext ? "vinext" : "TanStack Start"} on Cloudflare Workers](https://developers.cloudflare.com/workers/framework-guides/web-apps/${isVinext ? "nextjs" : "tanstack-start"}/) for setup and deployment.\n\nAuthenticate with ${isVinext ? "`cf login`" : "`wrangler login`"} before deploying. Add your own [bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/) to the source configuration, then run \`${run} cf:typegen\`. Read [secrets](https://developers.cloudflare.com/workers/configuration/secrets/) on the server via \`cloudflare:workers\`; use .dev.vars locally and the platform CLI for deployed secrets.\n\nSkills live in .agents/skills and .claude/skills. Run ${run} lighthouse <production-url> for three mobile audits; add --desktop for desktop. The budget is 100/100 in Performance, Accessibility, Best Practices, and SEO. Reports are saved under lighthouse/. PWA registration is enabled on production builds; public/sw.js caches only the offline fallback and explicitly public icons. Increment its cache version after changing those assets. CLAUDE.md points to AGENTS.md. No remote account or resource is configured for you.\n`,
  };
  if (!navigation)
    files["src/components/sample-pages.tsx"] = `export function Page1() {
  return (
    <section className="main-page home-page">
      <p className="eyebrow">Your next idea starts here</p>
      <h1>${name}</h1>
      <p className="lead">Built for the web. Ready for the edge.</p>
    </section>
  );
}
`;
  else
    files["src/styles/globals.css"] =
      (await readFile(join(templates, "common/src/styles/globals.css"), "utf8")) +
      '\n@import "./navigation.css";\n@import "./transitions.css";\n';
  for (const [path, content] of Object.entries(files)) {
    await mkdir(dirname(join(destination, path)), { recursive: true });
    await writeFile(join(destination, path), content);
  }
}

async function writeGame({
  template,
  blank,
  destination,
  name,
  dependencies,
  minimumReleaseAge,
  date,
  packageManager,
}) {
  const path = (file) => join(destination, file);
  const layers = blank
    ? ["game", "game-blank", template + "-blank"]
    : ["game", "game-demo", template];
  if (template === "game-3d") layers.push("game-3d-common");
  for (const part of layers) await cp(join(templates, part), destination, { recursive: true });
  await cp(join(templates, "common/.github"), path(".github"), { recursive: true });
  await rename(path("gitignore"), path(".gitignore"));
  const renderer = template === "game-3d" ? "Three.js (WebGL 2)" : "Canvas 2D";
  for (const file of ["README.md", "AGENTS.md"]) {
    let text = await readFile(path(file), "utf8");
    if (blank && template === "game-3d" && file === "README.md")
      text += "\nFor a tilted orthographic view, see the [2.5D camera recipe](CAMERA.md).\n";
    await writeFile(
      path(file),
      text.replace(
        "<!-- game-stack -->",
        "Game mode · Node.js " +
          kit.engines.node +
          " · " +
          template +
          (blank ? " blank" : " demo") +
          " · TypeScript + Vite + " +
          renderer +
          " · Cloudflare Workers Static Assets · " +
          packageManager,
      ),
    );
  }
  for (const skill of ["modern-web-guidance", "web-perf", "cloudflare-workers"]) {
    const dir = join(".agents/skills", skill);
    await cp(join(templates, "common", dir), path(dir), { recursive: true });
  }
  await cp(path(".agents/skills"), path(".claude/skills"), { recursive: true });
  const run = packageManager + " run";
  const bun = packageManager === "bun";
  const config = { ignorePatterns: ["src/bindings/**"] };
  await writeFile(path(".oxlintrc.json"), json(config));
  await writeFile(
    path("knip.json"),
    json({
      entry: ["src/main.ts", "src/bindings/**/*.ts", "test/*.mjs"],
      project: ["src/**/*.ts", "test/*.mjs"],
      ignoreBinaries: ["spacetime"],
    }),
  );
  if (bun) {
    await writeFile(path(".oxfmtrc.json"), json(config));
  }
  const scripts = {
    dev: "vite",
    ...(bun ? bunScripts("src test") : { lint: "oxlint --deny-warnings src test" }),
    knip: "knip --treat-config-hints-as-errors",
    typecheck: bun ? "bun check --no-script" : "tsc --noEmit",
    build: run + " typecheck && vite build",
    preview: "vite preview",
    audit:
      packageManager === "bun" ? "bun audit --audit-level=high" : "npm audit --audit-level=high",
    test: bun ? "bun test ./test/" : "node --experimental-strip-types --test test/game.test.mjs",
    check:
      run +
      " lint && " +
      (bun ? "bun run format:check && " : "") +
      run +
      " knip && " +
      run +
      " test && " +
      run +
      " build",
    "check:ci": run + " check",
    "deploy:check": run + " build && wrangler deploy --dry-run",
    deploy: run + " build && wrangler deploy",
    bindings: "spacetime generate --lang typescript -p spacetimedb -o src/bindings -y",
    "db:local":
      "spacetime publish --server http://127.0.0.1:3036 -p spacetimedb " + name + "-local",
  };
  await writeFile(
    path("package.json"),
    json({
      name,
      private: true,
      type: "module",
      ...(bun ? { packageManager: "bun@1.5.0" } : {}),
      engines: kit.engines,
      scripts,
      ...dependencies,
    }),
  );
  await writeFile(
    path("bunfig.toml"),
    "[install]\nminimumReleaseAge = " + minimumReleaseAge + "\nignoreScripts = true\n",
  );
  await writeFile(
    path("wrangler.jsonc"),
    json({ name, compatibility_date: date, assets: { directory: "./dist" } }),
  );
  await writeFile(
    path(".env.example"),
    "VITE_GAME_URI=http://127.0.0.1:3036\nVITE_GAME_DB=" + name + "-local\n",
  );
}
