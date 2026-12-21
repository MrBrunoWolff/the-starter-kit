# Starter kit maintenance

[Project overview](../README.md)

## Included in every app

- React, strict TypeScript, Tailwind CSS, local Space Grotesk fonts, light/dark/system themes.
- Cloudflare Vite integration, runtime configuration, type generation, deployment and dry-run scripts.
- Type checking, linting, formatting, Knip, React Doctor, dependency auditing, and GitHub Actions checks.
- Modern web guidance, accessibility/design guidance, React composition, Cloudflare, quality, web performance, Lighthouse, and PWA skills for Codex and Claude.
- Chrome DevTools MCP configuration for Codex, Claude, and VS Code. Restart your agent and verify the connection after generation; configuration alone does not connect this running session.
- PWA manifest, ordinary and maskable icons, Apple touch icon, production-only service worker, and an offline page. The worker caches only public fallback assets, never API responses or page HTML.
- Three-run mobile and desktop Lighthouse scripts enforcing 100 in Performance, Accessibility, Best Practices, and SEO. Reports remain local under `lighthouse/`.

No Cloudflare account, secrets, resource bindings, deployment, or npm publication is performed by generation. Add your bindings to `cloudflare.config.ts` (vinext) or `wrangler.jsonc` (TanStack), authenticate with the appropriate CLI, and run `deploy:check` before deploying.

Use Bun 1.5 or newer for kit maintenance. Keep the generator and its CLI tests runnable under Node.
Bun projects use the built-in type checker, type-aware linter and formatter. Preserve the
Oxlint and Oxfmt configuration files because they select compatible rule and formatting defaults.
The explicit `--no-script` flag keeps the native commands separate from package scripts.
The npm path retains TypeScript, Oxlint and Oxfmt for web projects and TypeScript for games.
Bun game projects use `bun test` and npm game projects use the Node test runner.

## Dependency policy

Generation resolves stable npm versions published at least three days ago and pins exact versions, including framework packages. Direct prerelease tags outside cf and @cloudflare/vite-plugin, missing publication dates, and `--release-age` values below 259200 seconds are rejected. The release-policy check also permits the exact transitive `chromium-bidi@157.0.8090-0` pinned by Lighthouse's Puppeteer dependency; it retains the full three-day minimum. The tested Cloudflare toolchain also requires miniflare@5.20261103.0-beta, 5.20261104.0-beta and 5.20261110.0-beta; these exact transitive versions are allowed with the same age gate. Other Chromium BiDi and Miniflare prereleases remain blocked. Remove this exception when upstream no longer needs it. Live resolution uses stable cf and Cloudflare Vite plugin releases for vinext and the stable v1 plugin line with Wrangler for TanStack Start. The tested vinext snapshot retains its aged prerelease pins. `--offline` uses the bundled, build-tested snapshot. `--no-install` writes without installing. Existing non-empty folders are refused. The Cloudflare tooling retains the patched Undici 7.30.1 override without any package-age exception; remove it when upstream dependencies no longer need it.

vinext apps temporarily exempt only [GHSA-vfj7-8cjw-p6xm](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm): its build-time glob dependency includes braces, which has no published patch. This accepts the nested-pattern denial-of-service risk in tooling; avoid processing untrusted glob patterns. Bun uses its advisory-ID ignore flag; npm uses `scripts/audit.mjs` to filter that exact advisory. All other high/critical advisories and audit errors still fail. Remove the exception when upstream publishes a fix.

Generated apps also scope Sharp 0.35.5 to Miniflare, pin Seroval 1.8.0, and scope Seroval Plugins 1.8.0 to Solid. These patched releases satisfy the three-day age guard and replace vulnerable upstream pins. The overrides use npm-compatible forms so both package managers honor them; remove each override when upstream requests a patched version.

Generated apps pin minimatch 11.0.10 for ESLint and its config-array package, cross-spawn 7.1.2 for ESLint, and ws 8.23.1 for Cloudflare Vite and Miniflare. Validate both generated frameworks and package managers when changing these overrides. Remove each override when the corresponding upstream dependency selects a patched release.

