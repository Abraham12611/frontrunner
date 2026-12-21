# Frontrunner

**Five-minute blind trading duels on a MagicBlock Ephemeral Rollup.** Draft three leveraged crypto bets in secret, then fight live prices for five minutes with free, instant moves. The highest portfolio takes the pot.

- Live app: https://frontrunner-blitz.vercel.app (Solana devnet, test SOL only)
- Program: [`3hQEkcT2bcmjicgzCjXzgxKQJDHBaR4yb3jjZ6UhMkiv`](https://explorer.solana.com/address/3hQEkcT2bcmjicgzCjXzgxKQJDHBaR4yb3jjZ6UhMkiv?cluster=devnet) on devnet, delegating to the MagicBlock TEE validator `MTEWGuqxUpYZGFJQcp8tLN7x5v9BSeoFHYWQQ3n3xzo`
- Built for MagicBlock Solana Blitz v11, "Play the Market"

## How a match works

1. **Deal.** `create_match` escrows your stake in a base-layer Vault PDA and requests MagicBlock VRF. The VRF callback deals 8 tokens from a pool of 16 (8 majors, 8 memes; at least 3 of each). In House mode the House posts its own stake from its bankroll PDA.
2. **Delegate.** The Match and your Pick account are delegated to MagicBlock's TEE validator.
3. **Draft blind (30 s).** `begin_draft` makes every Pick account private (ephemeral permission, owner is the only member) and schedules a Hydra crank. You pick 3 legs: token, LONG or SHORT, leverage 1 to 50x, total leverage at most 75. Nobody else can read the account.
4. **Lock.** At the deadline the crank calls `tick`: it reads the 8 oracle feeds inside the program, stamps entry prices, auto-picks for anyone who did not submit, derives the House's legs from the VRF seed plus the lock slot, and flips every Pick public.
5. **Battle (5 min).** Prices move. You get 12 moves, 3 s cooldown, 25 points each: CASH OUT (freeze a leg), FLIP (reverse it), BOOST (double leverage, once), SWAP (move it to another board token). A leg that loses 1/leverage is liquidated.
6. **Settle.** At the bell the crank scores everyone. `finalize` commits and undelegates to Solana, and `payout` pays the winner from the Vault (2% rake, ties refund). If the rollup ever disappeared, `refund` opens after 2 hours.

## Why it could not exist without Ephemeral Rollups

| Need | Without an ER | With MagicBlock |
|---|---|---|
| Hidden picks | Every Solana account is public; any bot reads your picks and fades them | TEE Private Ephemeral Rollup: per-account read permissions, flipped public by the crank at lock |
| Real-time moves | A fee, a wallet popup and a 400 ms block per move; prices tick every 50 to 200 ms | Rollup transactions with no fee and no popup (burner key) |
| Fair board | Whoever picks the board can rig it | MagicBlock VRF deals it, callback gated by the scoped VRF identity |
| A clock | A server or keeper has to lock and settle, and must be trusted | Hydra crank calls an idempotent `tick` every 0.5 s; any client can also call it |
| Prices | The client or a server would send them | The program reads MagicBlock pricing-oracle accounts (Pyth Lazer) inside the rollup, pinned by address, age-checked |

## Measured on devnet (2026-12-21)

From `web/scripts/e2e.mjs`, evidence in `evidence/e2e-*.json`, and the UI run in `evidence/ui/`:

- VRF request to dealt board: 2.8 s and 4.1 s
- Stranger reading a Pick during the draft: `null`. After lock: 152 bytes (public)
- Lock and settle executed by the crank on time (settle landed at `end_ts` to the second)
- Rollup transactions from a laptop in West Africa, send to confirmed: about 0.9 to 1.3 s, most of it network round trip (`getLatestBlockhash` alone is ~300 ms). Fees: 0
- Full match, create to payout: about 6 minutes, 5 base-layer txs and the rest on the rollup

Proof transactions for one complete match are listed on the in-app `/how` page and in `web/src/game/data/proof.json`.

## Repo layout

```
programs/frontrunner/   Anchor program (ephemeral-rollups-sdk 0.18.2: anchor, access-control, crank, vrf)
  src/lib.rs            instructions and account contexts
  src/logic.rs          pure scoring, board dealing, House personas (unit-tested)
web/                    Next.js 15 app (Tailwind 4, motion, zustand, howler, canvas-confetti)
  src/store/match.ts    match controller: reads base or TEE, drives delegate/begin/tick/finalize/payout
  scripts/e2e.mjs       headless end-to-end match on devnet + TEE
  scripts/ui-test.mjs   plays a full match through the real UI with headless Edge
shared/                 assets.json (16 oracle feeds), game.json (constants)
plan/                   product, architecture and delivery plan
assets/                 art and audio pipeline (Fish Audio image, SFX and voice models)
```

## Run it

```bash
cd web && npm i
echo 'FRONTRUNNER_FAUCET_KEYPAIR=[...]' > .env.local   # devnet key that drips test SOL
npm run dev
```

Program build and deploy run on a Codespace (`scripts/box/ship.sh`): Anchor 1.2.2, SBPF v3, deployed with Agave CLI 4.5.0 to match devnet.

## Art and sound

All art (coins, cards, buttons, avatars, backgrounds) was generated with Fish Audio's image models and keyed out with `scripts/process-assets.mjs`. Sound effects come from Fish's sound-effect model and library, and the announcer voice from Fish text-to-speech.

## Limits

- Devnet only. Stakes are 0.01 or 0.05 test SOL.
- Duel mode works; Royale (4 seats) is in the account layout but not in the UI.
- Burner wallet only (stored in the browser). Wallet-adapter plus session keys is the next step.
