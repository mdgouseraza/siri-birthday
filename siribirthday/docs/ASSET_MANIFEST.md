# ASSET MANIFEST — SIRIBIRTHDAY

Generated: 2026-12-20

Total Assets Cataloged: **21 media/3D assets** (+ 2 existing HTML files = 23 original files total, all backed up in `_backup_original/`).

---

## 1. Character & Portrait Assets (`assets/characters/`)

| Original Path | Final Path | Format | Dimensions | Size | Alpha / Color | Purpose & Intended Website Usage |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `assets/siri_character_reference.png` | `assets/characters/siri/siri_character_reference.png` | PNG | 832 × 1248 | 1.80 MB | RGBA (real alpha, ~67.9% transparent) | Full-body anime Siri in pink sakura kimono; hero overlay / character intro card. |
| `assets/image.png` | `assets/characters/siri/siri_character_turnaround_sheet.png` | PNG | 1344 × 756 | 1.27 MB | RGB (no alpha, cream bg) | Multi-view character model sheet (front/3/4/side headshots + front/side/back full body); "Character Profile / Stats" section. |
| `assets/05_siri_birthday_princess.png` | `assets/characters/siri/siri_birthday_princess.png` | PNG | 1024 × 1536 | 2.44 MB | RGBA (real alpha, ~44.4% transparent) | Siri in glowing sakura princess gown holding blossom; "Transformation / Finale" hero showcase. |
| `sis.jpg` | `assets/characters/siri/siri_portrait_ghibli.jpg` | JPEG | 853 × 1280 | 120.5 KB | RGB (no alpha) | Studio Ghibli-style portrait of Siri; 3D floating polaroid / memory gallery slot 1. |
| `telegram-cloud-photo-size-5-6316484553010253882-y.jpg` | `assets/characters/siri/siri_portrait_underwater.jpg` | JPEG | 1170 × 1280 | 215.9 KB | RGB (no alpha) | Underwater sunlight portrait of Siri; 3D floating polaroid / memory gallery slot 2. |
| `assets/Chibi Sakura Kimono Cheerleader.png` | `assets/characters/chibi/chibi_sakura_kimono_cheerleader.png` | PNG | 1254 × 1254 | 1.20 MB | RGBA (real alpha, ~65.1% transparent) | Chibi Siri cheering in kimono; interactive UI companion / floating scroll mascot / cake celebration badge. |
| `assets/Chibi Kimono Sticker Collection.png` | `assets/characters/stickers/chibi_kimono_sticker_sheet.png` | PNG | 1536 × 1024 | 2.88 MB | RGBA (real alpha, ~31.5% transparent) | 4×2 sprite sheet (8 chibi expressions: cheering, shy, happy tears, surprised, pouty, sleepy, heart-eyes, confetti); reaction stickers for chapters & buttons. |

---

## 2. Environment Backdrops (`assets/environments/`)

| Original Path | Final Path | Format | Dimensions | Size | Alpha / Color | Purpose & Intended Website Usage |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `assets/06_sakura_festival_environment` *(no ext)* | `assets/environments/sakura_festival/sakura_festival_environment.png` | PNG | 1672 × 941 | 3.17 MB | RGB (no alpha) | Moonlit Japanese sakura festival shrine, torii gate, lanterns & wisteria; hero parallax backdrop / fallback skybox plate. |

---

## 3. 3D Models (`assets/models/`)

All 6 models are **glTF 2.0 Binary (`.glb`)** with embedded PNG textures (`glb_ext_uris: []`, 0 animations).

