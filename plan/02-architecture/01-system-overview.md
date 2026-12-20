# System overview

## Layers

```
                       ┌──────────────────────────── Browser (Next.js) ───────────────────────────┐
                       │  burner wallet · zustand store · sounds/animation · oracle WS subscriber  │
                       └──────┬───────────────────┬──────────────────────┬────────────────────────┘
                              │ signed txs        │ signed txs + token   │ read-only (public)
                              ▼                   ▼                      ▼
        ┌──────────────────────────┐   ┌───────────────────────────────────────────────┐
        │  Solana devnet (base)     │   │  MagicBlock PRIVATE EPHEMERAL ROLLUP (TEE)    │
        │                           │   │  devnet-tee.magicblock.app  (Intel TDX)       │
        │  Frontrunner program      │◄──┤  same program, delegated accounts             │
        │  Config · House · Vault   │   │   Match (public)   Pick×N (private → public)  │
        │  Match/Pick (undelegated) │──►│   EphemeralPermission accounts                │
        │  VRF request ─► oracle ─┐ │   │   Hydra crank "tick" (public cranker)         │
        │  callback_deal ◄────────┘ │   │   Oracle feed accounts (50–200 ms updates)    │
        │  delegation program       │   │   moves: 10 ms, 0 fee                         │
        └───────────▲───────────────┘   └───────────────────────┬───────────────────────┘
                    │ commit_and_undelegate (finalize)          │
                    └───────────────────────────────────────────┘
```

## What lives where

| Thing | Layer | Why |
|---|---|---|
| Stakes (lamports) | **Base** `Vault` PDA, never delegated | Money never depends on rollup liveness. Refund works if the ER dies |
| House bankroll | **Base** `House` PDA | Same |
| Match state | Base until delegated, then **TEE**, then back to base | Needs 10 ms updates during play, canonical result on Solana |
| Pick accounts | Base (empty) → **TEE, private** → public at lock → base | The privacy core |
| Board dealing | **Base** VRF request and callback | Documented, audited path. Done before delegation |
| Clock | **TEE** Hydra crank `tick` + client fallback | No server |
| Prices | **TEE** oracle feed accounts, read by the program | 50 to 200 ms |
| Payout | **Base** `payout` after `finalize` | Settles on Solana |

## Lifecycle of one match

| # | Step | Layer | Who signs | Notes |
|---|---|---|---|---|
| 1 | `create_match` (init Match, Vault, creator Pick, deposit stake, request VRF) | base | creator (burner) | one tx |
| 2 | VRF oracle calls `callback_deal` → board, seed. In House mode it also joins the House (moves House stake into Vault) | base | oracle | 1 to 3 s |
| 2b | Duel only: `join_match` (init joiner Pick, deposit stake) | base | joiner | |
| 3 | `delegate_match`, `delegate_pick` × N to the TEE validator | base | any player | delegation record and buffer accounts |
| 4 | `begin_draft`: create private permissions, set clock, create crank | TEE | any player | Match PDA and Pick PDAs sign by seeds |
| 5 | `submit_picks` (0..n times) | TEE (token URL) | player, burner | zero fee |
| 6 | `tick` at `draft_end`: snapshot entry prices, autopick, House picks, flip permissions public → Live | TEE | crank or any client | |
| 7 | `play_move` (0..12 per player) | TEE | player | zero fee |
| 8 | `tick` at `end`: snapshot exit prices, score, winner → Settled | TEE | crank or any client | |
| 9 | `finalize`: close permissions, commit and undelegate Match and Picks | TEE → base | any client | state lands on base |
| 10 | `payout` | base | any (usually the winner's client) | pays winner, rake, House |

Failure handling at every step is in `04-delivery/02-risk-register.md` and `02-architecture/06-security-and-fairness.md`.

## Connections the client opens

| Name | URL | Use |
|---|---|---|
| `base` | `https://api.devnet.solana.com` (or Helius devnet) | create, join, delegate, payout, refund |
| `tee` | `https://devnet-tee.magicblock.app?token=<token>` and the WS equivalent | everything on the rollup, plus oracle feed subscriptions |
| `teePublic` | `https://devnet-tee.magicblock.app` | public reads (Match account, oracle) before a token exists, and the "Spy" negative control |

The Magic Router is not used for TEE-delegated accounts [verified: it reports `delegated to unknown ER node` for a feed].

## Timing model

- Source of truth for deadlines: `Match.draft_end_ts` and `Match.end_ts` in unix seconds from the rollup's `Clock`.
- The client estimates the rollup clock offset by comparing `Date.now()` to `context.slot`-adjacent block times from `getBlockTime`, recomputed every 10 s, so timers do not drift with the user's PC clock.
- The crank is slot-based (~130 slots/s measured). We schedule `start_slot` as `Clock::slot + 130 * seconds_until_first_tick`, with `interval_slots = 130` and `remaining` generous, and `tick` is idempotent and time-gated, so slot-rate error just means a tick fires a bit early (no-op) or late (acts).
