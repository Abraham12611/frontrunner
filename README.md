# Frontrunner

**Pick blind. Trade live. Winner takes the pot.**

A 5-minute blind portfolio duel on Solana, built on [MagicBlock](https://docs.magicblock.gg) for **Solana Blitz v11, "Play the Market"**.

> Status: planning complete, build in progress (Dec 20 to 22, 2026). This README is a skeleton and is rewritten in Phase 4. See [`plan/`](plan/README.md) for the full plan and [`plan/04-delivery/04-progress-tracker.md`](plan/04-delivery/04-progress-tracker.md) for progress.

## The idea

Two players (or you against the House) secretly draft three leveraged long/short picks from a VRF-dealt board of eight tokens in 30 seconds. Nobody can read your picks until the lock. Then a live five-minute battle runs on real-time oracle prices with free, instant moves. A crank settles the match and the winner is paid on Solana.

## Why this can only exist on MagicBlock

| Primitive | What it does here | Without it |
|---|---|---|
| Private Ephemeral Rollup (TEE) | Picks are private until the program flips them public at lock | Public chain: the opponent reads your picks. Commit-reveal needs a reveal tx and lets losers walk away |
| Ephemeral Rollup (zero fee, 10 ms) | Draft edits and four moves with no popups | 400 ms, a fee and a wallet popup per move |
| Real-time oracle (50 to 200 ms) | Entry, live and exit prices read inside the program | Stale prices you pay to read |
| Crank (Hydra) | Locks and settles on schedule | A game server or keeper you must trust |
| VRF | Deals the board and seeds the House | Gameable randomness, a predictable board |

*(Proof screenshots, latency numbers, the privacy test and the soak results are added here in Phase 4.)*

## Run it

*(Filled in Phase 4.)*

## Docs

- [Plan index](plan/README.md)
- [Game design](plan/01-product/02-game-design.md)
- [Program spec](plan/02-architecture/02-onchain-program.md)
- [Privacy design](plan/02-architecture/03-privacy-design.md)

## License

MIT
