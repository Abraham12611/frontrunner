H=$(ls -d ~/.cargo/registry/src/index.crates.io-1949*/hydra-api-0.2.2)
grep -rn 'declare_id\|pubkey!\|fn find_ephemeral_base_crank_pda\|fn find_base_crank_pda' -A6 $H/src | grep -v '^\s*//' | head -40
grep -rn 'HYDRA\|EPHEMERAL_VAULT\|MAGIC_CONTEXT' ~/.cargo/registry/src/index.crates.io-1949*/ephemeral-rollups-sdk-0.18.2/src/consts.rs | head
