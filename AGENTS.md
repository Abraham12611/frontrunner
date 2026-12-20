# AGENTS.md: how to work on Frontrunner

Read this first. It is written for a fresh agent or a human who must resume with no memory.

## What this is

**Frontrunner**: a 5-minute blind portfolio duel on Solana, built for **MagicBlock Solana Blitz v11 ("Play the Market", Entertainment Finance)**. Hidden picks (Private Ephemeral Rollup), VRF-dealt board, real-time oracle, zero-fee instant moves, Hydra-crank settlement, base-layer escrow. Devnet only.

**Hard deadline: Tue 22 Dec 2026, 11:00 CET.** Internal submit target: Tue 09:30 CET. Check the clock before planning anything (`Get-Date`).

## Where things are

| Need | File |
|---|---|
| Whole plan, status, what we need from the human | `plan/README.md` |
| **What to do next and when** | `plan/04-delivery/01-build-plan.md` |
| **What is done** | `plan/04-delivery/04-progress-tracker.md` |
| Decisions and open questions | `plan/00-context/04-decisions-log.md` |
| Game rules and math | `plan/01-product/02-game-design.md` |
| Program spec (accounts, instructions) | `plan/02-architecture/02-onchain-program.md` |
| Privacy design and the proof test | `plan/02-architecture/03-privacy-design.md` |
| MagicBlock facts, endpoints, snippets, gotchas | `plan/00-context/02-research-brief.md`, `plan/02-architecture/04-magicblock-integration.md` |
| UX, juice, brand | `plan/01-product/05-ux-juice-and-brand.md` |
| Assets (Fish credits expire Dec 22 01:01 UTC) | `plan/03-tech/06-asset-pipeline.md` |
| Risks and fallbacks | `plan/04-delivery/02-risk-register.md`, build plan "Fallbacks" |
| Submission text and checklist | `plan/04-delivery/03-submission-kit.md` |
| Asset pool and feed addresses | `shared/assets.json` |
| Game constants | `shared/game.json` |

## Non-negotiables

1. **Never compile Rust or run a validator on the laptop.** Use the Codespace (`scripts/cs.ps1`). Light Node work (Next dev server, vitest, sharp) is fine locally.
2. **Never use the Monvex or Averon keys or program ids.** Frontrunner has its own wallets in `keys/` (git-ignored).
3. **Never put the deployer or program key on Vercel or in git.** Only the faucet key goes to Vercel (sensitive env).
4. **Never log pick data in the program.** Privacy is the product.
5. **Do not claim in the README or video what `evidence/` does not show.** Automated soak matches are labelled as such, never counted as users.
6. **Pin `ephemeral-rollups-sdk` to 0.18.x.** The TEE runs validator 1.1.1.
7. When a spike fails, switch to its fallback within 45 minutes (build plan).
8. Update the progress tracker at every gate.

## Quick facts

- TEE devnet: `https://devnet-tee.magicblock.app`, validator `MTEWGuqxUpYZGFJQcp8tLN7x5v9BSeoFHYWQQ3n3xzo`. Private reads need `?token=<token>` from `getAuthToken` (pass `.token`, not the object).
- Oracle feeds (verified live on the TEE) are PDAs of `PriCems5tHihc6UDXDjzjeawomAwBduWMGAi8ZUjppd`; price i64 LE at byte 73, publish time i64 LE at byte 93; use our own exponent from `shared/assets.json`.
- The Magic Router does not know TEE delegations. Open explicit connections.
- Slot rate on the TEE is about 130/s; crank `start_slot` is absolute.
- Equities feeds are stale outside market hours: excluded.

## Commands (PowerShell, from the repo root)

```powershell
./scripts/cs.ps1 status | start | stop
./scripts/cs.ps1 run 'cargo test --lib'                 # single quotes so PowerShell does not expand $()
./scripts/cs.ps1 run 'anchor build'
./scripts/cs.ps1 bg 'npx tsx scripts/soak.ts 50' soak.log ; ./scripts/cs.ps1 log soak.log 40
./scripts/cs.ps1 pull-artifact target/idl/frontrunner.json ./web/src/chain/
cd web; npm run dev                                      # laptop, one process
cd web; vercel deploy --prod --yes
```

## Windows and encoding gotchas

- Write files with the editor tool or `[IO.File]::WriteAllText(p, text, (New-Object System.Text.UTF8Encoding($false)))`. `Set-Content` on Windows PowerShell adds BOMs and mojibake.
- Paths with `[id]` need `-LiteralPath` (or write with the editor tool).
- `gh codespace ssh` prints NativeCommandError noise on stderr; judge by the output and exit status.
- Bash `grep -E` with `|` inside PowerShell strings: wrap in single quotes.

## Style

Short, direct commit messages (`feat(program): ...`). Keep functions small; scoring math is pure and mirrored in Rust and TS with golden vectors. Comments say why. Copy: plain words; technical terms only in tooltips and `/how`.

## If you are behind schedule

Follow the cut list at the bottom of `plan/04-delivery/01-build-plan.md`. The minimum winning slice is never cut.
