# Build plan (phased, with gates)

Window: **Sun 20 Dec ~21:00 CET to Tue 22 Dec 09:30 CET** (our internal submit time). The event closes **Tue 22 Dec 11:00 CET**. About **36 working hours**. If work starts later than 21:00, shift every time below by the same amount and move cut lines up. The plan assumes the agent keeps working while the human sleeps and needs the human only at the **H** moments.

## Minimum winning slice (MWS): never cut

1. Private picks (PER) that provably cannot be read before lock and are public after.
2. VRF-dealt board, oracle prices, vs-House match from create to payout.
3. Live battle with at least CASH OUT and FLIP (free, instant).
4. Lock and settle driven by a crank (client kicker as the backup).
5. Juice basics: timer ring, card flips, sounds on lock/reveal/win/lose, confetti, crown.
6. README with the "why this needs MagicBlock" table, a demo video, public repo, live site, explorer proof link.

Everything else is ordered by the cut list at the end.

## Human-in-the-loop moments

| When (CET) | What the human does | Needed for |
|---|---|---|
| Sun 21:00 to 22:00 | Send ~10 devnet SOL to the deployer; answer Q2 to Q6 | G0 |
| Mon, whenever online | Test the live site with a second device or a friend (15 min) | G2 and G3 |
| Mon evening | Share the site with 3 to 5 people (Telegram, X); join the Blitz Telegram group | Proof of Work, bug reports |
| Tue 05:30 | Approve making the repo public | Submission |
| Tue 06:30 to 08:30 | **Record the demo video** with the script and slides; upload it; give the URL | G5 |
| Tue 08:30 to 09:30 | Fill and **submit** the form at build.magicblock.app (agent supplies every field) | G6 |

## Phase 0: setup, spikes, asset kick-off (Sun 21:00 to Mon 00:30)

Goal: remove every unknown that could kill the architecture, and start the asset generation that is bound to a credit deadline.

| ID | Task | Owner | Output |
|---|---|---|---|
| P0.1 | Commit the plan and scaffold; create the private GitHub repo; push | A | repo URL |
| P0.2 | Box setup: deploy key, clone to `/workspaces/frontrunner`, adapt `scripts/cs.ps1`, toolchain check | A | `cs.ps1 run "anchor --version"` works |
| P0.3 | Generate wallets (program, deployer, faucet, test); record public keys in the tracker; ask the human for SOL | A, **H** | funded deployer |
| P0.4 | Program skeleton with all SDK features; `declare_id!`; build; measure `.so` size (**S0**) | A | green build |
| **S1** | Private account round trip on devnet-tee (see fallbacks below) | A | `evidence/s1-private.json` |
| **S2** | In-program oracle read on the TEE; compare with the client read | A | `evidence/s2-oracle-in-program.json` |
| **S3** | Hydra crank on the TEE: does the public cranker fire? interval accuracy? rent? can a crank commit and undelegate? | A | `evidence/s3-crank.json` |
| **S4** | VRF on base layer: callback latency and success over 5 requests | A | `evidence/s4-vrf.json` |
| **S5** | Burner `getAuthToken` and a rollup tx from an unfunded-on-rollup burner | A | `evidence/s5-burner.json` |
| P0.5 | **Asset generation** (Fish): logo, UI kit, coins, backgrounds, sounds, announcer, then process (see asset pipeline) | A | `web/public/art`, `sfx`, `announcer` |
| P0.6 | Record outcomes in the decisions log (D-F04, D-F06, D-F09, D-F10 to Final or the fallback) | A | updated log |

Spike vehicle: the real program with `--features spikes` instructions (`spike_private_*`, `spike_read_price`, `spike_crank_*`, `spike_vrf_*`). One devnet deploy only (the buffer is refunded, rent is per byte). Spike instructions are deleted before G4.

### Fallbacks, decided in advance

