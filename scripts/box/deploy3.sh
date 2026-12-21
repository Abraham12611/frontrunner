export PATH="$HOME/.local/share/solana/install/active_release/bin:$HOME/.cargo/bin:$PATH"
K=~/keys/deployer.json
anchor build --no-idl 2>&1 | tail -1; od -A d -t x1 -j 48 -N 4 target/deploy/frontrunner.so | head -1; ls -la target/deploy/frontrunner.so
solana -u devnet -k $K program deploy target/deploy/frontrunner.so --program-id ~/keys/program.json --with-compute-unit-price 10000 --max-sign-attempts 30 2>&1 | tail -25
solana -u devnet -k $K program close --buffers 2>&1 | tail -1; solana -u devnet -k $K balance
