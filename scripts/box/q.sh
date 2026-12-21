export PATH="$HOME/.local/share/solana/install/active_release/bin:$PATH"
K=~/keys/deployer.json
ls -la /tmp/pmc.so
solana-keygen new -s --no-bip39-passphrase -o /tmp/t1.json --force >/dev/null
solana -u devnet -k $K program deploy /tmp/pmc.so --program-id /tmp/t1.json --with-compute-unit-price 10000 2>&1 | grep -v -E 'seed phrase|====|Recover|resume|recover|keypair|^[a-z ]+$' | tail -6
solana -u devnet -k $K program close --buffers 2>&1 | tail -1; solana -u devnet -k $K balance
