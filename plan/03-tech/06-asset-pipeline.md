# Asset pipeline (images, UI components, sound, voice)

**Hard deadline**: the Fish package cycle ends **Tue 22 Dec 01:01 UTC (02:01 CET)** with a **250,000 credit** balance. Generate everything **tonight and early Monday (Phase 0b)**. Re-rolls after the cycle end may not be possible. Budget below is about 80k to 110k credits including re-rolls.

## Tools and prices (verified Sun 20 Dec)

| Use | Tool | Cost |
|---|---|---|
| UI components, icons, sprite sheets, backgrounds | Fish `generate_image` with `gpt-image-2.6-sunburst` (detail, prompt following) or `-flare` (faster, text) | 716 credits each (1K, quality `low`); higher `quality` costs more, check with `estimate`/default |
| Stylised coins and cards with text on them | `gpt-image-2.6-flare` (text rendering) or `gemini-3-pro-image` (1,760, best text) | 716 / 1,760 |
| Quick variants | `seedream-5-0` (600), `nano-banana-2-1` (450), `gpt-image-2` (150) | |
| Edits and recolors of an approved image | `generate_image_edit` (same model, about 1,036) | |
| Sound effects | Fish `generate_sound_effect`, **5,000 credits each**, async (`get_audio_task` after `poll_after_seconds`) | 5,000 |
| Free sound library | Fish `search_sound_effects` (free, each clip has an `audio_url`) | 0 |
| Announcer voice | Fish `search_voices` then `text_to_speech` | 1 credit per UTF-8 byte (about 30 bytes per line) |
| Vector logo (fallback) | fal `fal-ai/recraft/v4.1/pro/text-to-vector` | fal credits |
| Transparent PNGs (fallback) | fal `openai/gpt-image-2.6/flare/text-to-image` with `background: "transparent"` | fal credits |

**Fish image models have no transparency parameter.** Approach: generate each component on a **flat chroma key background** (pure `#FF00FF` magenta, or `#00FF66` green for pink assets), then key it out with `scripts/process-assets.mjs` (sharp: distance-from-key threshold plus feather, trim, premultiply). If edges look dirty, regenerate that asset with fal and `background: transparent`.

## Style bible (prefix every image prompt with this)

> "Chunky 2.5D arcade game UI asset, glossy plastic look with a soft top highlight and a darker bottom lip, thick rounded shapes, subtle inner bevel, dark violet and ink palette (#0A0714, #140E26) with neon accents: volt lime #C6FF3D, cyan #2DE2E6, hot pink #FF3D81, gold #FFC83D, violet #8B5CFF. Clean vector-like edges, soft drop shadow, no text unless specified, centered, generous padding."

For anything that must be keyed out add: "on a perfectly flat solid #FF00FF magenta background, no gradient, no shadow on the background, no magenta anywhere in the object".

## Asset list, models, prompts and budget

| ID | Asset | Use | Model | Aspect | Cr |
|---|---|---|---|---|---|
| **A1** | Logo mark: forward chevron "F" with speed lines | Logo, favicon, nav | fal Recraft vector (fallback: Fish sunburst then trace) | 1:1 | fal |
| **A2** | OG image 1200x630: two face-down card hands facing each other over a glowing lock, title space left | Social card | sunburst, quality medium | 16:9 | ~1k |
| **B1** | Button primary (volt lime pill, 2.5D) | Primary CTA | sunburst + chroma key | 3:1 | 716 |
| **B2** | Button LONG (cyan, up-arrow chevron) | Draft, move bar | sunburst + chroma key | 3:1 | 716 |
| **B3** | Button SHORT (hot pink, down-arrow chevron) | Draft | sunburst + chroma key | 3:1 | 716 |
| **B4** | Button LOCK IN (big square-ish, violet and lime, a padlock with a lightning bolt) | Draft | sunburst + chroma key | 1:1 | 716 |
| **B5** | Card back (violet pattern with the F-chevron emblem, gold trim) | Face-down cards | sunburst | 2:3 | 716 |
| **B6** | Card front frame (empty window area, rounded, metallic edge) | Asset cards | sunburst + chroma key | 2:3 | 716 |
| **B7** | HUD panel frame (9-slice friendly, neon violet edge, dark glass fill) | Panels | sunburst + chroma key | 16:9 | 716 |
| **C1** | Coin sheet 1: 4x2 grid of chunky glossy coins with embossed tickers SOL, BTC, ETH, BNB, XRP, DOGE, HYPE, SUI | Asset cards | flare (text) | 2:1 | 716 |
| **C2** | Coin sheet 2: BONK, WIF, PEPE, FARTCOIN, POPCAT, PENGU, TRUMP, JUP, with a playful emblem on each (generic, not official logos) | Asset cards | flare (text) | 2:1 | 716 |
| **D1** | Icon sheet 3x3: crown, trophy, pot chest, padlock, lightning, cash-out (coin shower), flip (two arrows), boost (rocket), swap (two cards) | Moves, status | sunburst + chroma key | 1:1 | 716 |
| **E1** | Four House avatars 2x2: Degen Dave (neon hoodie), Whale Wendy (suit with whale pin), Sniper (hooded, scope glint), Hedger (split-colour jacket) | Opponent panel | sunburst + chroma key | 1:1 | 716 |
| **F1** | Landing hero scene: neon arena, two silhouettes at a table of face-down cards, giant countdown ring behind | Hero | sunburst, quality medium | 16:9 | 716+ |
| **F2** | Draft table background: top-down dark felt with violet edge light, subtle grid | Draft screen | sunburst | 16:9 | 716 |
| **F3** | Battle arena background: dark, subtle chart grid, light rays | Battle | sunburst | 16:9 | 716 |
| **F4** | Win banner: gold burst, rays, trophy | Result | sunburst | 16:9 | 716 |
| **F5** | Loss banner: dim, cracked card, desaturated | Result | sunburst | 16:9 | 716 |
| **F6** | Pack rip: foil pack in violet and gold, center seam (for the dealing animation, layered halves) | Deal | sunburst + chroma key | 2:3 | 716 |

