# Client architecture (Next.js)

## Principles

1. The browser talks to the chain directly. The only server code is `/api/faucet` (devnet SOL drip) and optional OG images.
2. The chain is the source of truth; the store is a cache. On every reload the page rebuilds state from accounts.
3. Never block the UI on a transaction. Optimistic UI plus a short "pending" state.
4. Timers use chain time, not the PC clock.
5. Sound and animation are first-class: they live in a small event bus, not scattered in components.

## Folder layout (`web/`)

```
web/
  src/app/
    layout.tsx  page.tsx  how/page.tsx  play/page.tsx  match/[id]/page.tsx
    api/faucet/route.ts
  src/components/   AssetCard LegSlot BudgetBar TimerRing PortfolioBar LegCard MoveBar EventFeed
                    SpyPanel PackRip Announcer WalletChip ResultCard StackBadge ...
  src/game/         constants.ts (from shared/game.json)  score.ts (TS port of the Rust math)
                    scoring.test.ts (golden vectors)  persona.ts  assets.ts (from shared/assets.json)
  src/chain/        connections.ts   wallet.ts (burner)   program.ts (Anchor client + IDL)
                    pdas.ts   tee-auth.ts   oracle.ts (feed decoder + WS)   tx.ts (send/confirm/retry)
                    kick.ts (tick/finalize/payout fallback)
  src/store/        match.ts (zustand)  settings.ts  events.ts (bus)
  src/audio/        sfx.ts (howler sprites)  announcer.ts
  src/fx/           confetti.ts  shake.ts  haptics.ts
  public/art/ public/sfx/ public/announcer/
```

## Connections (`chain/connections.ts`)

```ts
export const base = new Connection(BASE_RPC, "confirmed");
export const teePublic = new Connection(TEE_URL, "confirmed");
export function makeTee(token: string) {
  return new Connection(`${TEE_URL}?token=${token}`, { commitment: "confirmed", wsEndpoint: `${TEE_WS}?token=${token}` });
}
```

## Wallet (`chain/wallet.ts`)

- **Burner**: `Keypair.generate()` saved to `localStorage["frontrunner-burner-v1"]`. Used by default. `signTransaction`, `signMessage` (nacl), no popups.
- **Wallet adapter** (stretch): Phantom/Solflare via `@solana/wallet-adapter-react`. Base-layer txs need signatures; rollup txs use a **session key** (stretch) so there are still no popups during a match.
- Funding: `POST /api/faucet {wallet}` drips 0.2 SOL once per wallet per hour from a server key (only key on Vercel, `FRONTRUNNER_FAUCET_KEYPAIR`), and a link to the public devnet faucet as a fallback.

## State (`store/match.ts`)

One match at a time. Fields: `matchId`, `match` (decoded public account), `myPick` (decoded private account), `oppPick`, `prices` (map slot to latest `{px, ts}`), `chainOffsetMs`, `phase` (derived), `events[]`. Derived selectors: `myScore`, `oppScore`, `leader`, `timeLeft`, `canMove`, `cooldownLeft`.

## Data flow

| Need | Source | Cadence |
|---|---|---|
| Match account | `teePublic.onAccountChange(match)` (WS) with a 2 s polling fallback | push |
| My pick | `tee.onAccountChange(myPick)` | push |
| Opponent pick | after lock, same subscription via `teePublic` | push |
| Prices | `teePublic.onAccountChange(feedPda)` for the 8 board feeds | 50 to 200 ms push |
| Board art and metadata | static `assets.ts` | none |

Phase is derived from `match.status` plus the chain clock, not from local timers.

## Transaction pipeline (`chain/tx.ts`)

`send(connection, ixs, signers, { skipPreflight })` builds a legacy tx, uses a recent blockhash fetched from the same connection, signs with the burner and sends. For the rollup: `skipPreflight: true`, confirm via WS `signatureSubscribe`, retries on blockhash errors. It exposes a `latencyMs` measurement stored for the README ("median 40 ms") and shown in a small debug HUD (`?debug=1`).

Create/join/delegate flows are small state machines with visible steps (see `/play`), because they touch two layers.

## Timers and the chain clock

`chainOffsetMs = (getBlockTime(slot) * 1000) - Date.now()` sampled every 10 s from `tee`; `now_chain = Date.now() + chainOffsetMs`. `TimerRing` renders from `draft_end_ts` and `end_ts`. Within 1 s after a deadline the client calls `tick` (see below), with 0 to 400 ms of random jitter to avoid both players sending at once.

## The fallback kicker (`chain/kick.ts`)

- After `draft_end_ts + 0.5 s` and `status == Drafting`: call `tick` (any client).
- After `end_ts + 0.5 s` and `status == Live`: call `tick`.
- When `status == Settled`: call `finalize`.
- When the Match account is back on base with `status == Finalized`: call `payout`.
- Each step is idempotent and cheap; failures are swallowed and retried.

## Audio (`audio/sfx.ts`)

Howler sprite sheet for short effects plus individual files for long ones. A global `unlock()` on first gesture. Master mute and per-category volume (UI, battle, announcer, ambience) in `settings`. The event bus maps game events to sounds and animations, for example `bus.emit("lock")` triggers the clunk, shockwave and haptic.

## Performance

- Memoise `LegCard` per leg and update values with `requestAnimationFrame` batches, not on every WS message.
- Sparklines are canvas, not SVG, with a 60-sample ring buffer per feed.
- Images are pre-sliced WebP, sprite sheets for coins. `next/image` with `unoptimized` for static exports is fine.
- Keep the first load under 250 kB JS on `/` (the Solana libs load on `/play` only, via dynamic import).

## Testing hooks

`window.__frontrunner` exposes `state()` and `forceTick()` in non-production builds for Playwright. The privacy proof test uses two independent `Keypair`s and the `teePublic` connection.

## Deployment

Vercel project `frontrunner` from `web/`. Env: `NEXT_PUBLIC_BASE_RPC`, `NEXT_PUBLIC_TEE_URL`, `NEXT_PUBLIC_PROGRAM_ID`, `FRONTRUNNER_FAUCET_KEYPAIR` (sensitive). No operator or deployer key ever goes to Vercel.
