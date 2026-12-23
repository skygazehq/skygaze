# How Skygaze works

## Browser connections

The page uses WebRTC for one-way video and optional audio. There is no recording. Internet access is needed to load the site and connect through the Cloudflare Worker. A Durable Object exchanges setup messages between two authenticated WebSockets. WebRTC tries a direct connection first. When configured, Cloudflare TURN can relay encrypted packets for a pair that has trouble connecting. On networks that block direct connections, the same Wi-Fi may help.

## Messages and speech

The computer sends text over the paired WebRTC connection. The phone confirms delivery when it displays the message and confirms playback when speech finishes. The app keeps no message history.

The phone loads [Pico](https://github.com/birros/pico2wave.js) in a browser worker while the stream connects. It generates speech locally and keeps only the current clip in memory for replay. Muting, dismissing the message or disconnecting clears the clip. Browsers without workers can use their built-in speech synthesizer.

`npm run build` packages just the US English voice from the pinned npm dependency. The phone downloads about 1.6 MB with gzip. The short “Read aloud is on” confirmation in `public/read-aloud.wav` plays only when you turn speech on without a message waiting.

## Pairing and reconnecting

The QR invitation stays in the URL fragment, expires after five minutes, and can be claimed only once. Both browsers keep random keys in local storage. The server uses a fingerprint of the screen key as the room name and stores a fingerprint of the phone key until revocation. Use regular browser windows on trusted devices.

iOS 17.2 and later can copy cookies into a newly installed web app. The paired iPhone browser receives a one-use ticket with a seven-day lifetime. Only its fingerprint and expiration are stored on the server. The app exchanges the ticket for authorization of a new phone key, then removes its copy of the cookie. The original browser and one installed app can take turns sending video. Unpairing revokes both keys and any outstanding ticket.
