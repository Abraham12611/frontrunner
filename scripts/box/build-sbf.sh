export PATH="$HOME/.local/share/solana/install/active_release/bin:$HOME/.cargo/bin:$PATH"
source $HOME/.cargo/env 2>/dev/null
cargo build-sbf --arch v0 --manifest-path programs/frontrunner/Cargo.toml --sbf-out-dir target/deploy 2>&1 | tail -8
ls -la target/deploy