| Original Path | Final Path | Size | Meshes / Nodes | Vertices / Tris | Bounding Box (W × H × D) | Materials & Embedded Images | Intended Website Usage |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `assets/07_sakura_tree.glb` | `assets/models/sakura_tree/sakura_tree.glb` | 2.19 MB | 3 / 3 | 25,052 / 25,094 | 10.0 × 8.0 × 9.98 | 2 mats (`Bark`, `Sakura \| pastel blossom atlas`), 2 PNGs | Hero & shrine avenue framing; instanced or placed along festival path. |
| `assets/08_torii_gate.glb` | `assets/models/torii_gate/torii_gate.glb` | 1.59 MB | 3 / 3 | 8,506 / 7,160 | 7.16 × 6.0 × 0.93 | 3 mats (`Vermilion lacquered wood`, `Charcoal weathered caps`, `Aged gold ornament`), 3 PNGs | Scroll-driven camera fly-through entrance gate. |
| `assets/09_japanese_lantern.glb` | `assets/models/lanterns/japanese_hanging_lantern.glb` | 1.44 MB | 3 / 3 | 3,927 / 6,280 | 0.50 × 0.94 × 0.50 | 3 mats (`Ivory paper \| warm internal glow`, `Dark wooden frame`, `Sakura \| painted floral`), 4 PNGs | Hanging festival lanterns (instanced along torii/trees, gentle sway). |
| `assets/10_wisteria_cluster.glb` | `assets/models/wisteria/wisteria_cluster.glb` | 1.78 MB | 3 / 3 | 24,652 / 22,250 | 1.41 × 1.80 × 0.92 | 3 mats (`Wisteria petals`, `Green leaf`, `Vine`), 3 PNGs | Hanging wisteria canopy overhead (instanced; note high poly count—see Technical Notes). |
| `assets/11_japanese_stone_lantern.glb` | `assets/models/stone_lantern/japanese_stone_lantern.glb` | 1.61 MB | 3 / 3 | 4,227 / 2,680 | 0.73 × 1.50 × 0.73 | 3 mats (`Stone`, `Frosted ivory glass`, `Internal light \| emissive`), 3 PNGs | Path-lining stone lanterns with warm point-light glow. |
| `assets/14_sakura_birthday_cake.glb` | `assets/models/birthday_cake/sakura_birthday_cake.glb` | 3.07 MB | 23 / 28 | 35,139 / 41,422 | 1.31 × 1.47 × 1.31 | 6 mats (frosting, ribbon, rose gold crown, candle wax, emissive flame, wick), 4 PNGs | Interactive finale 3D cake (click/blow out candle flames & trigger celebration burst). |

---

## 4. Particle Texture Atlases (`assets/textures/`)

| Original Path | Final Path | Format | Dimensions | Size | Alpha / Color | Purpose & Intended Website Usage |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `assets/12_sakura_petals_atlas.png` | `assets/textures/sakura_petals/sakura_petals_atlas.png` | PNG | 2048 × 2048 | 1.57 MB | **RGB (NO alpha, white bg)** | 4×3 grid (12 sakura petals). **Requires alpha extraction** (white → transparent) before WebGL particle rendering. |
| `assets/13_magical_firefly_atlas.png` | `assets/textures/magical_particles/magical_firefly_atlas.png` | PNG | 2048 × 2048 | 0.26 MB | **RGB (NO alpha, pure black bg)** | 4×3 grid (12 fireflies/sparkles). Ready for `THREE.AdditiveBlending` in Three.js. |

---

## 5. Cinematic Videos (`assets/videos/`)

All 4 videos are **H.264 MP4 (`yuv420p`) at 1920 × 1080, 24 fps**, no audio stream.

| Original Path | Final Path | Duration | Size | Bitrate | Purpose & Intended Website Usage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `assets/15_sakura_opening_cinematic.mp4` | `assets/videos/01_sakura_opening_cinematic.mp4` | 9.50 s | 12.39 MB | ~10.94 Mbps | Opening intro / scroll-scrubbed or auto-played festival reveal. |
| `assets/16_siri_enters_festival.mp4` | `assets/videos/02_siri_enters_festival.mp4` | 8.00 s | 11.69 MB | ~12.25 Mbps | Chapter transition: Siri arriving at the sakura festival. |
| `assets/17_siri_sakura_transformation.mp4` | `assets/videos/03_siri_sakura_transformation.mp4` | 10.00 s | 10.86 MB | ~9.11 Mbps | Climax transition: Siri transforming into the Birthday Princess. |
| `assets/18_birthday_finale.mp4` | `assets/videos/04_birthday_finale.mp4` | 10.00 s | 11.61 MB | ~9.74 Mbps | Grand finale celebration sequence. |

---

## 6. Audio (`assets/audio/`)

| Original Path | Final Path | Format | Duration | Size | Technical Specs | Purpose & Intended Website Usage |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `song.mp3` | `assets/audio/birthday_theme_bg.mp3` | MP3 | 30.00 s | 469.9 KB | 44.1 kHz, Stereo, 128 kbps | Looping background music (can be paired with WebAudio Happy Birthday music-box chime from `birthday.html`). |
