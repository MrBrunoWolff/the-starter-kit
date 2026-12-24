# Blank game

<!-- game-stack -->

Run `npm install` if you skipped installation, then `npm run dev`. Bun users can substitute `bun` for `npm`. A dark, empty canvas means the renderer is ready. There is no demo, player controller, level, score or default input scheme.

## First playable change

1. Add state to `createGame` and logic to `update` in `src/game.ts`. The fixed tick receives seconds. Test a rule in `test/game.test.mjs`.
2. Add your first shape or mesh in `src/render.ts`. In 2D the context uses backing-store pixels. In 3D the default perspective camera looks down the negative Z axis from (0, 0, 5). Replace it freely.
3. Wire controls in `src/main.ts`. The loop handles resizing and pixel density. Clear held input on blur and cancellation.
4. Run `npm run check` (lint, Knip, tests and a typed build), then `npm run preview`. Check resizing and background return. Commit the lockfile.

## Multiplayer coordinates

The optional room uses `game.position` and `game.others`. Mutate the existing position object so the connection sees updates. The server accepts coordinates inside a radius of ten units. For a larger world scale coordinates consistently for presence and voice, or adjust server validation and audio falloff together. For a 3D game you can project X and Z onto the two shared axes. Full XYZ replication requires a schema change and new bindings.

## Optional multiplayer and voice

See [MULTIPLAYER.md](MULTIPLAYER.md) for the local SpacetimeDB server, two-tab voice test, privacy limits and Cloudflare deployment.
