# MagicBlock integration notes (per primitive)

Code below is **skeleton from the docs** to save time; confirm each in its spike. Names follow `ephemeral-rollups-sdk 0.18`. If a path does not compile, look at the matching example in `github.com/magicblock-labs/magicblock-engine-examples` (`private-counter`, `crank-counter`, `roll-dice`, `session-keys`) before improvising.

## Cargo.toml

```toml
[dependencies]
anchor-lang = { version = "1.0.2", features = ["init-if-needed"] }   # spike S0: use what 0.18 accepts
ephemeral-rollups-sdk = { version = "0.18", features = ["anchor", "access-control", "crank", "vrf"] }
hydra-api = "0.2"
sha2 = "0.10"
# session-keys = { version = "3.1.1", features = ["no-entrypoint"] }   # stretch
```

Pin `0.18.x`: the TEE and public ERs run validator 1.1.1. `0.20` is for validator 2.0 (devnet-us only) and its `#[vrf]` macro failed to compile at 0.20.0.

## 1. Delegation to the TEE

```rust
#[ephemeral]                              // adds the undelegate handler the validator calls
#[program] pub mod frontrunner { ... }

#[delegate]
#[derive(Accounts)]
pub struct DelegateMatch<'info> {
    pub payer: Signer<'info>,
    /// CHECK: the validator to delegate to
    pub validator: Option<AccountInfo<'info>>,
    /// CHECK: delegated PDA
    #[account(mut, del)]
    pub r#match: AccountInfo<'info>,
}

pub fn delegate_match(ctx: Context<DelegateMatch>, id: u64) -> Result<()> {
    ctx.accounts.delegate_match(
        &ctx.accounts.payer,
        &[SEED_MATCH, &id.to_le_bytes()],
        DelegateConfig { validator: ctx.accounts.validator.as_ref().map(|v| v.key()), ..Default::default() },
    )?;
    Ok(())
}
```
Pass `MTEWGuqxUpYZGFJQcp8tLN7x5v9BSeoFHYWQQ3n3xzo` as the `validator` account (the quickstart passes it via remaining accounts or an optional account). The delegation succeeds only for accounts our program owns.

## 2. Private permission (PER)

Create, update (flip) and close CPIs are shown in `plan/00-context/02-research-brief.md` §3 and in the PER quickstart. Our usage:

```rust
// begin_draft: for each pick
CreateEphemeralPermissionCpi {
    payer: pick.to_account_info(), permissioned_account: pick.to_account_info(),
    permission: permission.to_account_info(), vault: ephemeral_vault.to_account_info(),
    magic_program: magic_program.to_account_info(), permission_program: permission_program.to_account_info(),
    args: EphemeralMembersArgs { is_private: true,
        members: vec![Member { flags: TX_LOGS_FLAG | TX_MESSAGE_FLAG | TX_BALANCES_FLAG, pubkey: owner }] },
}.invoke_signed(&[&[SEED_PICK, match_key.as_ref(), owner.as_ref(), &[bump]]])?;

// tick at lock: reveal
UpdateEphemeralPermissionCpi { /* same accounts + authority = pick, authority_is_signer: false */
    args: EphemeralMembersArgs { is_private: false, members: vec![] } }.invoke_signed(&[...])?;
```
Rebuild the full member list on every update. Pre-fund each `Pick` with `ephemeral_accounts::rent(EphemeralPermission::size_of(1) as u32)`.

## 3. Hydra crank (`tick`)

```rust
use ephemeral_rollups_sdk::crank::hydra::{ephemeral as hydra_cpi, find_ephemeral_crank_pda, CreateArgs};
use hydra_api::instruction::{SchedMeta, ScheduledIx};

let metas = tick_metas(&m.key(), &picks, &perms, &feeds, ...);     // no signers, <= 64
let data = anchor_lang::InstructionData::data(&crate::instruction::Tick {});   // 8-byte discriminator
hydra_cpi::create(
    &match_pda_info, &crank_info, &ephemeral_vault_info, &magic_program_info,
    &CreateArgs {
        seed,                                                  // [u8; 32], e.g. sha256("tick" || match)
        authority: creator.to_bytes(),
        start_slot: Clock::get()?.slot + 130 * 29,             // ~29 s from now; absolute slot
        interval_slots: 130,                                   // ~1 s
        remaining: 420,                                        // ~7 min of ticks
        priority_tip: 0, cu_limit: 0,
        scheduled: &[ScheduledIx { program_id: crate::ID.to_bytes(), metas: &metas, data: &data }],
    },
    &[&[SEED_MATCH, &id.to_le_bytes(), &[bump]]],              // Match PDA signs as sponsor
)?;
```
Rules from the docs: no signer metas, the crank PDA is not in the metas, max 64 accounts and 1,024 data bytes, the sponsor must hold enough lamports for the ephemeral rent. `tick` is idempotent, so we do **not** need `require_hydra_crank`, and any client can call `tick` directly.

