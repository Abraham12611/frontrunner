# Research brief: the MagicBlock stack, verified facts

Everything marked **[verified]** was checked live on Sun 20 Dec 2026. Everything marked **[docs]** comes from docs.magicblock.gg and is to be proven by a Phase 0 spike (S1 to S5) before code depends on it.

## 1. Endpoints and validators

| Name | RPC | Validator identity | Notes |
|---|---|---|---|
| **TEE devnet (our target)** | `https://devnet-tee.magicblock.app` (WS `wss://devnet-tee.magicblock.app`) | `MTEWGuqxUpYZGFJQcp8tLN7x5v9BSeoFHYWQQ3n3xzo` | Private Ephemeral Rollup on Intel TDX, validator 1.1.1. Private accounts need `?token=<authToken>` |
| ER devnet Asia / EU | `devnet-as` / `devnet-eu.magicblock.app` | `MAS1Dt9q…` / `MEUGGrYP…` | Public ER, validator 1.1.1 |
| ER devnet US | `devnet-us.magicblock.app` | `MUS3hc9T…` | Validator **2.0** (needs SDK 0.20) |
| Magic Router devnet | `https://devnet-router.magicblock.app` | n/a | Routes txs to base layer or the right ER by account delegation. **Does not know TEE-delegated accounts** [verified: returns "delegated to unknown ER node" for a feed] |
| Solana devnet | `https://api.devnet.solana.com` | n/a | Base layer |
| Delegation program | `DELeGGvXpWV2fqJUhqcF5ZSYMS4JTLjteaAMARRSaeSh` | | |
| Permission program | `ACLseoPoyC3cBqoUtkbjZ4aDrkurZW86v19pXz2XQnp1` | | Per-account access control |
| Magic program | `Magic11111111111111111111111111111111111111` | | [docs] commit/undelegate CPIs |
| Hydra ephemeral (crank) | `eHyd5…` (resolve exact id from `ephemeral_rollups_sdk::crank::hydra`) | | [docs] |
| VRF program | `Vrf1RNUjXmQGjmQrQLvJHs9SNkvDJEsRVFPkfSQUwGz` | | [docs] |
| Session keys program | `KeyspM2ssCJbqUhQ4k7sveSiY4WjnYsrXkC8oDbwde5` | | [docs] |

**SDK pin: `ephemeral-rollups-sdk = "0.18"`** (validator 1.1.1 line). An unpinned `cargo add` resolves to 0.20, which only works with devnet-us and breaks the `#[vrf]` macro on 0.20.0 [docs]. TEE reads **0.18.x**. Client: `@magicblock-labs/ephemeral-rollups-sdk` (web3.js).

Slot rate on the TEE: **~130 slots/s** (about 7.7 ms per slot) [verified, two samples].

## 2. Price oracle [verified in part]

- Program `PriCems5tHihc6UDXDjzjeawomAwBduWMGAi8ZUjppd`. Feed PDA seeds: `"price_feed"`, `"pyth-lazer"`, `<pyth_lazer_id as decimal string>`.
- **The feed accounts exist on `devnet-tee`**, owned by the oracle program, 144 bytes, with live prices that agree with the public ER validators [verified]. So a match delegated to the TEE can read prices in the same validator.
- 16 crypto feeds checked, all with `age = 0 s`. Equity feeds (AAPL, TSLA, NVDA) exist but were **150,000 s stale** (market closed on Sunday), so equities are **excluded** from the pool (see D-F14).
- Update cadence per feed: `real_time`, `fixed_rate@50ms` or `fixed_rate@200ms`.
- Byte layout (same as Pyth `PriceUpdateV2`, not owned by the Pyth receiver): discriminator 8, write authority 32, verification level 1, **feed_id 32 (offset 41), price i64 LE @ 73, conf u64 @ 81, exponent i32 @ 89 (ignore, reads +8), publish_time i64 @ 93**. Scale the price with the exponent from our own `shared/assets.json`, not the account's exponent field.
- **We hand-decode these bytes** instead of using `pyth-solana-receiver-sdk`, to avoid an anchor-lang version clash. Test against `fixtures/feed-*.json` (real captured bytes).
- Safety rules from the docs: pin the feed address, check the owner, require `price > 0`, check freshness with `publish_time`.
- Crypto prices in this devnet world are not real-world prices (SOL ≈ 60, BTC ≈ 46,700). Irrelevant, the game uses relative moves. Do not put dollar prices in marketing copy.

