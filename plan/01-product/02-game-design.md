# Game design: rules, math, balance

All numbers are constants in `programs/frontrunner/src/consts.rs`, mirrored in `shared/game.json` for the client. They are tunable in task P2.9 after we record real price ticks.

## 1. Constants

| Name | Value | Meaning |
|---|---|---|
| `POOL_SIZE` | 16 | Assets in the pool (`shared/assets.json`) |
| `BOARD_SIZE` | 8 | Assets dealt per match by VRF |
| `LEGS` | 3 | Picks per player |
| `MAX_PLAYERS` | 4 | Array size in accounts. MVP uses 2 |
| `DRAFT_SECS` | 30 | Draft window |
| `LIVE_SECS` | 300 | Battle length |
| `LEV_MIN` / `LEV_MAX` | 1 / 50 | Per-leg leverage |
| `LEV_BUDGET` | 75 | Sum of the three leverages must be at most this |
| `LEG_START_PTS` | 10,000 | Starting value per leg. Portfolio start = 30,000 |
| `MOVE_FEE_PTS` | 25 | Charged per move (the "gas" you would pay on L1, paid in points instead) |
| `MOVE_COOLDOWN_S` | 3 | Per player |
| `MAX_MOVES` | 12 | Per player per match |
| `MAX_BOOSTS` | 1 | Per player per match |
| `MOVES_CLOSE_S` | 3 | No moves in the last 3 s |
| `PRICE_MAX_AGE_S` | 30 | Reject an oracle read older than this |
| Stakes | 0.01 SOL, 0.05 SOL | Per player |
| `RAKE_BPS` | 200 | 2% of the pot to treasury when a player wins |
| `REFUND_AFTER_S` | 7,200 | Base-layer refund path opens this long after creation if not settled |

## 2. Board and pool

- 16-asset pool: 8 majors (SOL, BTC, ETH, BNB, XRP, DOGE, HYPE, SUI) and 8 memecoins (BONK, WIF, PEPE, FARTCOIN, POPCAT, PENGU, TRUMP, JUP).
- The VRF's 32 random bytes run a Fisher-Yates shuffle of `0..16` and take the first 8 as the board. Rule: at least 3 memes and 3 majors on every board (re-draw from the remaining bytes), so there is always variance and always a safe option.
- Board slots are numbered 0 to 7. All picks and moves refer to board slots, not pool indices.

## 3. Draft

A pick is three legs. Each leg:

| Field | Range |
|---|---|
| `slot` | board slot 0..7 |
| `dir` | LONG (+1) or SHORT (-1) |
| `lev` | integer 1..50 |

Rules: `sum(lev) <= 75`. Duplicate tokens are allowed (including long and short of the same token as a hedge). `submit_picks` can be called as many times as you like until the draft ends; the last one counts. A player who never submits gets an **autopick** (same generator as the House, see 6).

## 4. Scoring math (fixed point, the same in Rust and TypeScript)

Prices are raw `i64` from the oracle account. We never normalise exponents: a leg only ever compares two raw prices **of the same feed**, so the ratio is exponent-free.

Per leg state: `asset`, `dir` (+1/-1), `lev`, `base_px` (raw price at last rebase), `base_val` (points at last rebase, starts at 10,000), `cashed` (frozen), `dead` (liquidated).

```
value(px_now) =
  if cashed or dead:  base_val
  else:
    v = base_val + base_val * dir * lev * (px_now - base_px) / base_px     // i128 math, truncating division toward zero
    max(v, 0)                                                              // 0 means liquidated

portfolio(px) = sum over legs of value(px_leg) - fees_paid
```

- A leg is liquidated when `v <= 0`, i.e. an adverse move of `1 / lev` (50x: 2%, 25x: 4%, 10x: 10%). When we evaluate and find `v <= 0` we set `dead = true`, value 0 for good.
- Start portfolio: 30,000. Display score as `(portfolio - 30000) / 30000` in percent with two decimals.
- **Winner** = highest portfolio at settle. Equal scores are a **tie** (stakes returned, no rake).

### Worked example

Player A: BONK LONG 25x, PEPE SHORT 25x, SOL LONG 10x (sum 60). During the match BONK +0.40%, PEPE -0.20%, SOL -0.10%.

```
BONK  long 25x:  10,000 + 10,000*25*0.0040 = 11,000
PEPE  short 25x: 10,000 + 10,000*(-1)*25*(-0.0020) = 10,500
SOL   long 10x:  10,000 + 10,000*10*(-0.0010) = 9,900
portfolio = 31,400  ->  +4.67%
```

