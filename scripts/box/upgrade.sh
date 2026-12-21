export PATH="$HOME/.local/share/solana/install/active_release/bin:$PATH"
K=~/keys/deployer.json
solana --version
B=$(solana -u devnet -k $K program write-buffer target/deploy/frontrunner.so --with-compute-unit-price 10000 --max-sign-attempts 30 2>&1 | tee /tmp/wb.log | grep -oE 'Buffer: [A-Za-z0-9]+' | cut -d' ' -f2)
tail -3 /tmp/wb.log; echo BUF=$B
[ -n "$B" ] && solana -u devnet -k $K program upgrade $B 3hQEkcT2bcmjicgzCjXzgxKQJDHBaR4yb3jjZ6UhMkiv --upgrade-authority $K 2>&1 | tail -3
solana -u devnet -k $K program show 3hQEkcT2bcmjicgzCjXzgxKQJDHBaR4yb3jjZ6UhMkiv | grep -E 'Slot|Length'; solana -u devnet -k $K balance
