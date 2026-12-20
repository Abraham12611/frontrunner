# Risk register

Likelihood (L) and impact (I): H, M, L. Owner: A = agent, H = human.

| ID | Risk | L | I | Mitigation | Fallback / trigger | Owner |
|---|---|---|---|---|---|---|
| R-01 | TEE does not enforce per-account privacy the way the docs describe (cannot hide reads or tx data, or flipping to public fails) | M | **Critical** | S1 first, with a non-member reader. Test WS subscription and tx visibility too | **F1 commit-reveal** on the public ER. Trigger: S1 fails after 45 min | A |
| R-02 | A tx touching a public `Match` and a private `Pick` leaks the pick through public tx history | M | High | S1 checks it. Split the submit into a private write and a separate public mask update | Same | A |
| R-03 | Program cannot read the oracle on the TEE | L | High | Feeds verified present (S2 partial); in-program read tested in S2 | F2 (public ER plus F1, or our price pusher) | A |
| R-04 | Public cranker does not serve the TEE | M | Med | S3. Idempotent `tick`, client kicker already in the design | F3: clients are the clock | A |
| R-05 | Crank cannot commit and undelegate | M | Low | `finalize` is a permissionless client call by design | none needed | A |
| R-06 | VRF callback slow, fails or needs funding we did not budget | M | Med | S4. Pre-fund; retry create; funds are safe in the vault | F4 | A |
| R-07 | SDK or Anchor version conflicts with feature combination | M | High | S0 first. Pin 0.18.x. Copy the closest MagicBlock example's `Cargo.toml` | Drop `crank` or `vrf` feature | A |
| R-08 | Devnet SOL shortage (no funds, airdrop rate limits, deploy rent) | H | High | Ask for 10 SOL now. Small binary (`opt-level z`, `--max-len` 1.25x). Faucet drips 0.2 SOL, daily cap | Reduce drip, cap House matches | H, A |
| R-09 | TEE ingress geofencing or OFAC blocks the user, a judge or the Codespace region | L | High | Q5 asked early; S1 runs from both laptop and box | Show the demo video; README explains the rule | A |
| R-10 | `verifyTeeRpcIntegrity` fails in the browser (CORS on the attestation endpoint) | M | Low | Treat as a warning badge; run the attestation check server-side in tests | none | A |
| R-11 | Timing: scope too big for 36 hours | **H** | High | MWS, cut list, gates, fallbacks decided in advance | Cut from the list top-down | A |
| R-12 | Game feels flat because 5-minute moves are tiny | M | Med | Leverage 1 to 50, memecoin half of the pool, P2.9 balance pass with recorded data | Raise `LEV_MAX`/budget; add volatility weighting | A |
| R-13 | Judge cannot find an opponent | H | Med | House mode is the default, one click | n/a | A |
| R-14 | Fish asset licence or quality issues; credits expire Dec 22 01:01 UTC | M | Med | Generate tonight; keep prompts; re-roll worst items; fal fallback | Simple CSS-only components for any missing asset | A |
| R-15 | Browser audio blocked until a gesture | H | Low | Unlock on first click; mute toggle visible | n/a | A |
| R-16 | Devnet RPC rate limits (429) during demos and soak | H | Med | Helius devnet key; retry with backoff; TEE for most traffic | Slow the soak | A |
| R-17 | Stuck funds (match never finishes) | L | High | Vault on base, `refund` after 2 h, `cancel_open`, T8 | n/a | A |
| R-18 | Double payout or wrong payout | L | **Critical** | `paid` and `refunded` flags in the Vault, unit tests T5, e2e balance assertions | n/a | A |
| R-19 | House drained by an exploit or luck | L | Med | One stake per match, balance floor, fixed stakes | `paused` flag | A |
| R-20 | Leak of keys or secrets when the repo goes public | L | **Critical** | `.gitignore` first, T14 grep, only faucet key on Vercel | Rotate the faucet key | A |
| R-21 | Demo video not recorded in time (human unavailable) | M | High | Scripts and slides ready by Mon night; agent records a screen capture with Playwright video as a backup (silent, captions) | Submit with a Playwright-recorded demo plus narrated captions | H, A |
| R-22 | Submission form changes or has a field we did not expect | L | Med | Agent reads the form on Tue 08:30; prepare answers for all known fields | n/a | A |
| R-23 | Soak activity looks like fake traction | M | Med | Label automated runs everywhere; report human players separately and honestly | n/a | A |
| R-24 | Codespace quota exhausted or box unavailable | L | High | Check quota at P0.2; keep builds incremental; stop idle box | Second Codespace on another account, or build via GitHub Actions | A |
| R-25 | Oracle feed goes stale mid-match | L | Med | 30 s age gate, `tick` retries; stale at lock only delays lock | After 60 s past deadline use the last stored price, flagged | A |
| R-26 | House picks predictable by an attacker | L | Low | Mixed with unknown `lock_slot` and `lock_ts`; disclosed | Second VRF at `begin_draft` (stretch) | A |
| R-27 | Equity-like assets requested by judges | L | Low | Explain: equity feeds are market-hours only, so not offered on a 24/7 demo; they are a one-line config change | n/a | A |