| Spike result | Fallback |
|---|---|
| **S0** features conflict | Pin versions exactly as the closest MagicBlock example does; if still blocked after 45 minutes, split into two crates is not possible (one program), so drop `crank` or `vrf` features and use the client kicker or a blockhash-based board (flag it) |
| **S1** TEE cannot hide, flip or enforce per-account privacy | **F1 commit-reveal**: public ER (devnet-as) plus `hash(picks || salt)` commit at draft, reveal tx after lock, loser-no-reveal rule (autopick loses 10%). README claim becomes "privacy until reveal via commit-reveal, with the PER design documented". The rest of the plan is unchanged |
| **S2** program cannot read the feed on the TEE | **F2**: run the match on the public ER where feeds are readable and use F1 for privacy, or add `scripts/price-pusher.ts` writing a `PriceBoard` account on the TEE from Hermes. Prefer the first |
| **S3** no public cranker on the TEE | **F3**: the client kicker is the primary clock. README says "cranks are used on the public ER where available; on the TEE the players' clients call the same permissionless `tick`" |
| **S3b** a crank cannot commit and undelegate | Already the default: `finalize` is client-called |
| **S4** VRF slow or failing | **F4**: request on the ER queue after delegation, or board seeded from `hash(slot_hashes, match_id, creator)` flagged "devnet dev fallback" |
| **S5** burner cannot get a token | Use wallet-adapter `signMessage` once per session (one popup) |

### G0 gate (Mon 00:30)

All of S0 to S5 have an evidence file and a recorded decision. The deployer is funded. At least 60% of the assets are generated. If S1 or S2 failed, switch to the fallback now and re-plan Phase 1 (cost: about 2 hours).

## Phase 1: the on-chain game (Mon 00:30 to Mon 09:00)

| ID | Task | Est | Done when |
|---|---|---|---|
| P1.1 | `consts.rs`, `state.rs`, `errors.rs`; `math.rs` scoring; `oracle.rs`; `board.rs`; `persona.rs`; unit tests T1, T3, T4, T5; `gen-vectors.ts` and T2 | 2.0 h | `cargo test --lib` green |
| P1.2 | `initialize`, `create_match` (+VRF), `callback_deal` (+House join), `join_match`, `cancel_open`, `refund`, `payout` | 2.0 h | create to payout of a stub match on devnet |
| P1.3 | `delegate_match`, `delegate_pick`, `begin_draft` (permissions + crank), `submit_picks` | 1.5 h | private pick written on the TEE |
| P1.4 | `tick` (lock: entry prices, autopick, House picks, reveal; settle: exit prices, scores, winner), `finalize` | 2.0 h | full match settles unattended |
| P1.5 | `play_move`: CASH OUT and FLIP first, then BOOST and SWAP | 1.0 h | all four moves tested in T1 and T6 |
| P1.6 | `scripts/e2e-match.ts` (T6), privacy test (T7), crank test (T9); remove spike instructions at the end | 1.5 h | T6, T7, T9 green; evidence JSON written |
| P1.7 | Deploy the final program; export IDL and types; tag `g1` | 0.5 h | IDL committed |

### G1 gate (Mon 09:00)
`scripts/e2e-match.ts` completes a vs-House match on devnet in under 90 s of play-time overhead, with wallet balances checked, and T7 proves privacy before lock. If behind by more than 2 hours: ship P1.1 to P1.4 and CASH OUT only; BOOST and SWAP move to Phase 3.

## Phase 2: client MVP (starts Mon 03:00 in parallel, ends Mon 15:00)

Starts as soon as the program accounts and instruction names stabilise (end of P1.3). Uses the generated assets.

| ID | Task | Est | Done when |
|---|---|---|---|
| P2.1 | Next.js scaffold, Tailwind theme, fonts, layout, `StackBadge`, asset mapping | 1.5 h | `/` renders with real art |
| P2.2 | Chain layer: connections, burner, faucet route, PDAs, Anchor client, `tee-auth` | 2.0 h | burner funded; TEE token works in the browser |
| P2.3 | `/play` and the create flow state machine: create, VRF wait, House join, delegate, begin_draft | 2.0 h | match reaches Drafting from the UI |
| P2.4 | Draft screen: cards, leg tray, budget bar, lock-in, timer, opponent status, Spy panel | 2.5 h | picks submitted privately from the UI |
| P2.5 | Reveal and Battle: oracle WS, TS scoring port, portfolio bar, leg cards, timers, crown | 2.5 h | live PnL matches the program's settle within rounding |
| P2.6 | Moves bar (CASH OUT, FLIP) with cooldown; kicker (`tick`, `finalize`, `payout`) | 1.5 h | match ends and pays out from the UI |
| P2.7 | Result screen (basic), error and reconnect states, Vercel deploy | 1.0 h | public URL works end to end |
| P2.8 | Manual test on two devices; fix | 1.0 h | |
| P2.9 | Balance pass: record 30 min of feed ticks, simulate 5-minute returns, tune `LEV_MAX`, `LEV_BUDGET`, fee | 1.0 h | constants decided and committed |