Pool (full table with feed addresses in `shared/assets.json`):

| # | Symbol | Cadence | # | Symbol | Cadence |
|---|---|---|---|---|---|
| 0 | SOL | real_time | 8 | BONK | real_time |
| 1 | BTC | real_time | 9 | WIF | real_time |
| 2 | ETH | real_time | 10 | PEPE | real_time |
| 3 | BNB | real_time | 11 | FARTCOIN | 50 ms |
| 4 | XRP | real_time | 12 | POPCAT | 200 ms |
| 5 | DOGE | real_time | 13 | PENGU | 200 ms |
| 6 | HYPE | real_time | 14 | TRUMP | 200 ms |
| 7 | SUI | 50 ms | 15 | JUP | 200 ms |

## 3. Private Ephemeral Rollup (PER) [docs]

- The match state runs inside a **TEE (Intel TDX)** validator. Accounts **without** a permission are public (one exception: SPL token accounts are readable only by their owner). Accounts **with** an `EphemeralPermission` and `is_private: true` are readable only by listed members.
- Flow: base layer delegates the PDA to the TEE validator (`validator` = `MTEWGuqx…` passed in `DelegateConfig`). On the ER the delegated PDA signs a `CreateEphemeralPermissionCpi` (Permission Program) with its own seeds and pays the ephemeral rent from lamports **pre-funded at init**. `UpdateEphemeralPermissionCpi` toggles `is_private` and rewrites members **immediately** ("private play, public reveal" is a documented use case). Rebuild the full member list on each update.
- Member flags: `AUTHORITY`, `TX_LOGS`, `TX_BALANCES`, `TX_MESSAGE`, `ACCOUNT_SIGNATURES`. Members get `TX_LOGS | TX_MESSAGE | TX_BALANCES` to see their own txs.
- SDK: `ephemeral-rollups-sdk = { version = "0.18", features = ["anchor", "access-control"] }`. Imports: `ephemeral_rollups_sdk::access_control::{instructions::{CreateEphemeralPermissionCpi, UpdateEphemeralPermissionCpi, CloseEphemeralPermissionCpi}, structs::{EphemeralMembersArgs, EphemeralPermission, Member, TX_*_FLAG}}`, `ephemeral_rollups_sdk::anchor::{commit, delegate, ephemeral}`, `ephemeral_rollups_sdk::cpi::DelegateConfig`, `ephemeral_rollups_sdk::ephem::MagicIntentBundleBuilder`.
- Pre-fund rent: `ephemeral_rollups_sdk::ephemeral_accounts::rent(EphemeralPermission::size_of(n_members) as u32)`.
- **Client auth**: `verifyTeeRpcIntegrity(url)` (TDX attestation, resolves void or throws) then `getAuthToken(url, pubkey, signMessage)` returns `{ token, expiresAt }`. Connect to `https://devnet-tee.magicblock.app?token=${token}`. Passing the whole object gives `?token=[object Object]` and a 401.
- **Ingress compliance**: node-level IP geofencing and OFAC screening before any transaction. Judges in restricted jurisdictions may be blocked. We mitigate with a video and a note in the README (R-09).
- Local emulation: a `query-filtering-service` in front of a local ER emulates the TEE ingress. Needs `mb-test-validator` + `ephemeral-validator` binaries. We do **not** use it; we test against devnet-tee.

## 4. Cranks (Hydra) [docs]

- `ephemeral-rollups-sdk = { version = "0.18.1", features = ["anchor", "crank"] }` and `hydra-api = "0.2"`.
- A program CPIs `hydra::ephemeral::create` with `seed`, `authority`, `start_slot` (absolute: `Clock::slot + n`), `interval_slots`, `remaining` (0 = unlimited), `priority_tip`, `cu_limit`, and up to 16 `ScheduledIx { program_id, metas, data }`.
- Limits: scheduled instructions run top-level, **cannot have signer metas**, at most 64 accounts and 1,024 data bytes. Do **not** list the crank PDA in the scheduled metas; pass the instructions sysvar read-only if you verify the caller.
- MagicBlock operates a **public cranker** for ER cranks. The sponsor PDA (our match) must hold lamports for the crank's ephemeral rent (~0.002 to 0.003 SOL on base; ER ephemeral rent is separate, measure in S3).
- `require_hydra_crank(...)` authenticates a privileged handler. Our `tick` is permissionless and idempotent, so we do not need it.
- Legacy `ScheduleTask` cranks are deprecated.

