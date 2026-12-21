export PATH="$HOME/.local/share/solana/install/active_release/bin:$PATH"
chmod 600 ~/keys/*
solana -u devnet -k ~/keys/deployer.json balance
solana -u devnet -k ~/keys/deployer.json program deploy target/deploy/frontrunner.so --program-id ~/keys/program.json 2>&1 | tail -5
