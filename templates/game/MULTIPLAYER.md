# Optional multiplayer

Install the SpacetimeDB CLI separately. The included TypeScript server and generated bindings were tested with CLI 2.7.0-hotfix2. Keep server dependencies separate from the browser SDK.

In one terminal start a local server on loopback.

```sh
spacetime start --listen-addr 127.0.0.1:3036
```

In another terminal at the game root run the following. The publish script targets your local instance. Check the database name before updating an existing module.

```sh
cd spacetimedb
npm install
cd ..
npm run db:local
cp .env.example .env.development.local
npm run dev
```

After a schema change run `npm run bindings`, republish locally and rebuild. Open two tabs. Each connection gets a fresh anonymous identity. Look for two players online. The demo draws a pink remote runner. Blank projects expose remote positions without drawing them. Reload to reconnect. Remove the two environment variables and restart Vite to return to solo mode.

One database hosts one public room for up to eight players. Positions and mic status are public. Clients send poses every 80 ms. The server bounds coordinates, limits update frequency and sweeps stale rows. Scores stay local. For a competitive game validate movement and checkpoints on the server.

## Voice and privacy

Use localhost or HTTPS. Enable the mic in both tabs and use headphones. Verify one connected call each, quieter playback as players separate once movement is implemented and zero calls after Stop mic. Denying access leaves play available. In the demo, Pause freezes movement only. Stop mic before leaving a conversation.

WebRTC sends audio directly to all other voice participants. Distance changes playback volume only. Peers may learn network addresses. Google STUN assists discovery. The private signaling table exposes a recipient-filtered inbox and expires messages after roughly 20–25 seconds. No audio is stored by this module. Some networks need a TURN relay such as [Cloudflare Realtime TURN](https://developers.cloudflare.com/realtime/turn/). Provide temporary credentials from an authenticated backend. Never put secrets in VITE variables. Before public use add appropriate access controls, moderation, privacy disclosures and relay capacity.

## Hosting

This is a [Cloudflare Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/) deployment. Static files are in `dist/` after `npm run build`. Review the Worker name in [`wrangler.jsonc`](https://developers.cloudflare.com/workers/wrangler/configuration/), then use `npm run deploy:check` for a dry run. Run `npm run deploy` only when ready. If you add an API, [route its requests to a Worker script](https://developers.cloudflare.com/workers/static-assets/routing/worker-script/) and store credentials in [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/). Hosting the frontend does not publish a database. For shared online play provision your own server, set the public HTTPS URI and database name before building, and test from two different networks. Keep local settings out of production builds.