## 5. VRF [docs]

- `ephemeral-rollups-sdk = { version = "0.18", features = ["anchor", "vrf"] }`. `#[vrf]` on the request context adds `invoke_signed_vrf`. `#[vrf_callback]` on the callback context validates the scoped identity.
- Queues: base layer `DEFAULT_QUEUE = Cuj97ggrhhidhbu39TijNVqE74xvKJ69gDervRUXAxGh`; ER `DEFAULT_EPHEMERAL_QUEUE = 5hBR571xnXppuCPveTrctfTU7tJLSN94nq7kv7FRK5Tc`. Same on devnet and mainnet.
- Request returns immediately; the oracle calls our callback with `randomness: [u8; 32]` in a later transaction. Use `vrf::rnd::random_u8_with_range` or slice bytes ourselves.
- **We request on the base layer at `create_match`** (before delegation), so the board is final before anything is delegated. We have not confirmed the VRF oracle serves the TEE, so we do not depend on it.

## 6. Session keys [docs]

- Crate `session-keys = { version = "3.1.1", features = ["no-entrypoint"] }`. `#[derive(Accounts, Session)]` plus `#[session(signer = signer, authority = ...)] pub session_token: Option<Account<'info, SessionTokenV2>>` and `#[session_auth_or(<fallback>, SessionError::InvalidToken)]`. Client: `@magicblock-labs/gum-react-sdk` `useSessionKeyManager`. V1 and V2 tokens are not interchangeable.
- The token stores only wallet, target program, session signer, expiry (max one week). Spend limits and allowed instructions are our program's job.
- **Plan**: default players use a **burner wallet** (a local keypair in the browser). It already gives zero popups and is the safest MVP. Session keys for real wallets are a stretch (P3).

## 7. Router and connections [docs]

- `ConnectionMagicRouter` (web3.js) from `@magicblock-labs/ephemeral-rollups-sdk` routes by delegation, but it **does not route to the TEE**. We open three explicit connections: base devnet, TEE (token in URL), and optionally the router for public reads.

## 8. Examples to crib from

`github.com/magicblock-labs/magicblock-engine-examples`: `anchor-counter`, `private-counter` (PER), `crank-counter` (Hydra), `roll-dice` (VRF on ER), `session-keys`, `oracle`. `github.com/magicblock-labs/hydra`. `github.com/magicblock-labs/solana-vrf`. MagicBlock AI skill: `npx skills add https://github.com/magicblock-labs/magicblock-dev-skill` (read its `SKILL.md` for gotchas before coding).

## 9. Asset tooling [verified]

- **Fish Audio MCP**: 250,000 package credits, **cycle ends 22 Dec 01:01 UTC**. Image models: `gpt-image-2.6-sunburst/flare` (716 credits), `seedream-5-0` (600), `nano-banana-2-1` (450), `gpt-image-2` (150), others up to 1,760. No transparent-background parameter. Sound effects: **5,000 credits each**; a free library (`search_sound_effects`) exists. TTS costs 1 credit per UTF-8 byte.
- **fal MCP**: `gpt-image-2.6` supports `background: "transparent"`; Recraft V4.1 Pro vector makes clean SVG logos (used for Monvex and Averon).
- Details and prompts: `03-tech/06-asset-pipeline.md`.

## 10. Unknowns to close in Phase 0

| ID | Question | Why it matters |
|---|---|---|
| S0 | Do `anchor`, `access-control`, `crank` and `vrf` features of SDK 0.18 compile together with our Anchor version? | Dependency conflicts can burn hours |
| S1 | Private account round trip: can a non-member read it? Can the program read it? Can we flip it public? Does the tx data leak? | The core claim of the product |
| S2 | Can a program on the TEE read the oracle feed? | Without it we need our own price pusher (fallback) |
| S3 | Does the public cranker serve the TEE? Can a crank-triggered instruction commit/undelegate? How much rent? | Decides automation story |
| S4 | VRF on base layer: callback latency and success | Board dealing |
| S5 | Session key + burner signing against the TEE | Popup-free play |
