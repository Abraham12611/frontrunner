# Sitemap and screens

## Sitemap

| Route | Purpose | Auth |
|---|---|---|
| `/` | Landing: hero, 3-step how it works, "why you cannot be frontrun" explainer, live match ticker (recent settled matches), CTA | none |
| `/play` | Lobby: mode cards (vs House, Duel, Royale = "soon"), stake chips, wallet chip, recent matches | burner or wallet |
| `/match/[id]` | The whole game in one page. Phases: **Waiting, Dealing, Draft, Reveal, Battle, Settling, Result** | players; read-only for others |
| `/how` | The stack explained: Private Rollup, VRF, Crank, Oracle, Zero fees, with live proof panels (links to explorer txs, a spy demo) | none |
| `/leaderboard` | (stretch) top PnL and wins from `Profile` PDAs | none |
| `/api/faucet` | POST wallet, drips devnet SOL (rate limited, server key) | none |
| `/api/og/[id]` | (stretch) share card image for a match | none |

Global chrome: top bar (logo, `devnet` badge, sound toggle, wallet chip with balance and "Get test SOL", link to Explorer), footer (stack credits, repo, disclaimer).

## `/match/[id]` phase screens

State comes from the public `Match` account (always readable) plus the player's own `Pick` account (readable with the auth token) plus live oracle feeds.

### Waiting (status Open, 1 of 2 players)
- Big invite link with copy and QR (Duel) or "House is joining…" (vs House).
- Stake and pot summary, countdown to auto-cancel.
- Buttons: Copy link, Cancel and refund.

### Dealing (VRF requested, `board_ready = false`)
- Face-down pack with shaking animation, shuffle sound, text "The dealer is shuffling (VRF)". On callback: **pack rip** and 8 cards fly onto the table (staggered, whoosh each).

### Draft (status Drafting, 30 s)
- Timer ring (30 s) in the center top, tick sounds in the last 10 s.
- Board: 8 asset cards (symbol, coin art, class tag MAJOR or MEME, update cadence chip such as `50 ms`, last price and a tiny live sparkline). Tap to add to your 3-leg tray.
- Leg tray (3 slots): each slot shows asset, a LONG/SHORT toggle (cyan up, pink down), leverage chips (2, 5, 10, 25, 50) plus a custom stepper, and the **budget bar** (used / 75).
- Opponent panel: avatar (persona art for House), three face-down cards, status chip "drafting" or "locked in ✓", **Peek at opponent** button (Spy mode).
- Primary button **LOCK IN** (re-lockable, label becomes "UPDATE PICKS" after the first submit).
- Footer chip: "Your picks are private: only you can read them" with an info popover (privacy explainer).

### Reveal (a 2-second transition when status becomes Live)
- Black flash, "LOCKED", the two hands flip with a card-flip sound, the announcer says "Picks revealed", entry prices stamped on each leg.

### Battle (status Live, 5:00)
- Header: timer (turns red in the last 10 s), pot, crown holder.
- Center: **tug-of-war bar** showing both portfolio % with animated numbers (count-up, color flashes green/red).
- Left: your 3 leg cards with live value, PnL %, direction arrow, leverage and a mini chart. Right: the opponent's 3 legs, same layout.
- Bottom: **move bar**: CASH OUT, FLIP, BOOST, SWAP buttons (select a leg first), cooldown ring on the bar, moves-left counter (12), fee note "25 pts".
- Event feed (right edge or bottom sheet): "House: BOOST on WIF", "You: CASH OUT BONK +18%".
- Liquidation: leg card shatters, screen shake, explosion sound.
- Last 10 s: heartbeat loop, vignette.

### Settling (status Settled, awaiting commit)
- "Settling on Solana…" progress with three dots tied to real steps: scored on the rollup, committed to the base layer, payout sent. Tick `finalize` and `payout` automatically.

### Result
- **WIN**: confetti burst (canvas-confetti, repeated), gold trophy art, announcer "You win!", payout amount counting up, "Paid: <tx>" link.
- **LOSS**: desaturated screen, low sting, "Better luck next time", what the opponent did.
- **TIE**: "Stakes returned".
- Both: score breakdown by leg, timeline of moves, Share (copy text and download card), **Rematch** (same stake), Explorer links for create (VRF), delegate, settle, payout.

## Components

| Component | Notes |
|---|---|
| `AssetCard` | Face-up and face-down variants, flip animation, sparkline, cadence chip |
| `LegSlot` | Pick editor with direction toggle, leverage chips, budget awareness |
| `BudgetBar` | Animated, warns when over budget |
| `TimerRing` | SVG ring, driven by chain time offset (see client architecture) |
| `PortfolioBar` | Tug-of-war, count-up numbers |
| `LegCard` | Live value, PnL, dead/cashed states, shatter animation |
| `MoveBar` | Buttons with cooldown rings, disabled reasons as tooltips |
| `EventFeed` | Toasts and a scrollback list |
| `SpyPanel` | Attempts a read of the opponent's pick, shows raw RPC response and a verdict |
| `PackRip` | Dealer animation |
| `Announcer` | Plays voice lines on phase and score events |
| `WalletChip` | Burner address, balance, faucet button |
| `ResultCard` | WIN/LOSS/TIE, share, rematch |
| `StackBadge` | Hover tooltips naming the MagicBlock primitive behind each feature |

## States and accessibility

- Every async action has loading, success and error states. Errors never show raw codes alone; they show a short sentence plus an expandable detail.
- All timers have text equivalents. Color is never the only signal (arrows and labels accompany green/red).
- Sound has a global mute, off by default on first visit until the first click (browser autoplay rules).
- Layout targets 1440x900 desktop and a 390x844 phone. In the battle phase the phone layout stacks the two portfolios and uses a bottom move bar.
