# Tech stack

| Layer | Choice | Version / pin | Notes |
|---|---|---|---|
| Program | Rust + Anchor | Rust 1.89+, Solana/Agave 3.1.9+ (box has 4.4.2), **Anchor per spike S0** (docs say 1.0.2; box has 1.2.2) | Build on the Codespace, never on the laptop |
| MagicBlock Rust | `ephemeral-rollups-sdk` | **0.18.x** with features `anchor`, `access-control`, `crank`, `vrf` | Not 0.20 (validator 2.0 only) |
| Crank helper | `hydra-api` | 0.2 | scheduled instruction types |
| Hashing | `sha2` | 0.10 | House seed, persona |
| Session keys (stretch) | `session-keys` | 3.1.1, `no-entrypoint` | V2 token |
| Math tests | Rust `cargo test` + TS golden vectors | | `shared/scoring-vectors.json` |
| Client framework | Next.js (App Router) | 15.x, React 19 | Same as Monvex and Averon |
| Language | TypeScript | 5.x strict | |
| Styling | Tailwind CSS | 4.x | Theme variables from the brand palette |
| Animation | `motion` (Framer Motion) | latest | Card flips, springs, layout |
| State | `zustand` | 5.x | |
| Audio | `howler` | 2.2 | Sprite sheets, unlock on gesture |
| Confetti | `canvas-confetti` | 1.9 | Bursts on win |
| Solana JS | `@solana/web3.js` 1.98, `@solana/spl-token` not needed | | |
| MagicBlock JS | `@magicblock-labs/ephemeral-rollups-sdk` | matches the Rust 0.18 line | `verifyTeeRpcIntegrity`, `getAuthToken` |
| Program client | `@coral-xyz/anchor` or `@anchor-lang/core` (match IDL generator) | | |
| Crypto | `tweetnacl` | 1.x | Burner `signMessage` for the TEE token |
| Testing | `vitest`, Playwright | | e2e runs on the box |
| Fonts | `next/font` Bungee, Space Grotesk, JetBrains Mono | | |
| Hosting | Vercel project `frontrunner` | Hobby plan, team `abraham12611s-projects` | CLI already logged in |
| RPC | public devnet; Helius devnet free key if rate-limited | | The TEE URL is fixed |
| Assets | Fish MCP (images, SFX, TTS), fal Recraft (logo fallback) | | See asset pipeline |
| Asset processing | `sharp`, `ffmpeg` (on the box) | | Chroma-key, slicing, audio normalise |
| Ops scripts | Node 24, `tsx` | | `e2e-match.ts`, `soak.ts`, `gen-assets.mjs`, `gen-vectors.ts` |

## Build size and performance settings (program)

```toml
[profile.release]
overflow-checks = true
lto = "fat"
codegen-units = 1
opt-level = "z"
strip = true
```
Smaller binary means a cheaper deploy (rent is per byte). Target under 350 KB; deploy with `--max-len` at about 1.25 times the size.

## Things we deliberately do not use

Pyth receiver SDK (hand decoder instead), SPL tokens (lamports only), a database, a game server, WebSocket relays, any custody service.