### G2 gate (Mon 15:00)
A human with a fresh browser plays a complete vs-House match, sees "Spy denied" then "Spy granted", uses a move, and gets paid. Deployed on Vercel. Tag `g2`.

## Phase 3: moves, Duel, juice (Mon 15:00 to Mon 23:30)

| ID | Task | Est | Done when |
|---|---|---|---|
| P3.1 | BOOST and SWAP in UI (program done in P1.5 or here) | 1.0 h | all four moves work |
| P3.2 | Duel by invite link: waiting screen, join flow, shared draft clock | 2.0 h | two browsers play each other |
| P3.3 | **Juice pass**: event bus, sound mapping, pack rip, card flips, reveal sequence, confetti, shake, announcer, crown flight, liquidation shatter, haptics, reduced motion | 3.0 h | checklist J1 to J19 at 90% or better |
| P3.4 | Landing page, `/how` with proof panels and tooltips | 1.5 h | judges understand the stack in 30 s |
| P3.5 | Mobile layout, loading and error polish | 1.0 h | 390x844 usable |
| P3.6 | Playwright judge path (T10) | 1.0 h | green against the live URL |
| P3.7 | **Stretch (pick one)**: 4-player Royale, Profile and leaderboard, session keys with wallet adapter, hidden power-ups | 2.0 h | only if P3.1 to P3.6 are done |

### G3 gate (Mon 23:30)
Feature freeze for gameplay. Tag `g3`. From here only bug fixes, balance constants, polish and docs.

## Phase 4: harden, evidence, submit (Mon 23:30 to Tue 09:30)

| ID | Task | Est | Done when |
|---|---|---|---|
| P4.1 | **Soak** (T11): 50 sequential then 10 parallel matches overnight on the box. Labelled automated. Writes `evidence/soak-*.json` | runs unattended | success rate and latency numbers |
| P4.2 | Fix what the soak and QA found; re-run T7 on the final deployment | 2.0 h | no stuck states |
| P4.3 | README (why-MagicBlock table, architecture, privacy proof, screenshots, how to run, limits, credits), security grep (T14) | 1.5 h | README reviewed |
| P4.4 | Pitch deck (11 to 12 slides, Frontrunner theme) and video script (agent), exported PNG and PDF | 2.0 h | `docs/pitch-slides/` ready |
| P4.5 | **H**: approve making the repo public; agent flips visibility after T14 | 0.2 h | repo public |
| P4.6 | **H**: record the video (script and slides), upload (YouTube unlisted or X), send the link | 2.0 h | video URL |
| P4.7 | Prepare submission text: one-liner, description, "built during the hackathon", explorer proof link, addresses, X handle, Telegram handles | 0.5 h | all fields drafted in `04-delivery/03-submission-kit.md` |
| P4.8 | **H**: fill and press Submit; agent double-checks every link logged out | 1.0 h | submission receipt |
| P4.9 | Post on X tagging @magicblock with a 30 s clip (**H** posts, agent drafts) | 0.2 h | tweet URL |

### Gates

| Gate | Time (CET) | Condition |
|---|---|---|
| G0 | Mon 00:30 | Spikes decided, wallets funded, assets mostly generated |
| G1 | Mon 09:00 | Full match works from a script on devnet, privacy proven |
| G2 | Mon 15:00 | Human plays vs House in the browser, live URL |
| G3 | Mon 23:30 | Moves, Duel and juice complete; gameplay freeze |
| G4 | Tue 05:00 | Soak green, README done, T7 re-run on final deploy, repo ready to publish |
| G5 | Tue 08:30 | Video uploaded, submission text final |
| G6 | Tue 09:30 | **Submitted** (event closes 11:00) |

## Cut list (cut from the top first when late)

1. Stretch items (P3.7), then spectator and share card
2. Hidden or House-policy moves, session keys
3. Announcer voice, ambience loop, extra personas
4. Duel by invite (keep vs House only; README then says Duel is designed but not shipped)
5. SWAP, then BOOST
6. Mobile polish
7. Playwright e2e (replace by manual evidence and the e2e script)
8. Pack-rip animation (keep a simple fade)

**Never cut**: the MWS list at the top.

## Working agreements

- Update `04-progress-tracker.md` at every gate and when a task closes. Tag gates in git.
- One decision changes = one row in the decisions log.
- Commit small, push, then sync the box. The box never has uncommitted work that matters.
- When a spike fails, switch to the fallback within 45 minutes rather than debugging for hours.
- Never claim in the README what a test in `evidence/` does not show.
