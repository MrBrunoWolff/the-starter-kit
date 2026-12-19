# the-starter-kit

**Start a web app, collect your first star, or race the clock.** One CLI creates six working projects across two modes. Every project uses TypeScript and Vite, runs locally, and comes ready for Cloudflare.

[![npm](https://img.shields.io/npm/v/the-starter-kit?style=flat-square)](https://www.npmjs.com/package/the-starter-kit)
[![CI](https://github.com/MrBrunoWolff/the-starter-kit/actions/workflows/ci.yml/badge.svg)](https://github.com/MrBrunoWolff/the-starter-kit/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green?style=flat-square)](LICENSE)

[Web apps](#web-app-mode) · [Games](#game-mode) · [Shared stack](#shared-stack) · [Why Cloudflare](#why-cloudflare) · [Project structure](#project-structure) · [Agents](#build-with-an-agent) · [CLI](#cli-reference)

| Pick a mode           | What you get                                                                                               | Where it runs         |
| --------------------- | ---------------------------------------------------------------------------------------------------------- | --------------------- |
| **Web app** · default | React 19, Tailwind CSS 4 and **vinext** or **TanStack Start**. Choose a single page or three linked pages. | Cloudflare Workers    |
| **Game** · 2D         | **Canvas 2D**, a star hunt and a stopwatch. No React or Three.js dependency.                               | Workers Static Assets |
| **Game** · 3D         | **Three.js** on WebGL 2, a checkpoint course and a stopwatch.                                              | Workers Static Assets |

Use **Node.js 26.12+ on 26.x** or **24.22+ on 24.x**, with npm or Bun. Both LTS lines work across all six projects. No cloud account, database or microphone is needed to try any starter locally.

## Shared stack

- **TypeScript** for application code, game rules and typed interfaces.
- **Vite** for the development server, hot updates and production builds.
- **Node.js** on either supported LTS line (24.22+ or 26.12+). Choose **npm** or **Bun** for the generated project.
- **Cloudflare Workers** for deployment. Web apps run server code. Games use Workers Static Assets.
- **Project-local agent guidance** for Codex and Claude, including web performance and Cloudflare skills.
- **The same three commands** in every starter — `dev` to run, `check` to validate and `deploy:check` to rehearse a deployment.

Everything else depends on the mode. A Canvas game skips the React stack. A web dashboard skips the game loop, 3D renderer and multiplayer SDK.

## Build with an agent

Paste the repository link and your idea into a coding agent with terminal access. Give it a goal you can try in a browser.

> Use https://github.com/MrBrunoWolff/the-starter-kit to build a mobile-friendly gig calendar. Start with a web app, add a genre filter, and show me a working local preview. Run the checks. Keep it local.

> Use https://github.com/MrBrunoWolff/the-starter-kit to make a 3D night race through glowing gates. Give me a countdown, a best time and touch controls. Play through a lap and tell me how to run it.

**For agents** — [Start here](docs/start.md) for template selection, unattended commands and verification. The [JSON catalog](docs/templates.json) lists the six recipes, their stacks, entry files and checks. The CLI can print it without creating files.

```sh
npx --yes the-starter-kit@latest --list-templates
```

Each generated project includes its own `AGENTS.md`, `CLAUDE.md` and skills in `.agents/skills` and `.claude/skills`. Web apps include React, accessibility, PWA and quality guidance. Games include the [web-game skill](templates/game/.agents/skills/web-game/SKILL.md) for controls, rendering, timing and voice.

## Web app mode

**Stack** · React 19 / TypeScript / Tailwind CSS 4 / Vite / vinext or TanStack Start / Cloudflare Workers

Choose this mode for a portfolio, dashboard, storefront or full-stack product. Start with one page or keep the three-page example to see how routing, transitions and theme persistence work together.

```sh
npx the-starter-kit@latest my-app
cd my-app
npm run dev
```

Choose npm at the prompt for the commands above. For Bun, start with `bunx the-starter-kit@latest my-app` and use `bun run dev`. The wizard asks for a framework, sample navigation and package manager. The default is vinext with navigation.

![The generated dark web app with three-page navigation, theme control and two sample cards](https://raw.githubusercontent.com/MrBrunoWolff/the-starter-kit/main/previews/web.png)

**Choose your router.** Both frameworks share a responsive layout, local Space Grotesk fonts, light, dark and system themes, and a PWA manifest with an offline fallback. Navigation adds keyboard-accessible links, page transitions and mobile swipe gestures.

| Framework      | Start here             | First change                                                               |
| -------------- | ---------------------- | -------------------------------------------------------------------------- |
| vinext         | `src/app/page.tsx`     | Use the Next.js App Router conventions and edit the shared page component. |
| TanStack Start | `src/routes/index.tsx` | Add a file route and let Vite regenerate the route tree.                   |

For either framework, replace the sample content in `src/components/sample-pages.tsx` and edit the theme in `src/styles/globals.css`. Use `--no-navigation` for a single landing page.

```sh
npx --yes the-starter-kit@latest studio --yes --framework vinext --no-navigation --package-manager npm
npx --yes the-starter-kit@latest gig-guide --yes --framework tanstack-start --navigation --package-manager npm
```

## Game mode

**Stack** · TypeScript / Vite / Canvas 2D or Three.js / Workers Static Assets / optional SpacetimeDB and WebRTC

Start with one of two playable versions of **Glow Run**. Use WASD, arrows, or hold and drag on the arena. The clock starts on your first move. Hit the gold targets in order, then restart to beat your time.

| Canvas 2D · Star hunt                                                                                                                        | Three.js · Checkpoint race                                                                                                                                 |
| -------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ![Blue runner chasing a gold star on a dotted arena](https://raw.githubusercontent.com/MrBrunoWolff/the-starter-kit/main/previews/stars.png) | ![Blue runner racing toward a gold checkpoint on a curved course](https://raw.githubusercontent.com/MrBrunoWolff/the-starter-kit/main/previews/course.png) |
| Five pickups. Change the star positions or add a combo bonus.                                                                                | Six gates. Reshape the course or add a chase camera.                                                                                                       |

```sh
npx --yes the-starter-kit@latest star-run --yes --template game-2d --package-manager npm
cd star-run
npm run dev
```

```sh
npx --yes the-starter-kit@latest night-race --yes --template game-3d --package-manager npm
cd night-race
npm run dev
```

Both games separate the simulation from drawing. Change speed or collision distance in `src/game.ts`, move the targets in `src/render.ts`, then test the rule in `test/game.test.mjs`. Input and the fixed 60 Hz simulation loop live in `src/main.ts`. The 3D version needs WebGL 2.

## Why Cloudflare

A dashboard needs a place to run request handlers. A browser game usually needs a fast way to deliver HTML, JavaScript and assets. Workers covers both with the same account and a common deployment workflow. That lets you move between a React app and a game without learning a second hosting setup.

The kit includes the runtime configuration and a dry run so you can inspect what would ship before publishing. Generation creates files locally. It never provisions resources or deploys. The trade-off is that Worker bindings and server entry points are platform-specific. Moving a full-stack app elsewhere means adapting those pieces. A static game is portable as a folder.

| Project        | Configuration          | What ships                                                                         |
| -------------- | ---------------------- | ---------------------------------------------------------------------------------- |
| vinext         | `cloudflare.config.ts` | Worker and assets via Cloudflare Build Output                                      |
| TanStack Start | `wrangler.jsonc`       | Worker and assets via the Cloudflare Vite plugin                                   |
| Either game    | `wrangler.jsonc`       | Static `dist/` files via Wrangler. You can also serve them on another static host. |

### What runs outside Cloudflare

**Games start solo.** The optional [multiplayer walkthrough](templates/game/README.md#optional-multiplayer) sets up a separate SpacetimeDB server, generated TypeScript bindings and one room for up to eight players. Open two tabs to see the other runner. Scores stay local.

**Voice is opt-in.** WebRTC carries audio between participants. SpacetimeDB handles signaling. Distance changes playback volume, so anyone connected to voice can still receive the audio. Test on localhost or HTTPS. Some networks require a TURN relay. Hosting the game alone does not run the database or a relay.

## Project structure

The CLI writes one project. Open that directory in your editor. Both modes put commands in `package.json`, setup instructions in `README.md` and agent guidance in `AGENTS.md` and `CLAUDE.md`.

### Web app

```text
my-app/
├── src/
│   ├── app/                vinext pages and layouts
│   ├── routes/             TanStack Start routes (instead of app/)
│   ├── components/         Sample pages, theme and optional navigation
│   └── styles/             Global styles and theme tokens
├── public/                 PWA assets, offline page and demo privacy notice
├── vite.config.ts          Framework and Cloudflare integration
└── cloudflare.config.ts    vinext uses this file, TanStack uses wrangler.jsonc
```

### Game

```text
my-game/
├── index.html              Canvas, timer and controls
├── src/
│   ├── main.ts             Input, pause, restart and simulation clock
│   ├── game.ts             Movement, bounds, pickups and timing
│   ├── render.ts           Canvas 2D or Three.js scene and route
│   ├── room.ts             Optional presence and WebRTC audio
│   └── bindings/           Generated SpacetimeDB client
├── spacetimedb/src/        Optional server module with its own dependencies
├── test/game.test.mjs      Simulation tests
├── .env.example            Local multiplayer settings
└── wrangler.jsonc          Serves the built dist/ directory
```

### Inside the generator

Contributing to the kit itself? `bin/` handles flags and prompts. `lib/` resolves dependencies and assembles the project. Web apps use `templates/common` plus optional `templates/navigation`. Games use `templates/game` plus exactly one renderer from `templates/game-2d` or `templates/game-3d`.

## Check your project

Run these inside the generated folder. Bun users can substitute `bun run` for `npm run`.

| Command                | Web app                                                              | Game                                       |
| ---------------------- | -------------------------------------------------------------------- | ------------------------------------------ |
| `npm run dev`          | Start the app                                                        | Start the arena                            |
| `npm run check`        | Generate types, lint, format-check, type-check and check unused code | Run simulation tests, type-check and build |
| `npm run deploy:check` | Build and dry-run the Worker                                         | Build and dry-run the static assets        |
| `npm run deploy`       | Publish to Cloudflare                                                | Publish the game frontend to Cloudflare    |

Before deploying, verify the target name, bindings and credentials. Keep secrets out of client code. Web apps include a sample `/privacy/` page in `public/privacy/index.html`. Replace the operator, contact, providers, retention and data flows for your app. Games with voice need their own disclosures and moderation plan.

## CLI reference

```text
the-starter-kit [directory] [options]
```

| Option                               | Behavior                                                                                             |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| `--framework vinext\|tanstack-start` | Web mode. Select the router and runtime integration.                                                 |
| `--navigation` / `--no-navigation`   | Web mode. Choose three linked pages or one page.                                                     |
| `--template game-2d\|game-3d`        | Game mode. Omit framework and navigation flags.                                                      |
| `--package-manager npm\|bun`         | Prefer Bun when available unless specified.                                                          |
| `--yes` / `-y`                       | Accept missing defaults without prompts. The first `--yes` after `npx` approves downloading the CLI. |
| `--no-install`                       | Generate files only. Install dependencies inside the project later.                                  |
| `--offline`                          | Use the tested version snapshot. Downloads can still occur during installation.                      |
| `--release-age seconds`              | Set a minimum package age of at least 259200 seconds (three days).                                   |
| `--list-templates`                   | Return JSON and exit.                                                                                |
| `--help`                             | Print usage and exit.                                                                                |

Choose a new or empty folder with a lowercase name of 1–63 letters, digits or hyphens, starting with a letter or digit. The CLI refuses non-empty folders. If Bun's release-age policy blocks a new CLI version, wait three days or use npm.

## Working on the generator

Clone the repository and run `bun install --frozen-lockfile`. Try a local change with `node bin/the-starter-kit.mjs my-game --template game-2d --yes`. Run `npm run check` for fast checks and `npm run check:ci` before each commit or push. Full CI builds and audits all six setups, exercises the web apps in Chromium and checks the npm package.

[Maintenance and releases](docs/maintenance.md) · [Skill ownership](docs/skills.md) · [Validation notes](docs/validation.md) · [MIT license](LICENSE)
