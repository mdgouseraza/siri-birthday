# TECHNICAL NOTES — SIRIBIRTHDAY

## 1. Asset Audit Findings & Corrections

### A. Fixed Naming & Extension Issues
- `assets/06_sakura_festival_environment` had **no file extension** (detected as `PNG image data, 1672 x 941`). Renamed with `.png` to `assets/environments/sakura_festival/sakura_festival_environment.png`.
- `assets/image.png` had a generic filename; visual inspection confirmed it is Siri's 6-view character turnaround sheet. Renamed to `assets/characters/siri/siri_character_turnaround_sheet.png`.
- `sis.jpg` and `telegram-cloud-photo-size-5-6316484553010253882-y.jpg` renamed descriptively to `siri_portrait_ghibli.jpg` and `siri_portrait_underwater.jpg`.
- Spaces removed from `Chibi Sakura Kimono Cheerleader.png` and `Chibi Kimono Sticker Collection.png`.

### B. Transparency & Particle Atlas Findings
- **Verified Clean RGBA**: `siri_character_reference.png`, `siri_birthday_princess.png`, `chibi_sakura_kimono_cheerleader.png`, and `chibi_kimono_sticker_sheet.png` all have genuine alpha channels (31.5%–67.9% transparent pixels).
- **Action Required — `sakura_petals_atlas.png`**: 2048×2048 **RGB** (no alpha channel) on a solid `#FFFFFF` background. In WebGL, this will render opaque white squares unless:
  1. White pixels are keyed to transparent alpha in PNG preprocessing (recommended), **or**
  2. A custom `ShaderMaterial` discards/fades near-white pixels (`smoothstep`).
- **Ready for Additive — `magical_firefly_atlas.png`**: 2048×2048 **RGB** (no alpha channel) on a pure `#000000` background. Works natively with `THREE.AdditiveBlending`.

---

## 2. 3D Model (`.glb`) Analysis & Performance Risks

| Model | Vertices | Triangles | Nodes | Size | Notes |
| :--- | ---: | ---: | ---: | ---: | :--- |
| `sakura_tree.glb` | 25,052 | 25,094 | 3 | 2.19 MB | High-ish poly for instancing; limit to 2–4 trees or Draco-compress. |
| `torii_gate.glb` | 8,506 | 7,160 | 3 | 1.59 MB | Well-balanced hero prop. |
| `japanese_hanging_lantern.glb` | 3,927 | 6,280 | 3 | 1.44 MB | Good for `InstancedMesh`. |
| `wisteria_cluster.glb` | 24,652 | 22,250 | 3 | 1.78 MB | **Heavy for a hanging cluster** (22k tris). Use `InstancedMesh` and limit count (4–6 max) or decimate in Blender. |
| `japanese_stone_lantern.glb` | 4,227 | 2,680 | 3 | 1.61 MB | Very lightweight; ideal for path instancing. |
| `sakura_birthday_cake.glb` | 35,139 | 41,422 | 28 | 3.07 MB | Hero interactive prop (28 nodes—candle flames can be toggled independently!). |
| **Total (all 6 models)** | **101,503** | **104,886** | **43** | **11.68 MB** | All textures embedded as PNGs; **Draco + WebP/KTX2 compression** recommended before production. |

---

## 3. Video & Media Payload Considerations

- **4 × 1080p MP4s** total **46.55 MB** (~9–12 Mbps each, 24 fps H.264).
  - *Risk*: Loading all 4 videos eagerly on mobile or slow connections will stall initial page load.
  - *Mitigation*:
    1. Use `preload="metadata"` and lazy-load/stream videos per scroll chapter.
    2. For GSAP frame-by-frame scroll scrubbing, H.264 with sparse keyframes can stutter when seeking backward—re-encode with frequent keyframes (`-g 1` or `-g 6` at 720p/1080p) or lower bitrate (~3–4 Mbps) for silky-smooth scrubbing.
- **Texture Atlases**: `2048×2048` is crisp, but resizing to `1024×1024` (or WebP) cuts GPU VRAM upload by 75% with negligible visual loss for small particles.
- **Audio**: `birthday_theme_bg.mp3` is 30 seconds (470 KB, 128 kbps). Seamless looping (`loop` attribute or WebAudio buffer loop) is required.
