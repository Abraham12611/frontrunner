# Security and fairness

Devnet game with test SOL, but the design should still be right. This is also something judges ask about.

## Money safety

| Property | How |
|---|---|
| Stakes never depend on the rollup | They sit in a base-layer `Vault` PDA that is never delegated |
| Refund if the rollup dies or a match stalls | `refund` after 7,200 s uses only `Vault` data; `Match` may be stale because it is delegated |
| No double pay | `vault.paid` and `vault.refunded` flags, checked first in both `payout` and `refund` |
| A late commit cannot steal after a refund | `payout` also requires `!vault.refunded`; the stakes were returned already |
| Rake cannot exceed 2% | Constant, checked in code and in tests |
| House can be drained? | One stake per match, at most 5 live matches by balance check (`house.lamports >= 5 * stake`), stake is a fixed pair of values, new matches refuse when low |
| Winner derivation is not user-controlled | `scores` come from `tick` using oracle accounts pinned by address and owner. `winner_mask` is a pure function of `scores` |
| Payout address | From `Match.players`, which the program wrote at join time |

## Oracle safety

- Feeds are pinned by address (`POOL[i].feed`), owner checked (`PriCems5…`), `price > 0`, and `now - publish_time <= 30 s`.
- Clients pass the feed accounts, but `play_move` and `tick` verify each key against the board mapping, so a client cannot supply a fake price account.
- A newly created feed starts with price 0 (docs warning): `price > 0` catches it.

## Fairness

| Concern | Position |
|---|---|
| Board predictability | VRF with onchain proof verification. Board is final before any pick exists |
| House picks predictable | Derived from `vrf_seed` (public) **and** `lock_slot` plus `lock_ts` (unknown until lock). Someone who can predict the exact slot of the lock transaction could in theory pre-compute House picks. The lock is time-gated at ±1 s and slot rate varies, so this is infeasible for a human. We disclose it. Stretch: a second VRF at `begin_draft` seeded inside the TEE |
| Last-millisecond price sniping | Moves close 3 s before the end. Prices at settle are read at the same tx as the winner computation |
| One side acts on a fresher price | All reads are of the same rollup state; both players' txs are serialized by the sequencer |
| Collusion in Duel | Out of scope on devnet; stakes are test SOL |
| Sybil farming of the House | Devnet only. Faucet rate limit; House stake is fixed |

## Abuse and DoS

| Vector | Mitigation |
|---|---|
| Spamming `submit_picks` or `play_move` | Per-player cooldown and counters are in program state. `submit_picks` is idempotent and cheap |
| Spamming `tick` | Time-gated and idempotent; extra calls are no-ops |
| Creating thousands of matches | Each costs the creator a stake plus rent budget. House refuses beyond its limit. Faucet is rate-limited |
| Faucet drain | One drip per wallet per hour, 0.2 SOL, server-side limiter by IP and wallet, daily cap, kill switch env var |
| Leaking picks through logs | `submit_picks` logs nothing about legs; verified by a test that reads the tx as a non-member |

## Keys and secrets

| Key | Where | Purpose |
|---|---|---|
| Program keypair | `keys/frontrunner-program.json` (git-ignored), backed up to the laptop and a password manager | Program id and upgrade authority |
| `frontrunner-deployer` | `keys/` (git-ignored) | Deploys, funds the House, receives treasury if configured |
| `frontrunner-faucet` | `keys/` (git-ignored); the **only** key in Vercel (sensitive env) | Drips test SOL to burners |
| `frontrunner-test` | `keys/` (git-ignored) | Soak tests and e2e |
| Monvex and Averon keys | **Never used** | Isolation |

Rules: `keys/` and `.env*` are in `.gitignore` before the first key is created. No private key in logs, screenshots or the video. The repo goes public before submission, so a `git log -p | grep` check for secrets is a checklist item.

## Privacy and compliance notes (README)

- Privacy rests on Intel TDX and MagicBlock's TEE operation; say so plainly.
- The TEE ingress applies IP geofencing and OFAC screening; some jurisdictions cannot use private matches.
- Devnet SOL has no value. No promotion, odds or real-money claims. The game is skill-based but we avoid gambling language ("stake", "pot" are fine; no "bet" on marketing pages).

## Threat model summary

| Actor | Can do | Cannot do |
|---|---|---|
| Opponent | Read public data, send their own txs, try to read your pick | Read your pick before lock, change your picks, move your funds |
| Spectator | Read the match after lock | Anything before lock beyond "N players, M locked in" |
| Anyone | Call `tick`, `finalize`, `payout`, `refund` | Alter results (they are deterministic functions of state and oracles) |
| Malicious client | Pass wrong accounts | Succeed: all feed and PDA accounts are validated |
| MagicBlock operator / TEE break | Read private picks before lock | Take funds (vault is on base) or change the rules |
| Us (admin) | Pause new matches, set treasury | Touch stakes in live matches |
