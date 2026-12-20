# Product overview

## One line

Pick blind, trade live, winner takes the pot: a 5-minute onchain portfolio duel where nobody can see your picks until the lock.

## The loop (one match, about 6 minutes)

1. **Enter**: choose a stake (0.01 or 0.05 devnet SOL) and a mode: vs the House, or a Duel against a friend by invite link.
2. **Deal**: a VRF deals an 8-token board from a pool of 16 (majors and memecoins). A pack-rip animation covers the 1 to 3 seconds it takes.
3. **Draft (30 s)**: secretly pick **3 legs**. Each leg is a token, a direction (LONG or SHORT) and a leverage multiplier. A total leverage budget forces trade-offs. You can change your mind until the clock hits zero. Nobody, including a Spy-mode attempt, can read your picks.
4. **Lock and reveal**: the program locks, snapshots entry prices from the oracle and flips everyone's picks public. Cards flip, the announcer calls it.
5. **Battle (5 min)**: live PnL for both portfolios ticking every 50 to 200 ms. Four free instant moves with a cooldown: **BOOST, FLIP, SWAP, CASH OUT**. The current leader wears the crown.
6. **Settle**: a crank settles at 0:00 using fresh oracle prices. Winner takes the pot (minus 2%). Confetti or a loss sting. Share card and rematch.

## Players and why they care

| Player | Want | How Frontrunner serves them |
|---|---|---|
| Degen trader | Fast, high-variance action with skill expression | Leverage up to 50x per leg, 5-minute resolution, moves |
| Poker/fantasy player | Hidden information and reads | Blind draft, bluff through leverage and direction |
| Crypto-curious friend | Something fun, no wallet setup | Burner wallet, free test SOL button, no popups |
| **Judge (our real user this week)** | See the MagicBlock stack used for a reason, in under a minute | House mode, a visible privacy proof, one-click start |

## MVP scope (must ship)

- Vs House and Duel by invite link, 2 players.
- Private picks, public after lock (proved on screen).
- VRF-dealt board; 16-asset pool; live oracle prices.
- Crank-driven lock and settle (with client fallback).
- Moves: at least CASH OUT and FLIP; BOOST and SWAP if time allows.
- Base-layer escrow, payout and refund.
- Game feel: sound, confetti, card flips, timers, crown, win/loss states.
- README that explains why each MagicBlock primitive is necessary.

## Stretch (only if ahead of plan)

4-player Royale, profile and leaderboard PDAs, session keys with wallet adapter, hidden power-ups, House policy moves, share-card image export, spectator mode, trophy NFT.

## Non-goals

Mainnet, real-money tokens, equities, order books, custom tokens, a matchmaking queue (invite link only), a mobile app (responsive web is enough).

## Success metrics (by submission)

| Metric | Target |
|---|---|
| Time from landing to first locked pick | under 60 s with a fresh browser |
| Full match completed unattended (create to payout) | 100% of last 20 soak matches |
| Real devnet matches (delegations and VRF requests for the Proof of Work form) | 150+, clearly labelled automated vs human |
| Privacy proof | A spy read fails before lock and succeeds after lock, captured in the video |
| Match tx latency on the ER | median under 100 ms measured client-side, reported in README |
| Humans who play (friends, Telegram, X) | as many as we can recruit; report the true number |
