# Competitive landscape and positioning

## Reference winners and ideas

| Project / idea | What it is | Lesson for Frontrunner |
|---|---|---|
| **PNL Royale** (Blitz v10 winner) | Trading battle royale: many players, live PnL, last one standing | The format works with judges. Public positions mean strategy is copyable. Frontrunner's twist is **hidden information** plus a fixed 5-minute duel |
| **Mid-Rip** (v10 winner) | Card packs you rip open one card at a time | Pack-reveal animation is the "feel" bar. Our VRF-dealt board is revealed with a pack-rip animation |
| **ripStokx** (v10 winner) | Packs of tokenized stocks | Real-world assets as collectibles. We skip equities (feeds stale outside market hours) |
| MagicBlock idea: **Draft night** | Players chip in and take turns picking cards | Our blind simultaneous draft is a faster, secret variant |
| MagicBlock idea: **Chart rider** | Ride a live chart, flip long or short, cash out before a reversal | Our moves (flip, cash out) are chart-rider mechanics inside a duel |
| MagicBlock idea: **Arcade duels** | One-minute skill games, winner takes the stakes | Same stake-and-win loop, but skill = market reading |
| Underdog / PrizePicks | Daily fantasy picks with multipliers | The "pick a few and set a multiplier" ergonomics are familiar to non-crypto users |
| Poker | Hidden information, bluffing, pot | We borrow the pot, the reveal moment and the psychology |

## Where Frontrunner is different

1. **Privacy is the mechanic**, not a feature. Before lock nobody knows what the opponent holds, and the reveal is a game moment.
2. **Simultaneous and short**: 30 seconds to draft, 5 minutes to resolve, so a full session fits in a demo.
3. **The House**: a program-controlled opponent with personas, so a judge can play alone in under a minute.
4. **Everything onchain and automated**: board by VRF, clock by crank, prices by oracle, escrow by program. No game server.
5. **Wallet-less feel**: burner key, zero fees, instant moves.

## What others will probably do (and how we avoid blending in)

- Many entries will be "pack rip with a leaderboard" or "prediction duel with public picks". We differentiate on **privacy proof** (a visible "Spy" attempt that fails before lock and succeeds after), **mechanics depth** (leverage budget, 4 moves with cooldown) and **polish** (audio, announcer, crown for the leader).
- A common failure is a demo that needs two humans. We ship House mode first.
- Another common failure is a UI that looks like a DeFi dashboard. We design it as a game (see `01-product/05-ux-juice-and-brand.md`).

## Honest limits

- Prices are devnet-world prices; matches are on devnet with test SOL. We say so.
- The TEE is a hardware trust assumption (Intel TDX). We say so (`02-architecture/03-privacy-design.md`).
- 5-minute moves in majors are tiny; leverage and the memecoin half of the pool carry the drama. Balance tuning is a task (P2.9).
