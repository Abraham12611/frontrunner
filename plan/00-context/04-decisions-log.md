# Decisions log

IDs use the `D-F` prefix so they never clash with Monvex (`D-0xx`) or Averon (`D-Axx`). Status: **Final** (user-chosen or verified), **Proposed** (my call, change if you disagree), **Spike** (depends on a Phase 0 result).

| ID | Decision | Why | Rejected | Status |
|---|---|---|---|---|
| D-F01 | Name: **Frontrunner** | User's choice. Double meaning: the leader, and the attack the game prevents | n/a | Final |
| D-F02 | Own repo `Abraham12611/frontrunner`; local folder `C:\Users\DELL\workspace\frontrunner` **outside** the Monvex repo | User asked for a separate repo. Averon was built inside the Monvex tree and had to be untracked later | Sub-folder of Monvex | Final |
| D-F03 | Target event: **Solana Blitz v11** only. Devnet only, no mainnet spend | No budget (same as Averon). The event has no mainnet requirement | Mainnet | Final |
| D-F04 | Match, picks and price feeds all live on the **TEE validator** `MTEWGuqx…` (`devnet-tee.magicblock.app`) | Feeds verified live there (S2 partial). One validator means one atomic program view | Split match (public ER) and picks (TEE); our own price pusher | Proposed, confirm in S2 |
| D-F05 | **Stakes sit in a base-layer `Vault` PDA that is never delegated.** `Match` is delegated. A timeout `refund` path works even if the ER dies | Funds must never depend on rollup liveness | Stakes inside the delegated Match | Final |
| D-F06 | **VRF on the base layer at `create_match`**, callback deals the 8-token board and a House seed. Delegate after the callback lands | VRF oracle on the TEE is unproven. Base-layer VRF is the documented happy path | VRF inside the ER | Proposed, confirm in S4 |
| D-F07 | Game: 3 legs, per-leg leverage 1 to 50, total leverage budget 75, 10,000 pts per leg, moves **BOOST, FLIP, SWAP, CASH_OUT**, cooldown 3 s, max 12 moves, 25 pts fee per move | Variance must be visible inside 5 minutes. Constants are tunable (P2.9) | Fixed 1x to 5x leverage (moves too small) | Proposed |
| D-F08 | **House mode**: a program-controlled opponent with 4 personas. Its picks are derived at lock from `hash(vrf_seed, lock_slot)`. House bankroll is a PDA funded by us | A judge must be able to play alone. No external bot server to run | Off-chain bot player | Proposed |
| D-F09 | Automation: one **idempotent `tick` Hydra crank per match** (every ~1 s). `tick` locks and settles by timestamp. Any client may also call `tick` (**belt and braces**). Commit and undelegate is a separate permissionless `finalize` unless S3 shows a crank can commit | Slot rate is not guaranteed, so time-gate by `unix_timestamp`. Failing one iteration must not waste the crank | Two one-shot cranks; server keeper | Proposed, confirm in S3 |
| D-F10 | Privacy mechanism: **per-account `EphemeralPermission`**, private from `begin_draft` until `tick` locks, then flipped public. Not commit-reveal | See `02-architecture/03-privacy-design.md`: no reveal tx, no griefing, the program reads picks itself | Commit-reveal hash scheme (kept only as an emergency fallback) | Proposed, confirm in S1 |
| D-F11 | Client: **Next.js 15 (App Router) + React 19 + TypeScript + Tailwind 4 + motion + zustand + howler + canvas-confetti**. Default signer is a **burner wallet**; wallet adapter and session keys are a stretch | Velocity and "feel". Burner = zero popups | Plain CSS (too slow for this much UI) | Proposed |
| D-F12 | Build venue: reuse Codespace `monvex-dev`, clone the new repo at `/workspaces/frontrunner`, drive it with `scripts/cs.ps1` | Toolchain already installed. The laptop cannot compile Anchor | New Codespace | Proposed |
| D-F13 | Art and audio: **Fish** MCP (images, SFX, TTS). Logo vector from **fal Recraft** as fallback. Transparent assets by chroma-key or fal `gpt-image-2.6` transparent | User asked for Fish. Fish has no alpha parameter | Stock assets | Final (Fish), Proposed (fallbacks) |
| D-F14 | Asset pool: **16 crypto assets** (8 majors, 8 memecoins). **No equities** | Equity feeds are stale outside US market hours (150,000 s old on Sunday). The demo must work any day | Tokenized stocks | Final |
| D-F15 | MVP modes: **vs House** and **1v1 by invite link**. Account arrays are sized for 4 players from day one. 4-player Royale is a stretch | Time | 4-player in MVP | Proposed |
| D-F16 | Rake: 2% of the pot to treasury when a **player** wins. House wins recycle to the House vault. Tie: stakes returned, no rake | A believable revenue line without distorting the game | No rake | Proposed |
| D-F17 | **Hand-decode oracle bytes** (price i64 @73, publish_time i64 @93). No `pyth-solana-receiver-sdk` | Avoid anchor-lang version clash. Fixtures captured in `fixtures/` | Pyth SDK | Final |
| D-F18 | Money type: **devnet SOL lamports** (stakes 0.01 and 0.05 SOL). No SPL token | No token accounts, no mint, instant | Test USDC | Final |
| D-F19 | Program IDs: **new** program keypair. Wallets: **new** deployer, faucet and test wallets. **No Monvex or Averon key is ever used** | Isolation, and the user asked for separate wallets for Averon too | Reuse | Final |

## Open questions (need the human)

| ID | Question | Blocks | Default if unanswered |
|---|---|---|---|
| Q1 | **Devnet SOL**: please send ~9 SOL to the deployer wallet (budget in `03-tech/03-environments-and-wallets.md`) | Deploy, House bankroll, faucet | Use airdrops; slow and rate-limited, will likely block |
| Q2 | **Repo visibility**: private now, public before submission (the form requires an accessible repo) | Codespace clone uses a deploy key while private | Private until Tue 06:00 |
| Q3 | **X handle** (tracked on the leaderboard) and **teammates' Telegram handles** | Submission form | Leave blank |
| Q4 | **Who records the demo video and when?** (Slides and script will be ready Mon night) | Submission | The human records Tue 06:30 to 08:30 CET |
| Q5 | Is the user inside a jurisdiction the TEE ingress blocks (IP geofence, OFAC)? | Whole privacy path | Assume no; S1 will show it within minutes |
| Q6 | OK to spend Fish credits (~75k of 250k expiring Dec 22 01:01 UTC) on art and sound tonight? | Asset pipeline | Proceed |
