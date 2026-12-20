# Low-resource build workflow (same rule as Monvex: heavy programs are never built locally)

Laptop: Intel i5-10210U, 7.8 GB RAM, Windows. No Rust, Solana or Anchor installed, and we do not install them.

## Principle

**Edit locally. Compile and run chain tests in the cloud. Drive the cloud box from this terminal.**

| Venue | Runs there |
|---|---|
| Laptop | Editing, git, `npm install`, `next dev` (one process), TS unit tests (vitest), asset processing with `sharp` (light), Vercel CLI deploys, Fish and fal tool calls |
| Codespace `monvex-dev` (4 cores, 16 GB) | `anchor build`, `cargo test`, devnet deploys, `tsx` integration tests, Playwright, soak tests, `ffmpeg` audio normalise |
| GitHub Actions (optional) | `cargo test --lib` and `vitest` on push as a safety net |

We **reuse the existing Codespace** (toolchain already installed: Rust, Agave 4.4.2, Anchor 1.2.2, Node, pnpm). Free quota is 120 core-hours per month on a personal account (30 hours on 4 cores). Monvex and Averon used part of it; check `gh api /user/codespaces` or the Codespaces page. Stop the box when idle.

## One-time setup (task P0.2)

1. Local: `git init`, first commit, `gh repo create Abraham12611/frontrunner --private --source . --push`.
2. Box deploy key (read-only), because the repo is private:
   ```
   gh codespace ssh -c monvex-dev -- 'ssh-keygen -t ed25519 -N "" -f ~/.ssh/frontrunner_deploy -C frontrunner-deploy && cat ~/.ssh/frontrunner_deploy.pub'
   gh repo deploy-key add <(that pubkey) -R Abraham12611/frontrunner -t box     # paste the pubkey via a file on Windows
   gh codespace ssh -c monvex-dev -- 'GIT_SSH_COMMAND="ssh -i ~/.ssh/frontrunner_deploy -o StrictHostKeyChecking=accept-new" git clone git@github.com:Abraham12611/frontrunner.git /workspaces/frontrunner'
   ```
   If the repo is made public earlier, `git clone https://github.com/Abraham12611/frontrunner` needs no key.
3. Make the box use that key for this repo: `git -C /workspaces/frontrunner config core.sshCommand "ssh -i ~/.ssh/frontrunner_deploy"`.
4. Copy `scripts/cs.ps1` (already adapted: `-Name monvex-dev`, `$remoteRoot = '/workspaces/frontrunner'`).
5. Verify: `./scripts/cs.ps1 run "anchor --version && solana --version && rustc --version && node -v"`.

## Daily loop

```
laptop:   edit  ->  git commit  ->  git push
box:      git fetch && git reset --hard origin/main  ->  anchor build / cargo test / tsx tests
laptop:   read output, fix, repeat
```

`scripts/cs.ps1` actions: `start | stop | status | sync | run "<cmd>" | bg "<cmd>" <log> | log <file> [n] | pull-artifact <remote> <local> | push-file <local> <remote>`. Use single quotes around remote commands so PowerShell does not expand `$()`. Long jobs: `bg`, then `log`. The box cannot push (read-only deploy key); pull artifacts back with `pull-artifact` and commit from the laptop.

## Speed tricks

1. **Keep the box warm** while building so `target/` stays cached. First SBF build is slow (5 to 10 minutes), later ones are incremental.
2. **Pure modules** (`math.rs`, `oracle.rs`, `board.rs`, `persona.rs`) have no Anchor imports and are tested with `cargo test --lib` in seconds.
3. `anchor build -- --features ...` only when needed. While iterating on logic use `cargo check` or `cargo test --lib`.
4. Run T6 (`e2e-match.ts`) after each program change; it is the real test.
5. Run the Next.js app locally on the laptop with `next dev` against devnet. Do production builds on Vercel or the box, not the laptop.
6. Batch changes into larger commits to reduce round trips.
7. Reconnect note: `gh codespace ssh` may print NativeCommandError noise on stderr; ignore it unless exit status is nonzero.
8. Do not run the program build and the Playwright run at the same time (RAM).

## Deploying

```
# on the box
anchor build
ls -l target/deploy/frontrunner.so
solana program deploy target/deploy/frontrunner.so --program-id keys/frontrunner-program.json \
  --keypair keys/frontrunner-deployer.json --url devnet --max-len <size*1.25>
anchor idl init / upgrade ...      # or copy target/idl/frontrunner.json into web/src/chain/
```
Pull `target/idl/frontrunner.json` and `target/types/frontrunner.ts` back to the laptop, commit them, redeploy the web app.

## Web deploy (laptop)

```
cd web
vercel link --yes --project frontrunner
vercel env add NEXT_PUBLIC_PROGRAM_ID production      # etc., see environments file
vercel env add FRONTRUNNER_FAUCET_KEYPAIR production --sensitive
vercel deploy --prod --yes
```
