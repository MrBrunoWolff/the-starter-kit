# the-starter-kit

Create a React app with vinext or TanStack Start, or start a standalone browser game with Canvas or Three.js.

[![npm](https://img.shields.io/npm/v/the-starter-kit?style=flat-square)](https://www.npmjs.com/package/the-starter-kit)
[![License: MIT](https://img.shields.io/badge/license-MIT-green?style=flat-square)](LICENSE)

## Quick start

Use Node.js 22.19 or later. The generated app can use Bun or npm.

```sh
npx the-starter-kit my-app
# Or with Bun:
bunx the-starter-kit my-app
```

Choose the framework, sample navigation and package manager at the prompt, then follow the printed commands to start the app. For an unattended setup:

```sh
npx the-starter-kit my-app --framework tanstack-start --navigation --package-manager npm
bunx the-starter-kit my-app --framework vinext --no-navigation
```

The CLI refuses existing non-empty folders. `--no-install` skips dependency installation; `--offline` uses the bundled dependency snapshot. If Bun’s minimum release age blocks a new CLI release, wait three days or use npm.

## Game templates

From this checkout, try either template with Node 22.19 or later.

```sh
node bin/the-starter-kit.mjs star-run --template game-2d
node bin/the-starter-kit.mjs checkpoint --template game-3d
```

With version 0.2.0 or newer, use `npx the-starter-kit star-run --template game-2d` or `bunx the-starter-kit checkpoint --template game-3d`. Omit framework and navigation flags. The existing web app prompts and defaults stay the same.

Both templates include a playable timed challenge, touch and keyboard controls, a fixed simulation step, tests and Cloudflare static asset hosting. The [game guide](templates/game/README.md) covers customization, local SpacetimeDB, opt-in WebRTC voice and deployment. No microphone or server is needed for solo play. The 2D project omits Three.js.

## Web app features

- React, TypeScript, Tailwind CSS and local Space Grotesk fonts.
- Responsive navigation and light, dark and system themes.
- Worker configuration, type generation and deployment scripts.
- PWA assets, a production service worker and an offline page.
- Linting, formatting, unused-code checks, tests and browser validation.
- Agent guidance for web development, Cloudflare, accessibility and performance.

Generation does not provision Cloudflare resources or deploy an app. Configure the generated app’s bindings and credentials before deployment.

## Scripts

For development, clone the repository and run `bun install --frozen-lockfile`. These commands run from the kit checkout:

| Command              | Description                                             |
| -------------------- | ------------------------------------------------------- |
| `npm run check`      | Run the fast code and unit-test checks                  |
| `npm run test`       | Run CLI unit tests                                      |
| `npm run test:smoke` | Build web app and game fixtures                         |
| `npm run test:e2e`   | Run browser checks against prepared fixtures            |
| `npm run check:ci`   | Run the complete validation contract and package checks |

## Development

See the [maintenance guide](docs/maintenance.md) for dependency policies, fresh-fixture validation and releases, and [validation notes](docs/validation.md) for recorded browser/performance checks. Run `npm run check:ci` before every commit or push. It validates the four web app combinations and both game templates; the fast check does not replace it.

Skill publishers, local ownership and offline mirror commands are documented in
[skill ownership](docs/skills.md).

## License

MIT — see [LICENSE](LICENSE).

## Privacy notice in generated apps

Generated apps include a standalone `/privacy/` demo notice, served from
`public/privacy/index.html`, without adding a footer or navigation item. It
describes the default demo and identifies Wolff Solutions as the kit developer.
Before publishing a derived app, replace that notice with the actual operator,
contact address, data flows, providers and retention practices. Add its canonical
URL to your sitemap once the deployment origin is known; do not copy a sibling
app’s domain or assume Wolff Solutions operates a third-party deployment.
