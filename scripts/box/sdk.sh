cargo fetch -q 2>&1 | tail -3
R=$(ls -d ~/.cargo/registry/src/*/ephemeral-rollups-sdk-0.18.2)
cd $R; find src -name '*.rs' | head -80; cat Cargo.toml | grep -A12 '\[features\]'; ls ~/.cargo/registry/src/*/ | grep -E 'hydra|session|vrf|magic'

