# How Skygaze works

## Browser connections

The page uses WebRTC for one-way video and optional audio. There is no recording. Internet access is needed to load the site and connect through the Cloudflare Worker. A Durable Object exchanges setup messages between two authenticated WebSockets. WebRTC tries a direct connection first. When configured, Cloudflare TURN can relay encrypted packets for a pair that has trouble connecting. On networks that block direct connections, the same Wi-Fi may help.

## Messages and speech

Text, delivery confirmations and voice clips use the paired WebRTC connection. The app keeps no message history. When the phone requests speech, the computer runs [Piper Amy](https://huggingface.co/rhasspy/piper-voices/tree/97f2183611472245675bc257b5849a85ad0e853e/en/en_US/amy/low) (`en_US-amy-low`, 16 kHz) in a browser worker. The first download is about 77 MB before compression. The browser caches the weights when possible. Synthesis stays on the computer and only the latest clip is held in memory for replay until replaced or disconnected. The phone uses its local Pico voice if Amy is unavailable or takes too long.

`npm run build` downloads pinned, checksum-verified files into `output/voice` on the first build. The site serves the model in four parts in `public/amy-v1`, along with its configuration, model card, [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) and [phonemizer](https://github.com/xenova/phonemizer.js). Change the asset directory and cache name together when changing these files. The short “Read aloud is on” confirmation is pre-generated with the same voice in `public/amy-on.wav`.

## Pairing and reconnecting

The QR invitation stays in the URL fragment, expires after five minutes, and can be claimed only once. Both browsers keep random keys in local storage. The server uses a fingerprint of the screen key as the room name and stores a fingerprint of the phone key until revocation. Use regular browser windows on trusted devices.

iOS 17.2 and later can copy cookies into a newly installed web app. The paired iPhone browser receives a one-use ticket with a seven-day lifetime. Only its fingerprint and expiration are stored on the server. The app exchanges the ticket for authorization of a new phone key, then removes its copy of the cookie. The original browser and one installed app can take turns sending video. Unpairing revokes both keys and any outstanding ticket.
