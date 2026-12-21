# Frontrunner: submission details for MagicBlock Solana Blitz v11

Submit at https://build.magicblock.app before **Tue 22 Dec 2026, 11:00 CET (10:00 UTC, 11:00 in Lagos)**.

Copy each field below into the form. Fields marked **TODO** need your input.

---

**Project name**
Frontrunner

**Tagline (one line)**
Five-minute blind trading duels: draft leveraged crypto bets in secret, battle live prices with free instant moves, and nobody can frontrun your picks.

**Track / theme**
Play the Market (Entertainment Finance)

**Live site**
https://frontrunner-blitz.vercel.app

**GitHub repository (public)**
https://github.com/Abraham12611/frontrunner
(The repo is private right now. Make it public before you submit: `gh repo edit Abraham12611/frontrunner --visibility public --accept-visibility-change-consequences`. I can do it once you say so.)

**Demo video**
**TODO**: your YouTube or Loom link. Script: `docs/VIDEO-SCRIPT.md`.

**X (Twitter) handle**
**TODO**

**Telegram handle(s)**
**TODO**

---

## Short description (about 280 characters)

Frontrunner is a 5-minute 1v1 trading duel on a MagicBlock TEE rollup. You draft 3 leveraged long/short bets that nobody can read, a Hydra crank locks and reveals them, then you battle live oracle prices with free, popup-free moves. VRF deals the board. The winner is paid on Solana.

## Full description

Frontrunner turns trading into a short, social game. Each match is a 1v1 against a friend or the House. VRF deals 8 tokens from a pool of 8 majors and 8 memecoins. You have 30 seconds to pick 3 legs: LONG or SHORT, 1x to 50x, with a total leverage budget of 75. Then a 5-minute battle against live prices. During the battle you get 12 moves (CASH OUT, FLIP, BOOST, SWAP), and the highest portfolio at the bell takes the pot.

It only works because of MagicBlock Ephemeral Rollups:

- **Private picks (TEE Private Ephemeral Rollup).** The match and every pick account are delegated to MagicBlock's TEE validator. `begin_draft` makes each pick private, with the owner as the only member. During the draft, a stranger asking the rollup for a pick gets `null`. At the lock, the crank flips every pick public in the same instruction that stamps the entry prices. Nobody can copy or fade your picks.
- **Free, instant moves (Ephemeral Rollup).** Picks and moves are rollup transactions with zero fees. The burner wallet means no signature popups. On Solana L1, every move would cost a fee and a wallet confirmation, and would wait for a 400 ms block while prices tick every 50 to 200 ms.
- **Fair board (MagicBlock VRF).** `create_match` requests randomness, and the scoped VRF callback deals the board. The House's legs are derived from the VRF seed plus the lock slot, so they don't exist until you have locked.
- **No referee (Hydra crank).** One idempotent `tick` per match runs every 0.5 s. It locks, reveals, liquidates and settles on schedule. Any client can also call it as a fallback.
- **Trustless prices (on-rollup pricing oracle).** The program reads 16 Pyth Lazer feeds directly inside the rollup. It pins each feed address, checks the owner, decodes the price and rejects anything older than 30 s. The client never sends a price.
- **Settlement on Solana.** `finalize` commits and undelegates the match to Solana. `payout` pays the winner from a Vault PDA that never left the base layer (2% rake, ties refund). A `refund` path opens after 2 hours if the rollup ever fails.

Juice: Fish Audio-generated art for every coin, card, button and avatar, 8 custom sound effects, a 15-line announcer voice, confetti, screen shake on liquidation, a tug-of-war score bar, and a heartbeat with a red vignette in the final 10 seconds.

## On-chain addresses (devnet)