### Calibration note (task P2.9)

In 5 minutes a major moves ~0.05% to 0.15%, a memecoin ~0.2% to 0.8% (to be measured). With 50x on a meme that is +/-10% to 40% on a leg, enough to swing a match and occasionally liquidate. If real data says the spread is too small or too wild, change `LEV_MAX` and `LEV_BUDGET` only.

## 5. Moves (the zero-fee, instant part)

All moves read the **current oracle price** inside the program from the board feed accounts (the client cannot supply a price). Each move charges `MOVE_FEE_PTS`, needs the cooldown elapsed, a live match, `moves_used < 12` and `now < end - 3 s`. `cur = value(px_now)` for the leg before the move.

| Move | Effect |
|---|---|
| **CASH OUT** (leg) | `base_val = cur`, `cashed = true`. The leg stops moving. Lock in a win or stop a bleed |
| **FLIP** (leg) | `base_val = cur`, `base_px = px_now`, `dir = -dir`. Reverse the bet |
| **BOOST** (leg) | `base_val = cur`, `base_px = px_now`, `lev = min(lev * 2, 50)`. One per match. Ignores the draft budget |
| **SWAP** (leg, new slot) | `base_val = cur`, `base_px = px(new asset)`, `asset = new slot`. Must differ from the current asset |

Moves on a `cashed` or `dead` leg are rejected. All moves are public (after lock everything is public), so a good opponent will react to yours. That is the poker layer.

**Why free moves matter**: on L1 each move costs a fee, 400 ms and a wallet popup. With 50 to 200 ms price ticks the player would always act on stale data, and the "fee" would decide the game. On the ER moves cost nothing, land in ~10 to 50 ms and need no signature prompt, so the in-game fee (25 points) is the only price and the game is about reading the market.

## 6. The House and autopick

`seed = sha256(vrf_seed || lock_slot_le || lock_ts_le || who)` where `who` is the House PDA or the player pubkey (autopick). The VRF seed is public once dealt, but `lock_slot` and `lock_ts` are unknown until the lock, so no one can compute the House's picks before locking their own.

Persona = `seed[0] % 4`:

| Persona | Name | Legs |
|---|---|---|
| 0 | **Degen Dave** | 3 board memes (fallback: any), lev 25 / 25 / 25, dir by seed bits |
| 1 | **Whale Wendy** | 3 board majors, lev 10 / 10 / 5, mostly LONG |
| 2 | **Sniper** | 1 leg at 50x, 2 legs at 12x, dir by seed bits |
| 3 | **Hedger** | 1 long and 1 short of the same class at 20x, third leg 15x |

Slots are picked by indexing `seed[1..]` modulo candidates. All personas satisfy `sum(lev) <= 75`. The House makes no moves in the MVP (stretch: a deterministic policy run inside `tick`: cash out a leg at +25%, flip once at -50%).

## 7. Match states

```
Open  -> (join / join_house) -> Ready -> (delegate x N, begin_draft) -> Drafting
Drafting -> (tick at draft_end) -> Live -> (tick at end) -> Settled -> (finalize) -> Finalized -> (payout) -> Paid
Open --cancel_open--> Cancelled      Any base-layer state --refund (after 2 h)--> Refunded
```

## 8. Economics

- `pot = stake * n_players` (the House posts its own stake in House mode).
- Player wins: `winner gets pot - pot * 2%`, treasury gets 2%.
- House wins: whole pot returns to the House vault.
- Tie: each party gets their stake back, no rake.
- Max House exposure is one stake per live match. Stakes are capped and the House refuses new matches when its balance drops below `5 * stake`.

## 9. Edge cases

| Case | Behaviour |
|---|---|
| Opponent never joins | Creator calls `cancel_open` (base layer) and is refunded |
| Player offline during draft | Autopick at lock |
| Player offline during battle | Their legs just ride; no moves |
| Oracle feed stale at lock or settle | `tick` returns Ok without acting; the next tick retries. After 60 s past the deadline a stale feed falls back to the last stored price and flags `stale` (documented, rare) |
| Crank never fires | Any client calls `tick` after each deadline (the UI does this automatically with a short jitter) |
| ER unreachable | After `REFUND_AFTER_S` anyone can `refund` from the base-layer vault |
| Both players pick identically | Equal scores are possible: a tie, stakes returned |
