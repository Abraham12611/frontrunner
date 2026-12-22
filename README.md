<p align="center">
  <a href="https://frontrunner-blitz.vercel.app/pitch"><b>▶ PITCH</b></a> ·
  <a href="https://frontrunner-blitz.vercel.app"><b>Play now</b></a> ·
  <a href="https://frontrunner-blitz.vercel.app/how"><b>How it works</b></a>
</p>

![Frontrunner](media/banner.webp)

# Frontrunner

**Five-minute blind trading duels on a MagicBlock Ephemeral Rollup.** Draft three leveraged crypto bets in secret, then fight live prices for five minutes with free, instant moves. The highest portfolio takes the pot.

- Live app: https://frontrunner-blitz.vercel.app (Solana devnet, test SOL only)
- Pitch deck: https://frontrunner-blitz.vercel.app/pitch (arrow keys to move, `f` for full screen)
- Program: [`3hQEkcT2bcmjicgzCjXzgxKQJDHBaR4yb3jjZ6UhMkiv`](https://explorer.solana.com/address/3hQEkcT2bcmjicgzCjXzgxKQJDHBaR4yb3jjZ6UhMkiv?cluster=devnet) on devnet, delegating to the MagicBlock TEE validator `MTEWGuqxUpYZGFJQcp8tLN7x5v9BSeoFHYWQQ3n3xzo`
- Built for MagicBlock Solana Blitz v11, "Play the Market"

![Match flow](media/flow.svg)

## How a match works

1. **Deal.** `create_match` puts your stake in a Vault PDA on Solana and requests MagicBlock VRF. The VRF callback deals 8 tokens from a pool of 16 (8 majors and 8 memes, at least 3 of each). In House mode the House posts its own stake from its bankroll PDA.
2. **Delegate.** The Match and your Pick account are delegated to MagicBlock's TEE validator.
3. **Draft blind (30 s).** `begin_draft` makes every Pick account private, with its owner as the only member, and schedules a Hydra crank. You pick 3 legs: a token, LONG or SHORT, and 1x to 50x leverage, with total leverage at most 75. Nobody else can read your Pick.
4. **Lock.** At the deadline the crank calls `tick`. It reads the 8 oracle feeds inside the program, stamps entry prices, auto-picks for anyone who didn't submit, derives the House's legs from the VRF seed plus the lock slot, and makes every Pick public.
5. **Battle (5 min).** Prices move. You get 12 moves, each with a 3 s cooldown and a 25-point fee: CASH OUT (freeze a leg), FLIP (reverse it), BOOST (double leverage, once per match) and SWAP (move it to another board token). A leg that moves 1/leverage against you is liquidated.
6. **Settle.** At the bell the crank scores everyone. `finalize` commits and undelegates to Solana, and `payout` pays the winner from the Vault (2% rake, ties refund). If the rollup ever goes down, `refund` opens after 2 hours.

| Draft (picks sealed) | Battle | Result and payout |
|---|---|---|
| ![Draft](media/draft.webp) | ![Battle](media/battle.webp) | ![Result](media/result.webp) |

## Why it couldn't exist without Ephemeral Rollups

| Need | Without an ER | With MagicBlock |
|---|---|---|
| Hidden picks | Every Solana account is public, so any bot reads your picks and fades them | TEE Private Ephemeral Rollup: per-account read permissions, made public by the crank at lock |
| Real-time moves | A fee, a wallet popup and a 400 ms block per move, while prices tick every 50 to 200 ms | Rollup transactions with no fee and no popup (burner key) |
| Fair board | Whoever picks the board can rig it | MagicBlock VRF deals it, and the callback is gated by the scoped VRF identity |
| A clock | A server or keeper has to lock and settle, and must be trusted | A Hydra crank calls an idempotent `tick` every 0.5 s, and any client can call it too |
| Prices | The client or a server would send them | The program reads MagicBlock pricing-oracle accounts (Pyth Lazer) inside the rollup, pinned by address and age-checked |

## Architecture

![Architecture](media/architecture.svg)

## Measured on devnet

- VRF request to dealt board: about 3 to 4 s
- A stranger reading a Pick during the draft gets `null`. After the lock it reads 152 bytes (public)
- Lock and settle are executed by the crank on time
- Rollup transactions cost 0 fees. From West Africa they take about 0.9 to 1.3 s from send to confirmation, mostly network round trip
- A full match, from create to payout, takes about 6 minutes: 5 transactions on Solana, the rest on the rollup

Proof transactions for one complete match are on the [`/how`](https://frontrunner-blitz.vercel.app/how) page and in `web/src/game/data/proof.json`.

## Repo layout

```
programs/frontrunner/   Anchor program (ephemeral-rollups-sdk 0.18.2: anchor, access-control, crank, vrf)
  src/lib.rs            instructions and account contexts
  src/logic.rs          pure scoring, board dealing, House personas (unit-tested)
web/                    Next.js 15 app (Tailwind 4, motion, zustand, howler, canvas-confetti)
  src/store/match.ts    match controller: reads Solana or the TEE, drives delegate/begin/tick/finalize/payout
  src/app/pitch/        the pitch deck
  scripts/e2e.mjs       headless end-to-end match on devnet + TEE
  scripts/ui-test.mjs   plays a full match through the real UI with headless Edge
  scripts/ui-duel.mjs   two browsers play a duel
shared/                 assets.json (16 oracle feeds), game.json (constants)
```

## Run it

```bash
cd web && npm i
echo 'FRONTRUNNER_FAUCET_KEYPAIR=[...]' > .env.local   # devnet key that drips test SOL
npm run dev
```

Program: `anchor build`, then deploy with an Agave CLI that matches devnet (4.5.x). Unit tests: `cargo test -p frontrunner --lib`.

## Limits

- Devnet only. Stakes are 0.01 or 0.05 test SOL.
- Duel mode works. Royale (4 seats) is in the account layout but not in the UI.
- Burner wallet only (stored in the browser). Wallet adapter plus session keys is the next step.