Generated vinext apps scope fflate 0.7.5 to Satori and its OpenType dependency for [GHSA-px8p-9vwx-vf98](https://github.com/advisories/GHSA-px8p-9vwx-vf98). The kit itself scopes fast-uri 3.1.9 to AJV for the Lighthouse dependency tree. Remove these overrides when upstream selects patched versions.

## Maintainer checks

```sh
bun install
npm run check:ci
```

Run `npm run check:ci` before every commit or push. GitHub Actions uses this exact command too; `bun run check:ci` remains supported. The gate runs: code checks, Chromium installation (including system dependencies in CI), all eight offline smoke fixtures, production browser checks, the package dry run, and a separate dependency audit of the kit and all eight generated fixtures. Code and security run independently and report both results. The code stage passes fresh fixture paths to the browser suite. `bun run check` remains the faster code-only check and is not sufficient before pushing. Browser checks always start fresh production previews, even locally; stale fixtures or an existing server cannot satisfy this gate. Failed browser runs retain screenshots and traces in the CI browser-results artifact. The gate removes its temporary smoke builds on success and failure; set `STARTER_KEEP_FIXTURES=1` to retain them for debugging.

Standalone `npm run test:smoke` removes its temporary builds on success, failure or interruption. For a manual browser run, use `STARTER_KEEP_FIXTURES=1 npm run test:smoke` and remove the printed directory after debugging. Use `npm run check:fixtures` to build, test in Chromium and clean up automatically. Browser checks use the fresh temporary production builds on ports 4411/4412. Set `STARTER_SMOKE_FIXTURES` to the directory printed by the smoke suite; individual fixture paths can also be selected with `STARTER_VINEXT_FIXTURE` and `STARTER_TANSTACK_FIXTURE`. They verify navigation, themes, reduced motion, modified clicks, offline fallback, and identical screenshots across frameworks at mobile/desktop widths and both themes.

Lighthouse measures production previews or deployed URLs. Vite/workerd preview responses are uncompressed, unlike Cloudflare's production edge. `scripts/compressed-preview.mjs` provides an explicitly labeled local gzip simulation for comparison; it does not prove deployed performance. See [validation notes](../docs/validation.md) for recorded measurements and their limits. Do not change throttling, suppress audits, or call a simulation a deployed result to satisfy the score budget.

## Generated project CI

All web and game templates include two GitHub Actions workflows. Both run only on pull requests.
Quality checks dependency releases, runs the project checks and audits dependencies.
Workflow security scans the Actions configuration with Zizmor. Commit the generated lockfile
so the selected package manager can reproduce the install. For direct pushes, run the checks
locally first. Generated projects have no scheduled, manual or push triggers.

## Releases

`.github/workflows/ci.yml` runs the maintainer checks, the four web app and four game smoke fixtures, production browser checks, and a package dry run on pull requests and pushes to `main`. After those pass on `main`, it publishes the version in `package.json` if that version is not already on npm. Bump the version before pushing a release; an unchanged version skips publication. You can also rerun CI from GitHub Actions or with `gh workflow run ci.yml --ref main`.

Publishing uses npm trusted publishing (OIDC), with no `NPM_TOKEN` or `NODE_AUTH_TOKEN` secret. In the npm package settings, configure a GitHub Actions trusted publisher with owner `MrBrunoWolff`, repository `the-starter-kit`, workflow filename `ci.yml`, and no environment name. Enable the allowed action for direct `npm publish`. See the [npm trusted publishing guide](https://docs.npmjs.com/trusted-publishers/). The package must exist before configuring its trusted publisher; this package has already been published.

For a manual release, run the maintainer checks, inspect `npm pack --dry-run`, authenticate with npm, then run `npm publish --access public`.

Generated Workers use the compatibility date validated with the dependency snapshot
in `lib/dependencies.mjs`, rather than the current calendar date. This keeps local
production previews compatible with the age-guarded workerd binary. Update the
date together with a validated runtime snapshot; scaffold callers can explicitly
select another date when their runtime supports it.
