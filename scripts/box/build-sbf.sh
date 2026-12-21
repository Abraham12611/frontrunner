export PATH="$HOME/.local/share/solana/install/active_release/bin:$HOME/.cargo/bin:$PATH"
source $HOME/.cargo/env 2>/dev/null
for tv in v1.57 v2.3.3; do echo TRY $tv; cargo build-sbf --arch v0 --tools-version $tv --manifest-path programs/frontrunner/Cargo.toml --sbf-out-dir target/deploy 2>&1 | tail -4; od -A d -t x1 -j 48 -N 4 target/deploy/frontrunner.so | head -1; done
