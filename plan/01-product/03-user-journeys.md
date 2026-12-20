# User journeys

## J1. The judge path (must take under 60 seconds to first lock, about 6 minutes to a payout)

1. Land on `/`. A looping hero shows two face-down card hands, a timer ring and the line "Pick blind. Trade live." One button: **Play vs the House**. A small badge says `devnet · private rollup`.
2. Click. The app silently creates a **burner wallet** (stored in `localStorage`), shows its address and an auto-drip: "Getting free test SOL…" (faucet endpoint). A progress strip: Wallet ready, Funded, Dealing.
3. **Choose stake** (0.01 / 0.05) and **Start match**. One transaction (the only "sign" moment, silent for a burner): create match, deposit stake, request VRF. The 8-card board is **ripped open** with a pack animation as the VRF lands (1 to 3 s).
4. The House joins (second tx, silent). The match is delegated to the private rollup (progress: "Moving your match onto the Private Rollup…"). Countdown "3, 2, 1, DRAFT".
5. **Draft (30 s)**: tap up to 3 cards, set LONG/SHORT, set leverage with chips (2, 5, 10, 25, 50) and a budget bar (75). The opponent card shows face-down "House is thinking…" then "House locked in ✓" with no content. Button **LOCK IN** (can be changed until the timer ends; the lock-in clunk plays on every submit).
6. **Spy attempt (optional button "Peek at opponent")**: the app tries to read the opponent's pick account with the player's own token. Result: a red "ACCESS DENIED by the Private Rollup" panel showing the raw response. This is the proof moment.
7. **Lock and reveal**: timer hits 0, the program locks, both hands flip over with the announcer line "Picks revealed!". The panel from step 6, if tried again, now shows the data.
8. **Battle (5 min)**: price tiles tick, a tug-of-war bar shows both portfolios, crown on the leader. Move buttons (CASH OUT, FLIP, BOOST, SWAP) with cooldown rings. Toasts and sounds on opponent moves. Last 10 seconds: heartbeat sound and a red timer.
9. **Result**: 0:00, the crank settles; "Settling on Solana…" for a few seconds while `finalize` commits state; then a WIN or LOSS screen (confetti and trophy, or a gloomy sting), your final PnL, the pot, **Claim** (auto), explorer links (delegation, VRF, payout), share card, **Rematch**.

## J2. Duel with a friend

1. Creator picks stake, clicks **Challenge a friend**: same create flow, then gets an invite link `/match/<id>` and a copy button, with a waiting animation.
2. Friend opens the link on any device: creates a burner (or connects a wallet), sees "Alex challenged you: 0.05 SOL", clicks **Accept**. The join tx pays the stake.
3. Both are placed in the draft at the same moment. Each sees only their own picks plus an opponent "locked in" indicator.
4. Battle and result as in J1, with mutual reactions: "Opponent used FLIP on PEPE!" toasts.

## J3. Spectator (stretch)

Open `/match/<id>` without being a player: after the lock the match is public, so the page renders a read-only battle view with both portfolios. Before lock, the page shows only "2 players drafting".

## J4. Returning player

`/play` shows past matches from base-layer accounts (match history via `getProgramAccounts` filters on `players`), a W/L streak and total PnL (stretch: Profile PDA), and a Rematch button.

## J5. Error and recovery paths

| Situation | What the player sees |
|---|---|
| Faucet is dry or rate-limited | "Test SOL is busy. Retrying in 5 s" with a manual retry, and a link to the devnet faucet |
| VRF takes more than 10 s | "The dealer is shuffling…" then a retry-create button; funds are safe in the vault and `cancel_open` is offered |
| Opponent never joins | Countdown 5 min, then "Cancel and refund" |
| Private rollup connection drops | Toast "Reconnecting…", auto-retry with backoff, the timers are server-time based so no state is lost |
| Crank is late | The client calls `tick` itself within 1 s of each deadline; the UI never stalls |
| Match not settled after 2 h | Match page offers **Refund** (base layer) |
| TEE attestation check fails | A visible yellow badge "Rollup integrity not verified" and an explanation. We continue |
| User is geoblocked by the TEE ingress | Message explaining the TEE compliance rule, with a link to the demo video |

## J6. The "wow" beats we design around (for the video)

1. Pack rip (VRF board).
2. **Spy denied** before lock, **Spy granted** after lock.
3. 10 ms moves: pressing CASH OUT and seeing the leg freeze before the finger lifts.
4. The crown jumping between players on a price tick.
5. Auto-settle with no one pressing anything, then the payout appearing in the wallet.
