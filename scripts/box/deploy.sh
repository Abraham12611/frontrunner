sh -c "$(curl -sSfL https://release.anza.xyz/v4.5.0/install)" 2>&1 | tail -2
export PATH="$HOME/.local/share/solana/install/active_release/bin:$PATH"
solana --version
K=~/keys/deployer.json
solana -u devnet -k $K program deploy target/deploy/frontrunner.so --program-id ~/keys/program.json --with-compute-unit-price 10000 --max-sign-attempts 30 2>&1 | grep -v -E '^[a-z ]+$|====' | tail -6
solana -u devnet -k $K program close --buffers 2>&1 | tail -1; solana -u devnet -k $K balance; solana -u devnet -k $K program show 3hQEkcT2bcmjicgzCjXzgxKQJDHBaR4yb3jjZ6UhMkiv 2>&1 | head -8
