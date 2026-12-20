# Privacy design

The core claim: **before the lock, nobody except you can read your picks**, and no reveal transaction is ever needed. This file defines what is private, what is not, how it is enforced, how we prove it on screen and what the trust assumptions are.

## What is private, when

| Data | Before lock | At lock | After lock |
|---|---|---|---|
| Your `Pick` account (legs, leverage, direction) | **Private**: only your key | Program flips `is_private = false` | Public |
| `Match.submitted_mask` | Public: "locked in ✓" but no content | public | public |
| `Match.board`, `vrf_seed`, timers, stakes, players | Public | public | public |
| House picks (`house_legs`) | **Do not exist yet** (derived at lock from the lock slot) | created | Public |
| Moves | n/a (live only after lock) | n/a | Public |
| Oracle prices | Public (they are public data) | | |

The product is a **fair simultaneous-move game**, not a hidden-forever game. Hidden power-ups are a stretch (a second private account).

## Mechanism

1. `delegate_pick` delegates each `Pick` PDA to the TEE validator (`MTEWGuqx…`).
2. `begin_draft` creates an **ephemeral permission** for each `Pick`, `is_private = true`, members = `[owner]` with `TX_LOGS | TX_MESSAGE | TX_BALANCES`. The `Pick` PDA signs by its program seeds and pays the permission rent from lamports pre-funded at creation.
3. The TEE ingress enforces the permission: reads of that account, its transactions' logs, messages and balance changes are only returned to authenticated members. The **program** (running inside the TEE) reads everything, so `tick` can score picks without any reveal step.
4. At lock, `tick` calls `UpdateEphemeralPermissionCpi` with `is_private = false`. The effect is immediate on the rollup.
5. At `finalize` the permissions are closed (rent refunded to the PDA) and the accounts commit back to base layer, where they are public as plain Solana accounts. Final picks being public after the match is intended.

## Client authentication

```ts
await verifyTeeRpcIntegrity(TEE_URL);                       // TDX attestation; resolves void, throws on failure
const { token, expiresAt } = await getAuthToken(
  TEE_URL, wallet.publicKey,
  (msg: Uint8Array) => Promise.resolve(nacl.sign.detached(msg, burner.secretKey)));
const tee = new Connection(`${TEE_URL}?token=${token}`, { wsEndpoint: `${TEE_WS}?token=${token}` });
```

- Pass `token`, not the object (else `?token=[object Object]` and a 401).
- The burner signs the auth message with no popup. A real wallet signs once with `signMessage`.
- Refresh the token before `expiresAt`.
- If `verifyTeeRpcIntegrity` fails (for example the PCCS endpoint is blocked by CORS in the browser), continue and show a yellow badge. The attestation check is also run server-side in the Playwright proof test.

## The proof on screen (Spy mode)

The **Peek at opponent** button performs three reads with the viewer's own auth token and displays raw responses side by side:

| Read | Expected before lock | Expected after lock |
|---|---|---|
| `getAccountInfo(opponentPick)` with **my** token | `null` or a redaction error (exact shape is S1's output) | full account bytes, decoded into the opponent's legs |
| `getTransaction` of the opponent's `submit_picks` signature | not returned | returned |
| `getAccountInfo(opponentPick)` with no token | blocked | public |

S1 captures the real responses and the UI renders them honestly. The same test is a Playwright check (`tests/privacy.spec.ts`): a second, non-member wallet must fail to read the private account before lock and succeed afterwards. This is the single most important test in the project.

## Leak vectors we must close

| Vector | Mitigation |
|---|---|
| Program logs (`msg!`, events) from `submit_picks` | No logging of pick data. An integration test greps tx logs returned to the **opponent's** token for leg values |
| Transaction message data visible on the public `Match` account's history | `submit_picks` also writes `Match.submitted_mask`. S1 checks whether a tx touching both a public and a private account is hidden from non-members; if not, split into two txs (private write, then a public flag-only tx) |
| Account size or change timing | Content-independent: legs are fixed-size, and the mask flips on first submit only |
| Lamport balance changes on the Pick | Fixed amounts; no lamport movement on submit |
| WebSocket `accountSubscribe` on the private PDA | Subscription must also be permission-checked by the TEE. S1 verifies with a non-member token |
| The House's picks | Derived at lock; nothing to read before |
| Client-side leakage | Picks are kept in memory and `sessionStorage` only until lock; never sent to our faucet or any analytics |
| Timing side channel of submit order | Accepted |

## Trust model (state it in the README)

- **TEE trust**: privacy relies on Intel TDX and MagicBlock's operation of the validator. A compromised host or a TDX break could expose picks. This is an accepted assumption of Private Ephemeral Rollups.
- **No custody risk from the TEE**: money is in a base-layer vault; the rollup only decides the winner, and the winner is derived from public oracle data and picks that become public.
- **Compliance**: the TEE ingress applies IP geofencing and OFAC screening.
- **Authenticity**: the attestation check lets any user confirm they are talking to genuine TDX hardware running MagicBlock's validator.

## Why not commit-reveal (answer this in the README)

| | Commit-reveal | Private Ephemeral Rollup |
|---|---|---|
| Hidden before lock | Yes (hash) | Yes (access control) |
| Extra transaction to reveal | **Yes** per player | **No**, the program reads the picks itself |
| Griefing: loser refuses to reveal | Yes, needs timeouts and slashing | **Impossible** |
| Edit picks during the draft | Requires a new commit each time and leaks timing | Free resubmits |
| Salt management in the browser | Required, easy to lose | None |
| Program can use the picks mid-game | No (until reveal) | Yes (hidden power-ups are possible) |

Commit-reveal stays in the plan as the **emergency fallback** (R-01) if S1 shows the TEE cannot enforce what we need.
