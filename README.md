<h1 align="center">
  <a href="https://skygaze.co/"><img src="docs/readme-logo.svg" width="144" height="120" alt="Open Skygaze"></a><br>
  Skygaze
</h1>

<p align="center">
  <strong>Let your computer and Skydive see through your phone’s camera.</strong><br>
  Stream live video to your browser for free. No app or account required.
</p>

<p align="center">
  <a href="https://skygaze.co/">Open Skygaze</a> ·
  <a href="docs/usage.md">User guide</a> ·
  <a href="docs/hosting.md">Self-hosting</a>
</p>

## Get started

1. Open [skygaze.co](https://skygaze.co/) on your computer.
2. Scan the QR code with your phone’s camera. Open the link, tap **Start camera** and allow camera access.
3. Keep the page open on your phone. You’ll see the live video on your computer.

Next time, open Skygaze in the same two browsers. They’ll remember each other.

## Use it with Skydive

Say you’re trying to find a leak under the sink. Point your phone at the pipes and ask Skydive to take a look.

With access to your computer’s browser, Skydive can **freeze the picture**, zoom in and send you a message like “Move a little closer to the joint on the left.” Your phone can read it aloud while you aim the camera.

You can also use Skygaze on your own. Click **Freeze**, zoom in and drag to pan. Click **Resume** to return to live video. The camera keeps running while the picture is frozen.

Skygaze is an independent project, not affiliated with or endorsed by OpenAI.

## Control what you share

- **Unmute** lets the computer hear you. The microphone starts muted each time.
- **Stop** turns off the camera and microphone. Tap **Start camera** on your phone to resume video.
- **Paired → Unpair devices** disconnects the browsers and requires a new QR code.

Only pair with a computer you trust. A paired phone can start streaming again when you reopen Skygaze. Skygaze doesn’t record the stream. Anyone with access to the computer can see or capture it.

[Privacy and contact](https://skygaze.co/privacy) · [How the connection works](docs/architecture.md)

## Run locally

Use Node.js 24 and npm. You can run Skygaze locally without cloud credentials. The speech engine is included in the npm dependencies.

```sh
git clone https://github.com/skygazehq/skygaze.git
cd skygaze
npm ci
npx wrangler d1 execute skygaze-counts --local --file=schema.sql
npm run dev -- --port 8794
```

Open [localhost:8794](http://localhost:8794/). To try both sides on one computer, run the [simulated camera tests](CONTRIBUTING.md#browser-tests). To connect a real phone, use an HTTPS address it can reach.

[Contribute](CONTRIBUTING.md) · [Report a security issue privately](SECURITY.md)

## License

You can use Skygaze’s original code in personal and commercial projects under the [MIT License](LICENSE). Keep the copyright and license notice with copies of the code.

The Skygaze name, eye logos and branded artwork are reserved. Replace them before publishing your own version. See the [third-party notices](public/third-party.txt) for the font, speech tools and other dependencies.

## About

Skygaze is built and maintained by [@jonslimak](https://x.com/jonslimak). Feel free to say hi over DM.
