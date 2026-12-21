export PATH="$HOME/.local/share/solana/install/active_release/bin:$HOME/.cargo/bin:$PATH"
cargo build-sbf --help | grep -i -A3 -E 'arch|tools-version'
file target/deploy/frontrunner.so; od -A d -t x1 -j 48 -N 4 target/deploy/frontrunner.so
ls ~/.cache/solana/
grep -n 'arch\|sbf' Anchor.toml
