# Hosting Skygaze

Run the [local checks](../CONTRIBUTING.md) before deploying. Local development uses your own browser and local Cloudflare emulation. You can test it without a hosting account or relay keys.

## Use your own infrastructure

The hosted app uses Netlify for the website and a Cloudflare Worker for pairing. You can also serve the website and signaling from one Worker. Each origin has separate pairings. Use HTTPS for phone camera access.

1. Give the Worker your own name in `wrangler.jsonc`. Create a D1 database with `npx wrangler d1 create skygaze-counts`. Set the `COUNTS` binding to the database ID Cloudflare returns. Keep the `PAIRS` Durable Object binding and its migration.
2. Set the signaling hostname and trusted origins in `src/hosts.js`. For a single Worker, leave the list of extra origins empty. The client uses its current host by default. Update `connect-src` in `public/_headers` to allow your secure WebSocket endpoint.
3. Replace the production origin in `src/worker.js` and review the canonical-host redirects in `src/app.js` and `public/_redirects`. Update the page metadata, sitemap, GitHub link, branding and privacy information for your site. The Worker build redirects the contact page in `scripts/worker-assets.mjs`. Point it to your own contact page.
4. Check your Cloudflare account, Worker name and database ID. Apply the schema to your database with `npx wrangler d1 execute skygaze-counts --remote --file=schema.sql`. Run `npm run deploy` to build and deploy your Worker. The Worker copy has indexing disabled.
5. For a separate Netlify frontend, create your own site, enable form detection and link that site in your checkout. Add your stable preview origin to `src/hosts.js` before building both services. Run `npm run build` and `netlify deploy --dir public --no-build --alias preview`. Verify both browsers before replacing `--alias preview` with `--prod`.

Avoid testing against the hosted service. Set the browser test URL to your local server or a preview you control.

## Relay and counters

- Connection setup allows 60 upgrades per minute per network address per Cloudflare location, ten open sockets per room, 300 signaling messages and 20 offers per minute per authenticated connection. Ping responses are automatic. The relay and counters only operate within a paired session.
- Run `npm run stats` to see the latest 30 production rows in UTC. The columns are negotiation attempts, streams that displayed their first frame, confirmed relayed streams, and reserved relay grants. These count calls, including reconnects and camera changes. They do not measure unique people. Preview traffic uses a separate row. A direct attempt and its TURN fallback count together. Tests against production contribute to the totals.
- To enable fallback, create a dedicated Cloudflare Realtime TURN key and use `npx wrangler secret put TURN_KEY_ID` and `npx wrangler secret put TURN_KEY_API_TOKEN`. Use the key ID and corresponding secret, never a general API token. Do not commit secrets. Without both secrets, streaming is direct only.
- After five seconds without a connection the phone can request a one-hour relay credential. Requests require an active paired offer and an online peer. There is a 30-second cooldown per phone connection. The daily grant ceiling defaults to 24 in production and four across preview origins. A failed request can consume a reservation. Set `RELAY_DAILY_LIMIT` to zero and deploy to suspend production grants. Existing credentials may continue to work. The limit does not cap billable bytes. Monitor usage in Cloudflare Realtime.

To test a configured relay, run `node smoke.mjs https://your-preview.example --relay` with your own URL. This forces the two test browsers to use a relay, verifies media and a message, and consumes a grant.
