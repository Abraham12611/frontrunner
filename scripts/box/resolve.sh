cargo generate-lockfile 2>&1 | tail -12
grep -A1 -E 'name = .(anchor-lang|ephemeral-rollups-sdk|solana-program|hydra-api).' Cargo.lock | head -20
