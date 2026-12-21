set -e
export PATH="$HOME/.local/share/solana/install/active_release/bin:$HOME/.cargo/bin:$HOME/.avm/bin:$PATH"
source $HOME/.cargo/env 2>/dev/null || true
cp ~/keys/program.json target/deploy/frontrunner-keypair.json
anchor build 2>&1 | tail -1
git checkout Anchor.toml programs/frontrunner/src/lib.rs 2>/dev/null || true
grep -c 3hQEk target/idl/frontrunner.json
agave-install init 4.5.0 >/dev/null 2>&1 || sh -c "$(curl -sSfL https://release.anza.xyz/v4.5.0/install)" >/dev/null 2>&1
solana --version
K=~/keys/deployer.json
solana -u devnet -k $K program deploy target/deploy/frontrunner.so --program-id ~/keys/program.json --with-compute-unit-price 10000 --max-sign-attempts 30 2>&1 | grep -E 'Signature|Error|Program Id' | tail -3
solana -u devnet -k $K program close --buffers 2>&1 | tail -1; solana -u devnet -k $K balance