Base total about **15,500 credits**. Plan **one re-roll per asset** (another ~15k) and **three extra** for polish. Cap images at **40k**.

### Prompt template

```
<STYLE BIBLE>. <ASSET-SPECIFIC DESCRIPTION>. Background: <flat magenta #FF00FF | scene>. No watermark, no extra text.
```

Example (B1): "A wide rounded pill-shaped button, glossy volt lime #C6FF3D face with a bright top highlight, a darker green bottom lip for a 2.5D pressed look, thin dark outline, empty face (no text), on a perfectly flat solid #FF00FF magenta background, no magenta in the object."

Keep every final prompt, model, seed (if exposed), credits and result file in `assets/prompts/<id>.md` and add the output to `web/public/art/`.

## Sound

First **search the free library** (`search_sound_effects`) for: UI click, tick, countdown beep, success beep, coin, whoosh, card flip, shuffle, power-up. Download the `audio_url` mp3s. Only generate what is missing.

| ID | Sound | Source | Notes |
|---|---|---|---|
| S1 | UI click | library | |
| S2 | Timer tick (last 10 s) | library | |
| S3 | Pop (card into tray) | library | |
| S4 | Card flip and whoosh | library or generate | |
| S5 | Shuffle and pack rip | generate (5k) | "foil pack tearing open then cards fanning, arcade game" 3 s |
| S6 | **Lock-in clunk** (heavy metal padlock slam with electric zap) | generate (5k) | 1.5 s |
| S7 | **Reveal sting** (cinematic hit with a rising shimmer) | generate (5k) | 2 s |
| S8 | Cash out (coin shower) | library or generate | 2 s |
| S9 | Flip and swap (swoosh) | library | |
| S10 | **Boost power-up** (rising synth charge) | generate (5k) | 1.5 s |
| S11 | Liquidation (glass shatter plus small explosion) | generate (5k) | 2 s |
| S12 | Lead change / crown ding | library | |
| S13 | Heartbeat loop (last 10 s) | generate (5k) | 10 s, loopable |
| S14 | **Win fanfare** (triumphant brass and sparkle) | generate (5k) | 3 s |
| S15 | **Loss sting** (short descending trombone-style sting) | generate (5k) | 2 s |
| S16 | Arena ambience loop (low crowd murmur and synth bed) | generate (5k) | 30 s, quiet, optional |
| S17 | Spy denied (buzzer) | library | |

At most **7 to 8 generations = ~40k credits**. Process with ffmpeg (box): trim silence, normalise to about -16 LUFS, peak -3 dBFS, 128 kbps mp3 (plus ogg for Safari), name `sfx/<id>.mp3`, and build a Howler sprite sheet for the short ones.

## Announcer (TTS)

1. `search_voices` for an energetic male or female sports announcer voice; save the `voice_id`.
2. One `text_to_speech` call per line (about 15 lines, each 10 to 30 bytes): "Welcome to Frontrunner." "Dealing the board." "Thirty seconds. Pick blind." "Ten seconds." "Locked." "Picks revealed." "Five minutes. Go." "Lead change." "Liquidated." "Final ten seconds." "Time." "You win." "You lose." "It's a tie." "Rematch?"
3. Save as `public/announcer/<line>.mp3`. Total under 1,000 credits.

## Processing script (`scripts/process-assets.mjs`)

- Chroma key: for each pixel compute distance to the key colour; alpha = smoothstep(low, high, distance); despill (reduce key channel); trim transparent borders; output PNG and WebP.
- Sprite sheets: slice C1, C2 (4x2 grid), D1 (3x3), E1 (2x2) into individual WebPs named from the asset order (`coin-sol.webp`, ...), then verify visually by composing a contact sheet.
- Logo: from SVG generate `favicon.ico` (16, 32, 48), `icon.svg`, `apple-touch-icon.png` (180), `og.png`.
- Write `web/src/game/art.ts` mapping ids to files.

## Order of work (Phase 0b, run in parallel with spikes)

1. A1 logo (fal, 2 minutes) and favicon.
2. B1 to B7, D1, E1, F6 (the interactive pieces) in one batch of submissions.
3. C1, C2 (coins) and F1 to F5 (backgrounds).
4. Library searches and S5, S6, S7, S10, S11, S13, S14, S15 generation (async).
5. Voice lines.
6. Process everything, make contact sheets, fix the worst two or three by edit or re-roll.

## Licensing and honesty

- Coin chips are **generic stylised coins with ticker text**, not official token logos. Say so in the README.
- Note in the README that art and sound were generated with Fish Audio and (if used) fal models, with the prompts in `assets/prompts/`.
- Check the Fish plan terms allow use in a public repo and demo; if unclear, keep the assets but flag it in `plan/04-delivery/02-risk-register.md` (R-14).
