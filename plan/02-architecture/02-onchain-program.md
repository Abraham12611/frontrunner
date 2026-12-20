# Onchain program spec

One Anchor program, `frontrunner`. Pin `anchor-lang` to the version that compiles with `ephemeral-rollups-sdk = "0.18"` (spike S0, expected 1.0.x). Crate features: `anchor`, `access-control`, `crank`, `vrf`. Other crates: `hydra-api = "0.2"`, `session-keys` (stretch). No Pyth SDK (decoder is hand-written).

## Accounts

```rust
pub const SEED_CONFIG: &[u8] = b"config";
pub const SEED_HOUSE:  &[u8] = b"house";
pub const SEED_MATCH:  &[u8] = b"match";   // + id.to_le_bytes()
pub const SEED_VAULT:  &[u8] = b"vault";   // + match
pub const SEED_PICK:   &[u8] = b"pick";    // + match + owner

#[account] pub struct Config { admin: Pubkey, treasury: Pubkey, paused: bool, bump: u8 }

#[account] pub struct House  { bump: u8, matches: u64, wins: u64, losses: u64 }   // PDA also holds the bankroll lamports

#[account] pub struct Match {
  id: u64, creator: Pubkey, mode: u8,            // 0 VsHouse, 1 Duel, 2 Royale(stretch)
  status: u8,                                    // see state machine
  stake: u64, n_players: u8, players: [Pubkey; 4],
  board_ready: bool, board: [u8; 8],             // pool indices
  vrf_seed: [u8; 32],
  created_ts: i64, draft_start_ts: i64, draft_end_ts: i64, end_ts: i64, settled_ts: i64,
  submitted_mask: u8,                            // bit i = player i has submitted at least once (public, content private)
  entry_px: [i64; 8], exit_px: [i64; 8],         // raw oracle prices per board slot
  house_persona: u8, house_legs: [Leg; 3],       // filled at lock (VsHouse)
  scores: [i64; 4], winner_mask: u8,             // bit i set = player i won (several bits = tie)
  crank: Pubkey, bump: u8,
}

#[account] pub struct Vault { match_key: Pubkey, stake: u64, players: [Pubkey; 4], n: u8,
                              paid: bool, refunded: bool, created_ts: i64, bump: u8 }   // holds stakes

#[account] pub struct Pick  { match_key: Pubkey, owner: Pubkey, legs: [Leg; 3], submitted: bool,
                              moves_used: u8, boosts_used: u8, last_move_ts: i64, fees_paid: i64, bump: u8 }

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, Default)]
pub struct Leg { slot: u8, dir: i8, lev: u8, flags: u8 /*bit0 cashed, bit1 dead*/, base_px: i64, base_val: i64 }   // 20 bytes
```

Sizes: Match about 600 bytes, Pick about 150 bytes, Vault about 200 bytes. Add 8 for the discriminator.

## State machine (`Match.status`)

`0 Open → 1 Ready → 2 Drafting → 3 Live → 4 Settled → 5 Finalized → 6 Paid`, and `7 Cancelled`, `8 Refunded` as terminals. The Vault carries its own `paid` and `refunded` flags because the Match may be delegated (stale on base) when a refund is needed.

## Instructions

Legend: **B** = base layer, **E** = runs on the TEE rollup. "Signer" lists required tx-level signers.

### B. `initialize(treasury)`
Admin once. Creates `Config` and `House`. Admin then funds the `House` PDA by a plain system transfer (a program-owned PDA can receive lamports).

### B. `create_match(id: u64, mode: u8, stake: u64, client_seed: u8)`
Signer: creator. Creates `Match`, `Vault`, creator's `Pick` (empty, `submitted=false`). Checks: `!config.paused`, `stake ∈ {10_000_000, 50_000_000}`, `mode ∈ {0,1}`. Transfers `stake` + the rollup rent budget (see below) from creator: stake to Vault, budget to Match and Pick. Requests VRF with `create_request_randomness_ix_const`, callback `callback_deal` with writable metas `[match, vault, house]` (VsHouse only) and `callback_args = Some(vec![client_seed])`. `status = Open`.

