export PATH="$HOME/.local/share/solana/install/active_release/bin:$HOME/.cargo/bin:$HOME/.avm/bin:$PATH"
source $HOME/.cargo/env 2>/dev/null
K=~/keys/deployer.json
touch programs/frontrunner/src/lib.rs; anchor build 2>&1 | tail -1; od -A d -t x1 -j 48 -N 4 target/deploy/frontrunner.so | head -1
solana -u devnet -k $K program deploy target/deploy/frontrunner.so --program-id ~/keys/program.json --skip-feature-verify --with-compute-unit-price 10000 --max-sign-attempts 30 2>&1 | grep -v -E '^[a-z ]+$|====' | tail -6
solana -u devnet -k $K program close --buffers 2>&1 | tail -1; solana -u devnet -k $K balance; solana -u devnet program show 3hQEkcT2bcmjicgzCjXzgxKQJDHBaR4yb3jjZ6UhMkiv 2>&1 | head -8
