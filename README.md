# Skygaze

[Open Skygaze](https://skygaze.co/).
The shortcut [ok.new](https://ok.new/) redirects to Skygaze. Existing users need to scan once on the new domain. Add a new Home Screen shortcut from the paired browser to launch Skygaze directly.

1. Open [skygaze.co](https://skygaze.co/) on your computer and phone. Tap **Scan QR code** on your phone and allow camera access.
2. Point your phone at the computer’s code. Streaming starts automatically after pairing. Keep the phone page in the foreground. If you use the phone’s separate camera app, open the link and tap **Start camera**.
3. Next time, open the site in the same browsers on both devices. Either can open first. Camera permission may be requested again.

On the desktop **Phone paired** and **Camera stopped** screens, turn on **Keep awake** at the bottom right to keep the screen on while the tab is visible. It starts off and the browser remembers your choice for this pairing. Power settings can override it.

Streams start muted. Tap **Unmute** on the live phone screen to share the microphone. If prompted, click **Play sound** on the computer. **Mute** on the phone releases the mic. The computer’s speaker control changes playback on that screen only.

While paired, type up to 240 characters in **Message phone**. Press **Shift+Enter** for a new line. Press **Enter** or click **Send** during a stream. Unsent drafts stay in the computer tab across stops, reconnects and refreshes. Sending or unpairing clears the draft. Drafts never send automatically.

The last message progresses from **Sent** when submitted to the connection, to **Delivered** when displayed on the phone, to **Read aloud** when the phone reports finished playback. Playback cannot confirm whether someone heard it. A muted, interrupted or blocked message stays at **Delivered**.

The latest message stays on the phone until replaced, dismissed, or disconnected. The first message starts speech and reveals **Read aloud** for the rest of the stream. Tap it to mute or resume reading. If the browser blocks automatic playback, tap **Read aloud** to hear the message. The replay arrow repeats the current message. This works with the microphone off.

Click **Freeze** on the computer to inspect a frame at the received video resolution. Zoom with the buttons or mouse wheel, drag to pan, and click the zoom value to reset. **Resume** or **Escape** returns to live video. The camera, sound and messaging continue while frozen. The frame stays in memory until you resume or disconnect.

Desktop **Help** opens the **Users** guide. Select **Agents** for instructions on pairing, checking audio, messaging, inspecting frames and reconnecting. Help stays available during a stream and while frozen. **Escape** closes Help without resuming the video.

**Stop** ends video and audio, preserves pairing and keeps the camera off across reloads. Tap **Start camera** on the phone to resume. **Paired → Unpair devices** revokes access. If you clear one browser’s site data, unpair on the other device before pairing again.

On iPhone, open the paired site in Safari, tap **Share** and choose **Add to Home Screen**. Tap the new icon to reconnect. Older icons do not receive new cookies, so add the site again from the paired browser if needed. If you add the app before pairing, scan once inside the app.

## How it works

The page uses WebRTC for one-way video and optional audio. There is no recording. Internet access is needed to load the site and connect through the Cloudflare Worker. A Durable Object exchanges setup messages between two authenticated WebSockets. WebRTC tries a direct connection first. When configured, Cloudflare TURN can relay encrypted packets for a pair that has trouble connecting. On networks that block direct connections, the same Wi-Fi may help.

Text, delivery confirmations and voice clips use the paired WebRTC connection. The app keeps no message history. When the phone requests speech, the computer runs [Piper Amy](https://huggingface.co/rhasspy/piper-voices/tree/97f2183611472245675bc257b5849a85ad0e853e/en/en_US/amy/low) (`en_US-amy-low`, 16 kHz) in a browser worker. The first download is about 77 MB before compression. The browser caches the weights when possible. Synthesis stays on the computer and only the latest clip is held in memory for replay until replaced or disconnected. The phone uses its local Pico voice if Amy is unavailable or takes too long.

`npm run build` downloads pinned, checksum-verified files into `output/voice` on the first build. The site serves the model in four parts in `public/amy-v1`, along with its configuration, model card, [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) and [phonemizer](https://github.com/xenova/phonemizer.js). Change the asset directory and cache name together when changing these files. The short “Read aloud is on” confirmation is pre-generated with the same voice in `public/amy-on.wav`.

The QR invitation stays in the URL fragment, expires after five minutes, and can be claimed only once. Both browsers keep random keys in local storage. The server uses a fingerprint of the screen key as the room name and stores a fingerprint of the phone key until revocation. Use regular browser windows on trusted devices.

iOS 17.2 and later can copy cookies into a newly installed web app. The paired iPhone browser receives a one-use ticket with a seven-day lifetime. Only its fingerprint and expiration are stored on the server. The app exchanges the ticket for authorization of a new phone key, then removes its copy of the cookie. The original browser and one installed app can take turns sending video. Unpairing revokes both keys and any outstanding ticket.

## Local checks

- Install dependencies with `npm ci` and browsers with `npx playwright install chromium webkit` if needed.
- Initialize local counters with `npx wrangler d1 execute skygaze-counts --local --file=schema.sql`.
- Run `npm run dev -- --port 8794`, then `node smoke.mjs` in a separate terminal.
- Run `node smoke.mjs http://localhost:8794 --webkit` for a WebKit sender with generated video and audio. The default sender uses Chromium’s simulated camera and microphone. Both tests read the QR code, check incoming frames and sound, and exercise microphone permission, mute, and stop.
- To test a deployment, replace the local URL with the live URL. Use `--soak` to hold the first connection for ten extra seconds.

## Public service settings

- [Privacy and contact](https://skygaze.co/privacy) is linked from Help and the desktop pairing page. The contact form uses Netlify Forms and a honeypot. Turn on form detection in Netlify before deploying. The HTML uses a canonical URL for the public site.
- Connection setup allows 60 upgrades per minute per network address per Cloudflare location, ten open sockets per room, 300 signaling messages and 20 offers per minute per authenticated connection. Ping responses are automatic. The relay and counters only operate within a paired session.
- For a separate deployment, change the Worker name, trusted web origins, canonical site URLs, redirects and signaling host in the client and security headers. Create a D1 database and use its ID in `wrangler.jsonc`. Apply `npx wrangler d1 execute skygaze-counts --remote --file=schema.sql` before deploying the Worker. The Worker serves its own copy of the app with indexing disabled.
- Run `npm run stats` to see the latest 30 production rows in UTC. The columns are negotiation attempts, streams that displayed their first frame, confirmed relayed streams, and reserved relay grants. These count calls, including reconnects and camera changes. They do not measure unique people. Preview traffic uses a separate row. A direct attempt and its TURN fallback count together. Tests against production contribute to the totals.
- To enable fallback, create a dedicated Cloudflare Realtime TURN key and use `npx wrangler secret put TURN_KEY_ID` and `npx wrangler secret put TURN_KEY_API_TOKEN`. Use the key ID and corresponding secret, never a general API token. Do not commit secrets. Without both secrets, streaming is direct only.
- After five seconds without a connection the phone can request a one-hour relay credential. Requests require an active paired offer and an online peer. There is a 30-second cooldown per phone connection. The daily grant ceiling defaults to 24 in production and four across preview origins. A failed request can consume a reservation. Set `RELAY_DAILY_LIMIT` to zero and deploy to suspend production grants. Existing credentials may continue to work. The limit does not cap billable bytes. Monitor usage in Cloudflare Realtime.
- Exercise fallback with `node smoke.mjs https://skygaze.co --relay` only when enabled. The test forces relay-only ICE in two test browsers, checks the selected candidate and verifies media and a message. It consumes one grant. No public switch bypasses the direct attempt.

## Hosting

Netlify serves the static files for `skygaze.co` and redirects the old `ok.new` addresses. The [Cloudflare Worker](https://pocketview-cam.jonslimak.workers.dev/) handles pairing and serves the original prototype. The trusted frontends are listed in `src/hosts.js`. Each origin has separate pairings. Keep the existing Worker, storage and preview identifiers for compatibility.

- `npm run deploy` builds the site and publishes the Worker and its assets from a separate directory without Netlify domain redirects. The Worker is defined in `wrangler.jsonc`.
- Preview the built files with `netlify deploy --site 53737636-132b-4154-825e-ac8884b734e2 --dir public --no-build --alias pocketview`.
- Run the browser checks against the returned preview URL. To publish those same files to `skygaze.co`, replace `--alias pocketview` with `--prod`.