### B. `callback_deal(randomness: [u8;32], client_seed: u8)`
`#[vrf_callback]` ensures only the VRF program (scoped identity) can call it. Sets `board` (shuffle rules in game design §2), `vrf_seed = sha256(randomness || match.id)`, `board_ready = true`. If `mode == VsHouse`: checks `house.lamports() - rent >= 5 * stake`, moves `stake` lamports `House → Vault` by direct lamport mutation, sets `players[1] = house PDA`, `n_players = 2`, `status = Ready`. Otherwise stays `Open`.

### B. `join_match()` (Duel)
Signer: joiner. Requires `status == Open`, `board_ready`, `n_players == 1`, joiner not already in. Creates the joiner's `Pick`, transfers stake to Vault and the rent budget to the Pick, sets `players[1]`, `n_players = 2`, `status = Ready`.

### B. `cancel_open()`
Signer: creator. Requires `status == Open` (never delegated). Returns Vault funds, `status = Cancelled`.

### B. `delegate_match()` and `delegate_pick(player)`
Signer: any player (payer). Requires `status == Ready`. Uses `#[delegate]` contexts and `DelegateConfig { validator: Some(TEE_VALIDATOR), commit_frequency_ms: <default> }`. Seeds for `del` are the PDA seeds. Client batches both picks and the match in one tx if it fits 1,232 bytes, else two txs.

### E. `begin_draft()`
Signer: any (fee payer). Requires `status == Ready` and every `Pick` delegated. For each player `Pick`: `CreateEphemeralPermissionCpi` with `is_private = true` and `members = [owner with TX_LOGS | TX_MESSAGE | TX_BALANCES]` (the Pick PDA is payer and signs by seeds). Sets `draft_start_ts = now`, `draft_end_ts = now + 30`, `end_ts = draft_end_ts + 300`, `status = Drafting`. Creates the Hydra crank (see integration doc) with a single scheduled `tick` instruction, `interval_slots = 130`, start at `Clock::slot + 130 * 29`, `remaining = 420`. Stores `crank`.

### E. `submit_picks(legs: [LegInput; 3])`
Signer: the pick owner (session or burner). Accounts: `match` (mut, for `submitted_mask`), `pick` (mut, private). Requires `status == Drafting && now < draft_end_ts`. Validates: `slot < 8`, `dir ∈ {-1, 1}`, `1 <= lev <= 50`, `sum(lev) <= 75`. Writes legs with `base_val = 10_000`, `base_px = 0` (set at lock), `flags = 0`. **No `msg!` of any pick data.** Sets `submitted = true` and the mask bit.

### E. `tick()`  (permissionless, no signer meta; idempotent)
Accounts (fixed list, also stored in the crank): `match` (mut), `pick_0..pick_{n-1}` (mut), `permission_0..` (mut), the 8 board `feed` accounts (read-only), Permission program, Magic program, ephemeral vault. Behaviour by status:

- `Drafting` and `now >= draft_end_ts`:
  1. Read all 8 board feeds (key pinned to `POOL[board[i]].feed`, owner = oracle program, `price > 0`, age ≤ 30 s). If any fails, return `Ok(())` without changes (next tick retries).
  2. `entry_px[i] = price`.
  3. For each player Pick: if `!submitted`, autopick (game design §6). Set each leg's `base_px = entry_px[slot]`.
  4. VsHouse: derive `house_persona` and `house_legs` from `sha256(vrf_seed || lock_slot || lock_ts || house)`, set `base_px`.
  5. `UpdateEphemeralPermissionCpi { is_private: false }` for each Pick (the reveal), PDA signs.
  6. `status = Live`.
- `Live` and `now >= end_ts`:
  1. Read the 8 feeds, `exit_px[i] = price`.
  2. `scores[i] = portfolio(player i)` using `exit_px` (House from `house_legs`).
  3. `winner_mask` = max score (ties set several bits); `settled_ts = now`; `status = Settled`.
- Otherwise: `Ok(())`.

### E. `play_move(kind: u8, leg: u8, arg: u8)`
Signer: pick owner. Accounts: `match` (r), `pick` (mut), `feed_cur` (r) for the leg's current asset, `feed_new` (r) for SWAP (pass the same account if unused). Requires `status == Live`, `now < end_ts - 3`, `now - last_move_ts >= 3`, `moves_used < 12`, boost limit, leg not cashed or dead. Verifies each feed key equals `POOL[board[slot]].feed` and decodes it (age ≤ 30 s). Computes `cur = value(px_now)`, applies the move (game design §5), `fees_paid += 25`, `moves_used += 1`, `last_move_ts = now`. If `cur <= 0`, marks `dead` and rejects the move.

