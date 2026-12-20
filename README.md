# SiriBirthday — Sakura Festival Experience

A mobile first birthday experience for Siri. It combines a nine chapter story, Three.js shrine environment, sakura and firefly particles, four lazy loaded videos, interactive cake, background music, and reduced motion/WebGL/WASM fallbacks.

## Run locally

```sh
npm install
npm run dev
```

## Build and preview

```sh
npm run build
npm run preview
```

The build runs TypeScript checking before Vite. Three.js remains a 615.52 kB minified chunk (153.15 kB gzip), but the app now loads it only after the visitor enters the festival. See [docs/PERFORMANCE_REPORT.md](docs/PERFORMANCE_REPORT.md) for bundle sizes and measured results.

## WebAssembly particle engine

With Emscripten (`emcc`) installed, compile the C++ particle engine with:

```sh
npm run build:wasm
```

The script stores Emscripten's cache under `/tmp/siribirthday-emscripten-cache` and writes the glue and `.wasm` output into `public/wasm/`. If WebAssembly is unsupported or `?nowasm=1` is set, the TypeScript particle simulation is used.

## End to end checks

Build first, then run the preview server in one terminal and the suite in another:

```sh
npm run build
npm run preview
npm run test:e2e
```

The Playwright suite covers seven viewport sizes, deferred scene/model loading, chapter navigation, cake drag/tap and candles, audio and video playback, hidden-tab/offscreen pausing, missing GLB behavior, WebGL/WASM and missing-`IntersectionObserver` fallbacks, reduced motion, quality profiles, image loading, and console/page errors. It discovers a cached Chromium headless shell on macOS or uses Playwright's default browser path.

Mobile quality profiles cap pixel ratio, lower particle counts, disable shadows, and target a reduced frame rate on weaker devices. These settings have only been exercised in emulated desktop Chromium; physical Android and iPhone performance has not been measured.

## Hosting

`vercel.json` builds with `npm run build` and serves `dist/`. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the runtime layout and [docs/TEST_REPORT.md](docs/TEST_REPORT.md) for the latest verification results.
