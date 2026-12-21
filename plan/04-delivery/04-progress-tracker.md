# Progress tracker

Legend: `[ ]` not started, `[~]` in progress, `[x]` done and verified, `[!]` blocked, `[-]` cut (write the reason).
Update at every gate and when a task closes. Columns: ID, task, owner (A agent, H human), status, started, done, evidence.

## 1. Open questions (from `00-context/04-decisions-log.md`)

| ID | Question | Status | Answer |
|---|---|---|---|
| Q1 | ~10 devnet SOL to the deployer | [ ] | |
| Q2 | Repo visibility: private now, public Tue ~06:00 | [ ] | default yes |
| Q3 | X handle and teammates' Telegram handles | [ ] | |
| Q4 | Who records the video; time slot Tue 06:30 to 08:30 | [ ] | |
| Q5 | Is the human in a TEE-blocked jurisdiction? | [ ] | |
| Q6 | OK to spend ~80k to 110k Fish credits | [ ] | default yes |

## 2. Wallets and ids

| Item | Value | Funded | Notes |
|---|---|---|---|
| Program id | (P0.3) | n/a | `keys/frontrunner-program.json` |
| frontrunner-deployer | (P0.3) | | upgrade authority, treasury |
| frontrunner-faucet | (P0.3) | | only key on Vercel |
| frontrunner-test | (P0.3) | | soak and e2e |
| House PDA | derived at `initialize` | | bankroll 2 SOL |
| Repo | `github.com/Abraham12611/frontrunner` (private) | | |
| Site | (P2.7) | | |

## 3. Gates

| Gate | Time (CET) | Condition | Status | Actual | Notes |
|---|---|---|---|---|---|
| G0 | Mon 00:30 | Spikes decided, wallets funded, assets mostly generated | [ ] | | |
| G1 | Mon 09:00 | Full match from a script on devnet, privacy proven | [ ] | | |
| G2 | Mon 15:00 | Human plays vs House in the browser, live URL | [ ] | | |
| G3 | Mon 23:30 | Moves, Duel and juice complete; gameplay freeze | [ ] | | |
| G4 | Tue 05:00 | Soak green, README done, T7 re-run, repo ready | [ ] | | |
| G5 | Tue 08:30 | Video uploaded, submission text final | [ ] | | |
| G6 | Tue 09:30 | Submitted | [ ] | | |

## 4. Tasks

### Phase 0: setup, spikes, assets

| ID | Task | Owner | Status | Started | Done | Evidence |
|---|---|---|---|---|---|---|
| P0.0 | Research and full plan written | A | [x] | Sun 19:36 | Sun 21:00 | `plan/`; oracle feeds verified live on TEE (`evidence/s2-oracle-feeds-on-tee.json`, `shared/assets.json`); fixtures captured |
| P0.1 | Repo scaffold committed; private GitHub repo created and pushed | A | [~] | Sun 21:00 | | |
| P0.2 | Box: deploy key, clone, `cs.ps1`, toolchain check | A | [ ] | | | |
| P0.3 | Generate wallets; record pubkeys; ask human for SOL | A, H | [ ] | | | |
| P0.4 | Program skeleton with all features builds; `.so` size (S0) | A | [ ] | | | |
| S1 | Private account round trip on devnet-tee (member vs non-member, tx visibility, WS, flip public) | A | [ ] | | | |
| S2 | In-program oracle read on the TEE | A | [ ] | | | |
| S3 | Hydra crank on the TEE: fires? rent? commit from crank? | A | [ ] | | | |
| S4 | VRF base-layer callback latency and success | A | [ ] | | | |
| S5 | Burner token auth and rollup tx | A | [ ] | | | |
| P0.5 | Asset generation: logo, UI kit, coins, backgrounds, sounds, announcer; process | A | [ ] | | | |
| P0.6 | Decisions D-F04, D-F06, D-F09, D-F10 set to Final or fallback | A | [ ] | | | |

### Phase 1: on-chain game

| ID | Task | Owner | Status | Started | Done | Evidence |
|---|---|---|---|---|---|---|
| P1.1 | consts, state, errors, math, oracle, board, persona + unit tests + golden vectors (T1 to T5) | A | [ ] | | | |
| P1.2 | initialize, create_match (+VRF), callback_deal, join_match, cancel_open, refund, payout | A | [ ] | | | |
| P1.3 | delegate_match, delegate_pick, begin_draft, submit_picks | A | [ ] | | | |
| P1.4 | tick (lock and settle), finalize | A | [ ] | | | |
| P1.5 | play_move: CASH OUT, FLIP, BOOST, SWAP | A | [ ] | | | |
| P1.6 | e2e-match (T6), privacy (T7), crank (T9) | A | [ ] | | | |
| P1.7 | Final deploy, IDL exported, tag g1 | A | [ ] | | | |

### Phase 2: client MVP

