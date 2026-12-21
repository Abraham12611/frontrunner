# Frontrunner demo video script (about 3 minutes)

Record at 1440x900 or 1920x1080, browser zoom 100%, sound ON (the game audio is part of the demo). Use a fresh browser profile so the burner wallet starts empty and you show the free top-up.

Before recording:
- Open https://frontrunner-blitz.vercel.app in tab 1.
- Open the `/how` page in tab 2.
- Have Solana Explorer ready in tab 3 (devnet).
- Do one practice match so you know the timing. A match takes about 6 minutes; you can cut the middle of the battle.

Lines in quotes are what you say. Lines in brackets are what you do on screen.

---

## 0:00 to 0:15 · Hook

[Landing page, hero visible.]

"This is Frontrunner. Two players draft three leveraged crypto bets in secret, then fight live prices for five minutes. Highest portfolio takes the pot. The twist: nobody can frontrun your picks, because they are on-chain but unreadable until the lock."

## 0:15 to 0:35 · The problem

[Scroll to the "On a normal chain this game is broken" section.]

"On a normal chain this game does not work. Every account is public, so a bot reads your picks and fades them. Every move costs a fee, a wallet popup and a 400 millisecond block. And someone has to run the clock and fetch prices, so you have to trust a server. Frontrunner fixes all three with MagicBlock Ephemeral Rollups."

## 0:35 to 1:00 · Start a match

[Click Play. Show the lobby. Choose "vs the House", 0.01 SOL. Click "Deal me in". If the wallet is empty, point at the automatic top-up.]

"I'm playing against the House. My burner wallet is topped up with free devnet SOL, and my stake goes into an escrow vault on Solana."

[Pack shaking screen.]

"MagicBlock VRF is dealing eight of sixteen tokens. Nobody, including me, chooses the board."

[Setup screen with the two steps ticking green.]

"Now the match is delegated to MagicBlock's TEE validator, a private rollup. One more rollup transaction hides my pick account and schedules a crank that will run the clock."

## 1:00 to 1:35 · Blind draft

[Draft screen. Timer counting down. Tap three tokens, set LONG or SHORT, change leverage chips, show the budget bar.]

"Thirty seconds to draft. Three legs, long or short, up to 50x, with a leverage budget of 75. Memes swing harder, majors are safer."

[Click LOCK IN. Point at the "957 ms · 0 fees" chip and the "Picks sealed" step.]

"Locked. That was a rollup transaction: no fee, no popup."

[Click "Try to peek" in the Spy test panel. Point at "null: account hidden".]

"Here's the proof of privacy. A brand-new wallet asks the rollup for my pick account and gets null. The House can't see my picks either. Its legs don't even exist yet. They're derived at the lock from the VRF seed and the lock slot."

## 1:35 to 2:25 · Battle

[Timer hits zero. The LOCKED overlay plays. Battle screen appears.]

"The crank fires on its own, reads eight live oracle prices inside the program, stamps entry prices and flips every pick public. Now it's a five-minute battle."

[Point at the tug-of-war bar, the House persona name and the leg cards moving.]

"These are real Pyth Lazer prices streamed into the rollup. The program reads them itself, so the client can never send a fake price."

[Select a losing leg, press FLIP. Select another, press BOOST. Point at the live feed lines with the millisecond counts.]

"Mid-match I can cash out, flip, boost or swap a leg. Each move is a real on-chain transaction with zero fees and no signature prompt. On Solana mainnet that would be a fee and a wallet popup every time."

[If a leg gets liquidated, let the shatter and sound play.]

"Overleverage and the leg is liquidated."

[Cut ahead to the last 10 seconds: red vignette, heartbeat.]

## 2:25 to 2:45 · Settlement

[Result screen: YOU WIN with confetti, or YOU LOSE. Point at the Settlement panel with the three green steps and the Payout transaction link.]

"At the bell the crank scores the match inside the rollup. The result is committed back to Solana, and the winner is paid from the vault. No server touched any of it."

[Click the payout tx link and show it on Explorer.]

## 2:45 to 3:00 · Close

[Switch to the /how page and scroll the six proof rows.]

"Frontrunner uses five MagicBlock primitives together: private TEE rollups, VRF, Hydra cranks, the on-rollup price oracle, and commit back to Solana. Without Ephemeral Rollups this game can't exist. Frontrunner: nobody can frontrun your picks."

---

## Shot list if you are short on time

1. Landing hero (3 s)
2. Pack shaking, VRF (4 s)
3. Draft: picking legs, LOCK IN, spy shows null (15 s)
4. LOCKED overlay and the battle with prices moving (10 s)
5. FLIP and BOOST with the "0 fees" feed lines (10 s)
6. Result with confetti and the payout tx (8 s)
7. /how proof rows (5 s)

## Tips

- If the match is slow to start, the burner may have no SOL. Use the "Get test SOL" button in the top bar or https://faucet.solana.com.
- Keep the sound on: the announcer and SFX are part of the "juice" criteria.
- Don't reload the page during a match. If you do, it resumes from chain state.
