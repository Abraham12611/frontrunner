export PATH="$HOME/.local/share/solana/install/active_release/bin:$HOME/.cargo/bin:$HOME/.avm/bin:$PATH"
source $HOME/.cargo/env 2>/dev/null
git checkout Anchor.toml programs/frontrunner/src/lib.rs
cp ~/keys/program.json target/deploy/frontrunner-keypair.json
od -A d -t x1 -j 48 -N 4 target/deploy/frontrunner.so | head -1
K=~/keys/deployer.json
solana -u devnet -k $K program deploy target/deploy/frontrunner.so --program-id ~/keys/program.json --with-compute-unit-price 10000 --max-sign-attempts 30 --skip-feature-verify 2>&1 | grep -E 'Signature|Error|Program Id' | tail -3
solana -u devnet -k $K program close --buffers 2>&1 | tail -1; solana -u devnet -k $K balance
