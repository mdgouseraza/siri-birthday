# Test Report — SiriBirthday

Date: **20 December 2026**

Test target: production Vite preview at `http://127.0.0.1:4173`

Browser: Playwright Chromium headless with SwiftShader

Result: **PASS — 7 viewport configurations, 5 fallback/profile cases, and integration checks**

## Automated viewport results

| Emulated viewport | Size | Profile | WebGL / particle backend | Petals / fireflies | Core models before scroll | Final models | Overflow / broken images | Page errors |
| --- | ---: | --- | --- | ---: | ---: | ---: | --- | ---: |
| Android compact | 360×800 | BALANCED | Active / WASM | 260 / 130 | 2 | 5 | No / 0 | 0 |
| iPhone 14 | 390×844 | BALANCED | Active / WASM | 260 / 130 | 2 | 5 | No / 0 | 0 |
| iPhone Pro Max | 430×932 | BALANCED | Active / WASM | 260 / 130 | 2 | 5 | No / 0 | 0 |
| Tablet portrait | 768×1024 | BALANCED | Active / WASM | 260 / 130 | 2 | 5 | No / 0 | 0 |
| Tablet landscape | 1024×768 | BALANCED | Active / WASM | 260 / 130 | 2 | 5 | No / 0 | 0 |
| Laptop | 1440×900 | HIGH | Active / WASM | 720 / 320 | 2 | 5 | No / 0 | 0 |
| Desktop HD | 1920×1080 | HIGH | Active / WASM | 720 / 320 | 2 | 5 | No / 0 | 0 |

All viewport runs confirmed chapter navigation, all eight story sections, the Ayurveda cards, six story chapters, two photo memories, the birthday letter, sakura/firefly setup, video hydration, and candle blow/relight behavior. These viewport cases are emulations; their FPS values are documented separately in [PERFORMANCE_REPORT.md](PERFORMANCE_REPORT.md) and do not represent physical-device performance.

## Integration and fallback checks

| Check | Result |
| --- | --- |
| Three.js request before invitation accepted | Pass; Three.js chunk absent |
| Festival model staging | Pass; two core GLBs before scrolling, all five festival GLBs after scrolling |
| Cake module/model staging | Pass; loaded as the cake section approached |
| Mobile chapter navigation | Pass; cake link reached `#ch-cake` |
| Cake pointer drag and touch activation | Pass; cake rotated and candles extinguished |
| Candle relight and wish message | Pass |
| Tab hidden render pause | Pass; festival and cake loops stopped |
| Audio start, pause, mute and volume | Pass; volume slider set to 0.4 |
| Lazy video playback | Pass; final video advanced and reached ready state 4 |
| Missing GLBs | Pass; cake portrait fallback shown without uncaught errors |
| `?nowasm=1` | Pass; TypeScript particle fallback selected |
| `?nowebgl=1` | Pass; 2D background and cake portrait fallback selected |
| Reduced motion | Pass; lower particle budget, 15 FPS cap, no Lenis/autoplay |
| Performance profile override | Pass; 120 sakura, 60 fireflies, 30 FPS cap |
| Missing `IntersectionObserver` | Pass; story starts, cake uses the scroll fallback, and video sources remain lazy until scrolled near |

The missing-observer case exposed an unconditional statistics observer that blocked startup in unsupported browsers. Startup now animates those bars immediately when needed, while the cake and video stages use scroll/resize visibility checks. The final full suite passed with this case enabled.

## Requested command results

- `npm run build:wasm`: **PASS** — Emscripten compiled the C++ particle engine.
- `npm run build`: **PASS** — TypeScript check and production Vite build completed. Vite retains its warning for the 615.52 kB minified Three.js chunk; it is dynamically loaded after entry and is 153.15 kB gzip.
- `npm run test:e2e`: **PASS** — final full run passed all seven viewport configurations, five fallback/profile cases, integration checks, model staging, and rendering pause checks.

## Device-result distinction

- **Automated results:** the Playwright checks above passed in headless Chromium.
- **Emulated-device results:** phone/tablet dimensions ran on desktop Chromium with SwiftShader; the measured 360×800 example is in the performance report.
- **Physical-device results:** none. No Android phone or iPhone was profiled.
- **Unverified:** Safari/iOS GPU behavior, real Android GPU and memory, video decoder use on hardware, mobile network loading, heat, and battery impact.