### E. `finalize()`  (permissionless; signer only pays)
Requires `status == Settled`. For each Pick: `CloseEphemeralPermissionCpi`. Then `MagicIntentBundleBuilder::new(payer, magic_context, magic_program).commit_and_undelegate(&[match, picks…]).build_and_invoke()`. Sets `status = Finalized` before the commit. If S3 shows the crank can pay and sign this, `tick` calls it directly; otherwise the clients call `finalize` (they do within 1 s of Settled).

### B. `payout()`  (permissionless)
Requires `match` back on base (owner is our program), `status == Finalized`, `!vault.paid && !vault.refunded`. Computes pot = `vault.lamports - rent`. Cases:
- Winner is one player: `rake = pot * 200 / 10_000` to `config.treasury`, the rest to the winner's wallet.
- Winner is the House PDA: whole pot back to `House`.
- Tie (several bits): each player gets `stake` back (House gets its stake back), no rake.
Sets `vault.paid = true`, `match.status = Paid`.

### B. `refund()`  (permissionless)
Requires `now >= vault.created_ts + 7_200`, `!vault.paid && !vault.refunded`. Returns each `vault.players[i]`'s stake (House's goes back to the House PDA). Sets `vault.refunded = true`. Never touches `Match`.

### B. `close_match()`  (creator, optional cleanup)
After `Paid` or `Cancelled` or `Refunded`: closes Match, Vault, and Picks, returning rent to the creator.

## Rollup rent budget

Pre-fund at base layer so the delegated PDAs can pay their ephemeral rent without any signer: Match gets `RENT_MATCH` (crank account), each Pick gets `RENT_PICK` (one `EphemeralPermission`). Compute with `ephemeral_rollups_sdk::ephemeral_accounts::rent(size)` (about 32 lamports per byte). Docs imply a few thousand lamports each; we transfer **0.001 SOL for the Match and 0.0005 SOL for each Pick** as a safe starting point, and tune after S1 and S3. Leftovers stay in the PDAs and return to the creator in `close_match`.

## Oracle decoder

```rust
pub fn read_price(feed: &AccountInfo, expect: &Pubkey, now: i64) -> Result<i64> {
    require_keys_eq!(*feed.key, *expect, E::WrongFeed);
    require_keys_eq!(*feed.owner, ORACLE_PROGRAM, E::WrongFeed);
    let d = feed.try_borrow_data()?;
    require!(d.len() >= 101, E::BadFeed);
    let price = i64::from_le_bytes(d[73..81].try_into().unwrap());
    let publish_time = i64::from_le_bytes(d[93..101].try_into().unwrap());
    require!(price > 0, E::BadPrice);
    require!(now - publish_time <= PRICE_MAX_AGE_S, E::StalePrice);
    Ok(price)
}
```
Unit tests decode `fixtures/feed-{sol,bonk,pepe}.json` (real captured account bytes).

## Errors (Anchor `#[error_code]`)

`Paused, BadStake, BadMode, WrongStatus, NotPlayer, AlreadyJoined, BoardNotReady, TooEarly, TooLate, BadLeg, OverBudget, Cooldown, NoMovesLeft, BoostUsed, LegFrozen, WrongFeed, BadFeed, BadPrice, StalePrice, NotFinalized, AlreadyPaid, RefundTooEarly, HouseUnderfunded`.

## Events

Emit `msg!`-free Anchor events only where no private data is present: `MatchCreated{id}`, `BoardDealt{id, board}`, `DraftStarted{id, draft_end, end}`, `Locked{id, entry_px}`, `Moved{id, player, kind, leg}` (after lock, public), `Settled{id, scores, winner_mask}`, `Paid{id, winner, amount}`. `submit_picks` emits only `PickSubmitted{id, player}` (no content).

## Test vectors

`shared/scoring-vectors.json`: 300 cases generated by a TypeScript reference (`scripts/gen-vectors.ts`): random legs, base and current prices, moves; expected leg values and portfolio. Rust `cargo test` consumes the same JSON. Both use `i128`/`BigInt` and truncating division toward zero.
