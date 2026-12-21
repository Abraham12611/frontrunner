export PATH="$HOME/.local/share/solana/install/active_release/bin:$HOME/.cargo/bin:$PATH"
source $HOME/.cargo/env 2>/dev/null
cargo build-sbf --arch v0 --tools-version v1.57 --manifest-path programs/frontrunner/Cargo.toml --sbf-out-dir target/deploy 2>&1 | tail -2
od -A d -t x1 -j 48 -N 4 target/deploy/frontrunner.so | head -1
