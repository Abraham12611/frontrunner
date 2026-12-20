# Hackathon brief: MagicBlock Solana Blitz v11

Sources: https://luma.com/9psgd8hp, https://build.magicblock.app/?stage=blitz, MagicBlock tweet thread (Dec 11), HackList, Solana Teams blog. Read Sun 20 Dec 2026.

## Facts

| Item | Value |
|---|---|
| Theme | **Play the Market: Entertainment Finance.** "Users trade, collect, compete and win assets they actually own, in apps that are fun to use." |
| Dates | Kickoff Tue 15 Dec 10:00 UTC. Submissions close **Tue 22 Dec 05:00 EST = 10:00 UTC = 11:00 CET** (Luma header: "Dec 22, 5:00 AM EST"; the build page countdown agrees). Treat anything later as unsafe. |
| Prizes (USDC) | 1st $500, 2nd $250, 3rd $150, Wizardio's Choice $100. Total $1,000 |
| Eligibility | "Every submission must integrate MagicBlock's **Ephemeral Rollup or VRF**." Anything in the stack counts (ER, PER/privacy, VRF, cranks, oracle, session keys, private payments) |
| Judging | "Creativity, technical depth, and how compellingly they showcase what's possible on Solana." The top prize rewards the strongest overall build |
| Format | Online, solo or team. Builder directory, Telegram builders group (MagicBlock engineers active all week) |
| Double dipping | CoinGecko Long Tail hackathon projects that fit may also submit |
| Past scale | v10: 102 apps (+57% vs previous best). Series passed 485 projects. Winners: PNL Royale (trading battle royale), Mid-Rip (card packs), ripStokx (tokenized stock packs) |
| MagicBlock's own idea list (Dec 11) | Arcade duels, **Draft night**, **Chart rider**, Pack battles, Vault heist. Frontrunner sits between "Draft night" and "Chart rider" with a privacy twist |

## Submission form (build.magicblock.app, "Proof of Work")

Fields seen on the page: Purpose, About you, Proof of Work, Boost. Proof of Work asks for:

- **Project website** (live URL)
- **GitHub project repo** ("must be accessible", so public by submission time)
- **Pitch & Demo** (video link)
- **Explorer link (integration proof)**: a Solana Explorer URL showing the MagicBlock integration (use a delegation or VRF transaction and a settled match)
- **On-chain addresses** (optional but "strengthen your submission"): program, relayer/fee payer wallets, fee vault. MagicBlock checks recent devnet and mainnet activity: "Its **delegations, VRF requests and private payments count**. Ordinary transfers and swaps don't count."
- **Your X account** (tracked on a leaderboard), **team members' Telegram handles**

Implications:

1. Our program must show **real delegations and VRF requests on devnet**. Every match creates one VRF request and several delegations, so volume of real matches is a scored signal. We will run automated "soak" matches and label them as automated. We never present them as users.
2. The explorer proof link should be a single transaction that is easy to read: `delegate` on the TEE validator.
3. The repo must be public before we submit. Keys and `.env*` stay git-ignored.

## Our deliverables (judging-driven)

| Criterion | What we show |
|---|---|
| Creativity | Blind draft duel with leverage, poker-style hidden information, a crown for the live leader, House personas |
| Technical depth | PER (private picks + permission flip at lock), Hydra crank, VRF-dealt board, oracle read in-program, gasless moves with session/burner keys, base-layer escrow with refund path, golden-vector tested scoring |
| Showcase of Solana | 10 ms moves and 50 to 200 ms price ticks in a browser, with wallet-less play and a real payout on Solana |
| Fun (Wizardio's Choice) | Sound, confetti, card flips, announcer, screen shake, win/loss states |
| README and demo | A "why this only works on MagicBlock" table up front; video shows a spy attempt failing before lock and succeeding after |

## Time budget

Now: Sun 20 Dec ~20:30 CET. Deadline: Tue 22 Dec 11:00 CET. About **38 hours**, of which the human sleeps some. The build plan is written around a **Tue 09:30 CET** internal submit time, leaving a 90-minute buffer for form problems. Human-in-the-loop moments are listed in `04-delivery/01-build-plan.md`.
