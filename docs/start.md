# Build a project from a link

Use this guide when a user shares the starter and asks for a project. For changes to the CLI itself, read the repository [AGENTS.md](../AGENTS.md).

## Choose a starting point

Read the user's goal first. If a bare link is the only context, ask what they want to build. If the goal is clear, pick the simplest matching project and state your choice. Preserve any framework, package manager or hosting preference.

- Site, dashboard, directory or form — use web mode. Choose vinext by default or TanStack Start for its file router. Include navigation for multiple pages.
- Sprites, puzzles or a flat playing field — use game-2d.
- For 2D gameplay with lit 3D scenery, use game-3d with --blank and follow CAMERA.md for an orthographic view.
- A world with depth, lighting or a moving camera — use game-3d. Check WebGL 2 on the target device.

For a new game with its own rules, append `--blank` to either game recipe. Keep the demo when the user wants a playable example. Blank projects retain the optional server and voice setup in MULTIPLAYER.md.

Use Node.js 24.22+ (24.x) or 26.12+ (26.x). Discover exact options without writing files.

```sh
npx --yes the-starter-kit@latest --list-templates
```

The same [catalog is available as JSON](templates.json). Each recipe includes `args`, files to `edit` and package scripts to `verify`. Append one recipe's arguments to the CLI. The first command below is a complete example for a web app.

```sh
npx --yes the-starter-kit@latest gig-guide --yes --package-manager npm --framework vinext --navigation
cd gig-guide
npm run dev
```

For a 3D game, replace the framework and navigation arguments with `--template game-3d`. Use `--offline --no-install` to write a project from the tested snapshot without fetching project dependencies. The CLI itself must already be available or downloadable.

## Work in the generated project

1. Inspect the destination. Preserve existing work. Use a new empty directory or a separate temporary scaffold for a project that already has files. Avoid nesting the generator repository in the user's project.
2. Read the generated `AGENTS.md`, `README.md` and `package.json`. Use the relevant bundled skills. Follow the user's package manager and keep the generated lockfile.
3. Build a feature the user can try. For web apps replace sample content, check keyboard navigation, mobile layout, theme and direct links. For games implement a goal, a finish or failure condition and restart. Test keyboard and touch. Keep network services optional unless requested.
4. Run `npm run check` and `npm run deploy:check` or their Bun equivalents. Verify the requested behavior in a browser. If multiplayer is requested, follow the generated game README and test two independent sessions. Never enable a real microphone on someone's behalf.
5. Return the local URL or run command, the files changed, checks performed and any limitations. Publish, provision resources or deploy only with authorization. Cloudflare is the default target. A game database is a separate service.