| ID | Task | Owner | Status | Started | Done | Evidence |
|---|---|---|---|---|---|---|
| P2.1 | Next.js scaffold, theme, fonts, assets mapping | A | [ ] | | | |
| P2.2 | Chain layer: connections, burner, faucet, PDAs, client, tee-auth | A | [ ] | | | |
| P2.3 | /play and create flow state machine | A | [ ] | | | |
| P2.4 | Draft screen (cards, legs, budget, lock-in, timer, Spy) | A | [ ] | | | |
| P2.5 | Reveal and Battle (oracle WS, TS scoring, bars, cards, crown) | A | [ ] | | | |
| P2.6 | Move bar and kicker; settle and payout from the UI | A | [ ] | | | |
| P2.7 | Result screen, errors, Vercel deploy | A | [ ] | | | |
| P2.8 | Two-device manual test | A, H | [ ] | | | |
| P2.9 | Balance pass from recorded ticks | A | [ ] | | | |

### Phase 3: moves, Duel, juice

| ID | Task | Owner | Status | Started | Done | Evidence |
|---|---|---|---|---|---|---|
| P3.1 | BOOST and SWAP in UI | A | [ ] | | | |
| P3.2 | Duel by invite link | A | [ ] | | | |
| P3.3 | Juice pass (J1 to J19) | A | [ ] | | | |
| P3.4 | Landing and /how | A | [ ] | | | |
| P3.5 | Mobile layout and polish | A | [ ] | | | |
| P3.6 | Playwright judge path (T10) | A | [ ] | | | |
| P3.7 | Stretch (one of: Royale, Profile and leaderboard, session keys, hidden power-ups) | A | [ ] | | | |

### Phase 4: harden, evidence, submit

| ID | Task | Owner | Status | Started | Done | Evidence |
|---|---|---|---|---|---|---|
| P4.1 | Soak: 50 sequential + 10 parallel, labelled automated | A | [ ] | | | |
| P4.2 | Fix findings; re-run privacy test on final deploy | A | [ ] | | | |
| P4.3 | README, security grep (T14) | A | [ ] | | | |
| P4.4 | Pitch deck and full video script | A | [ ] | | | |
| P4.5 | Make repo public | H approves | [ ] | | | |
| P4.6 | Record and upload video | H | [ ] | | | |
| P4.7 | Submission text prepared | A | [ ] | | | |
| P4.8 | Fill and submit the form | H | [ ] | | | |
| P4.9 | Post on X tagging @magicblock | H | [ ] | | | |

## 5. Evidence index (fill as produced)

| File | What it proves |
|---|---|
| `evidence/s2-oracle-feeds-on-tee.json` | 16 candidate feeds live on devnet-tee, 0 s age (equities stale) |
| `evidence/s1-private.json` | (S1) |
| `evidence/s2-oracle-in-program.json` | (S2) |
| `evidence/s3-crank.json` | (S3) |
| `evidence/s4-vrf.json` | (S4) |
| `evidence/e2e-*.json`, `evidence/privacy-*.json`, `evidence/soak-*.json` | Phase 1 and 4 tests |

## 6. Traction log (human players only; automated runs are separate and labelled)

| Time | Human wallets | Human matches | Automated matches | Delegations | VRF requests | Source |
|---|---|---|---|---|---|---|

## 7. Log

- Sun 20 Dec 19:36 CET: request received; research started.
- Sun 20 Dec ~21:00: plan complete (this folder). Key findings: deadline is Tue 11:00 CET; oracle feeds live on the TEE; Fish credits expire Dec 22 01:01 UTC.

## Status update: Mon 21 Dec 2026, ~10:20 CET

| Item | State |
|---|---|
| P0 box, wallets, assets | Done. Codespace recreated on this repo, deploy key read-only. 17 images, 8 SFX + 14 library clips, 15 announcer lines |
| Spikes S1-S5 | All passed in one e2e run: TEE delegation, private permission (stranger read = null, public after lock), Hydra crank lock + settle on time, VRF deal 2.8-4.1 s, in-program oracle reads. No fallback needed |
| P1 program | Done and deployed: `3hQEkcT2bcmjicgzCjXzgxKQJDHBaR4yb3jjZ6UhMkiv` (SBPF v3, Agave 4.5.0 CLI). 7 unit tests pass |
| P2 client MVP | Done: lobby, match page (dealing, setup, draft, reveal, battle, result), burner + faucet, kicker fallback |
| P3 moves, duel, juice | Done: 4 moves, duel via link, SFX + announcer, confetti, shake, vignette, tug bar |
| P4 | README, `/how` proof page, `docs/SUBMISSION.md`, `docs/VIDEO-SCRIPT.md`. Deployed to https://frontrunner-blitz.vercel.app |
| Tests | `web/scripts/e2e.mjs` (headless chain), `web/scripts/ui-test.mjs` (full House match in Edge), `web/scripts/ui-duel.mjs` (two browsers) |

Findings recorded as decisions:
- TEE runs ~100 slots/s (not 130): crank interval 50 slots, first tick at draft end minus 0.5 s.
- devnet-tee reports MagicBlock validator 2.1.3; SDK 0.18.2 still works for delegation, permissions, Hydra and commit.
- Anchor 1.2 `anchor build` rewrites `declare_id` from `target/deploy/*-keypair.json` and switches the Solana CLI; `scripts/box/ship.sh` pins both.
- Laptop to TEE round trip ~300 ms, so rollup tx send-to-confirm is ~0.9-1.3 s from West Africa.
