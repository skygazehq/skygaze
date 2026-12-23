# Contributing to Skygaze

For bugs, include the browser, operating system, whether the device is sending or receiving, and how to reproduce the problem. Keep pairing codes, links, private video, messages and account details out of issues and screenshots. [Report security problems privately](SECURITY.md).

## Local checks

Follow the [setup instructions](README.md#run-locally). Edit browser and Worker code in `src/` and static pages in `public/`. The build generates `public/app.js`, the font and the voice assets. Leave generated files out of commits.

```sh
npm run check
npm test
npm run build
```

## Browser tests

Leave the local server running. In a second terminal, install the test browsers once and run the tests with simulated cameras.

```sh
npx playwright install chromium webkit
node smoke.mjs http://localhost:8794
node smoke.mjs http://localhost:8794 --webkit
```

The tests pair separate browsers, check video and audio, send messages, freeze a frame, reconnect and unpair. They save screenshots under `output/playwright/`. Treat these files as private. Use your own local or preview environment.

## Pull requests

Code contributions use the [MIT License](LICENSE). Keep the change focused. Describe the problem, what changed and which checks passed. For UI changes, check both light and dark mode on a phone and a computer. Use simulated footage for any screenshots.
