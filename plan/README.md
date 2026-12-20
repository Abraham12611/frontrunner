# Frontrunner: plan

**Frontrunner** is a 5-minute blind portfolio duel on Solana. Two players (or you against "the House") secretly draft 3 leveraged long/short picks from a VRF-dealt board of 8 tokens in 30 seconds. Nobody can see your picks until the lock. Then a live 5-minute battle runs on real-time oracle prices, with free instant power-ups, and the winner takes the pot automatically.

Built for **MagicBlock Solana Blitz v11, "Play the Market" (Entertainment Finance)**. Submissions close **Tue 22 Dec 2026, 11:00 CET (05:00 EST / 10:00 UTC)**. Our own deadline is **Tue 09:30 CET**.

> Name: a "frontrunner" is both the one leading the race and the thing this game makes impossible to be done to you. Your picks are hidden by a Private Ephemeral Rollup, so no one can frontrun, copy or counter them.

## One-paragraph pitch

Onchain trading games have a fatal flaw: everything is public, so the best strategy is to copy the leader or wait for the opponent to move first. Frontrunner removes that. Picks live in a private account inside MagicBlock's TEE-backed Private Ephemeral Rollup and are revealed by the program itself at lock. The 5-minute match then runs at rollup speed with zero fees and no wallet popups, against price feeds that tick every 50 to 200 ms. A crank locks and settles the match, a VRF deals the board so nobody can pre-research it, and the pot pays out on Solana.

## Why MagicBlock is the only way this works

| Need | Without MagicBlock | With it |
|---|---|---|
| Hidden picks | Public chain: opponent reads your pick account. Commit-reveal needs a second tx and lets losers refuse to reveal | Private Ephemeral Rollup: per-account permission, program reads picks itself at lock, no reveal step |
| Live moves | ~400 ms blocks, a fee and a wallet popup per move | 10 ms blocks, zero fee, session or burner key: moves feel like a game |
| Fresh prices | Oracle updates every ~400 ms and you pay to read | Pyth Lazer feeds updated every 50 to 200 ms inside the rollup |
| Match clock | A keeper server you must run and trust | Hydra crank on the rollup locks and settles on schedule |
| Fair board | Blockhash randomness is gameable | MagicBlock VRF with onchain proof verification |

## How to use this folder

| Folder | What is in it |
|---|---|
| `00-context/` | Hackathon brief, MagicBlock research (verified facts), competitors, **decisions log and open questions** |
| `01-product/` | Overview, **game design (rules, math, balance)**, user journeys, sitemap and screens, UX/juice/brand |
| `02-architecture/` | System overview, **onchain program spec**, privacy design, MagicBlock integration notes, client architecture, security |
| `03-tech/` | Stack, repo layout, environments and wallets, testing, low-resource build workflow, **asset pipeline (Fish)** |
| `04-delivery/` | **Build plan in phases with gates**, risk register, submission kit, **progress tracker** |

Start with `01-product/01-overview.md`, then `04-delivery/01-build-plan.md`. Track work in `04-delivery/04-progress-tracker.md` (update at every checkpoint). Resume instructions for a fresh agent are in `../AGENTS.md`.

## Status (Sun 20 Dec 2026, ~20:30 CET)

- Planning: done. Repo scaffolded locally.
- Verified already: oracle feeds for 16 candidate assets are live on the **TEE validator** with 0 s age (`evidence/s2-oracle-feeds-on-tee.json`, `shared/assets.json`). Slots run at ~130 per second. Fish credits: 250,000, expiring 22 Dec 01:01 UTC.
- Next: Phase 0 spikes (privacy round trip, in-program oracle read on TEE, Hydra crank on TEE, VRF callback). See `04-delivery/01-build-plan.md`.

## What we need from the human (in order)

1. Send **~9 devnet SOL** to the deployer wallet (address in `04-delivery/04-progress-tracker.md` once created). See `03-tech/03-environments-and-wallets.md` for the budget.
2. Confirm open questions Q1 to Q4 in `00-context/04-decisions-log.md`.
3. Join the Blitz Telegram builders group; give us your **X handle** and teammates' Telegram handles for the submission form.
4. **Record the demo video** (Tue early morning; scripts and slides will be ready) and **press Submit** at build.magicblock.app.
