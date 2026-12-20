# Testing strategy

The privacy claim, the money paths and the scoring math must be provably right. Everything else is tested by playing it.

| # | Level | What | Tool | Where it runs | Gate |
|---|---|---|---|---|---|
| T1 | Unit (fast) | Scoring math: leg value, liquidation, each move, portfolio, tie. Truncation toward zero. i128 bounds | Rust `cargo test --lib` | box (seconds) | G1 |
| T2 | Golden vectors | 300 cases from the TS reference (`scripts/gen-vectors.ts`) consumed by Rust and TS. Both must match exactly | cargo + vitest | box and laptop | G1 |
| T3 | Unit | Oracle decoder against `fixtures/feed-{sol,bonk,pepe}.json`: price, publish_time, wrong owner, wrong key, price 0, stale | cargo | box | G1 |
| T4 | Unit | Board shuffle: 8 distinct, at least 3 memes and 3 majors, uniform-ish over 10,000 seeds. Persona generation: sum(lev) <= 75, deterministic | cargo | box | G1 |
| T5 | Unit | Payout math: winner, rake 2%, House win, tie, odd lamports, never creates lamports | cargo | box | G1 |
| T6 | Integration (devnet + TEE) | `scripts/e2e-match.ts`: create, VRF callback, delegate, begin_draft, submit, tick lock, moves, tick settle, finalize, payout. Asserts balances. Records latencies and signatures | tsx | box | G1 |
| T7 | **Privacy** (devnet + TEE) | Three actors: player A, player B, outsider C. Before lock, C and B cannot read A's pick, its tx, or subscribe to it; A can. After lock, everyone can. Also grep the tx logs visible to B for leg bytes | tsx or Playwright | box | G1, re-run at G4 |
| T8 | Refund path | Create a match, delegate, never finish; fast-forward is impossible on devnet, so test `refund` with a **test-only build constant** `REFUND_AFTER_S = 20` on a throwaway deployment (or a feature flag) and `cancel_open` on the real one | tsx | box | G2 |
| T9 | Crank | `tick` fires without any client for 3 consecutive matches (the kicker disabled). Log which actor landed the tick | tsx | box | G1 |
| T10 | UI e2e | Playwright judge path against the deployed site: landing, play vs House, pick, lock, move, wait for result, check payout. Screenshots into `docs/` and `evidence/` | Playwright | box | G3 |
| T11 | Soak | 50 matches in sequence, then 10 in parallel. Randomised picks and moves. Counts success rate, median and p95 tx latency, any stuck state | tsx | box | G4 |
| T12 | Manual juice QA | Checklist of J1 to J19 in `01-product/05-ux-juice-and-brand.md`, on desktop Chrome and a phone | human or agent with screenshots | | G3 |
| T13 | Mobile and a11y smoke | 390x844 viewport, keyboard focus, reduced-motion | Playwright | box | G4 |
| T14 | Security grep | No secrets in git history; no `msg!` of picks; no env leakage in the client bundle | scripts | laptop | before going public |

## Rules

- A red T1 to T5 blocks every deploy.
- T7 failing means privacy is not real: stop and fix or invoke the fallback (R-01). Never ship a README claim that T7 does not back.
- Devnet is flaky: tests retry network calls up to 3 times with backoff and record the final error. Flakes are counted, not hidden.
- Each test run writes a JSON file in `evidence/` (timestamp, commit, results). The README links the latest soak and privacy results.
- Keep T6 under 90 seconds so it can run after every program change.

## What "done" means for each phase

| Phase | Tests that must be green |
|---|---|
| P0 | S0 compile, S1 to S4 evidence files exist |
| P1 | T1 to T9 |
| P2 | T10 passes for vs House with a burner |
| P3 | T12 checklist complete, T10 includes a move and a Duel run |
| P4 | T11, T13, T14, T7 re-run on the final deployment |
