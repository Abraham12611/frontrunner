# Repo structure and conventions

Repo: `github.com/Abraham12611/frontrunner` (private until Tue ~06:00 CET, then public). Local: `C:\Users\DELL\workspace\frontrunner`. Not inside the Monvex repo.

```
frontrunner/
  README.md                      public README (skeleton now, filled in Phase 4)
  AGENTS.md                      how to resume: commands, conventions, gotchas
  LICENSE                        MIT
  .gitignore                     keys/, .env*, node_modules, target, .next, .vercel, test-ledger
  plan/                          this folder
  programs/frontrunner/          Anchor program
    src/lib.rs  consts.rs  state.rs  errors.rs  events.rs  feeds.rs (generated)
    src/ix/  create.rs join.rs delegate.rs draft.rs tick.rs moves.rs finalize.rs payout.rs refund.rs
    src/math.rs  oracle.rs  persona.rs  board.rs        (pure, unit-tested)
    Cargo.toml
  Anchor.toml  Cargo.toml  rust-toolchain.toml
  tests/                         TS integration tests (against devnet)  privacy.spec.ts  match.spec.ts
  web/                           Next.js app (see client architecture)
  shared/                        assets.json  game.json  scoring-vectors.json   (source of truth for program and web)
  fixtures/                      feed-*.json (real captured oracle bytes)
  scripts/                       cs.ps1  gen-assets.mjs  gen-vectors.ts  e2e-match.ts  soak.ts
                                 check-oracle-feeds.mjs  process-assets.mjs  fund.ps1
  spikes/                        throwaway Phase 0 code (S1 to S5), kept for evidence
  evidence/                      JSON logs and screenshots: spikes, soak, latency, proof tx links
  assets/prompts/                prompt text and metadata for every generated asset
  keys/                          GIT-IGNORED wallets and program keypair
```

## Conventions

- **Encoding**: UTF-8 without BOM. Write files with the editor tool or `[IO.File]::WriteAllText(path, text, (New-Object System.Text.UTF8Encoding($false)))`. Never `Set-Content` for source files on Windows PowerShell.
- **Paths with brackets** (`match/[id]`): use `-LiteralPath`, or write with the editor tool.
- **Commits**: `feat(program):`, `feat(web):`, `fix(...)`, `docs(plan):`, `test:`, `chore:`. Commit small and often; the Codespace syncs from the remote.
- **Source of truth**: constants live in `shared/game.json` and `shared/assets.json`. `scripts/gen-assets.mjs` writes `programs/frontrunner/src/feeds.rs` and `web/src/game/assets.ts`. Do not hand-edit generated files.
- **Math parity**: any change to scoring requires regenerating `shared/scoring-vectors.json` and passing both Rust and TS tests.
- **No secrets in git**: keys, tokens, `.env*`, Vercel project files. Before going public run `git log -p | Select-String "secretKey|PRIVATE|\[\d+,\d+,\d+"`.
- **Logging**: no `msg!` of pick data anywhere in the program.
- **Comments**: explain why, not what. Keep functions short; math stays pure.
- **Branching**: `main` only, with tags at gates (`g0`, `g1`, ...).
- **Plan hygiene**: update `plan/04-delivery/04-progress-tracker.md` at every gate and whenever a decision changes (add a row to `00-context/04-decisions-log.md`).
