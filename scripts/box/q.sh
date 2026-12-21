export PATH="$HOME/.local/share/solana/install/active_release/bin:$PATH"
solana program deploy --help | grep -i -E 'skip|verif|feature' -A1
solana -u devnet feature status BUwGLeF3Lxyfv1J1wY8biFHBB2hrk2QhbNftQf3VV3cC 2>&1 | tail -3
solana -u devnet account BUwGLeF3Lxyfv1J1wY8biFHBB2hrk2QhbNftQf3VV3cC 2>&1 | head -5
