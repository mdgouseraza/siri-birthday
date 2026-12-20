# Architecture — SiriBirthday

## Runtime flow

```text
index.html + src/styles/main.css
        │  chapter navigation, HUD, story sections and media elements
        ▼
src/main.ts
 ├── src/config/story.ts         original birthday copy and generated chapter content
 ├── src/core/deviceProfile.ts  device, WebGL/WASM, reduced motion and quality selection
 ├── src/core/particlesEngine.ts C++/WASM bridge, TypeScript fallback and benchmark
 ├── src/core/audioEngine.ts    consent driven MP3 playback, mute and celebration chime
 ├── src/core/videoManager.ts   IntersectionObserver video hydration and playback pause
 ├── src/scene/FestivalScene.ts shrine models, sakura/fireflies, scroll camera and fallback
 └── src/scene/CakeStage.ts     cake GLB, touch rotation, candle flames and smoke
```

## WebAssembly boundary

`wasm/particles.cpp` allocates particle state in WASM linear memory. `WasmParticleSim` maps position, rotation, phase, and scale buffers through `HEAPF32` without copying them into new arrays each frame. Run `npm run build:wasm` to compile the C++ implementation and generate `public/wasm/particles.js` plus `particles.wasm`. Emscripten's writable cache is configured under `/tmp` because its Homebrew default is protected in this environment.

If WASM is unsupported, loading fails, or `?nowasm=1` is present, `TypeScriptParticleSim` supplies the same simulation interface. The E2E suite verifies both backends.

## Deferred scene loading and rendering

- The initial app entry does not import Three.js. `FestivalScene` and the Three.js chunk are dynamically imported after the visitor selects “Enter the Festival.” The cake module and its GLB load when the cake section approaches the viewport.
- Festival startup loads the torii and sakura tree first. Lantern, stone lantern, and wisteria GLBs are requested after the visitor scrolls into the story. Petal and firefly atlases load with the festival scene.
- Festival and cake RAF loops obey their profile frame caps. Both stop when the document is hidden; the cake loop also stops outside its intersection region. Video playback pauses when hidden or out of view.
- Lenis is dynamically imported on entry and uses its own RAF loop. The unused GSAP/ScrollTrigger runtime imports were removed; the typed greeting, marquee, stat bars, cake effects, and camera movement remain.
- Scroll progress and chapter links continue to work with native scrolling if Lenis cannot load.

## Loading and fallback behavior

- Videos start with posters and `data-src`; an `IntersectionObserver` assigns their source near the viewport, plays muted video when allowed, and pauses it when it leaves view.
- The festival scene catches missing model loads individually. If particle textures or other scene initialization fails, the app switches to the 2D festival background. The cake stage shows Siri's character image if WebGL or the cake GLB is unavailable.
- `?nowebgl=1` exercises the 2D background and cake image fallback.
- `prefers-reduced-motion: reduce` disables Lenis smooth scrolling, reduces particle counts, and prevents video autoplay.
- Music begins only from a user gesture. Mute, volume, and pause remain available in the HUD.
- The HUD chapter bar links to all eight story sections after the invitation screen.

## Quality profiles

`detectDeviceProfile()` considers coarse pointer/touch, viewport width, hardware concurrency, device memory, reduced motion, and an optional `?quality=` override. `HIGH`, `BALANCED`, and `PERFORMANCE` set DPR caps, particle/prop counts, shadows, and target frame rates. The E2E suite verifies the selected profile and reduced settings; its software-rendering FPS is not a phone GPU benchmark.
