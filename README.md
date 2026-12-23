# Skygaze

Show your computer what your phone sees. Stream live video between two browsers without an account or an app.

[Try Skygaze](https://skygaze.co/) · [User guide](docs/usage.md) · [How it works](docs/architecture.md) · [Self-hosting](docs/hosting.md)

## Try it

1. Open [skygaze.co](https://skygaze.co/) on your computer.
2. Scan the QR code with your phone and allow camera access. You can also open Skygaze on your phone and tap **Scan QR code**.
3. Point the phone at what you want to show. On the computer, click **Freeze** to zoom in and inspect a detail.

The microphone starts muted. You can send instructions from the computer and have the phone read them aloud.

**Only pair with a screen you trust.** Reopening Skygaze in the same browsers can restart the stream. Tap **Stop** to keep the camera off until you restart it. Choose **Paired → Unpair devices** to revoke access.

## Run locally

Use Node.js 24 and npm. The first build downloads the speech model and checks its contents. No cloud credentials are needed.

```sh
git clone https://github.com/skygazehq/skygaze.git
cd skygaze
npm ci
npx wrangler d1 execute skygaze-counts --local --file=schema.sql
npm run dev -- --port 8794
```

Open [localhost:8794](http://localhost:8794/). To test both devices on one machine, run the [simulated camera test](CONTRIBUTING.md#browser-tests). A real phone needs a reachable HTTPS address.

## How it works

A Cloudflare Worker pairs the browsers. WebRTC carries video, optional audio and messages directly when possible. A configured TURN relay can forward encrypted traffic when a direct connection fails. Skygaze does not record the stream. Anyone with access to the paired screen can capture what it shows.

[Privacy and contact](https://skygaze.co/privacy) · [Contributing](CONTRIBUTING.md) · [Report a security issue](SECURITY.md)

## License

Skygaze’s original code is available under the [MIT License](LICENSE). You can use it in commercial projects. Keep the copyright and license notice with copies of the code.

The Skygaze name, eye logos, icons featuring the eye and branded artwork are reserved. Replace them before publishing your own version.

The browser bundle, font and speech tools have their own licenses. See the [third-party notices](public/third-party.txt) before distributing a build.
