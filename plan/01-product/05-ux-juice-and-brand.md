# UX, juice and brand

The brief says it plainly: **"Entertainment Finance is about feel."** This file is the contract for how the game should feel. Treat the juice checklist as acceptance criteria, not decoration.

## Brand

- **Mood**: arcade tournament night, neon on ink. Fast, confident, a little cheeky. Think Clash Royale's chunky buttons and card frames with a trading terminal's numbers.
- **Name styling**: `FRONTRUNNER`, display font, with the first "F" built from a forward chevron and speed lines.
- **Tagline**: "Pick blind. Trade live." Secondary: "You can't be frontrun here."
- **Palette** (CSS variables, Tailwind theme):

| Token | Hex | Use |
|---|---|---|
| `--ink` | `#0A0714` | page background |
| `--ink-2` | `#140E26` | surfaces |
| `--ink-3` | `#1E1538` | raised surfaces, card faces |
| `--line` | `#2E2350` | borders |
| `--volt` | `#C6FF3D` | primary action, "you", highlights |
| `--long` | `#2DE2E6` | LONG, gains |
| `--short` | `#FF3D81` | SHORT, losses, danger |
| `--gold` | `#FFC83D` | pot, crown, trophy, win |
| `--violet` | `#8B5CFF` | privacy and rollup accents |
| `--text` | `#F4F1FF` | text |
| `--muted` | `#9A8FC0` | secondary text |

- **Type**: display `Bungee` (headlines, buttons, big numbers on result), UI `Space Grotesk`, numbers `JetBrains Mono` (tabular, ticking values). Load via `next/font`.
- **Iconography**: chunky 2.5D coins and buttons (Fish-generated, see `03-tech/06-asset-pipeline.md`), outlined glyphs for small UI. Direction arrows always accompany color.
- **Privacy visual language**: violet glow and a lock glyph on anything private, which dissolves when revealed. The reveal is the signature animation.

## Juice checklist (acceptance criteria)

| # | Moment | Visual | Sound | Haptic |
|---|---|---|---|---|
| J1 | Click any primary button | 2.5D press (translateY 3px, shadow shrinks) | soft click | none |
| J2 | VRF board deal | pack shake, rip, 8 cards fly in with stagger and slight rotation | shuffle, rip, whoosh per card | 20 ms |
| J3 | Pick a card into a leg | card lifts, snaps into the tray with spring | pop | 10 ms |
| J4 | Change leverage chip | number rolls, budget bar animates, turns red above 75 | tick | none |
| J5 | LOCK IN | button slams, lock glyph clamps shut, violet shockwave | heavy clunk | 40 ms |
| J6 | Draft timer last 10 s | ring turns red, numbers scale pulse | tick per second, faster at 3, 2, 1 | 10 ms |
| J7 | Spy denied | red panel types out the raw 403, card shakes | buzzer | 60 ms |
| J8 | Reveal at lock | white flash, hands flip with 3D rotateY stagger, entry prices stamp | flip, sting, announcer "Picks revealed" | 50 ms |
| J9 | Price tick | value count-up, brief green/red flash on the number, sparkline advances | none (silent) | none |
| J10 | Lead change | crown flies to the new leader with a little bounce | crown ding | 20 ms |
| J11 | Move used (yours) | button ripple, leg card pulses, cooldown ring sweeps | by move: coin shower (cash out), swoosh (flip), power-up (boost), whoosh (swap) | 25 ms |
| J12 | Opponent move | toast slides in, leg card pulses red or green | soft ping | 15 ms |
| J13 | Liquidation | leg shatters into shards, 300 ms screen shake | explosion | 100 ms |
| J14 | Last 10 s | vignette, red timer, heartbeat loop | heartbeat | none |
| J15 | Settle | "SETTLING ON SOLANA" with three step dots | rising whoosh | none |
| J16 | Win | gold flash, confetti x3 bursts (center, left, right), trophy drop, payout counts up | fanfare, announcer "You win" | pattern |
| J17 | Loss | desaturate to 60%, slow fade, card flip down | sad trombone-style sting (short) | 80 ms |
| J18 | Tie | coins slide back | neutral chime | none |
| J19 | Rematch | quick wipe transition | whoosh | none |

Rules: animations under 400 ms except the reveal (1.2 s) and result (2 s). Respect `prefers-reduced-motion` (replace motion with fades, keep sound). Never block input on an animation. All sounds preload on the first user gesture and are volume-normalised (target peak around -6 dBFS).

## Announcer lines (Fish TTS, one voice, upbeat sports-caster)

"Welcome to Frontrunner." "Dealing the board." "Thirty seconds. Pick blind." "Ten seconds." "Locked." "Picks revealed." "Five minutes. Go." "Lead change." "Liquidated." "Final ten seconds." "Time." "You win." "You lose." "It's a tie." "Rematch?" About 15 short lines, under 400 bytes of text in total, so under 1,000 credits.

## Writing style

Short, active, no jargon on game screens. Technical words (TEE, VRF, crank) appear only in `StackBadge` tooltips and `/how`. Numbers use tabular figures. Never write "gas" without saying it is free here.

## Assets this document requires

Logo mark, wordmark, favicon, OG image; 2.5D buttons (primary, long, short, ghost); card back and card front frames; 16 coin chips (two sprite sheets); four move icons; crown, trophy, pot chest, lightning, lock; four House avatars; arena backgrounds (landing, draft, battle, win, loss). Prompts and credit budget: `03-tech/06-asset-pipeline.md`.
