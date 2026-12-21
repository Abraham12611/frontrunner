export PATH="$HOME/.local/share/solana/install/active_release/bin:$HOME/.cargo/bin:$HOME/.avm/bin:$PATH"
source $HOME/.cargo/env 2>/dev/null
cargo check -p frontrunner 2>&1 | grep -E '^(error|warning: unused)' -A12 | head -150; echo CHECK_END