## 4. VRF at match creation (base layer)

```rust
#[vrf]
#[derive(Accounts)]
pub struct CreateMatch<'info> { /* ..., */ 
    /// CHECK: queue
    #[account(mut, address = ephemeral_rollups_sdk::vrf::consts::DEFAULT_QUEUE)]
    pub oracle_queue: UncheckedAccount<'info>,
}
let ix = create_request_randomness_ix_const(RequestRandomnessParams {
    payer: creator.key(), oracle_queue: oracle_queue.key(),
    callback_program_id: crate::ID,
    callback_discriminator: instruction::CallbackDeal::DISCRIMINATOR.to_vec(),
    caller_seed: [client_seed; 32],
    accounts_metas: Some(vec![
        SerializableAccountMeta { pubkey: match_pda, is_signer: false, is_writable: true },
        SerializableAccountMeta { pubkey: vault_pda, is_signer: false, is_writable: true },
        SerializableAccountMeta { pubkey: house_pda, is_signer: false, is_writable: true },
    ]),
    callback_args: Some(vec![client_seed]), ..Default::default()
}, PROGRAM_IDENTITY);
ctx.accounts.invoke_signed_vrf(&creator.to_account_info(), &ix)?;
```
`#[vrf_callback]` on the callback context adds the scoped `vrf_program_identity` signer check. Do not declare your own field with that name.

## 5. Oracle in-program

Hand decoder in `02-onchain-program.md`. Feed addresses are baked into `feeds.rs`, generated from `shared/assets.json` by `scripts/gen-assets.mjs`. The `tick` and `play_move` accounts for feeds are passed read-only. The rollup serves them from its own state, no CPI.

## 6. Commit and undelegate

```rust
MagicIntentBundleBuilder::new(payer.to_account_info(), magic_context.to_account_info(), magic_program.to_account_info())
    .commit_and_undelegate(&[match_info, pick0_info, pick1_info])
    .build_and_invoke()?;
```
Close ephemeral permissions first. The `payer` must be a tx signer, which is why `finalize` is client-called (S3 decides whether a crank can do it with a PDA payer).

## 7. Session keys (stretch)

Add `#[derive(Accounts, Session)]` and `#[session(signer = signer, authority = pick.owner)]` to `submit_picks` and `play_move`, with `#[session_auth_or(pick.owner == signer.key(), SessionError::InvalidToken)]`. Client: `useSessionKeyManager`. The burner path needs none of this.

## 8. Frontend SDK usage

```ts
import { verifyTeeRpcIntegrity, getAuthToken } from "@magicblock-labs/ephemeral-rollups-sdk";
```
Anchor client for our program (generated IDL) with three `AnchorProvider`s: base, tee (token URL), teePublic. Use `skipPreflight: true` on the TEE for latency, and handle errors by reading simulation logs only for non-private accounts.

## 9. Known gotchas (collected from docs)

1. SDK version must be 0.18.x for the public TEE (validator 1.1.1).
2. `getAuthToken` returns an object; use `.token`.
3. Delegated accounts are locked on base layer until undelegated. Never expect base-layer mutation of a delegated PDA.
4. A crank's `start_slot` is absolute; 0 means "overdue now".
5. Hydra scheduled instructions cannot have signer metas and must be top-level.
6. Oracle accounts are not Pyth receiver accounts: do not use `Account<PriceUpdateV2>` (error 3007); the account's own exponent field reads +8 and is wrong, use ours.
7. Feeds that are new start `Full` with price 0, so require `price > 0` and a pinned address.
8. The Magic Router does not know TEE delegations.
9. Private accounts hide tx data from non-members: a failed tx's logs may also be hidden from you if you are not a member of every private account it touched.
10. Equity oracle feeds go stale outside market hours.