| What | Address |
|---|---|
| Program | `3hQEkcT2bcmjicgzCjXzgxKQJDHBaR4yb3jjZ6UhMkiv` |
| Config PDA | `seeds ["config"]` (see explorer link below) |
| House bankroll PDA | `seeds ["house"]` |
| TEE validator delegated to | `MTEWGuqxUpYZGFJQcp8tLN7x5v9BSeoFHYWQQ3n3xzo` |
| VRF program | `Vrf1RNUjXmQGjmQrQLvJHs9SNkvDJEsRVFPkfSQUwGz` |
| Delegation program | `DELeGGvXpWV2fqJUhqcF5ZSYMS4JTLjteaAMARRSaeSh` |
| Permission program | `ACLseoPoyC3cBqoUtkbjZ4aDrkurZW86v19pXz2XQnp1` |
| Hydra (ephemeral) | `eHyd5BU8QffvHi4GnXwxrK4WpS7pM2x9UGKHBWii7mf` |
| Pricing oracle program | `PriCems5tHihc6UDXDjzjeawomAwBduWMGAi8ZUjppd` |
| Upgrade authority (deployer) | `8G7emJsKGCkRKJf9fikd3m43jRuxufsogSE7UJnBx28x` |

Program on Explorer: https://explorer.solana.com/address/3hQEkcT2bcmjicgzCjXzgxKQJDHBaR4yb3jjZ6UhMkiv?cluster=devnet

## Explorer proof transactions (one complete match, devnet)

Match account `GiVqZUaHCVJ9CAf4yUVLecd1625bSpUkNb488KT6TNrj`.

| Step | Layer | Signature |
|---|---|---|
| create_match + VRF request | Solana devnet | [25BVGJEu…](https://explorer.solana.com/tx/25BVGJEuqaoazoSgTsda2cmZ2Jcqpfrhbe1Fmj8TQwjxtd1cbKMnKTT3wNmee8z4vjouYeJLvEqa5SdWU5R1Z64n?cluster=devnet) |
| delegate_match (to TEE) | Solana devnet | [2SArvLpK…](https://explorer.solana.com/tx/2SArvLpKewyJrCtaDwfDowV6Wam6eGfQDYAi6iuDgFJ89KMBWQDmRztyArSaQQ4KyUgDWDXjkdomEV5Jifs24pCb?cluster=devnet) |
| delegate_pick (to TEE) | Solana devnet | [4F3QbMzi…](https://explorer.solana.com/tx/4F3QbMziDdbR2e6YBUKxmKZrA1zmWfXvwziLk4cqXYPw8yyDWckPiWkojUvQnRhMDnf3qG1zgo9G1NNj6WhFyHia?cluster=devnet) |
| begin_draft (private + crank) | TEE rollup | `5o1BMh3JgAK2fy3EQd2J4JDqTWghEVDx89JiApS4jUhSqAHECsy8bTkZcPbDz2pFrmqina6fofv32K1QCKyqTo7e` |
| submit_picks | TEE rollup | `4S4TvhyMZte8xcTLf86CckEtwBLVnJtkRjw3QHCxvmYuWZbS41Ftg3iRSxU11DTXR1R8aVnuSd4iVFYP2t8kbiRy` |
| play_move (FLIP) | TEE rollup | `xJ2uvWDpdTD2oFAGmsqo9m5vK4THRiE2uHtUxoByvbhiy78CqxE9tHL6S2wKq9AmuWeYwA6r9gHHjaDBpjXMaBR` |
| finalize (commit + undelegate) | TEE rollup | `3X5975daeGdu3STCFNXhxYUTQsCmiQzvNv67fdvSQcoXdGzQSP4dUGzh4nWDbCxQhLsLqh1WDJwucqKUzcYao9Ti` |
| payout | Solana devnet | [24UWqsqX…](https://explorer.solana.com/tx/24UWqsqXJo3naRXGg2ivXPujJsxyWxwACN6x7R6L1YXyPASodnjh1aTEmzgD19ZU87rFuG3Vxh9vCzxmC2bT925X?cluster=devnet) |

If the form asks for one "proof of work" transaction, use the **delegate_match** signature (a delegation to MagicBlock) or the **create_match** signature (a MagicBlock VRF request). Both count under the hackathon rules.

## Tech stack

Anchor 1.2.2 · ephemeral-rollups-sdk 0.18.2 (anchor, access-control, crank, vrf) · hydra-api 0.2 · Next.js 15 · Tailwind 4 · motion · zustand · howler · canvas-confetti · @magicblock-labs/ephemeral-rollups-sdk (getAuthToken) · Fish Audio (image, SFX and TTS models) · Vercel

## Team

**TODO**: names and roles.
