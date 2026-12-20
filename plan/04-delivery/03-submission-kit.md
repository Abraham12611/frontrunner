# Submission kit (draft; fill the blanks at P4.7)

Form: https://build.magicblock.app/?stage=blitz#submit (event: Solana Blitz V11, Play the Market). Closes **Tue 22 Dec 11:00 CET**. Our target: submitted by **09:30 CET**.

## Names and one-liners

- **Name**: Frontrunner
- **Tagline**: Pick blind. Trade live. Winner takes the pot.
- **One line (under 140 chars)**: A 5-minute blind portfolio duel on Solana: hidden picks, VRF-dealt board, free instant moves and automatic payout, all on MagicBlock.
- **Short description (under 280 chars)**: Frontrunner is an onchain 1v1 trading duel. Draft 3 leveraged long/short picks in 30 seconds from a VRF-dealt board. Picks stay private inside MagicBlock's Private Ephemeral Rollup until lock, then a 5-minute live battle with zero-fee moves settles by crank.

## Long description (outline for the form and the README intro)

1. **The problem**: onchain trading games are public by default. Whoever moves second copies the leader. Hidden-information games (poker, fantasy drafts) are impossible, and every move costs a fee and a wallet popup.
2. **What it is**: a 5-minute duel, vs the House or a friend. 30-second blind draft, instant reveal, live battle with four free moves, automatic settlement and payout.
3. **Why MagicBlock** (the table that must appear in the README, the video and `/how`):

   | Primitive | What we use it for | Why the game cannot exist without it |
   |---|---|---|
   | **Private Ephemeral Rollup (TEE)** | Per-account private picks, flipped public at lock | On a public chain the opponent reads your picks. Commit-reveal needs a reveal tx and lets losers walk away |
   | **Ephemeral Rollup (zero fee, 10 ms)** | Draft edits and four moves, no popups | At 400 ms plus a fee and a popup per move the game would be about latency, not skill |
   | **Real-time oracle (50 to 200 ms)** | Entry, live and exit prices read in-program | You cannot score a 5-minute duel from 400 ms prices you pay to read |
   | **Crank (Hydra)** | Locks the draft and settles on schedule | No game server, no keeper to trust |
   | **VRF** | Deals the 8-token board and seeds the House | Blockhash randomness is gameable, and a predictable board lets players pre-research |
   | **Session/burner keys** | Wallet-less play | Frictionless demo and play |

4. **How it is built**: Anchor program (create, join, delegate, begin_draft, submit_picks, tick, play_move, finalize, payout, refund), base-layer vault for stakes, TEE-delegated match and picks, TS scoring port tested against golden vectors, Next.js client.
5. **Entertainment Finance angle**: collectible-style asset cards dealt by pack rip, a crown for the live leader, sound, confetti, announcer, personas. Winners receive the pot onchain.
6. **Built during the hackathon**: everything in this repo (Dec 20 to 22). Third-party: MagicBlock SDKs, Anchor, Next.js. Art and sound generated with Fish Audio models (prompts in `assets/prompts/`).
7. **Limits (say them)**: devnet and test SOL; privacy rests on Intel TDX; TEE ingress geofences some jurisdictions; the House's picks use an unpredictable lock-time seed rather than a second VRF; automated soak matches are labelled and are not users.

## Form fields

| Field | Value |
|---|---|
| Project website | `https://frontrunner-<x>.vercel.app` (set at P2.7) |
| GitHub repo | `https://github.com/Abraham12611/frontrunner` (must be public by Tue 06:00) |
| Pitch & demo | video URL (P4.6) |
| Explorer link (integration proof) | the **delegation tx** of a real match on devnet: `https://explorer.solana.com/tx/<sig>?cluster=devnet`, plus the program page |
| On-chain addresses | program id, deployer, faucet wallet, House PDA (from the tracker) |
| Your X account | `@<handle>` (Q3) |
| Team Telegram handles | (Q3) |

## Proof of Work activity plan

The form says delegations and VRF requests on our program count. Generate **real, repeatable activity**:

- Every match makes 1 VRF request and 2 to 3 delegations. The 50 + 10 soak matches plus human play give 100+ of each.
- Run the soak from `frontrunner-test` and label its matches in `evidence/soak-*.json` ("automated test runs").
- Recruit 5 to 10 human players (friends, Blitz Telegram, X). Report the true number of distinct human wallets from `getProgramAccounts`, excluding our wallets.
- Pick one clean human match for the explorer proof link.

## Video: script outline (target 2:45, voice-over on screen capture; full script written at P4.4)

| Time | Shot | Line |
|---|---|---|
| 0:00 | Two face-down card hands | "Every onchain trading game has the same flaw: your opponent can see your move." |
| 0:12 | Title card, then the match start | "Frontrunner is a five-minute blind duel on Solana, built on MagicBlock." |
| 0:25 | Stake, pack rip | "A VRF deals eight tokens. Nobody can prepare for this board." |
| 0:40 | Draft with the timer, picks, leverage budget | "Thirty seconds. Three picks. Long or short. Leverage up to fifty." |
| 1:00 | **Spy panel: access denied** | "I ask the rollup for my opponent's picks. It says no. Only the program can read them." |
| 1:15 | Lock, reveal, flip | "At the lock, the program flips them public. No reveal transaction. Nobody can walk away." |
| 1:30 | Battle, ticking numbers, a CASH OUT and a FLIP | "Prices tick every 50 to 200 milliseconds. Moves are instant and cost nothing." |
| 1:55 | Latency HUD, crown change | (show median tx latency from `?debug=1`) |
| 2:05 | Settle, confetti, payout, explorer | "A crank settles it. No server. The winner is paid on Solana." |
| 2:20 | `/how` table | "Take any piece away and the game breaks." |
| 2:35 | Close | "Frontrunner. Pick blind. Trade live." |

Backup if the human cannot record: Playwright records the browser (silent) and captions carry the narration (R-21).

## Slides (11, theme = Frontrunner brand; exported to `docs/pitch-slides/`)

1. Title. 2. The flaw of public trading games. 3. The idea: blind duel. 4. The match in 5 steps. 5. **Privacy: hidden until lock** (spy denied/granted screenshots). 6. **Speed: zero fee, 10 ms, 50 to 200 ms oracle** with latency numbers. 7. **Automation: crank and VRF**. 8. Game design (draft, moves, House). 9. Architecture diagram (base vault, TEE match). 10. Results: soak success rate, latency, matches, human players. 11. Limits and next steps; links.

## Tweet draft (post tagged `@magicblock`, with a 30 s clip)

"I built Frontrunner for #SolanaBlitz: a 5-minute blind trading duel. Picks are hidden in a Private Ephemeral Rollup until the lock, moves are free and instant, a crank settles it, VRF deals the board. Play: <url> Code: <repo>"

## Final checklist (P4.8)

- [ ] Site loads logged out in an incognito window; House match starts in under 60 s.
- [ ] Repo public; README has the why-MagicBlock table, diagram, proof screenshots, how to run, limits.
- [ ] `git log -p` secret grep clean (T14); no key files tracked.
- [ ] Video plays logged out; shows spy denied then granted.
- [ ] Explorer proof link opens a devnet delegation tx of our program.
- [ ] All on-chain addresses listed and active.
- [ ] X handle and Telegram handles entered.
- [ ] "Built during the hackathon" stated; third-party and generated assets credited.
- [ ] Submission receipt screenshot saved to `evidence/`.
