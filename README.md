# Roy Sullivan V2 — Animation-Skills & Motion-Critic Edition (Three.js + GitHub Actions)

Upgraded 60-second (`1800 frames @ 30fps`, `1080x1920`) vertical storytelling Short built to `animation-skills` and `motion-critic` standards:

- **One Persistent Textured 3D World (`public/engine/ToonEnvironment.js`):** All 6 Shenandoah zones (Fire Tower, Valley Highway, Homestead Cabin, Cutaway Ranger Station, Reflective Lake Pier & Campground, National Park Overlook) live inside one continuous valley with luminance-tinted procedural textures, 3-layer dual-scale ground, selective inverted-hull ink outlines on hero props only, painterly split sky dome, and **strict one-shadow key lighting**.
- **Planted Feet & Non-Linear Acting (`public/engine/TwoBoneIK.js`, `motionMath.js`):** Analytical TwoBoneIK limbs (`<= 1.12x` stretch), distance-driven planted-foot walking gait (zero foot slide), tangent black-circle hand prop grips, continuous living moving-hold drift (zero frozen frames `>= 5f`), and 4-phase anticipation -> action -> hit-stop -> damped settle beats.
- **7 Completely Unique Characters (`public/engine/StickmanCharacter.js`, `FacialExpressionController.js`):** Roy Sullivan, Chief Ranger Miller, Mrs. Whitaker, Old Man Earl, Camper Kid Timmy, Tourist Brenda, and the Shenandoah Black Bear — zero clones, unsynchronized blinks/idle phases, and continuous blendable expressions.
- **26 Zero-Gap Framings (`public/engine/CinematicCamera.js`, `public/timeline.js`):** Continuous reframing (`26/60s` with target `WS 35 / MS 31 / INSERT 15 / MCU 8 / EWS 8 / CU 4` mix), eye-level camera, smooth ease landing before spoken beats, locked cameras on payoffs, and a complete `docs/verb-by-verb-action-table.md`.
- **Built-In Motion-Critic Pipeline (`scripts/lint-motion.mjs`, `scripts/generate-proofs.mjs`, `scripts/compose-proofs.py`):** One-click GitHub Actions **`proof`** mode renders labeled contact sheet `sheet-v1.jpg`, 3 six-frame motion strips (acting, prop/contact, transition), full-res Hook & Ending stills, and projected face-margin telemetry JSON!

## Recommended Workflow on GitHub Actions
1. Unzip & push `roy-sullivan-ricks-clips-v2/` to GitHub.
2. *(Optional)* Generate ElevenLabs audio from `scripts/voiceover-en.txt` or `scripts/voiceover-tl.txt` and commit as `assets/voiceover.mp3`.
3. **Pass 1 (Visual Audit):** Go to **Actions** -> **Run workflow** -> select `mode: proof` (`proof_version: v1`). Download `sheet-v1.jpg` and the 3 `strip-*-v1.jpg` images (~1–2 min) and upload them back to Gemini for the strict 20-point Motion Critic audit!
4. **Draft / Production Render:** Once Motion Critic passes (`>= 15/20`, zero P0), run `mode: draft` or `mode: production` to get the final `-14 LUFS`, `ffprobe` + `freezedetect`-verified `.mp4`!
