# Performance Report — SiriBirthday

## Measurement labels and limits

Automated performance data below was collected from the production Vite preview in Playwright Chromium with SwiftShader software WebGL. The “Android” and “iPhone” cases are desktop Chromium viewport/touch emulations, not Android or iOS devices. **No physical-device results are available.** GPU, decoder, thermal, battery, mobile-network, and Safari behavior remain unverified.

## Bundle and chunk warning

The production build emits:

| Chunk | Minified | Gzip | When loaded |
| --- | ---: | ---: | --- |
| App entry | 25.42 kB | 9.41 kB | Initial page |
| Festival scene | 11.88 kB | 4.01 kB | After “Enter the Festival” |
| Cake scene | 6.52 kB | 2.25 kB | As the cake section approaches |
| Lenis | 24.47 kB | 6.91 kB | After entry, unless reduced motion is enabled |
| Three.js | 615.52 kB | 153.15 kB | After entry with WebGL enabled |

The warning is for Three.js’s **minified, uncompressed** 615.52 kB chunk. The gzip payload is 153.15 kB. It remains a large deferred vendor chunk; splitting it further would not reduce its downloaded Three.js code. The E2E suite confirms the chunk is not requested before the invitation is accepted. GSAP/ScrollTrigger were not driving any runtime animation and are no longer in the client bundle. The Vite chunk warning is retained rather than hidden by increasing its threshold.

## Work applied

- Balanced mobile profile: 260 sakura particles, 130 fireflies, DPR cap 1.15, no shadow maps, 40 FPS render cap.
- Performance mobile profile: 120 sakura, 60 fireflies, DPR 1, no shadows, 30 FPS cap. Reduced motion lowers that to 30/20 particles and a 15 FPS cap, keeps the cake still, disables the typed-text loop and Lenis, and prevents video autoplay.
- High profile: 720 sakura, 320 fireflies, DPR cap 1.75, shadows on only for non-mobile devices, 60 FPS target.
- Festival and cake render loops stop when the page is hidden. Cake rendering also stops outside its visible section. Videos pause when hidden or out of view.
- Torii and tree load first after entry. The three decorative GLBs load when scrolling begins; cake module/model loads near the cake section. Video sources remain lazy hydrated.
- No post-processing pass is used.

## Measured example: 360 × 800 viewport

The final passing Playwright run measured this Android-sized emulation:

| Metric | Result |
| --- | ---: |
| Initial app UI ready (before 3D scene import) | 89 ms |
| Festival scene ready after entry | 890 ms |
| Decorative model load after scroll trigger | 74 ms |
| Cake stage/model ready near section | 1,175 ms |
| JS heap after full scroll and interactions | 20.5 MB |
| Same-origin transfer after full scroll | 43.31 MB |
| Reported FPS during the run | 17 FPS |
| Particle simulation, 2,000 × 60 steps | WASM 5.7 ms; TypeScript 10.6 ms |

This is one local software-rendering run, not a mobile-device estimate. Across the final viewport matrix, reported FPS ranged from 1 to 24 and scene-ready times varied substantially. SwiftShader remained below the configured targets, including desktop sizes. The targets are caps for capable hardware, not claims that the emulation achieved 40 or 60 FPS. These results show that this headless software renderer cannot validate the target frame rates; hardware measurements are still required.

## Asset payload and staging

| Asset group | On-disk bytes | Loading behavior |
| --- | ---: | --- |
| Four MP4 videos | 21,951,679 | Lazy near viewport; hidden/out-of-view playback pauses |
| Six GLB models | 12,251,880 | Core torii/tree after entry; decorations on scroll; cake near its section |
| Character and sticker images | 13,456,686 | Hero art eager; story art uses lazy image loading |
| Sakura and firefly atlases | 787,967 | Loaded with the festival scene after entry |
| Particle WASM | 15,502 | Loaded after entry for WebGL/WASM support; TypeScript fallback remains |

The reported JS heap excludes GPU texture/geometry allocation and browser video decoder memory. Physical Android and iPhone startup, rendering, memory, and thermal behavior are explicitly **unverified** and require device testing before making device-specific claims.
