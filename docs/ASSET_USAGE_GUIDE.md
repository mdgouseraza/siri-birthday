# ASSET USAGE GUIDE — SIRIBIRTHDAY

This guide maps each organized asset to its role in the upcoming **Three.js + GSAP + Lenis** anime birthday experience.

---

## 1. Narrative Scroll Flow & Asset Mapping

1. **Act I — Opening Gate & Title (`01_sakura_opening_cinematic.mp4` + `torii_gate.glb`)**
   - Use `assets/videos/01_sakura_opening_cinematic.mp4` as a full-bleed intro or scroll-scrubbed opening curtain.
   - Transition smoothly into the live 3D Three.js night shrine scene featuring `assets/models/torii_gate/torii_gate.glb` framed by `sakura_tree.glb` and `japanese_stone_lantern.glb`.
   - Overlay `assets/characters/siri/siri_character_reference.png` (clean RGBA cutout) with GSAP parallax.

2. **Act II — The Healer's Heart & Character Profile (`siri_character_turnaround_sheet.png` + `chibi_kimono_sticker_sheet.png`)**
   - Combine the Ayurveda / healer theme from `index.html` with the anime "Power Levels / Sparkle Breathing" stats from `birthday.html`.
   - Display `assets/characters/siri/siri_character_turnaround_sheet.png` in the Character Bio panel.
   - Slice the 4×2 `assets/characters/stickers/chibi_kimono_sticker_sheet.png` (each cell = `384 × 512` px) via CSS `background-position` or pre-cropped sprites for interactive chapter badges and hover reactions.

3. **Act III — Siri Enters the Festival & 3D Memory Gallery (`02_siri_enters_festival.mp4` + `siri_portrait_*.jpg`)**
   - Play/scrub `assets/videos/02_siri_enters_festival.mp4` into the horizontal/3D memory gallery.
   - Populate the polaroid/3D floating frames with `assets/characters/siri/siri_portrait_ghibli.jpg` and `assets/characters/siri/siri_portrait_underwater.jpg` (removing the broken `photo1.jpg`/`photo2.jpg` placeholders from `birthday.html`, while keeping click-to-upload support if desired).

4. **Act IV — Sakura Transformation (`03_siri_sakura_transformation.mp4` + `siri_birthday_princess.png`)**
   - Scroll-scrub `assets/videos/03_siri_sakura_transformation.mp4` and reveal `assets/characters/siri/siri_birthday_princess.png` surrounded by `wisteria_cluster.glb` and `japanese_hanging_lantern.glb`.

5. **Act V — Interactive 3D Birthday Cake, Letter & Finale (`sakura_birthday_cake.glb` + `04_birthday_finale.mp4`)**
   - Render `assets/models/birthday_cake/sakura_birthday_cake.glb` in an interactive Three.js Orbit/Click stage.
   - Clicking **"Make a wish & blow"** extinguishes the `Golden emissive candle flame` mesh/material, spawns a 3D sakura + firefly burst, reveals the birthday letter (merged from `index.html` & `birthday.html`), and plays `assets/videos/04_birthday_finale.mp4` + `chibi_sakura_kimono_cheerleader.png`.

---

## 2. Particle & Audio Integration

- **Particles**:
  - `assets/textures/magical_particles/magical_firefly_atlas.png`: 4×3 UV atlas (`uOffset = col/4, vOffset = row/3`) with `THREE.AdditiveBlending`, `depthWrite: false`.
  - `assets/textures/sakura_petals/sakura_petals_atlas.png`: 4×3 UV atlas; **must** have white background converted to alpha transparency (or shader `smoothstep` luma-key) before use.
- **Audio**:
  - `assets/audio/birthday_theme_bg.mp3` for ambient festival music + optional WebAudio music-box toggle for the cake wish moment.
