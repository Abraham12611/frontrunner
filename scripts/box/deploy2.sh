export PATH="$HOME/.local/share/solana/install/active_release/bin:$HOME/.cargo/bin:$PATH"
source $HOME/.cargo/env 2>/dev/null
K=~/keys/deployer.json
solana -u devnet -k $K program close --buffers 2>&1 | tail -2
for a in v2 v1; do echo ARCH $a; cargo build-sbf --arch $a --tools-version v1.57 --manifest-path programs/frontrunner/Cargo.toml --sbf-out-dir target/deploy 2>&1 | tail -1; od -A d -t x1 -j 48 -N 4 target/deploy/frontrunner.so | head -1; solana -u devnet -k $K program deploy target/deploy/frontrunner.so --program-id ~/keys/program.json 2>&1 | tail -3 && solana -u devnet program show 3hQEkcT2bcmjicgzCjXzgxKQJDHBaR4yb3jjZ6UhMkiv 2>&1 | head -3 | grep -q Program && break; solana -u devnet -k $K program close --buffers 2>&1 | tail -1; done
solana -u devnet -k $K balance
